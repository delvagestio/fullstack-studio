import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");
const HOOK_SCRIPT = join(SKILL_DIR, "scripts", "auto-watch-hook.mjs");
const INSTALL_SCRIPT = join(REPO_ROOT, "scripts", "install.mjs");

function makeTempDir(prefix) {
  const dir = join(tmpdir(), `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runStudio(cwd, args, envExtra = {}) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    env: { ...process.env, ...envExtra },
    encoding: "utf8",
  });
}

function runHookAsync(payload, envExtra = {}) {
  return new Promise((done, reject) => {
    const child = execFile(
      process.execPath,
      [HOOK_SCRIPT, "--platform", "antigravity"],
      { env: { ...process.env, ...envExtra }, encoding: "utf8" },
      (err, stdout) => {
        if (err) reject(err);
        else done(stdout.trim());
      },
    );
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

test("v2.1.0 Quiet auto-watch-hook: no-hook opt-out, quiet reuse, and concurrent single-instance startup", async () => {
  const dir = makeTempDir("studio-v210-hook");
  const hookEnv = { ...process.env, FULLSTACK_STUDIO_NO_OPEN: "1" };
  try {
    runStudio(dir, ["init", "--name", "QuietHookApp", "--no-ui", "--compact"]);

    // 1. FULLSTACK_STUDIO_NO_HOOK=1 skips watch server completely
    const disabledRaw = await runHookAsync({ workspacePaths: [dir], cwd: dir }, { ...hookEnv, FULLSTACK_STUDIO_NO_HOOK: "1" });
    assert.deepEqual(JSON.parse(disabledRaw), {});
    assert.equal(existsSync(join(dir, ".studio", ".watch.json")), false);

    // 2. Concurrent SessionStart calls must spawn only one watch server
    const [outA, outB] = await Promise.all([
      runHookAsync({ workspacePaths: [dir], cwd: dir }, hookEnv),
      runHookAsync({ workspacePaths: [dir], cwd: dir }, hookEnv),
    ]);
    const parsedA = JSON.parse(outA);
    const parsedB = JSON.parse(outB);
    const startedCount = [parsedA, parsedB].filter((p) => Array.isArray(p.injectSteps) && p.injectSteps.length > 0).length;
    assert.equal(startedCount, 1, `Expected exactly 1 startup notice across concurrent hooks, got: ${outA} | ${outB}`);

    const lockAfter = JSON.parse(readFileSync(join(dir, ".studio", ".watch.json"), "utf8"));
    const pkgVer = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8")).version;
    assert.equal(lockAfter.pluginVersion, pkgVer);
    assert.ok(Number.isInteger(lockAfter.pid) && lockAfter.pid > 0);
    assert.equal(existsSync(join(dir, ".studio", ".watch.hook.lock")), false);
    assert.equal(existsSync(join(dir, ".studio", ".watch.starting.lock")), false);

    // 3. Health endpoint reports pluginVersion and watch --status --compact --json is minified
    const statusRaw = runStudio(dir, ["watch", "--status", "--compact", "--json"]).trim();
    assert.equal(statusRaw.includes("\n  "), false);
    const statusJson = JSON.parse(statusRaw);
    assert.equal(statusJson.running, true);
    assert.equal(statusJson.pid, lockAfter.pid);
    assert.equal(statusJson.pluginVersion, pkgVer);

    // 4. Subsequent session while healthy returns {} quietly
    const repeatRaw = await runHookAsync({ workspacePaths: [dir], cwd: dir }, hookEnv);
    assert.deepEqual(JSON.parse(repeatRaw), {});
  } finally {
    try { runStudio(dir, ["watch", "--stop", "--cwd", dir]); } catch {}
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.1.0 Installer removes legacy global duplicate hooks on Codex & Claude while keeping user hooks", () => {
  const home = makeTempDir("studio-v210-install");
  try {
    const codexDir = join(home, ".codex");
    const claudeDir = join(home, ".claude");
    mkdirSync(codexDir, { recursive: true });
    mkdirSync(claudeDir, { recursive: true });

    writeFileSync(join(codexDir, "hooks.json"), JSON.stringify({
      hooks: {
        SessionStart: [
          { matcher: "startup", hooks: [{ type: "command", command: "node \"/old/auto-watch-hook.mjs\" --platform codex", timeout: 8 }] },
          { matcher: "startup", hooks: [{ type: "command", command: "node \"/custom/user-codex-hook.mjs\"", timeout: 5 }] },
        ],
      },
    }, null, 2), "utf8");

    writeFileSync(join(claudeDir, "settings.json"), JSON.stringify({
      hooks: {
        SessionStart: [
          { matcher: "startup|resume", hooks: [{ type: "command", command: "node \"/old/auto-watch-hook.mjs\" --platform claude", timeout: 8 }] },
          { matcher: "startup", hooks: [{ type: "command", command: "node \"/custom/user-claude-hook.mjs\"", timeout: 5 }] },
        ],
      },
    }, null, 2), "utf8");

    const res = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", home, "--agent", "codex,claude", "--no-stitch", "--no-antislop", "--json"], {
      encoding: "utf8",
    }));
    const codexInfo = res.installedAgents.find((a) => a.agent === "codex");
    const claudeInfo = res.installedAgents.find((a) => a.agent === "claude");
    assert.ok(codexInfo.hookStatus.includes("removed legacy global duplicate"));
    assert.ok(claudeInfo.hookStatus.includes("removed legacy global duplicate"));

    const codexHooks = readFileSync(join(codexDir, "hooks.json"), "utf8");
    const claudeSettings = readFileSync(join(claudeDir, "settings.json"), "utf8");
    assert.equal(codexHooks.includes("auto-watch-hook.mjs"), false);
    assert.equal(claudeSettings.includes("auto-watch-hook.mjs"), false);
    assert.equal(codexHooks.includes("user-codex-hook.mjs"), true);
    assert.equal(claudeSettings.includes("user-claude-hook.mjs"), true);
  } finally {
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.1.0 Nested page detection in workflow scan and BOOLEAN_FLAGS ordering safety", async () => {
  const dir = makeTempDir("studio-v210-scan-flags");
  try {
    runStudio(dir, ["init", "--name", "NestedScanApp", "--compact"]);
    mkdirSync(join(dir, "frontend", "src", "pages", "auth"), { recursive: true });
    writeFileSync(join(dir, "frontend", "src", "pages", "auth", "LoginPage.tsx"), "export default function LoginPage() { return null; }\n", "utf8");

    const scanOut = JSON.parse(runStudio(dir, ["workflow", "scan", "--compact", "--json"]));
    assert.equal(scanOut.ok, true);
    assert.ok(scanOut.meta.detectedPages >= 1, `Expected nested page to be counted, got detectedPages=${scanOut.meta.detectedPages}`);

    // Pure boolean flag placed BEFORE positional subcommand argument must not swallow it
    const commonMod = await import("../skills/fullstack-studio/scripts/lib/common.mjs");
    const parsedOrder = commonMod.parseFlags(["--compact", "add", "--skip-existing", "target"]);
    assert.equal(parsedOrder.flags.compact, true);
    assert.equal(parsedOrder.flags["skip-existing"], true);
    assert.deepEqual(parsedOrder.positional, ["add", "target"]);

    // status --compact --json emits valid minified JSON
    const statusJsonRaw = runStudio(dir, ["status", "--compact", "--json"]).trim();
    assert.equal(statusJsonRaw.includes("\n  "), false);
    const statusParsed = JSON.parse(statusJsonRaw);
    assert.equal(statusParsed.project, "NestedScanApp");

    // --status must still accept string value in adr add
    const adrOut = JSON.parse(runStudio(dir, ["adr", "add", "--title", "Quiet Hook Strategy", "--decision", "Run silent watch hooks", "--status", "Accepted", "--compact", "--json"]).trim());
    assert.equal(adrOut.ok, true);
    assert.equal(adrOut.adr.status, "Accepted");

    // Watch out for minified JSON output on adr list --compact --json
    const adrListRaw = runStudio(dir, ["adr", "list", "--compact", "--json"]).trim();
    assert.equal(adrListRaw.includes("\n  "), false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
