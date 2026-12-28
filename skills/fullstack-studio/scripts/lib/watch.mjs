import { spawn } from "node:child_process";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, readFileSync, realpathSync, statSync, unlinkSync, watch, writeFileSync } from "node:fs";
import http, { createServer } from "node:http";
import { basename, extname, isAbsolute, join, relative, resolve } from "node:path";
import { failExit, formatJsonOutput, getPluginVersion, isPidAlive, nowIso, printVisualCard, readOptionalJson, readTasks, readTasksSafe, verifyWatchHealth, withFileLock, writeFileAtomic } from "./common.mjs";
import { exchange } from "../exchange.mjs";
import { updateDesignTokens } from "./design.mjs";
import { computePrdDiff, resolvePrdPath, syncPrdVersions } from "./prd.mjs";

const SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};

function tokensMatch(provided, expected) {
  const a = Buffer.from(String(provided || ""), "utf8");
  const b = Buffer.from(String(expected || ""), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isLocalHostHeader(hostHeader) {
  const raw = String(hostHeader || "").trim();
  if (!raw) return true;
  return /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i.test(raw);
}

function readWorkspaceNotes(paths) {
  const raw = readOptionalJson(paths.notes, { schemaVersion: 1, updatedAt: null, entries: {} });
  const entries = raw?.entries && typeof raw.entries === "object" && !Array.isArray(raw.entries) ? raw.entries : {};
  return {
    schemaVersion: 1,
    updatedAt: raw?.updatedAt || null,
    entries,
  };
}

function readJsonBody(req, maxBytes = 131072) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error("Payload too large");
        err.statusCode = 413;
        req.destroy();
        rejectBody(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8").trim();
        resolveBody(text ? JSON.parse(text) : {});
      } catch {
        const err = new Error("Invalid JSON body");
        err.statusCode = 400;
        rejectBody(err);
      }
    });
    req.on("error", (err) => rejectBody(err));
  });
}

export function mimeTypeForExt(ext) {
  const map = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
  };
  return map[ext] || "application/octet-stream";
}

export function openInDefaultBrowser(url) {
  if (process.env.FULLSTACK_STUDIO_NO_OPEN === "1") return;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}\/?$/.test(url)) return;
  try {
    if (process.platform === "win32") {
      spawn("cmd.exe", ["/c", "start", "", url], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    } else if (process.platform === "darwin") {
      spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
    }
  } catch {}
}

function sendHttpShutdown(url, shutdownToken, timeoutMs = 800) {
  return new Promise((done) => {
    try {
      const target = new URL(`${String(url).replace(/\/$/, "")}/api/shutdown`);
      const req = http.request({
        hostname: target.hostname,
        port: Number(target.port),
        path: target.pathname,
        method: "POST",
        headers: {
          "x-studio-token": String(shutdownToken || ""),
          "content-length": "0",
        },
        timeout: timeoutMs,
      }, (res) => {
        res.resume();
        done(res.statusCode === 200);
      });
      req.on("timeout", () => {
        req.destroy();
        done(false);
      });
      req.on("error", () => done(false));
      req.end();
    } catch {
      done(false);
    }
  });
}

export async function cmdWatchStatus(paths, flags) {
  const watchLockFile = join(paths.dir, ".watch.json");
  const existing = readOptionalJson(watchLockFile, null);
  if (!existing) {
    const out = { running: false, pid: null, port: null, url: null, clients: 0, pluginVersion: null };
    if (flags.json) console.log(formatJsonOutput(out));
    else printVisualCard("WATCH STATUS", paths.root, ["Status   : Not running"]);
    return out;
  }

  const { alive, health } = await verifyWatchHealth(existing, paths.root, 1200);
  if (!alive) {
    try { unlinkSync(watchLockFile); } catch {}
    const out = { running: false, staleCleaned: true, pid: existing.pid || null, port: null, url: null, clients: 0, pluginVersion: null };
    if (flags.json) console.log(formatJsonOutput(out));
    else printVisualCard("WATCH STATUS", paths.root, ["Status   : Not running (cleaned stale .watch.json)"]);
    return out;
  }

  const out = {
    running: true,
    pid: health.pid,
    port: health.port,
    url: health.url,
    clients: Number(health.clients || 0),
    pluginVersion: health.pluginVersion || existing.pluginVersion || null,
    startedAt: health.startedAt || existing.startedAt || null,
  };
  if (flags.json) {
    console.log(formatJsonOutput(out));
  } else {
    printVisualCard("WATCH STATUS", out.url, [
      `Status   : Running`,
      `PID      : ${out.pid}`,
      `Version  : ${out.pluginVersion || "unknown"}`,
      `Clients  : ${out.clients} connected`,
    ]);
  }
  return out;
}

