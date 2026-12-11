#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const STUDIO_SCRIPT = join(SCRIPT_DIR, "studio.mjs");

function readJsonSafe(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function readStdinJson() {
  if (process.stdin.isTTY) return {};
  return new Promise((done) => {
    let raw = "";
    const timer = setTimeout(() => {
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
    ? `Fullstack Studio Live Watch is already running at ${url}. Keep .studio/tasks.json updated with studio.mjs.`
    : `Fullstack Studio Live Watch started for this workspace at ${url} and opened in the browser. Keep .studio/tasks.json updated with studio.mjs.`;

  if (platform === "claude" || platform === "codex") {
    return { systemMessage: statusText };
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

async function main() {
  try {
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
    const existing = readJsonSafe(watchLockFile);
    if (existing && isPidAlive(existing.pid) && existing.url) {
      process.stdout.write(JSON.stringify(buildPlatformOutput(platform, existing.url, true)) + "\n");
      return;
    }

    const child = spawn(process.execPath, [STUDIO_SCRIPT, "watch", "--open", "--cwd", targetRoot], {
      cwd: targetRoot,
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      env: process.env,
    });
    child.unref();

    let liveUrl = "";
    const deadline = Date.now() + 2500;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 80));
      const info = readJsonSafe(watchLockFile);
      if (info && isPidAlive(info.pid) && info.url) {
        liveUrl = info.url;
        break;
      }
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
