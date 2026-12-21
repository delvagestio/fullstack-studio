import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");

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

test("v2.0.9 Consolidated plugin docs, deleted duplicates, and valid internal links", () => {
  const deleted = [
    "references/stage-1-planning.md",
    "references/cli-reference.md",
    "references/stage-2-frontend.md",
    "references/stage-3-backend.md",
    "references/stage-4-integration.md",
    "references/stage-5-testing.md",
    "references/stage-6-deploy.md",
    "resources/techstack-presets.md",
    "resources/design-consultation-guide.md",
    "resources/hooks-template.json",
    "resources/feature-map-template.md",
    "resources/prompt-guide-template.md",
  ];
  for (const rel of deleted) {
    assert.equal(existsSync(join(SKILL_DIR, rel)), false, `Redundant file must stay deleted: ${rel}`);
  }

  for (const rel of [
    "references/stage-1a-discovery.md",
    "references/stage-1b-architecture.md",
    "references/stage-1c-design.md",
    "references/stage-1d-backlog.md",
    "references/stage-build.md",
    "references/stage-verify-release.md",
    "references/enterprise-governance.md",
  ]) {
    assert.ok(existsSync(join(SKILL_DIR, rel)), `Missing consolidated reference: ${rel}`);
  }

  const readme = readFileSync(join(REPO_ROOT, "README.md"), "utf8");
  assert.ok(readme.length <= 16000, `README.md should stay concise (${readme.length} chars)`);
  assert.ok(readme.includes("01-requirements.md") && readme.includes("02-architecture-api.md") && readme.includes("03-ops-release.md"));
});

