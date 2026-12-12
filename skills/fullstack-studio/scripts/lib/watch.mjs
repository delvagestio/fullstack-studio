import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, statSync, unlinkSync, watch, writeFileSync } from "node:fs";
import http, { createServer } from "node:http";
import { basename, extname, isAbsolute, join, relative, resolve } from "node:path";
import { failExit, isPidAlive, nowIso, printVisualCard, readOptionalJson, readTasks, verifyWatchHealth } from "./common.mjs";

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
      spawn("cmd.exe", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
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
    const out = { running: false, pid: null, port: null, url: null, clients: 0 };
    if (flags.json) console.log(JSON.stringify(out, null, 2));
    else printVisualCard("WATCH STATUS", paths.root, ["Status   : Not running"]);
    return out;
  }

  const { alive, health } = await verifyWatchHealth(existing, paths.root);
  if (!alive) {
    try { unlinkSync(watchLockFile); } catch {}
    const out = { running: false, staleCleaned: true, pid: existing.pid || null, port: null, url: null, clients: 0 };
    if (flags.json) console.log(JSON.stringify(out, null, 2));
    else printVisualCard("WATCH STATUS", paths.root, ["Status   : Not running (cleaned stale .watch.json)"]);
    return out;
  }

  const out = {
    running: true,
    pid: health.pid,
    port: health.port,
    url: health.url,
    clients: Number(health.clients || 0),
    startedAt: health.startedAt || existing.startedAt || null,
  };
  if (flags.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    printVisualCard("WATCH STATUS", out.url, [
      `Status   : Running`,
      `PID      : ${out.pid}`,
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
    if (flags.json) console.log(JSON.stringify(out, null, 2));
    else printVisualCard("WATCH STOP", paths.root, ["Status   : No live watch server running"]);
    return out;
  }

  const { alive } = await verifyWatchHealth(existing, paths.root);
  if (!alive) {
    try { unlinkSync(watchLockFile); } catch {}
    const out = { stopped: false, status: "stale_cleaned", pid: existing.pid || null, url: existing.url || null };
    if (flags.json) console.log(JSON.stringify(out, null, 2));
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
    console.log(JSON.stringify(out, null, 2));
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

  const watchLockFile = join(paths.dir, ".watch.json");
  const existingWatch = readOptionalJson(watchLockFile, null);
  if (existingWatch) {
    const { alive } = await verifyWatchHealth(existingWatch, paths.root);
    if (alive) {
      printVisualCard("LIVE WATCH ALREADY RUNNING", existingWatch.url, [
        `PID      : ${existingWatch.pid}`,
        `Status   : Reusing active watch server (skipped duplicate tab)`,
      ]);
      return;
    }
    try { unlinkSync(watchLockFile); } catch {}
  }

  const shutdownToken = randomBytes(16).toString("hex");
  const startedAt = nowIso();
  const clients = new Set();
  const watchers = [];
  let debounceTimer = null;
  let lastDigest = "";
  let lastActivityAt = Date.now();
  let activePort = port;
  let activeUrl = `http://${host}:${port}`;

  const touchActivity = () => {
    lastActivityAt = Date.now();
  };

  const computeStateBundle = (syncOutputs = false) => {
    const data = readTasks(paths);
    const extras = syncOutputs ? writeAllOutputs(paths, data) : loadWorkspaceExtras(paths, data);
    const payload = buildLivePayload(paths, data, extras);
    const json = JSON.stringify(payload);
    return { data, extras, payload, json };
  };

  const broadcastState = () => {
    try {
      touchActivity();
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

  const WATCH_SOURCES = new Set(["tasks.json", "erd.json", "techstack.json", "lessons.json", "prd.md", "design.md"]);
  const isSourceEvent = (filename) => {
    if (!filename) return true;
    const norm = String(filename).replace(/\\/g, "/").toLowerCase();
    const base = basename(norm);
    if (WATCH_SOURCES.has(base)) return true;
    if (norm.startsWith("wiki/") || norm.includes("/wiki/")) return base.endsWith(".md");
    return false;
  };

  const scheduleBroadcast = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(broadcastState, 140);
  };

  const attachWatch = (dirPath, filterFn, recursive = true) => {
    if (!existsSync(dirPath)) return;
    const handler = (_eventType, filename) => {
      if (!filterFn || filterFn(filename)) scheduleBroadcast();
    };
    if (recursive) {
      try {
        watchers.push(watch(dirPath, { recursive: true }, handler));
        return;
      } catch {}
    }
    watchers.push(watch(dirPath, handler));
  };

  attachWatch(paths.dir, isSourceEvent);
  attachWatch(
    paths.root,
    (f) => !f || new Set(["design.md", "package.json", "cargo.toml", "pyproject.toml", "pubspec.yaml", "plugin.json", "manifest.json"]).has(basename(String(f)).toLowerCase()),
    false,
  );
  attachWatch(paths.stitchDesigns, null);
  attachWatch(join(paths.root, ".stitch"), (f) => !f || basename(String(f)).toLowerCase() === "metadata.json");

  const initial = computeStateBundle(true);
  lastDigest = createHash("sha1").update(initial.json).digest("hex");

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

  server = createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath !== "/api/health") {
      touchActivity();
    }
    if (reqPath === "/api/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({
        ok: true,
        pid: process.pid,
        port: activePort,
        url: activeUrl,
        root: paths.root,
        clients: clients.size,
        startedAt,
      }));
      return;
    }
    if (reqPath === "/api/shutdown" && req.method === "POST") {
      const provided = String(req.headers["x-studio-token"] || "");
      if (!provided || provided !== shutdownToken) {
        res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Forbidden" }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, stopping: true }));
      setImmediate(shutdown);
      return;
    }
    if (reqPath === "/" || reqPath === "/board.html") {
      try {
        const data = readTasks(paths);
        const extras = loadWorkspaceExtras(paths);
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(renderStudioHtml(paths, data, extras));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`Failed to render board: ${err.message}`);
      }
      return;
    }
    if (reqPath === "/api/state") {
      try {
        const { json } = computeStateBundle(false);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(json);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    if (reqPath === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
      });
      res.write(`event: connected\ndata: {"ok":true}\n\n`);
      clients.add(res);
      req.on("close", () => {
        clients.delete(res);
        touchActivity();
      });
      return;
    }
    if (reqPath.startsWith("/.stitch/designs/")) {
      let relAsset;
      try {
        relAsset = decodeURIComponent(reqPath.slice("/.stitch/designs/".length));
      } catch {
        res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Bad request");
        return;
      }
      const baseDesigns = resolve(paths.stitchDesigns);
      const targetAsset = resolve(baseDesigns, relAsset);
      const relAssetPath = relative(baseDesigns, targetAsset);
      const insideRoot = Boolean(relAssetPath) && !relAssetPath.startsWith("..") && !isAbsolute(relAssetPath);
      if (insideRoot && existsSync(targetAsset) && statSync(targetAsset).isFile()) {
        res.writeHead(200, { "Content-Type": mimeTypeForExt(extname(targetAsset).toLowerCase()), "Cache-Control": "no-store" });
        res.end(readFileSync(targetAsset));
        return;
      }
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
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

  const explicitPort = flags.port !== undefined;
  const startListening = (attemptPort, attemptsLeft) => {
    const onError = (err) => {
      if (!explicitPort && err && err.code === "EADDRINUSE" && attemptsLeft > 0) {
        startListening(attemptPort + 1, attemptsLeft - 1);
        return;
      }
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
          JSON.stringify({ pid: process.pid, port: activePort, url: activeUrl, root: paths.root, shutdownToken, startedAt }, null, 2) + "\n",
          "utf8",
        );
        if (process.platform !== "win32") {
          try { chmodSync(watchLockFile, 0o600); } catch {}
        }
      } catch {}
      printVisualCard("LIVE WATCH SERVER", activeUrl, [
        `Watching : ${paths.dirName}/ + .stitch/designs/`,
        `Updates  : Real-time SSE (/api/events) -> zero manual refresh`,
        `Stop     : node studio.mjs stop (or Ctrl+C)`,
      ]);
      if (flags.open) {
        openInDefaultBrowser(activeUrl);
      }
    });
  };
  startListening(port, 20);
}