export async function cmdStop(paths, flags) {
  const watchLockFile = join(paths.dir, ".watch.json");
  const existing = readOptionalJson(watchLockFile, null);
  if (!existing) {
    const out = { stopped: false, status: "not_running", pid: null, url: null };
    if (flags.json) console.log(formatJsonOutput(out));
    else printVisualCard("WATCH STOP", paths.root, ["Status   : No live watch server running"]);
    return out;
  }

  const { alive } = await verifyWatchHealth(existing, paths.root, 1200);
  if (!alive) {
    try { unlinkSync(watchLockFile); } catch {}
    const out = { stopped: false, status: "stale_cleaned", pid: existing.pid || null, url: existing.url || null };
    if (flags.json) console.log(formatJsonOutput(out));
    else printVisualCard("WATCH STOP", paths.root, ["Status   : Cleaned stale .watch.json lock (process already exited)"]);
    return out;
  }

  const shutdownAcked = await sendHttpShutdown(existing.url, existing.shutdownToken, 800);
  const deadline = Date.now() + 1500;
  while (Date.now() < deadline && isPidAlive(existing.pid)) {
    if (shutdownAcked && !existsSync(watchLockFile)) {
      const probe = await verifyWatchHealth(existing, paths.root, 150);
      if (!probe.alive) break;
    }
    await new Promise((r) => setTimeout(r, 80));
  }

  if (isPidAlive(existing.pid)) {
    const stillHealthy = await verifyWatchHealth(existing, paths.root, 150);
    if (stillHealthy.alive) {
      try { process.kill(existing.pid); } catch {}
      const killDeadline = Date.now() + 600;
      while (Date.now() < killDeadline && isPidAlive(existing.pid)) {
        await new Promise((r) => setTimeout(r, 60));
      }
    }
  }
  try {
    if (existsSync(watchLockFile)) unlinkSync(watchLockFile);
  } catch {}

  const afterHealth = await verifyWatchHealth(existing, paths.root, 150);
  const stopped = !afterHealth.alive && (!isPidAlive(existing.pid) || shutdownAcked);
  const out = {
    stopped,
    status: "stopped",
    pid: existing.pid,
    url: existing.url,
  };
  if (flags.json) {
    console.log(formatJsonOutput(out));
  } else {
    printVisualCard("WATCH STOPPED", existing.url || paths.root, [
      `PID      : ${existing.pid}`,
      `Status   : Watch server stopped cleanly`,
    ]);
  }
  return out;
}

