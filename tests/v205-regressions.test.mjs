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

function runStudio(cwd, args, envExtra = {}) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    env: { ...process.env, ...envExtra },
    encoding: "utf8",
  });
}

function runStudioExpectFail(cwd, args, envExtra = {}) {
  try {
    runStudio(cwd, args, envExtra);
  } catch (err) {
    return String(err.stderr || err.stdout || err.message || "");
  }
  throw new Error(`Expected studio.mjs ${args.join(" ")} to fail, but it succeeded.`);
}

function makeCompletePrd(appName = "TokenLite App") {
  return [
    `# PRD — ${appName}`,
    "## 1. Executive Summary & Business Goals",
    "- **Background & Business Opportunity:** Teams need a fast invoicing tracker without spreadsheet drift.",
    "- **Problem Statement:** Manual reconciliation takes 4 hours weekly and causes missed invoice reminders.",
    "- **Proposed Solution:** Focused web app with automated invoice status and email reminders.",
    "- **Target Impact & Measurable KPIs:** Cut reconciliation time by 70% within 60 days; 98% on-time reminders.",
    "- **Glossary (Key Terms):** SLA = Service Level Agreement; RPO = Recovery Point Objective.",
    "## 2. Target Users, Personas & Roles",
    "- **Finance Admin:** Creates invoices, exports reports, manages workspace settings.",
    "- **Billing Clerk:** Updates invoice payment status and sends client reminders.",
    "## 3. Scope, Business Rules & Non-Goals",
    "- **In Scope (MVP):** Invoice CRUD, status filters, CSV export, and reminder schedule.",
    "- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-currency payroll and tax filing integrations are out of scope for MVP.",
    "- **Assumptions, Constraints & Dependencies:** Single-tenant SMTP provider is configured by the workspace admin.",
    "- **Open Questions:**",
    "  - [x] `[OQ-1]` Confirm invoice currency format (Owner: Finance) — locked to IDR/USD.",
    "## 4. Functional Requirements & User Flows",
    "### Feature 1: Invoice Management (`invoices`) — Phase 1",
    "- **Goal:** Create invoices and trigger automated payment reminders.",
    "- **FR-1 Invoice Creation:** User fills invoice form -> system validates quantities -> persists invoice and returns total.",
    "- **Acceptance Criteria:**",
    "  - [ ] `F1-AC1` Submitting valid line items persists the invoice and displays total immediately.",
    "  - [ ] `F1-AC2` Invalid negative quantity returns HTTP 400 with field-level validation message.",
    "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
    "- Non-UI backend API service (`--no-ui`); no visual screens required.",
    "## 6. Technical Architecture, Data Model & Security",
    "- **7-Layer Stack:** Frontend Vite + React; Backend Node + Hono; DB PostgreSQL + Drizzle; Auth HttpOnly Cookie Sessions + Argon2id; Hosting VPS + Docker.",
    "- **Core API & RBAC:** `POST /api/invoices` (Finance Admin), `GET /api/invoices` (Finance Admin, Billing Clerk).",
    "- **Non-Functional Requirements (Measurable):**",
    "  - **NFR-1:** P95 API latency below 250ms under 50 concurrent users.",
    "  - **NFR-2:** Daily encrypted PostgreSQL backups with RPO <= 24h and RTO <= 2h.",
    "## 7. Release Milestones, Testing & Risks",
    "- Milestone 1 ships Invoice CRUD and Reminder Scheduler with all automated tests passing.",
  ].join("\n") + "\n";
}

test("v2.0.5 Token budget guardrails for always-loaded rules, SKILL.md, and split Stage 1 docs", () => {
  const rulesText = readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8");
  const skillText = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
  const refDir = join(SKILL_DIR, "references");
  const stageFiles = [
    "stage-1-planning.md",
    "stage-1a-discovery.md",
    "stage-1b-architecture.md",
    "stage-1c-design.md",
    "stage-1d-backlog.md",
  ];

  assert.ok(!rulesText.startsWith("---"), "rules/AGENTS.md must not start with YAML frontmatter");
  assert.ok(rulesText.length <= 1400, `rules/AGENTS.md too large (${rulesText.length} chars > 1400)`);
  assert.ok(skillText.length <= 9500, `SKILL.md too large (${skillText.length} chars > 9500)`);

  for (const name of stageFiles) {
    const p = join(refDir, name);
    assert.ok(existsSync(p), `Missing split reference file: ${name}`);
    const content = readFileSync(p, "utf8");
    assert.ok(content.length <= 10000, `${name} exceeds 10,000 chars (${content.length})`);
  }

  assert.ok(existsSync(join(refDir, "cli-reference.md")), "cli-reference.md must exist");
  assert.ok(existsSync(join(refDir, "enterprise-governance.md")), "enterprise-governance.md must exist");
});

