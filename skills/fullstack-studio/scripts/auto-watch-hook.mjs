#!/usr/bin/env node
import { spawn } from "node:child_process";
import { closeSync, existsSync, openSync, statSync, unlinkSync, writeSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isPidAlive, readJsonObjectSafe, sameResolvedPath, verifyWatchHealth } from "./lib/common.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const STUDIO_SCRIPT = join(SCRIPT_DIR, "studio.mjs");

async function readStdinJson() {
  if (process.stdin.isTTY) return {};
  return new Promise((done) => {
    let raw = "";
    const timer = setTimeout(() => {
      try { process.stdin.pause(); } catch {}
      try { process.stdin.removeAllListeners(); } catch {}
      if (typeof process.stdin.unref === "function") {
        try { process.stdin.unref(); } catch {}
      }
      try { done(raw.trim() ? JSON.parse(raw) : {}); } catch { done({}); }
    }, 400);
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => { raw += chunk; });
    process.stdin.on("end", () => {
      clearTimeout(timer);
      try { done(raw.trim() ? JSON.parse(raw) : {}); } catch { done({}); }
    });
    process.stdin.on("error", () => {
      clearTimeout(timer);
      done({});
    });
  });
}

function parsePlatformArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--platform=")) {
      return a.slice("--platform=".length).trim().toLowerCase();
    }
    if (a === "--platform" && argv[i + 1]) {
      return String(argv[i + 1]).trim().toLowerCase();
    }
  }
  return "";
}

function detectPlatform(explicitPlatform, input) {
  if (explicitPlatform === "antigravity" || explicitPlatform === "claude" || explicitPlatform === "codex" || explicitPlatform === "cursor") {
    return explicitPlatform;
  }
  if (Array.isArray(input.workspace_roots) || input.hook_event_name === "sessionStart") {
    return "cursor";
  }
  if (input.hook_event_name === "SessionStart" || typeof input.session_id === "string") {
    return "claude";
  }
  return "antigravity";
}

function buildPlatformOutput(platform, url, resumed) {
  const statusText = resumed
    ? `Watch already running at ${url}. Sync .studio/tasks.json via studio.mjs --compact.`
    : `Watch started at ${url}. Sync .studio/tasks.json via studio.mjs --compact.`;
  const bannerText = resumed
    ? `Fullstack Studio Watch already running: ${url}`
    : `Fullstack Studio Watch started: ${url}`;

  if (platform === "claude" || platform === "codex") {
    return {
      systemMessage: bannerText,
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: statusText,
      },
    };
  }
  if (platform === "cursor") {
    return { additional_context: statusText };
  }
  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: statusText,
          metadata: {
            user_markdown: `**Fullstack Studio Live Watch active:** [${url}](${url})`,
          },
        },
      },
    ],
  };
}

async function pollForHealthyWatch(watchLockFile, targetRoot, timeoutMs = 3500) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 80));
    const info = readJsonObjectSafe(watchLockFile);
    if (info && isPidAlive(info.pid) && info.url && (!info.root || sameResolvedPath(info.root, targetRoot))) {
      const { alive } = await verifyWatchHealth(info, targetRoot, 300);
      if (alive) return info.url;
    }
  }
  return "";
}

function tryAcquireStartLock(lockPath, staleMs = 8000) {
  try {
    const fd = openSync(lockPath, "wx");
    try {
      writeSync(fd, JSON.stringify({ pid: process.pid, at: Date.now() }) + "\n");
    } finally {
      closeSync(fd);
    }
    return true;
  } catch (err) {
    if (err?.code !== "EEXIST") return false;
    try {
      const meta = readJsonObjectSafe(lockPath);
      const mtimeMs = statSync(lockPath).mtimeMs;
      const ownerDead = Boolean(meta?.pid && !isPidAlive(Number(meta.pid)));
      const expired = Date.now() - mtimeMs > staleMs;
      if (ownerDead || expired) {
        unlinkSync(lockPath);
        const fd = openSync(lockPath, "wx");
        try {
          writeSync(fd, JSON.stringify({ pid: process.pid, at: Date.now() }) + "\n");
        } finally {
          closeSync(fd);
        }
        return true;
      }
    } catch {}
    return false;
  }
}