test("v2.0.9 Zero auto-generated .studio/*.md mirrors, opt-in board --export-md, and metadata-only prd-versions.json", () => {
  const dir = makeTempDir("studio-v209-mirrors");
  try {
    runStudio(dir, ["init", "--name", "SingleSourceApp", "--profile", "enterprise", "--no-ui", "--compact"]);
    runStudio(dir, ["adr", "add", "--title", "Use Postgres", "--decision", "PostgreSQL 16", "--compact"]);
    runStudio(dir, ["handoff", "add", "--summary", "Phase 1 ready", "--next", "Start Phase 2", "--compact"]);
    runStudio(dir, ["review", "add", "--req", "FR-01", "--status", "satisfied", "--notes", "Verified FR-01 behavior end-to-end", "--reviewer", "Reviewer", "--compact"]);
    runStudio(dir, ["board", "--compact"]);

    const studioDir = join(dir, ".studio");
    const mirrors = ["BOARD.md", "ROADMAP.md", "ERD.md", "LESSONS.md", "ADR.md", "SCOPE.md", "GOVERNANCE.md", "HANDOFF.md", "REVIEWS.md"];
    for (const m of mirrors) {
      assert.equal(existsSync(join(studioDir, m)), false, `Mirror file must NOT be auto-generated: ${m}`);
    }

    // Legacy markdown body inside prd-versions.json is stripped automatically on next dirty write
    const prdVerPath = join(studioDir, "prd-versions.json");
    const prdVer = JSON.parse(readFileSync(prdVerPath, "utf8"));
    assert.equal(prdVer.versions[0].markdown, undefined, "prd-versions.json must not store full markdown");
    assert.ok(prdVer.versions[0].hash && prdVer.versions[0].chars > 0);
    prdVer.versions[0].markdown = "# Legacy bloat body";
    writeFileSync(prdVerPath, JSON.stringify(prdVer, null, 2) + "\n", "utf8");
    runStudio(dir, ["board", "--compact"]);
    const stripped = JSON.parse(readFileSync(prdVerPath, "utf8"));
    assert.equal(stripped.versions[0].markdown, undefined, "Legacy markdown body must be stripped automatically");

    // Opt-in export writes all active static Markdown mirrors
    runStudio(dir, ["board", "--export-md", "--compact"]);
    for (const m of mirrors) {
      assert.ok(existsSync(join(studioDir, m)), `Opt-in board --export-md must generate ${m}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.9 3-document Enterprise Specs and legacy 8-file backward compatibility", () => {
  const newDir = makeTempDir("studio-v209-specs3");
  const legacyDir = makeTempDir("studio-v209-legacy8");
  try {
    runStudio(newDir, ["init", "--name", "ThreeDocApp", "--profile", "enterprise", "--no-ui", "--compact"]);
    assert.ok(existsSync(join(newDir, "docs", "specs", "01-requirements.md")));
    assert.ok(existsSync(join(newDir, "docs", "specs", "02-architecture-api.md")));
    assert.ok(existsSync(join(newDir, "docs", "specs", "03-ops-release.md")));
    assert.equal(existsSync(join(newDir, "docs", "specs", "00-index.md")), false);

    // Legacy 8-file workspace stays readable, auditable, and syncable with checklist --sync-from-specs
    runStudio(legacyDir, ["init", "--name", "LegacyEightApp", "--no-ui", "--compact"]);
    runStudio(legacyDir, ["checklist", "--init", "--compact"]);
    const lSpecs = join(legacyDir, "docs", "specs");
    mkdirSync(lSpecs, { recursive: true });
    writeFileSync(join(lSpecs, "01-brd.md"), "# Business Requirements Document\nMeasurable ROI objectives (BR-01), sponsor ownership, and budget constraints recorded.\n", "utf8");
    writeFileSync(join(lSpecs, "02-srs.md"), "# Software Requirements Specification\nTraceable functional rules (FR-01), RBAC policies, and latency SLA targets verified.\n", "utf8");
    writeFileSync(join(lSpecs, "03-sad.md"), "# SAD\nData classified as public/internal/confidential/restricted. STRIDE threat model, MFA with RBAC, least-privilege service accounts, secret manager rotation, and 3-2-1-1-0 backups.\n", "utf8");
    writeFileSync(join(lSpecs, "04-api-spec.md"), "# API Contract Specification\nREST OpenAPI JSON contract with authentication rules, rate limits, and uniform error envelope.\n", "utf8");
    writeFileSync(join(lSpecs, "05-test-plan.md"), "# Test Plan & Matrix\nUnit, integration, and browser E2E regression test pyramid with verification evidence rules.\n", "utf8");
    writeFileSync(join(lSpecs, "06-deployment-plan.md"), "# Deployment & Release Plan\nCI/CD container rollout, automated secret scanning, migration order, and rollback procedures.\n", "utf8");
    writeFileSync(join(lSpecs, "07-operations-runbook.md"), "# Operations Runbook\nHealth checks, telemetry alerts, escalation owners, and common incident triage playbooks.\n", "utf8");
    writeFileSync(join(lSpecs, "08-drp.md"), "# DRP\nRecovery targets RTO <= 1 hour and RPO <= 15 minutes with verified restore drill.\n", "utf8");

    const audit = JSON.parse(runStudio(legacyDir, ["specs", "--check", "--strict", "--json"]));
    assert.equal(audit.legacyLayout, true);
    assert.equal(audit.ready, true);
    assert.equal(audit.completedDocs, 8);

    const synced = JSON.parse(runStudio(legacyDir, ["checklist", "--sync-from-specs", "--json"]));
    assert.deepEqual(synced.syncReport.syncedIds, ["SD-01", "SD-02", "SD-03", "SD-04", "SD-05", "SD-06", "SD-07"]);
  } finally {
    rmSync(newDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(legacyDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.9 Lean vibepack manages only root AI contract (AGENTS.md / GEMINI.md)", () => {
  const dirA = makeTempDir("studio-v209-vibe-agents");
  const dirG = makeTempDir("studio-v209-vibe-gemini");
  try {
    runStudio(dirA, ["init", "--name", "AgentsApp", "--no-ui", "--compact"]);
    runStudio(dirA, ["vibepack", "--init", "--compact"]);
    assert.ok(existsSync(join(dirA, "AGENTS.md")));
    assert.equal(existsSync(join(dirA, "docs", "feature-map.md")), false);
    assert.equal(existsSync(join(dirA, "docs", "prompt-guide.md")), false);

    runStudio(dirG, ["init", "--name", "GeminiApp", "--no-ui", "--compact"]);
    writeFileSync(join(dirG, "GEMINI.md"), "# GEMINI.md\nCustom locked contract rules for Gemini harness.\n", "utf8");
    runStudio(dirG, ["vibepack", "--init", "--compact"]);
    assert.equal(existsSync(join(dirG, "AGENTS.md")), false);
    const vp = JSON.parse(runStudio(dirG, ["vibepack", "--check", "--strict", "--json"]));
    assert.equal(vp.ready, true);
    assert.equal(vp.contractFile, "GEMINI.md");
  } finally {
    rmSync(dirA, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(dirG, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
