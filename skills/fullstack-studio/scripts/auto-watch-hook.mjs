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

function buildInjectOutput(url, resumed) {
  const statusText = resumed
    ? `Fullstack Studio Live Watch is already running at ${url}. Keep .studio/tasks.json updated with studio.mjs.`
    : `Fullstack Studio Live Watch started for this workspace at ${url} and opened in the browser. Keep .studio/tasks.json updated with studio.mjs.`;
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
    const input = await readStdinJson();
    const candidates = [];
    if (Array.isArray(input.workspacePaths)) {
      for (const p of input.workspacePaths) {
        if (typeof p === "string" && p.trim()) candidates.push(resolve(p));
      }
    }
    if (typeof input.cwd === "string" && input.cwd.trim()) {
      candidates.push(resolve(input.cwd));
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
      process.stdout.write(JSON.stringify(buildInjectOutput(existing.url, true)) + "\n");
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
      process.stdout.write(JSON.stringify(buildInjectOutput(liveUrl, false)) + "\n");
    } else {
      process.stdout.write("{}\n");
    }
  } catch {
    process.stdout.write("{}\n");
  }
}

main();
