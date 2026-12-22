import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");
const HOOK_SCRIPT = join(SKILL_DIR, "scripts", "auto-watch-hook.mjs");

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

test("v2.0.7 Tightened token budgets, broken link fix, and template hygiene", () => {
  const rulesText = readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8");
  const cursorRule = readFileSync(join(REPO_ROOT, "cursor-rules", "fullstack-studio.mdc"), "utf8");
  const skillText = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
  const stage1C = readFileSync(join(SKILL_DIR, "references", "stage-1c-design.md"), "utf8");
  const stageBuild = readFileSync(join(SKILL_DIR, "references", "stage-build.md"), "utf8");
  const stageVerify = readFileSync(join(SKILL_DIR, "references", "stage-verify-release.md"), "utf8");
  const agentsTpl = readFileSync(join(SKILL_DIR, "resources", "agents-template.md"), "utf8");
  const readmeText = readFileSync(join(REPO_ROOT, "README.md"), "utf8");

  assert.ok(rulesText.length <= 1400, `rules/AGENTS.md too large (${rulesText.length} > 1400)`);
  assert.ok(cursorRule.length <= 1500, `cursor-rules/fullstack-studio.mdc too large (${cursorRule.length} > 1500)`);
  assert.ok(skillText.length <= 5800, `SKILL.md too large (${skillText.length} > 5800)`);
  assert.ok(stage1C.length <= 6800, `stage-1c-design.md too large (${stage1C.length} > 6800)`);
  assert.ok(stageBuild.length <= 6000, `stage-build.md too large (${stageBuild.length} > 6000)`);
  assert.ok(stageVerify.length <= 5500, `stage-verify-release.md too large (${stageVerify.length} > 5500)`);
  assert.ok(readmeText.length <= 16000, `README.md too large (${readmeText.length} > 16000)`);

  assert.ok(stageBuild.includes("#bounded-failed-task-recovery--ai-self-learning"));
  assert.ok(stageVerify.includes("## Bounded Failed-Task Recovery & AI Self-Learning"));
  assert.equal(agentsTpl.includes("feature-map.md"), false, "agents-template.md must not reference deleted feature-map.md");
});

