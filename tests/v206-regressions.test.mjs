import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { inspectDependencies } from "../skills/fullstack-studio/scripts/lib/doctor-setup.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");
const INSTALL_SCRIPT = join(REPO_ROOT, "scripts", "install.mjs");

function makeTempDir(prefix) {
  const dir = join(tmpdir(), `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runStudio(cwd, args) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("v2.0.6 Duplicate skill detection and installer --dedupe-skills cleanup", () => {
  const home = makeTempDir("studio-v206-dedupe");
  try {
    const pluginSkill = join(home, ".gemini", "config", "plugins", "fullstack-studio", "skills", "fullstack-studio");
    const standaloneAgents = join(home, ".agents", "skills", "fullstack-studio");
    mkdirSync(pluginSkill, { recursive: true });
    mkdirSync(standaloneAgents, { recursive: true });
    writeFileSync(join(pluginSkill, "SKILL.md"), "---\nname: fullstack-studio\n---\n", "utf8");
    writeFileSync(join(standaloneAgents, "SKILL.md"), "---\nname: fullstack-studio\n---\n", "utf8");

    const before = inspectDependencies({ home, cwd: home, mcpFiles: [], skillRoots: [] });
    assert.equal(before.duplicateSkills.detected, true);
    assert.equal(before.duplicateSkills.redundantStandalonePaths.length, 1);
    assert.ok(before.recommendations.some((r) => r.id === "duplicate-skills"));

    // Dry-run previews removal without deleting the folder
    const dryRes = JSON.parse(
      execFileSync(
        process.execPath,
        [INSTALL_SCRIPT, "--dry-run", "--dedupe-skills", "--agent", "antigravity", "--home", home, "--no-antislop", "--no-stitch", "--json"],
        { cwd: REPO_ROOT, encoding: "utf8" },
      ),
    );
    assert.equal(dryRes.dedupedSkills.length, 1);
    assert.equal(dryRes.dedupedSkills[0].status, "dry_run_remove");
    assert.equal(existsSync(standaloneAgents), true, "dry-run must not delete standalone skill");

    // Real run removes redundant standalone copy and keeps plugin copy
    const realRes = JSON.parse(
      execFileSync(
        process.execPath,
        [INSTALL_SCRIPT, "--dedupe-skills", "--agent", "antigravity", "--home", home, "--no-antislop", "--no-stitch", "--json"],
        { cwd: REPO_ROOT, encoding: "utf8" },
      ),
    );
    assert.equal(realRes.dedupedSkills.length, 1);
    assert.equal(realRes.dedupedSkills[0].status, "removed");
    assert.equal(existsSync(standaloneAgents), false, "--dedupe-skills must remove redundant standalone copy");
    assert.equal(existsSync(join(pluginSkill, "SKILL.md")), true, "plugin copy must remain intact");

    const after = inspectDependencies({ home, cwd: home, mcpFiles: [], skillRoots: [] });
    assert.equal(after.duplicateSkills.detected, false);
    assert.equal(after.recommendations.some((r) => r.id === "duplicate-skills"), false);
  } finally {
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.6 Single-source Enterprise Specs and lean Vibe Pack templates", () => {
  const dir = makeTempDir("studio-v206-specs");
  try {
    runStudio(dir, ["init", "--name", "LeanSpecApp", "--profile", "enterprise", "--no-ui", "--compact"]);

    const indexMd = readFileSync(join(dir, "docs", "specs", "00-index.md"), "utf8");
    const brdMd = readFileSync(join(dir, "docs", "specs", "01-brd.md"), "utf8");
    const srsMd = readFileSync(join(dir, "docs", "specs", "02-srs.md"), "utf8");
    const sadMd = readFileSync(join(dir, "docs", "specs", "03-sad.md"), "utf8");

    assert.ok(indexMd.includes("Single-Source Ownership Matrix"));
    assert.ok(brdMd.includes(".studio/PRD.md"));
    assert.ok(srsMd.includes(".studio/PRD.md"));
    assert.ok(sadMd.includes("checklist --sync-from-specs"));

    runStudio(dir, ["vibepack", "--init", "--compact"]);
    const fmMd = readFileSync(join(dir, "docs", "feature-map.md"), "utf8");
    const pgMd = readFileSync(join(dir, "docs", "prompt-guide.md"), "utf8");
    assert.equal(fmMd.includes("### A. Feature Modules"), false);
    assert.equal(fmMd.includes("### B. Data Entities"), false);
    assert.ok(fmMd.includes("## 1. Main Application Flow (Mermaid)"));
    assert.ok(fmMd.includes("## 2. External Integrations & Secrets"));
    assert.ok(pgMd.includes("Stage 1 planning and DESIGN.md are approved"));
    assert.equal(/write DESIGN\.md first/i.test(pgMd), false);

    // Unfilled lean templates must still fail strict check
    let failed = false;
    try {
      runStudio(dir, ["vibepack", "--check", "--strict", "--compact"]);
    } catch {
      failed = true;
    }
    assert.equal(failed, true, "Unfilled lean Vibe Pack templates must fail vibepack --check --strict");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.6 checklist --sync-from-specs populates SD-01..SD-07 without auto-approving RQ-*", () => {
  const dir = makeTempDir("studio-v206-sync");
  try {
    runStudio(dir, ["init", "--name", "SyncGovApp", "--profile", "enterprise", "--no-ui", "--compact"]);

    // Placeholder specs must skip all SD-* items
    const skipRes = JSON.parse(runStudio(dir, ["checklist", "--sync-from-specs", "--json"]));
    assert.equal(skipRes.syncReport.syncedIds.length, 0);
    assert.equal(skipRes.summary.securityDesign.passed, 0);
    assert.equal(skipRes.summary.requirementsQuality.passed, 0);

    // Fill 03-sad.md and 08-drp.md with all required anchors and zero placeholders
    writeFileSync(
      join(dir, "docs", "specs", "03-sad.md"),
      [
        "# Software Architecture Document (SAD) — SyncGovApp",
        "## Data Classification",
        "All stored records are classified as public, internal, confidential, or restricted.",
        "## STRIDE Threat Model",
        "Threat mitigation covers spoofing, tampering, and disclosure across API trust zones.",
        "## Auth & Sessions",
        "Enforces MFA on admin logins with RBAC and secure HttpOnly sessions.",
        "## Accounts & Secrets",
        "Dedicated non-human service accounts use least privilege; secret manager handles rotation and scanning.",
        "## Backup 3-2-1-1-0 Architecture",
        "3-2-1-1-0 immutable offsite backup storage isolates snapshots from production credentials.",
      ].join("\n") + "\n",
      "utf8",
    );
    writeFileSync(
      join(dir, "docs", "specs", "08-drp.md"),
      [
        "# Disaster Recovery Plan (DRP) — SyncGovApp",
        "## Recovery Objectives",
        "Target RTO <= 1 hour and RPO <= 15 minutes with quarterly zero-error restore drills verified live.",
      ].join("\n") + "\n",
      "utf8",
    );

    const synced = JSON.parse(runStudio(dir, ["checklist", "--sync-from-specs", "--json"]));
    assert.deepEqual(synced.syncReport.syncedIds, ["SD-01", "SD-02", "SD-03", "SD-04", "SD-05", "SD-06", "SD-07"]);
    assert.equal(synced.summary.securityDesign.ready, true);
    assert.equal(synced.summary.requirementsQuality.passed, 0, "RQ-01..RQ-06 must NEVER be auto-approved from specs");

    const govMd = readFileSync(join(dir, ".studio", "GOVERNANCE.md"), "utf8");
    assert.ok(govMd.includes("Stage 1B/2A Blueprint"));
    assert.ok(govMd.includes("Stage 5/6 Staging & Release Readiness"));
    assert.ok(govMd.includes("Stage 6B Live Production"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.6 Unified check CLI, grouped --help, compatibility aliases, and knowledge store boundaries", () => {
  const dir = makeTempDir("studio-v206-cli");
  try {
    runStudio(dir, ["init", "--name", "UnifiedCliApp", "--no-ui", "--compact"]);

    // Legacy aliases remain functional
    runStudio(dir, ["feature", "add", "--id", "core", "--name", "Core", "--milestone", "1", "--compact"]);
    runStudio(dir, ["task", "add", "--ref", "core/api", "--title", "Build API", "--layer", "backend", "--files", "src/api.ts", "--compact"]);
    const traceRes = JSON.parse(runStudio(dir, ["trace", "--json"]));
    assert.ok(traceRes.traceability);

    // Unified check delegates --readiness and --stage 3 / 6
    const readinessRes = JSON.parse(runStudio(dir, ["check", "--readiness", "--json"]));
    assert.equal(readinessRes.totalEvaluated, 1);

    const gate3Res = JSON.parse(runStudio(dir, ["check", "--stage", "3", "--json"]));
    assert.equal(gate3Res.targetGate.id, "3");

    const gate6Res = JSON.parse(runStudio(dir, ["check", "--stage", "6", "--json"]));
    assert.equal(gate6Res.targetGate.id, "6");

    // Help surface is grouped into 4 canonical sections + compatibility aliases line
    const helpText = runStudio(dir, ["--help"]);
    assert.ok(helpText.includes("Setup & Planning:"));
    assert.ok(helpText.includes("Backlog & Execution:"));
    assert.ok(helpText.includes("Verification & Governance:"));
    assert.ok(helpText.includes("Dashboard & Utilities:"));
    assert.ok(helpText.includes("Compatibility aliases: feature (epic), task (subtask), trace (audit --traceability), stop (watch --stop)"));

    // Handoff markdown includes ownership boundary note
    runStudio(dir, ["handoff", "add", "--summary", "Completed core setup", "--next", "Implement endpoints", "--compact"]);
    const handoffMd = readFileSync(join(dir, ".studio", "HANDOFF.md"), "utf8");
    assert.ok(handoffMd.includes("Cross-session baton pass only"));

    // Knowledge store ownership table & token budgets preserved
    const cliRef = readFileSync(join(SKILL_DIR, "references", "cli-reference.md"), "utf8");
    assert.ok(cliRef.includes("## Studio Knowledge Stores (Single-Source Boundaries)"));
    assert.ok(readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8").length <= 1400);
    assert.ok(readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8").length <= 9500);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