test("v2.0.5 Compact CLI output mode (--compact and FULLSTACK_STUDIO_COMPACT=1)", () => {
  const dir = makeTempDir("studio-v205-compact");
  try {
    const initOut = runStudio(dir, ["init", "--name", "CompactDemo", "--no-ui", "--compact"]);
    assert.equal(initOut.includes("+---"), false, "--compact must omit ASCII box borders");

    const epicOut = runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core API", "--compact"]);
    assert.ok(epicOut.includes("[EPIC ADDED]"), "Compact output must retain badge");
    assert.equal(epicOut.includes("+---"), false, "Compact epic add must omit ASCII box borders");

    const statusOut = runStudio(dir, ["status"], { FULLSTACK_STUDIO_COMPACT: "1" });
    assert.equal(statusOut.includes("+---"), false, "FULLSTACK_STUDIO_COMPACT=1 must omit ASCII box borders");

    const gateOut = runStudio(dir, ["gate", "--stage", "2a", "--compact"]);
    assert.equal(gateOut.includes("+---"), false, "Compact gate must omit ASCII box borders");
    assert.ok(gateOut.includes("[GATE BLOCKED]"), "Compact gate must include status badge");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.5 Atomic batch backlog import (--file, duplicate guard, and --skip-existing)", () => {
  const dir = makeTempDir("studio-v205-backlog");
  try {
    runStudio(dir, ["init", "--name", "BatchApp", "--no-ui", "--compact"]);
    const backlogPath = join(dir, ".studio", "backlog.json");
    writeFileSync(
      backlogPath,
      JSON.stringify(
        {
          epics: [
            {
              id: "invoices",
              name: "Invoice Management",
              milestone: 1,
              description: "Create and track customer invoices",
              stories: [
                {
                  title: "Create invoice",
                  as: "Finance Admin",
                  want: "create an invoice with line items",
                  so: "customers receive accurate bills",
                  ac: ["F1-AC1: Valid line items persist invoice", "F1-AC2: Negative qty returns 400"],
                  reqs: ["FR-1"],
                },
              ],
            },
            {
              id: "reminders",
              name: "Payment Reminders",
              milestone: 2,
              stories: ["Send automated due-date reminder"],
            },
          ],
          subtasks: [
            {
              ref: "invoices/schema-setup",
              title: "Setup invoice database tables",
              layer: "backend",
              kind: "foundation",
              files: ["src/db/schema.ts"],
              role: "backend",
              exclusive: true,
            },
            {
              ref: "invoices/create-api",
              title: "Implement POST /api/invoices endpoint",
              layer: "backend",
              kind: "feature",
              story: "Create invoice",
              files: ["src/routes/invoices.ts"],
              deps: ["invoices/schema-setup"],
              ac: ["F1-AC1", "F1-AC2"],
              reqs: ["FR-1"],
            },
            {
              ref: "reminders/worker",
              title: "Implement due-date reminder job",
              layer: "backend",
              kind: "feature",
              milestone: 2,
              story: "Send automated due-date reminder",
              files: ["src/jobs/reminders.ts"],
            },
          ],
        },
        null,
        2,
      ),
      "utf8",
    );

    const imported = JSON.parse(runStudio(dir, ["backlog", "import", "--file", ".studio/backlog.json", "--json"]));
    assert.equal(imported.ok, true);
    assert.equal(imported.epicsAdded, 2);
    assert.equal(imported.storiesAdded, 2);
    assert.equal(imported.subtasksAdded, 3);
    assert.equal(imported.totalEpics, 2);
    assert.equal(imported.totalSubtasks, 3);

    // Re-importing without --skip-existing must fail on duplicate epic
    const dupErr = runStudioExpectFail(dir, ["backlog", "import", "--file", ".studio/backlog.json", "--compact"]);
    assert.ok(dupErr.includes("already exists"));

    // Re-importing with --skip-existing succeeds cleanly
    const skipped = JSON.parse(runStudio(dir, ["backlog", "import", "--file", ".studio/backlog.json", "--skip-existing", "--json"]));
    assert.equal(skipped.ok, true);
    assert.equal(skipped.epicsAdded, 0);
    assert.equal(skipped.subtasksAdded, 0);
    assert.equal(skipped.skipped, 5);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.5 Single-call check --stage 1 and standard vs enterprise Vibe Pack Gate 2A behavior", () => {
  const stdDir = makeTempDir("studio-v205-check-std");
  const entDir = makeTempDir("studio-v205-check-ent");
  try {
    // Standard profile: incomplete fails check --stage 1 --strict
    runStudio(stdDir, ["init", "--name", "LeanApp", "--no-ui", "--compact"]);
    const failOut = runStudioExpectFail(stdDir, ["check", "--stage", "1", "--strict", "--compact"]);
    assert.ok(failOut.includes("[STAGE 1 INCOMPLETE]") || failOut.includes("Blocker"));

    // Complete core Stage 1 artifacts WITHOUT creating Vibe Pack files
    writeFileSync(join(stdDir, ".studio", "PRD.md"), makeCompletePrd("LeanApp"), "utf8");
    runStudio(stdDir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "ACID invoicing", "--compact"]);
    runStudio(stdDir, ["erd", "add-table", "--name", "invoices", "--cols", "id:uuid:pk,amount:integer", "--comment", "Customer invoices", "--compact"]);
    runStudio(stdDir, ["adr", "add", "--title", "Use Hono + PostgreSQL", "--decision", "Hono REST API with Drizzle PostgreSQL.", "--compact"]);
    writeFileSync(
      join(stdDir, ".studio", "techstack.json"),
      JSON.stringify({
        updatedAt: "2026-12-18T00:00:00Z",
        summary: "Hono + PostgreSQL",
        layers: [{ name: "Backend", summary: "Hono", tools: [{ name: "Hono", version: "4", role: "API" }] }],
        connections: [],
      }),
      "utf8",
    );
    writeFileSync(
      join(stdDir, ".studio", "backlog.json"),
      JSON.stringify({
        epics: [{ id: "invoices", name: "Invoices", milestone: 1, stories: ["Create invoice"] }],
        subtasks: [{ ref: "invoices/api", title: "Invoice API", layer: "backend", story: "Create invoice", files: ["src/invoices.ts"], ac: ["F1-AC1"] }],
      }),
      "utf8",
    );
    runStudio(stdDir, ["backlog", "import", "--file", ".studio/backlog.json", "--compact"]);
    runStudio(stdDir, ["signoff", "--stage", "1", "--note", "Approved lean Stage 1", "--compact"]);

    const checkStd = JSON.parse(runStudio(stdDir, ["check", "--stage", "1", "--strict", "--json"]));
    assert.equal(checkStd.ok, true, "Standard profile must pass Stage 1 without Vibe Pack files");
    assert.equal(checkStd.checks.vibepack.skipped, true);
    assert.ok(checkStd.gate2a.advisory.some((a) => a.includes("Vibe Pack")));
    assert.ok(existsSync(join(stdDir, ".studio", "ROADMAP.md")));
    assert.ok(existsSync(join(stdDir, ".studio", "board.html")));

    // Enterprise profile: missing Vibe Pack MUST still block Gate 2A
    runStudio(entDir, ["init", "--name", "EntApp", "--profile", "enterprise", "--no-ui", "--compact"]);
    const entGate = JSON.parse(runStudio(entDir, ["gate", "--stage", "2a", "--json"]));
    assert.equal(entGate.targetGate.ready, false);
    assert.ok(entGate.targetGate.blockers.some((b) => b.includes("Vibe Pack")), "Enterprise profile must still block when Vibe Pack is missing");
  } finally {
    rmSync(stdDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(entDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.5 Layer-aware Context Pack filtering (prototype/frontend skip unrelated ERD, backend keeps ERD + NFRs, ADRs <= 5)", () => {
  const dir = makeTempDir("studio-v205-ctx");
  try {
    runStudio(dir, ["init", "--name", "CtxApp", "--compact"]);
    writeFileSync(join(dir, ".studio", "PRD.md"), makeCompletePrd("CtxApp"), "utf8");
    runStudio(dir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "ACID", "--compact"]);
    runStudio(dir, ["erd", "add-table", "--name", "ledgers", "--cols", "id:uuid:pk,balance:integer", "--comment", "Accounting ledger entries", "--compact"]);
    for (let i = 1; i <= 7; i++) {
      runStudio(dir, ["adr", "add", "--title", `Decision ${i}`, "--decision", `Adopt architecture decision number ${i}.`, "--compact"]);
    }
    writeFileSync(
      join(dir, ".studio", "backlog.json"),
      JSON.stringify({
        epics: [{ id: "billing", name: "Billing", milestone: 1, stories: ["Billing UI and API"] }],
        subtasks: [
          { ref: "billing/wireframe", title: "Design hero screen", layer: "prototype", story: "Billing UI and API", files: [".stitch/designs/home.html"] },
          { ref: "billing/ui-card", title: "Render summary header component", layer: "frontend", story: "Billing UI and API", files: ["src/components/Header.tsx"] },
          { ref: "billing/ledger-api", title: "Create ledger API endpoint", layer: "backend", story: "Billing UI and API", files: ["src/routes/ledgers.ts"] },
        ],
      }),
      "utf8",
    );
    runStudio(dir, ["backlog", "import", "--file", ".studio/backlog.json", "--compact"]);

    const protoCtx = JSON.parse(runStudio(dir, ["context", "billing/wireframe", "--json"]));
    assert.equal(protoCtx.markdown.includes("Related Data Model"), false, "Prototype context pack must omit ERD section");
    assert.equal(protoCtx.markdown.includes("**ledgers**"), false, "Prototype context pack must skip ERD dump");

    const feCtx = JSON.parse(runStudio(dir, ["context", "billing/ui-card", "--json"]));
    assert.equal(feCtx.markdown.includes("Related Data Model"), false, "Frontend context pack with unrelated keywords must omit ERD section");
    assert.equal(feCtx.markdown.includes("**ledgers**"), false, "Frontend context pack with unrelated keywords must skip ERD dump");

    const beCtx = JSON.parse(runStudio(dir, ["context", "billing/ledger-api", "--json"]));
    assert.ok(beCtx.markdown.includes("**ledgers**"), "Backend context pack must include related ERD table");
    assert.ok(beCtx.markdown.includes("Non-Functional Requirements (Measurable)"), "Backend context pack must include Ch. 6 NFRs");
    const adrMatches = beCtx.markdown.match(/^- \*\*ADR-\d+/gm) || [];
    assert.ok(adrMatches.length <= 5, `Context pack must cap ADRs at 5 (got ${adrMatches.length})`);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.5 Installer reads package.json version dynamically and syncs existing standalone skill", () => {
  const pkgVersion = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8")).version;
  const installScript = join(REPO_ROOT, "scripts", "install.mjs");
  const home = makeTempDir("studio-v205-install-home");
  try {
    // 1. Without pre-existing standalone skill, --agent antigravity skips universalSkillFallback
    const dryNoSkill = JSON.parse(
      execFileSync(
        process.execPath,
        [installScript, "--dry-run", "--json", "--home", home, "--agent", "antigravity", "--no-antislop", "--no-stitch"],
        { cwd: REPO_ROOT, encoding: "utf8" },
      ),
    );
    assert.equal(dryNoSkill.version, pkgVersion, "Installer JSON version must match package.json");
    assert.equal(dryNoSkill.universalSkillFallback, null);

    // 2. When ~/.agents/skills/fullstack-studio already exists, --agent antigravity syncs it
    const standaloneDir = join(home, ".agents", "skills", "fullstack-studio");
    mkdirSync(standaloneDir, { recursive: true });
    writeFileSync(join(standaloneDir, "SKILL.md"), "stale-skill-content\n", "utf8");

    const dryWithSkill = JSON.parse(
      execFileSync(
        process.execPath,
        [installScript, "--dry-run", "--json", "--home", home, "--agent", "antigravity", "--no-antislop", "--no-stitch"],
        { cwd: REPO_ROOT, encoding: "utf8" },
      ),
    );
    assert.equal(dryWithSkill.version, pkgVersion);
    assert.equal(dryWithSkill.universalSkillFallback?.status, "dry_run");

    const realWithSkill = JSON.parse(
      execFileSync(
        process.execPath,
        [installScript, "--json", "--home", home, "--agent", "antigravity", "--no-antislop", "--no-stitch"],
        { cwd: REPO_ROOT, encoding: "utf8" },
      ),
    );
    assert.equal(realWithSkill.version, pkgVersion);
    assert.equal(realWithSkill.universalSkillFallback?.status, "updated");
    const syncedSkill = readFileSync(join(standaloneDir, "SKILL.md"), "utf8");
    const repoSkill = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
    assert.equal(syncedSkill, repoSkill, "Standalone SKILL.md must match repository SKILL.md after sync");
  } finally {
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