test("v2.0.7 auto-watch-hook avoids duplicate verbose messages on Claude/Codex", () => {
  const dir = makeTempDir("studio-v207-hook");
  const hookEnv = { ...process.env, FULLSTACK_STUDIO_NO_OPEN: "1" };
  try {
    runStudio(dir, ["init", "--name", "HookApp", "--no-ui", "--compact"]);

    // First call starts the watch server with concise banner != additionalContext
    const firstOut = JSON.parse(
      execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "claude"], {
        input: JSON.stringify({ cwd: dir, hook_event_name: "SessionStart", session_id: "s1" }),
        env: hookEnv,
        encoding: "utf8",
      }),
    );
    assert.ok(firstOut.systemMessage.includes("started"));
    assert.ok(firstOut.hookSpecificOutput.additionalContext.includes("started"));
    assert.notEqual(
      firstOut.systemMessage,
      firstOut.hookSpecificOutput.additionalContext,
      "systemMessage and additionalContext must not duplicate identical text",
    );
    assert.ok(
      firstOut.systemMessage.length < firstOut.hookSpecificOutput.additionalContext.length,
      "systemMessage banner must be shorter than additionalContext",
    );

    // Second call while already running is quiet by default
    const quietOut = JSON.parse(
      execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "claude"], {
        input: JSON.stringify({ cwd: dir, hook_event_name: "SessionStart", session_id: "s2" }),
        env: hookEnv,
        encoding: "utf8",
      }),
    );
    assert.deepEqual(quietOut, {});

    // Verbose opt-in emits concise already running banner != additionalContext
    const claudeOut = JSON.parse(
      execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "claude"], {
        input: JSON.stringify({ cwd: dir, hook_event_name: "SessionStart", session_id: "s3" }),
        env: { ...hookEnv, FULLSTACK_STUDIO_HOOK_VERBOSE: "1" },
        encoding: "utf8",
      }),
    );
    assert.ok(claudeOut.systemMessage.includes("already running"));
    assert.ok(claudeOut.hookSpecificOutput.additionalContext.includes("already running"));
    assert.notEqual(
      claudeOut.systemMessage,
      claudeOut.hookSpecificOutput.additionalContext,
      "systemMessage and additionalContext must not duplicate identical text",
    );
    assert.ok(
      claudeOut.systemMessage.length < claudeOut.hookSpecificOutput.additionalContext.length,
      "systemMessage banner must be shorter than additionalContext",
    );
  } finally {
    try { runStudio(dir, ["watch", "--stop", "--cwd", dir]); } catch {}
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.7 --compact --json minifies output and context omits duplicate markdown", () => {
  const dir = makeTempDir("studio-v207-json");
  try {
    runStudio(dir, ["init", "--name", "MiniJsonApp", "--compact"]);
    runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1", "--stories", "Health Check", "--compact"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/proto", "--title", "Wireframe screen", "--story", "Health Check", "--layer", "prototype", "--files", "src/Proto.tsx", "--compact"]);

    for (const args of [
      ["status", "--compact", "--json"],
      ["gate", "--stage", "2a", "--compact", "--json"],
      ["audit", "--consistency", "--compact", "--json"],
      ["check", "--stage", "1", "--compact", "--json"],
    ]) {
      const out = runStudio(dir, args).trim();
      assert.equal(out.includes("\n  "), false, `${args.join(" ")} must emit minified JSON when --compact is set`);
      const parsed = JSON.parse(out);
      assert.equal(typeof parsed, "object");
    }

    const compactCtxOut = runStudio(dir, ["context", "core/proto", "--compact", "--json"]).trim();
    assert.equal(compactCtxOut.includes("\n  "), false);
    const compactCtx = JSON.parse(compactCtxOut);
    assert.equal(compactCtx.ok, true);
    assert.equal("markdown" in compactCtx, false, "context --compact --json must omit duplicate markdown body");
    assert.ok(compactCtx.chars > 0);

    // Non-compact context --json keeps markdown for backward compatibility
    const fullCtx = JSON.parse(runStudio(dir, ["context", "core/proto", "--json"]));
    assert.ok(typeof fullCtx.markdown === "string" && fullCtx.markdown.length > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.7 Context pack omits skipped ERD section and compact next/roadmap/workers omit verbose headers", () => {
  const dir = makeTempDir("studio-v207-compact-cmds");
  try {
    runStudio(dir, ["init", "--name", "LeanCmdsApp", "--compact"]);
    runStudio(dir, ["epic", "add", "--id", "ui", "--name", "UI Flow", "--milestone", "1", "--stories", "Draft", "--compact"]);
    runStudio(dir, ["subtask", "add", "--ref", "ui/draft", "--title", "Draft flow", "--story", "Draft", "--layer", "prototype", "--files", "src/draft.tsx", "--ac", "Renders cleanly", "--compact"]);

    const ctx = JSON.parse(runStudio(dir, ["context", "ui/draft", "--json"]));
    assert.equal(ctx.markdown.includes("Related Data Model"), false, "Prototype context pack must omit ERD heading");
    assert.equal(ctx.markdown.includes("_Skipped for prototype layer"), false);
    assert.ok(ctx.markdown.includes("## 3. Accepted Architecture Decisions (ADR)"), "Section numbering must remain contiguous");

    const nextOut = runStudio(dir, ["next", "--compact"]);
    assert.equal(nextOut.includes("+---"), false);
    assert.equal(nextOut.includes("Acceptance Criteria:\n"), false);
    assert.ok(nextOut.includes("AC: Renders cleanly"));

    const roadmapOut = runStudio(dir, ["roadmap", "--compact"]);
    assert.equal(roadmapOut.includes("+---"), false);
    assert.ok(roadmapOut.includes("[P1] UI Flow"));

    const workersOut = runStudio(dir, ["workers", "--roles", "--compact"]);
    assert.equal(workersOut.includes("+---"), false);
    assert.ok(workersOut.includes("[ROLES]"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