export async function cmdWatch(paths, flags, callbacks) {
  const { loadWorkspaceExtras, writeAllOutputs, buildLivePayload, renderStudioHtml } = callbacks;
  readTasks(paths);
  const host = typeof flags.host === "string" ? flags.host : "127.0.0.1";
  const port = Math.max(1024, Math.min(65535, Number(flags.port) || 4173));
  const idleMinRaw = flags["idle-minutes"] !== undefined ? Number(flags["idle-minutes"]) : 120;
  const idleMinutes = Number.isFinite(idleMinRaw) && idleMinRaw >= 0 ? idleMinRaw : 120;
  const idleMs = idleMinutes > 0 ? idleMinutes * 60 * 1000 : 0;

  const pluginVersion = getPluginVersion();
  const watchLockFile = join(paths.dir, ".watch.json");
  const startLockFile = join(paths.dir, ".watch.starting.lock");
  let existingWatch = readOptionalJson(watchLockFile, null);
  if (existingWatch) {
    let check = await verifyWatchHealth(existingWatch, paths.root, 1200);
    if (!check.alive && check.reason === "timeout" && isPidAlive(existingWatch.pid)) {
      check = await verifyWatchHealth(existingWatch, paths.root, 1200);
    }
    if (check.alive) {
      printVisualCard("LIVE WATCH ALREADY RUNNING", existingWatch.url, [
        `PID      : ${existingWatch.pid}`,
        `Status   : Reusing active watch server (skipped duplicate tab)`,
      ]);
      return;
    }
    if (check.reason === "refused" || check.reason === "dead" || !isPidAlive(existingWatch.pid)) {
      try { unlinkSync(watchLockFile); } catch {}
    } else if (check.reason === "timeout" && isPidAlive(existingWatch.pid)) {
      printVisualCard("LIVE WATCH ALREADY RUNNING", existingWatch.url, [
        `PID      : ${existingWatch.pid}`,
        `Status   : Existing watch process is busy; skipping duplicate startup`,
      ]);
      return;
    } else {
      try { unlinkSync(watchLockFile); } catch {}
    }
  }

  const shutdownToken = randomBytes(16).toString("hex");
  const startedAt = nowIso();
  const clients = new Set();
  const watchers = [];
  let debounceTimer = null;
  let lastDigest = "";
  let lastGoodBundle = null;
  let lastActivityAt = Date.now();
  let activePort = port;
  let activeUrl = `http://${host}:${port}`;

  const touchActivity = () => {
    lastActivityAt = Date.now();
  };

  const computeStateBundle = (syncOutputs = false) => {
    const data = readTasksSafe(paths);
    if (!data) {
      if (lastGoodBundle) return lastGoodBundle;
      throw new Error(`${paths.dirName}/tasks.json is temporarily unavailable`);
    }
    const extras = syncOutputs ? writeAllOutputs(paths, data) : loadWorkspaceExtras(paths, data);
    const payload = buildLivePayload(paths, data, extras);
    const json = JSON.stringify(payload);
    lastGoodBundle = { data, extras, payload, json };
    return lastGoodBundle;
  };

  const watchedDirs = new Set();
  const attachWatch = (dirPath, filterFn, recursive = true, debounceMs = 140) => {
    const absDir = resolve(dirPath);
    if (!existsSync(absDir) || watchedDirs.has(absDir)) return;
    const handler = (_eventType, filename) => {
      const base = filename ? basename(String(filename)).toLowerCase() : "";
      if (base === ".stitch" || base === ".figcraft" || base === "docs" || base === "specs") {
        ensureDynamicWatchers();
      }
      if (!filterFn || filterFn(filename)) scheduleBroadcast(debounceMs);
    };
    const bindWatcher = (w) => {
      w.on("error", () => {});
      watchers.push(w);
      watchedDirs.add(absDir);
    };
    if (recursive) {
      try {
        bindWatcher(watch(absDir, { recursive: true }, handler));
        return;
      } catch {}
    }
    try {
      bindWatcher(watch(absDir, handler));
    } catch {}
  };

  const ensureDynamicWatchers = () => {
    attachWatch(paths.stitchDesigns, null, true);
    attachWatch(
      join(paths.root, ".stitch"),
      (f) => !f || ["metadata.json", "designs"].includes(basename(String(f)).toLowerCase()),
      true,
    );
    attachWatch(paths.figcraftDesigns, null, true);
    attachWatch(
      paths.figcraftDir,
      (f) => {
        if (!f) return true;
        const lower = basename(String(f)).toLowerCase();
        return lower === "metadata.json" || lower === "designs" || lower.endsWith(".figcraft") || lower.endsWith(".fig");
      },
      true,
    );
    attachWatch(
      join(paths.root, "docs"),
      (f) => !f || new Set(["blueprint.md", "feature-map.md", "design.md", "specs"]).has(basename(String(f)).toLowerCase()),
      false,
    );
    attachWatch(
      paths.specsDir,
      (f) => !f || String(f).toLowerCase().endsWith(".md"),
      false,
    );
    const codeExtRe = /\.(?:ts|tsx|js|jsx|mjs|cjs|vue|svelte|rs|py|go|php|dart|java|cs|graphql|gql|sql)$/i;
    const codeSkipRe = /(?:^|[/\\])(?:node_modules|target|dist|build|\.next|\.git|\.studio|\.stitch|\.figcraft)(?:[/\\]|$)/i;
    for (const dirName of ["src", "app", "pages", "backend", "frontend", "server", "api", "routes", "lib"]) {
      attachWatch(
        join(paths.root, dirName),
        (f) => {
          if (!f) return true;
          const s = String(f);
          if (codeSkipRe.test(s)) return false;
          return codeExtRe.test(s);
        },
        true,
        600,
      );
    }
  };

  const WATCH_SOURCES = new Set([
    "tasks.json", "erd.json", "techstack.json", "workflow.json", "lessons.json", "notes.json",
    "scope.json", "scope.md", "governance.json", "governance.md", "handoff.json", "handoff.md",
    "reviews.json", "reviews.md", "manifest.json", "tokens.css", "shell.css",
    "prd.md", "design.md", "blueprint.md", "feature-map.md",
  ]);
  const isSourceEvent = (filename) => {
    if (!filename) return true;
    const norm = String(filename).replace(/\\/g, "/").toLowerCase();
    const base = basename(norm);
    if (WATCH_SOURCES.has(base)) return true;
    if (norm.startsWith("prototypes/") || norm.includes("/prototypes/")) return base.endsWith(".html") || base.endsWith(".htm") || base.endsWith(".css") || base.endsWith(".json");
    if (norm.startsWith("wiki/") || norm.includes("/wiki/")) return base.endsWith(".md");
    if (norm.startsWith("adr/") || norm.includes("/adr/")) return base.endsWith(".md");
    return false;
  };

  const scheduleBroadcast = (delayMs = 140) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(broadcastState, delayMs);
  };

  const broadcastState = () => {
    try {
      touchActivity();
      ensureDynamicWatchers();
      const { json } = computeStateBundle(true);
      const digest = createHash("sha1").update(json).digest("hex");
      if (digest === lastDigest) return;
      lastDigest = digest;
      const frame = `event: state\ndata: ${json}\n\n`;
      for (const res of clients) {
        try {
          res.write(frame);
        } catch {
          clients.delete(res);
        }
      }
    } catch {}
  };

  attachWatch(paths.dir, isSourceEvent, true);
  attachWatch(
    paths.root,
    (f) => !f || new Set(["design.md", "blueprint.md", "feature-map.md", "package.json", "cargo.toml", "pyproject.toml", "pubspec.yaml", "plugin.json", "manifest.json", ".stitch", ".figcraft", "docs"]).has(basename(String(f)).toLowerCase()),
    false,
  );
  ensureDynamicWatchers();

  let shuttingDown = false;
  let heartbeat = null;
  let server = null;

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (heartbeat) clearInterval(heartbeat);
    if (debounceTimer) clearTimeout(debounceTimer);
    for (const w of watchers) {
      try { w.close(); } catch {}
    }
    for (const c of clients) {
      try { c.end(); } catch {}
    }
    try {
      if (existsSync(watchLockFile)) unlinkSync(watchLockFile);
    } catch {}
    if (server) {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 250).unref();
    } else {
      process.exit(0);
    }
  };

  server = createServer(async (req, res) => {
    if (!isLocalHostHeader(req.headers.host)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8", ...SEC_HEADERS });
      res.end("Forbidden host");
      return;
    }
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath !== "/api/health") {
      touchActivity();
    }
    if (reqPath === "/api/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
      res.end(JSON.stringify({
        ok: true,
        pid: process.pid,
        port: activePort,
        url: activeUrl,
        root: paths.root,
        clients: clients.size,
        pluginVersion,
        startedAt,
      }));
      return;
    }
    if (reqPath === "/api/shutdown" && req.method === "POST") {
      const provided = String(req.headers["x-studio-token"] || "");
      if (!tokensMatch(provided, shutdownToken)) {
        res.writeHead(403, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ error: "Forbidden" }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
      res.end(JSON.stringify({ ok: true, stopping: true }));
      setImmediate(shutdown);
      return;
    }
    if (reqPath === "/api/notes" && req.method === "GET") {
      const notes = readWorkspaceNotes(paths);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
      res.end(JSON.stringify(notes));
      return;
    }
    if (reqPath === "/api/notes" && req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        const store = readWorkspaceNotes(paths);
        if (typeof body?.key === "string" && body.key.trim()) {
          const noteKey = body.key.trim();
          const cleanText = String(body.text || "").trim();
          if (!cleanText) {
            delete store.entries[noteKey];
          } else {
            store.entries[noteKey] = {
              label: String(body.label || noteKey),
              text: cleanText,
              updatedAt: nowIso(),
            };
          }
        } else if (body?.entries && typeof body.entries === "object" && !Array.isArray(body.entries)) {
          for (const [k, v] of Object.entries(body.entries)) {
            const cleanText = String(v?.text || "").trim();
            if (!cleanText) delete store.entries[k];
            else store.entries[k] = { label: String(v?.label || k), text: cleanText, updatedAt: String(v?.updatedAt || nowIso()) };
          }
        } else {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
          res.end(JSON.stringify({ error: "Expected key or entries in request body" }));
          return;
        }
        store.updatedAt = nowIso();
        writeFileAtomic(paths.notes, JSON.stringify(store, null, 2) + "\n");
        scheduleBroadcast();
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: true, count: Object.keys(store.entries).length, updatedAt: store.updatedAt, entries: store.entries }));
      } catch (err) {
        const status = Number(err?.statusCode) || 500;
        res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ error: err?.message || "Failed to save notes" }));
      }
      return;
    }
    if (reqPath === "/" || reqPath === "/board.html") {
      try {
        const data = readTasksSafe(paths) || lastGoodBundle?.data;
        if (!data) throw new Error(`${paths.dirName}/tasks.json unavailable`);
        const extras = loadWorkspaceExtras(paths, data);
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(renderStudioHtml(paths, data, extras));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8", ...SEC_HEADERS });
        res.end(`Failed to render board: ${err.message}`);
      }
      return;
    }
    if (reqPath === "/api/state") {
      try {
        const { json } = computeStateBundle(false);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(json);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    if (reqPath === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        ...SEC_HEADERS,
      });
      res.write(`event: connected\ndata: {"ok":true}\n\n`);
      clients.add(res);
      req.on("close", () => {
        clients.delete(res);
        touchActivity();
      });
      return;
    }
    const serveDesignAsset = (prefix, baseDir) => {
      let relAsset;
      try {
        relAsset = decodeURIComponent(reqPath.slice(prefix.length));
      } catch {
        res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8", ...SEC_HEADERS });
        res.end("Bad request");
        return true;
      }
      const baseDesigns = resolve(baseDir);
      const targetAsset = resolve(baseDesigns, relAsset);
      const relAssetPath = relative(baseDesigns, targetAsset);
      const insideRoot = Boolean(relAssetPath) && !relAssetPath.startsWith("..") && !isAbsolute(relAssetPath);
      if (insideRoot && existsSync(targetAsset) && statSync(targetAsset).isFile()) {
        try {
          const baseReal = realpathSync(baseDesigns);
          const targetReal = realpathSync(targetAsset);
          const realRel = relative(baseReal, targetReal);
          const realInside = Boolean(realRel) && !realRel.startsWith("..") && !isAbsolute(realRel);
          if (realInside) {
            const ext = extname(targetReal).toLowerCase();
            const headers = {
              "Content-Type": mimeTypeForExt(ext),
              "Cache-Control": "no-store",
              ...SEC_HEADERS,
              ...(ext === ".html" || ext === ".htm" ? { "Content-Security-Policy": "sandbox allow-scripts" } : {}),
            };
            res.writeHead(200, headers);
            res.end(readFileSync(targetReal));
            return true;
          }
        } catch {}
      }
      return false;
    };
    if (reqPath === "/api/prd/diff" && req.method === "GET") {
      try {
        const parsedUrl = new URL(req.url || "/api/prd/diff", "http://127.0.0.1");
        const fromVer = parsedUrl.searchParams.get("from") || "";
        const toVer = parsedUrl.searchParams.get("to") || "";
        const diffRes = computePrdDiff(paths, fromVer, toVer);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(JSON.stringify(diffRes));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: false, error: err?.message || "Failed to compute PRD diff" }));
      }
      return;
    }
    if (reqPath === "/api/prd/save" && req.method === "POST") {
      try {
        const body = await readJsonBody(req, 524288);
        const content = typeof body?.content === "string" ? body.content.replace(/^\uFEFF/, "") : "";
        if (!content.trim()) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
          res.end(JSON.stringify({ ok: false, error: "PRD content cannot be empty." }));
          return;
        }
        const prdPath = resolvePrdPath(paths) || paths.prd;
        writeFileAtomic(prdPath, content.endsWith("\n") ? content : content + "\n");
        const note = typeof body?.note === "string" && body.note.trim() ? body.note.trim() : "Edited inline via board.html";
        const tasksData = readTasksSafe(paths);
        const verSync = syncPrdVersions(paths, content, { tasksData, source: "board-edit", note });
        scheduleBroadcast(50);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: true, path: prdPath, appVersion: verSync.appVersion, versionCount: verSync.versions.length }));
      } catch (err) {
        const status = Number(err?.statusCode) || 500;
        res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: false, error: err?.message || "Failed to save PRD" }));
      }
      return;
    }
    if (["/api/prototypes/approve", "/api/prototypes/revision"].includes(reqPath) && req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        const screenId = typeof body?.screenId === "string" ? body.screenId.trim() : "";
        if (!screenId) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
          res.end(JSON.stringify({ ok: false, error: "screenId is required." }));
          return;
        }
        const resApprove = exchange(paths, req.headers, body, reqPath.split("/").pop());
        scheduleBroadcast(50);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(JSON.stringify(resApprove));
      } catch (err) {
        const status = Number(err?.statusCode) || 500;
        res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: false, error: err?.message || "Failed to update approval" }));
      }
      return;
    }
    if (reqPath === "/api/design/tokens" && req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        const resTokens = updateDesignTokens(paths, body?.tokens || body || {});
        if (!resTokens.ok) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
          res.end(JSON.stringify(resTokens));
          return;
        }
        scheduleBroadcast(50);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS });
        res.end(JSON.stringify(resTokens));
      } catch (err) {
        const status = Number(err?.statusCode) || 500;
        res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS });
        res.end(JSON.stringify({ ok: false, error: err?.message || "Failed to save design tokens" }));
      }
      return;
    }
    if (reqPath.startsWith("/.stitch/designs/")) {
      if (serveDesignAsset("/.stitch/designs/", paths.stitchDesigns)) return;
    }
    if (reqPath.startsWith("/.figcraft/designs/")) {
      if (serveDesignAsset("/.figcraft/designs/", paths.figcraftDesigns)) return;
    }
    if (reqPath.startsWith("/prototypes/")) {
      if (serveDesignAsset("/prototypes/", paths.prototypesDir)) return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...SEC_HEADERS });
    res.end("Not found");
  });

  heartbeat = setInterval(() => {
    if (clients.size > 0) touchActivity();
    if (idleMs > 0 && clients.size === 0 && Date.now() - lastActivityAt >= idleMs) {
      shutdown();
      return;
    }
    for (const c of clients) {
      try {
        c.write(": ping\n\n");
      } catch {
        clients.delete(c);
      }
    }
  }, 25000);
  if (typeof heartbeat.unref === "function") heartbeat.unref();

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const releaseStartLock = () => {
    try {
      if (existsSync(startLockFile)) {
        const meta = readOptionalJson(startLockFile, null);
        if (!meta?.pid || meta.pid === process.pid) unlinkSync(startLockFile);
      }
    } catch {}
  };
  const explicitPort = flags.port !== undefined;
  const startListening = (attemptPort, attemptsLeft) => {
    const onError = (err) => {
      if (!explicitPort && err && err.code === "EADDRINUSE" && attemptsLeft > 0) {
        startListening(attemptPort + 1, attemptsLeft - 1);
        return;
      }
      releaseStartLock();
      failExit(`Watch server failed on ${host}:${attemptPort}: ${err.message}`);
    };
    server.once("error", onError);
    server.listen(attemptPort, host, () => {
      server.removeListener("error", onError);
      const addr = server.address();
      activePort = typeof addr === "object" && addr ? addr.port : attemptPort;
      activeUrl = `http://${host}:${activePort}`;
      try {
        writeFileSync(
          watchLockFile,
          JSON.stringify({ pid: process.pid, port: activePort, url: activeUrl, root: paths.root, pluginVersion, shutdownToken, startedAt }, null, 2) + "\n",
          "utf8",
        );
        if (process.platform !== "win32") {
          try { chmodSync(watchLockFile, 0o600); } catch {}
        }
      } catch {}
      releaseStartLock();
      setImmediate(() => {
        if (shuttingDown) return;
        try {
          const initial = computeStateBundle(true);
          lastDigest = createHash("sha1").update(initial.json).digest("hex");
        } catch {}
      });
      printVisualCard("LIVE WATCH SERVER", activeUrl, [
        `Watching : ${paths.dirName}/ + .stitch/ + .figcraft/`,
        `Version  : ${pluginVersion}`,
        `Updates  : Real-time SSE (/api/events) -> zero manual refresh`,
        `Stop     : node studio.mjs stop (or Ctrl+C)`,
      ]);
      if (flags.open) {
        openInDefaultBrowser(activeUrl);
      }
    });
  };
  const skipDuplicate = withFileLock(startLockFile, () => {
    const current = readOptionalJson(watchLockFile, null);
    if (current && isPidAlive(current.pid) && current.pid !== process.pid) {
      return current;
    }
    return null;
  }, { staleMs: 10000, timeoutMs: 8000 });
  if (skipDuplicate) {
    const recheck = await verifyWatchHealth(skipDuplicate, paths.root, 1200);
    if (recheck.alive || (recheck.reason === "timeout" && isPidAlive(skipDuplicate.pid))) {
      printVisualCard("LIVE WATCH ALREADY RUNNING", skipDuplicate.url, [
        `PID      : ${skipDuplicate.pid}`,
        `Status   : Reusing active watch server (skipped duplicate tab)`,
      ]);
      return;
    }
  }
  startListening(port, 20);
}