async function main() {
  try {
    if (process.env.FULLSTACK_STUDIO_NO_HOOK === "1") {
      process.stdout.write("{}\n");
      return;
    }
    const explicitPlatform = parsePlatformArg(process.argv.slice(2));
    const input = await readStdinJson();
    const platform = detectPlatform(explicitPlatform, input);
    const candidates = [];
    if (Array.isArray(input.workspacePaths)) {
      for (const p of input.workspacePaths) {
        if (typeof p === "string" && p.trim()) candidates.push(resolve(p));
      }
    }
    if (Array.isArray(input.workspace_roots)) {
      for (const p of input.workspace_roots) {
        if (typeof p === "string" && p.trim()) candidates.push(resolve(p));
      }
    }
    if (typeof input.cwd === "string" && input.cwd.trim()) {
      candidates.push(resolve(input.cwd));
    }
    if (typeof input.project_dir === "string" && input.project_dir.trim()) {
      candidates.push(resolve(input.project_dir));
    }
    for (const envVar of ["CLAUDE_PROJECT_DIR", "CURSOR_PROJECT_DIR", "CODEX_PROJECT_DIR", "ANTIGRAVITY_WORKSPACE_DIR"]) {
      const envVal = process.env[envVar];
      if (typeof envVal === "string" && envVal.trim()) {
        candidates.push(resolve(envVal));
      }
    }
    candidates.push(resolve(process.cwd()));

    const uniqueRoots = [...new Set(candidates)];
    let targetRoot = null;
    let activeDir = null;
    for (const root of uniqueRoots) {
      const studioDir = join(root, ".studio");
      const kanbanDir = join(root, ".kanban");
      if (existsSync(join(studioDir, "tasks.json"))) {
        targetRoot = root;
        activeDir = studioDir;
        break;
      }
      if (existsSync(join(kanbanDir, "tasks.json"))) {
        targetRoot = root;
        activeDir = kanbanDir;
        break;
      }
    }

    if (!targetRoot || !activeDir) {
      process.stdout.write("{}\n");
      return;
    }

    const watchLockFile = join(activeDir, ".watch.json");
    const startLockFile = join(activeDir, ".watch.hook.lock");
    const verbose = process.env.FULLSTACK_STUDIO_HOOK_VERBOSE === "1";
    const existing = readJsonObjectSafe(watchLockFile);
    if (existing) {
      let check = await verifyWatchHealth(existing, targetRoot, 1200);
      if (!check.alive && check.reason === "timeout" && isPidAlive(existing.pid)) {
        check = await verifyWatchHealth(existing, targetRoot, 1200);
      }
      if (check.alive || (check.reason === "timeout" && isPidAlive(existing.pid))) {
        if (verbose && check.alive) {
          process.stdout.write(JSON.stringify(buildPlatformOutput(platform, existing.url, true)) + "\n");
        } else {
          process.stdout.write("{}\n");
        }
        return;
      }
    }

    const acquired = tryAcquireStartLock(startLockFile, 8000);
    if (!acquired) {
      const reusedUrl = await pollForHealthyWatch(watchLockFile, targetRoot, 3500);
      if (verbose && reusedUrl) {
        process.stdout.write(JSON.stringify(buildPlatformOutput(platform, reusedUrl, true)) + "\n");
      } else {
        process.stdout.write("{}\n");
      }
      return;
    }

    let liveUrl = "";
    try {
      const watchArgs = [STUDIO_SCRIPT, "watch"];
      if (process.env.FULLSTACK_STUDIO_HOOK_OPEN === "1") watchArgs.push("--open");
      watchArgs.push("--cwd", targetRoot);
      const child = spawn(process.execPath, watchArgs, {
        cwd: targetRoot,
        detached: true,
        stdio: "ignore",
        windowsHide: true,
        env: process.env,
      });
      child.unref();
      liveUrl = await pollForHealthyWatch(watchLockFile, targetRoot, 3500);
    } finally {
      try {
        if (existsSync(startLockFile)) unlinkSync(startLockFile);
      } catch {}
    }

    if (liveUrl) {
      process.stdout.write(JSON.stringify(buildPlatformOutput(platform, liveUrl, false)) + "\n");
    } else {
      process.stdout.write("{}\n");
    }
  } catch {
    process.stdout.write("{}\n");
  }
}

main();
