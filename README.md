<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="112" height="112">
</p>

<h1 align="center">Fullstack Studio</h1>

<h3 align="center">A Six-Stage Engineering Workflow for AI Coding Agents</h3>

<p align="center">
  Plan, design, build, test, and ship real applications with your AI coding agent, one verified stage at a time.
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#workspace-preview">Preview</a> ·
  <a href="#project-structure--generated-documents">Files &amp; Docs</a> ·
  <a href="#profiles-standard-vs-enterprise">Profiles</a> ·
  <a href="#verification--guardrail-boundaries">Boundaries</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#stitch-mcp-setup-required-for-stage-2a">Stitch MCP</a> ·
  <a href="#command-reference">Commands</a> ·
  <a href="./CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/delvagestio/fullstack-studio/releases/tag/v2.0.6"><img src="https://img.shields.io/badge/version-2.0.6-ff6d5a" alt="Version 2.0.6"></a>
  <a href="https://github.com/delvagestio/fullstack-studio/actions/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-passing-brightgreen" alt="CI status"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A518-339933?logo=nodedotjs&logoColor=white" alt="Node.js 18 or newer">
  <img src="https://img.shields.io/badge/license-MIT-f0c000" alt="MIT license">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Antigravity-supported-4285F4" alt="Antigravity">
  <img src="https://img.shields.io/badge/Claude%20Code-supported-d97757" alt="Claude Code">
  <img src="https://img.shields.io/badge/OpenAI%20Codex-supported-111" alt="OpenAI Codex">
  <img src="https://img.shields.io/badge/Cursor-supported-333" alt="Cursor">
</p>

---

## Overview

Long AI coding sessions drift, skip architecture decisions, overwrite protected files, and report tasks as done before real checks run. **Fullstack Studio** solves this by guiding your agent through a deterministic, local CLI workflow (`studio.mjs`) paired with a real-time browser dashboard (`board.html`) that stays synchronized over Server-Sent Events with zero external backend dependencies.

### How the End-to-End Flow Works

```text
  1. Planning (1A-1D) ──▶ 2. Design & UI (2A-2B) ──▶ 3. Backend & Auth ──▶ 4. Integration ──▶ 5. Testing & Audit ──▶ 6. Deploy & Gate 6B
     │                       │                           │                      │                  │                      │
     ├─ Code scan (brownfield)├─ DESIGN.md -> Stitch      ├─ Schema / migrations ├─ Wire real APIs  ├─ Execute --test-cmd  ├─ Pre-deploy checks
     ├─ PRD, Stack, ERD, ADRs ├─ Interactive UI mockups  ├─ API & auth rules    ├─ Drop mock seeds ├─ Traceability link   ├─ Backup restore drill
     ├─ Scope & Gate 2A       └─ UI code w/ mock data    └─ Early CI checks     └─ Scope checks    └─ Behavioral review   └─ Handoff & git push
```

1. **Structured Planning before code:** Drafts a 7-chapter PRD, commented RDBMS ERD, 7-layer Architecture Map, ADRs, `DESIGN.md`, and atomic Epics/Stories/Sub-tasks, then verifies readiness with **Gate 2A**.
2. **Parallel specialist execution:** Dispatches independent tasks concurrently (`next --parallel`) across up to 4 workers using `.tasks.lock` cross-OS locking and atomic writes so state is never overwritten. Task lifecycle transitions enforce `start` (protects existing `doing` baselines), `retry` (`failed` only), and `complete` (`doing` only, unless `--force --override-reason` is logged).
3. **Traceability & Scope detection:** Links functional and non-functional requirements (`FR-1`, `NFR-1`, `BR-1`, `F1-AC1`) to Sub-tasks and valid test/evidence refs (`link`, `audit --traceability`), while capturing Git working-tree baselines on `start`/`retry` and re-evaluating scope **after** `--test-cmd` execution under lock on `complete`.
4. **Honest Definition of Done & Governance:** Executes `--test-cmd` locally (closing only on exit code `0`), separates automated artifact checks (`audit --converge`) from behavioral attestations (`review add`, plus policy-enforced exceptions requiring explicit `--owner`, `--by "<approver>"`, and `--expires` or `--no-expiry`), and packages compact Context Packs (`context <ref>`) and secret-checked Handoffs (`handoff add`) between sessions.

### Rebuild Strategy & Local-First Clarity

- **Rebuild / Replacement Checkpoint:** When replacing or migrating an existing app, Stage 1 (`1A.1b` in [stage-1-planning.md](./skills/fullstack-studio/references/stage-1-planning.md)) clarifies reference vs. in-place vs. migration strategy, read-only boundaries, repo/DB/port isolation, and backup/rehearsal requirements without assuming live infrastructure.
- **Local-First vs. External Stitch:** Core CLI state and `board.html` work locally offline; Google Stitch MCP is an external networked service requiring user consent and secret-free prompts. When Stitch is absent or declined, `signoff --stage 2a-manual --by "<human-name>" --note "..."` unlocks Gate 2B explicitly without faking Stitch screen assets.

### The Six-Stage Workflow

Supports both **new projects** (`--mode new`) and **existing repositories** (`--mode existing`, which indexes codebase files first, reverse-maps tech stack/ERD/design tokens, and optionally locks existing directories with `--protect-existing`).

| Stage | What happens | Reference Guide |
| --- | --- | --- |
| **1. Planning** | Code scan (existing repos), 7-chapter PRD, tech stack, ERD, ADRs, backlog, `DESIGN.md`, Gate 2A | [stage-1-planning.md](./skills/fullstack-studio/references/stage-1-planning.md) ([1A](./skills/fullstack-studio/references/stage-1a-discovery.md) · [1B](./skills/fullstack-studio/references/stage-1b-architecture.md) · [1C](./skills/fullstack-studio/references/stage-1c-design.md) · [1D](./skills/fullstack-studio/references/stage-1d-backlog.md)) |
| **2. Frontend** | `DESIGN.md` to Google Stitch prototypes (2A), then UI implementation with mock data (2B) | [stage-2-frontend.md](./skills/fullstack-studio/references/stage-2-frontend.md) |
| **3. Backend** | Schema, migrations, API endpoints, authentication guardrails, early CI | [stage-3-backend.md](./skills/fullstack-studio/references/stage-3-backend.md) |
| **4. Integration** | Wire UI to real backend endpoints and remove temporary mock data | [stage-4-integration.md](./skills/fullstack-studio/references/stage-4-integration.md) |
| **5. Testing** | CLI test runs, convergence & traceability audits, checklists, optional load & security QA | [stage-5-testing.md](./skills/fullstack-studio/references/stage-5-testing.md) |
| **6. Deploy** | Production checklist, docs sync, Gate 6 & Post-Deploy Gate 6B, handoff, approved `git push` | [stage-6-deploy.md](./skills/fullstack-studio/references/stage-6-deploy.md) |

## Workspace Preview

Fullstack Studio renders a self-contained `.studio/board.html` dashboard and streams live updates via `studio.mjs watch --open`.

### Live Board Navigation (v2.0.6)

- **Top Bar Canvas Views:** `Roadmap`, `Workflow`, `Architecture`, `ERD`, `Kanban`
- **Right `Project Contents` Sidebar:** `Plan` -> `Documents` (`PRD`, `ADR Decisions`, `Codebase Wiki`, `DESIGN.md`, `Governance & Scope`, `Enterprise Specs`), `Database ERD`, `Design Pages`, `Architecture`, `Workflow`, `Roadmap`, `Kanban Sub-tasks`, and `Deploy`
- **Governance & Verification Tabs (`Governance & Scope`):** Switch between `Verification & Traceability` (6-card separation matrix + Requirement Traceability Matrix), `Behavioral Reviews`, `Scope Contract & CR-xx`, `Checklists & Gates`, and `Session Handoffs`
- **Kanban Card & Drawer Badges:** Explicitly distinguish `Tests Executed`, `Proof Reported`, `Tests Skipped (Risk)`, `Legacy Proof`, `Scope Violation` / `Scope Overridden`, `Undeclared Files`, and `Scope Unverifiable`

> All screenshots below were captured from a synthetic `PulseOps SaaS` enterprise workspace running **Fullstack Studio v2.0.6**.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/01-roadmap.png"><img src="./assets/screenshots/01-roadmap.png?v=6" alt="Roadmap Epic x Milestone matrix preview" width="100%" /></a>
      <br /><strong>Roadmap</strong><br />
      <sub>Epic × Milestone matrix. Revisions stay in their original milestone while new Epics advance the phase.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/02-workflow.png"><img src="./assets/screenshots/02-workflow.png?v=6" alt="Workflow Blueprint node graph preview" width="100%" /></a>
      <br /><strong>Workflow (Blueprint)</strong><br />
      <sub>Visualizes <code>blueprint.md</code> / <code>docs/feature-map.md</code> Mermaid flows as interactive graphs with Run Flow packets.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/03-architecture.png"><img src="./assets/screenshots/03-architecture.png?v=6" alt="Architecture tech stack map preview" width="100%" /></a>
      <br /><strong>Architecture Map</strong><br />
      <sub>Connected interactive tech stack topology from Frontend to Deploy with brand icons and plain-language notes.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/04-erd.png"><img src="./assets/screenshots/04-erd.png?v=6" alt="ERD database schema and relations preview" width="100%" /></a>
      <br /><strong>ERD &amp; SQL Export</strong><br />
      <sub>Commented relational tables, PK/FK/UQ keys, relationship wires, integrity audit, and SQL DDL export.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/05-kanban-swarm.png"><img src="./assets/screenshots/05-kanban-swarm.png?v=6" alt="Kanban board and Swarm Coordinator Arena preview" width="100%" /></a>
      <br /><strong>Kanban &amp; Swarm Arena</strong><br />
      <sub>Interactive Swarm Coordinator dispatches non-overlapping specialist roles and streams live SSE progress.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/06-prd-versions.png"><img src="./assets/screenshots/06-prd-versions.png?v=6" alt="Versioned PRD viewer with search and revision notes preview" width="100%" /></a>
      <br /><strong>Versioned PRD</strong><br />
      <sub>7-chapter PRD with application version selector, Table of Contents navigation, full-text search, and inline revision notes.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/07-design-stitch.png"><img src="./assets/screenshots/07-design-stitch.png?v=6" alt="Stitch prototypes showcase preview" width="100%" /></a>
      <br /><strong>Stitch Prototypes</strong><br />
      <sub>Desktop and mobile UI screens synced from <code>.stitch/designs/</code> right alongside development tasks.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/08-design-system.png"><img src="./assets/screenshots/08-design-system.png?v=6" alt="DESIGN.md anti-slop audit and live token preview" width="100%" /></a>
      <br /><strong>Design System (<code>DESIGN.md</code>)</strong><br />
      <sub>Anti-slop UI audit score, WCAG AA contrast ratio verification, and interactive Dark/Light token specimens.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/09-wiki-adr.png"><img src="./assets/screenshots/09-wiki-adr.png?v=6" alt="Architecture Decision Records preview" width="100%" /></a>
      <br /><strong>Architecture Decision Records (ADRs)</strong><br />
      <sub>Unified documentation reader covering Architecture Decision Records alongside searchable Codebase Wiki guides.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/10-light-theme-drawer.png"><img src="./assets/screenshots/10-light-theme-drawer.png?v=6" alt="Light theme and Task Detail Drawer preview" width="100%" /></a>
      <br /><strong>Light Theme &amp; Task Details</strong><br />
      <sub>System, Dark, and Light themes with task drawer inspection for CLI Test Proof, Scope Checks, locked files, and Context Packs.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/11-governance-verification.png"><img src="./assets/screenshots/11-governance-verification.png?v=6" alt="Verification and Requirement Traceability Matrix preview" width="100%" /></a>
      <br /><strong>Verification &amp; Traceability</strong><br />
      <sub>6-card audit separation matrix paired with Requirement Traceability across <code>FR</code>, <code>NFR</code>, <code>BR</code>, and <code>AC</code> IDs.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/12-behavioral-reviews.png"><img src="./assets/screenshots/12-behavioral-reviews.png?v=6" alt="Behavioral Reviews and policy-checked exceptions preview" width="100%" /></a>
      <br /><strong>Behavioral Reviews &amp; Exceptions</strong><br />
      <sub>Human behavioral attestations per critical requirement alongside policy-checked exceptions with owners and expiry.</sub>
    </td>
  </tr>
</table>

## Project Structure & Generated Documents

All workflow artifacts are created locally inside your target project directory (using `.studio/` by default, or `.kanban/` automatically when opening legacy projects). No external database is required.

```text
your-project/
├── GEMINI.md or AGENTS.md         # Existing root agent rules (preserved, never overwritten)
├── DESIGN.md                      # Root anti-slop design system tokens & component rules
├── docs/
│   ├── feature-map.md             # Vibe Pack: application flow & module map (vibepack --init)
│   ├── prompt-guide.md            # Vibe Pack: prompt conventions & context rules (vibepack --init)
│   └── specs/                     # Enterprise Spec Suite (created by --profile enterprise or specs --init)
│       ├── 00-index.md            # Spec suite index & readiness summary
│       ├── 01-brd.md              # Business Requirements Document (BR-xx)
│       ├── 02-srs.md              # Software Requirements Specification (FR-xx, NFR-xx)
│       ├── 03-sad.md              # Software Architecture Document (STRIDE, 3-2-1-1-0 backup)
│       ├── 04-api-spec.md         # API Contract & RBAC Matrix
│       ├── 05-test-plan.md        # Test Pyramid & Compatibility Matrix
│       ├── 06-deployment-plan.md  # CI/CD, Rollout & Rollback Plan
│       ├── 07-operations-runbook.md # Monitoring, alerts & incident playbooks
│       └── 08-drp.md              # Disaster Recovery Plan (RTO/RPO & restore drill)
├── .stitch/                       # Google Stitch UI prototypes synced for Design tab (Stage 2A)
│   ├── metadata.json              # Screen manifest & component sync metadata
│   └── designs/                   # Downloaded Stitch screen HTML & preview images
└── .studio/                       # Primary workspace state (or .kanban/ for legacy repos)
    ├── tasks.json                 # Single source of truth for Epics, Stories, Sub-tasks, DoD & baselines
    ├── board.html                 # Self-contained interactive UI dashboard
    ├── BOARD.md                   # Markdown Kanban summary
    ├── ROADMAP.md                 # Horizontal Epic x Milestone Markdown matrix
    ├── PRD.md                     # 7-chapter Product Requirements Document
    ├── prd-revisions.json         # Tracked PRD revision history (prd --revise)
    ├── prd-versions.json          # Application version snapshots
    ├── design-revisions.json      # Tracked DESIGN.md revision history (design --revise)
    ├── techstack.json             # 7-layer Architecture Map state (techstack --sync)
    ├── erd.json                   # Structured relational database schema & relations
    ├── ERD.md                     # Mermaid ERD + table/column documentation
    ├── ADR.md                     # Consolidated Architecture Decision Records index
    ├── adr/                       # Individual ADR markdown files (adr add)
    ├── scope.json                 # Scope Contract rules & Change Requests CR-xx (scope / cr)
    ├── SCOPE.md                   # Human-readable Scope & CR summary
    ├── governance.json            # Checklists (RQ, SD, WL, SEC, PD) & formal clarification waivers
    ├── GOVERNANCE.md              # Markdown checklist & waiver report
    ├── reviews.json               # Behavioral convergence attestations & exceptions (review add)
    ├── REVIEWS.md                 # Markdown behavioral review summary
    ├── handoff.json               # Append-only offline session handoffs (handoff add)
    ├── HANDOFF.md                 # Markdown session continuity log
    ├── lessons.json               # AI self-improvement lessons (lesson add)
    ├── LESSONS.md                 # Markdown lesson log
    ├── notes.json                 # Two-way synced user review notes from board.html
    ├── context/                   # Fresh-session Context Packs (<ref>.md via context <ref>)
    ├── pending.json               # Existing-repo code scan queue (index, excludes secrets)
    ├── summaries.json             # File summary coverage tracking for existing repos
    ├── wiki/                      # Codebase architecture markdown notes (wiki/*.md)
    └── .watch.json / .tasks.lock  # Ephemeral local watch PID/URL and exclusive lock files
```

### When Each Document Group Is Created

| Location | Created by | When to expect it |
| --- | --- | --- |
| `.studio/tasks.json`, `PRD.md`, `ROADMAP.md`, `BOARD.md`, `board.html`, `erd.json`, `techstack.json`, `lessons.json` | `studio.mjs init` | Created immediately for every project (`standard` and `enterprise`). |
| `DESIGN.md`, `docs/feature-map.md`, `docs/prompt-guide.md` | `design --init`, `vibepack --init` | Created during Stage 1 Planning (Phase 1C & 1D) before **Gate 2A**. |
| `.studio/adr/*.md`, `ADR.md`, `context/<ref>.md` | `adr add`, `context <ref>` | Created on demand for architecture decisions and clean subagent sessions. |
| `.studio/scope.json`, `governance.json`, `handoff.json`, `docs/specs/00..08*.md` | `init --profile enterprise` (or `scope --init`, `checklist --init`, `specs --init`, `handoff add`) | Auto-created in **enterprise** mode; opt-in on **standard** projects. |
| `.studio/reviews.json` & `REVIEWS.md` | `review add`, `review exception` | Created when behavioral convergence attestations are recorded (never auto-filled). |
| `.studio/pending.json`, `summaries.json`, `wiki/*.md` | `studio.mjs index` | Populated on existing repositories (`--mode existing`) while skipping `.env*` and secret files. |
| `.stitch/metadata.json`, `.stitch/designs/*` | Stage 2A Stitch MCP workflow | Populated when generating UI prototypes in Google Stitch MCP. |

## Profiles: Standard vs. Enterprise

Choose governance depth at initialization without forcing heavy process onto smaller projects:

| Aspect | Standard (`--profile standard`, default) | Enterprise (`--profile enterprise`) |
| --- | --- | --- |
| **Spec Documents** | Core `.studio/` docs + `DESIGN.md` + `docs/feature-map.md` & `docs/prompt-guide.md` | Adds 8 industry specs in `docs/specs/` (`01-brd.md`..`08-drp.md` with `STRIDE`, `3-2-1-1-0`, `MFA`, `RTO`/`RPO`) |
| **Scope Contract** | Optional (`scope --init`); undeclared file edits surface as warnings on `complete` | Initialized by default; unapproved scope violations block `complete` unless `--override-scope --override-reason` is logged |
| **Traceability & Behavioral Review** | Missing links or missing behavioral reviews emit Gate 6 advisories | Critical unmapped/untested requirements and missing or open critical behavioral reviews block Gate 6 unless an active `review exception` exists |
| **Human Reviewer Checklists** | Optional (`checklist --init`) | `RQ-01..RQ-06` (`--reviewer "<human-name>"`, no AI self-approval), Security Design, Web Launch (`WL-01..WL-20`), Pre-Deploy & Post-Deploy required |

## Verification & Guardrail Boundaries

Fullstack Studio separates automated checks from human judgment and never overstates what CLI automation proves:

| Mechanism | What it verifies | Explicit limitation (what it does NOT prove) |
| --- | --- | --- |
| **Artifact Audit (`audit --converge`)** | Existence of declared task files, recorded test proofs or skip exceptions, `.env.example`, and clean `README.md`. | Does **not** prove code behavior satisfies PRD acceptance criteria. |
| **Behavioral Attestation (`review add`)** | Structured human or agent sign-off per cataloged requirement (`satisfied`, `partial`, `missing`, `contradicts`, `unverifiable`); unreviewed critical requirements and expired/incomplete exceptions block Enterprise Gate 6. | Recorded **attestation** only, not cryptographic reviewer identity verification or automated semantic proof. |
| **Traceability Evidence (`audit --traceability`)** | Distinguishes `resolved-local`, `broken-local`, `unverifiable-external` (`https://`/`manual:`), `cli-executed`, `reported`, `skipped`, and `legacy` across `FR-*`, `NFR-*`, `BR-*`, and `Fx-ACy`. | Broken local file refs do **not** count as valid evidence; external URLs are not fetched offline; a passing command does not guarantee every AC was tested. |
| **Test Execution (`--test-cmd` vs. `--test-proof` vs. `--skip-tests`)** | `--test-cmd` runs the command via shell from the project root and marks `done` only on exit code `0`, storing commit & secret-redacted output summary. | `--test-cmd` runs in the user shell without a sandbox (trusted commands only). `--test-proof` is unverified reported text; `--skip-tests` is an open risk/exception, never a passing test; pre-v2.0.2 records stay `Legacy Proof`. |
| **Scope Detection (`scope-check`, `complete`)** | Re-evaluates bidirectional Git working-tree deltas (including reverted/disappeared baseline dirty files and test-time mutations) against task declarations and `.studio/scope.json` under `.tasks.lock`. | Guard and TOCTOU change detection only, **not** a filesystem sandbox. Projects without Git report `unverifiable`; concurrent overlapping work or vanished dirty baselines report `unverifiable/ambiguous`. |

> [!NOTE]
> **Backward compatibility:** Existing `.studio/` and legacy `.kanban/` projects, pre-v2.0.2 `testProof` objects, `scope.json` v1 files, and text-only requirement references continue to work without destructive auto-migration. Legacy enterprise projects are never silently treated as behaviorally reviewed.

## Quick Start

Requires **Node.js 18+** and one supported AI coding agent.

### Universal 1-Command Installer

```bash
npx --yes github:delvagestio/fullstack-studio
```

This detects installed agents, copies the plugin files, configures auto-watch hooks, and installs the recommended [`anti-slop`](https://github.com/miqdadbadjuber/anti-slop) companion skills. Pass `STITCH_API_KEY` to wire Google Stitch MCP in the same run:

```powershell
# Windows PowerShell
$env:STITCH_API_KEY="YOUR_STITCH_API_KEY"; npx --yes github:delvagestio/fullstack-studio
```

```bash
# macOS / Linux
STITCH_API_KEY="YOUR_STITCH_API_KEY" npx --yes github:delvagestio/fullstack-studio
```

Installer flags: `--agent antigravity,claude,codex,cursor|all`, `--home <dir>`, `--no-antislop`, `--no-stitch`, `--dedupe-skills`, `--use-env-ref`, `--dry-run`, `--json`.

<details>
<summary>Manual install per agent</summary>

- **Antigravity:** `git clone https://github.com/delvagestio/fullstack-studio ~/.gemini/config/plugins/fullstack-studio`, then `agy plugin validate --strict ~/.gemini/config/plugins/fullstack-studio`.
- **Claude Code:** Clone or run `npx --yes github:delvagestio/fullstack-studio --agent claude` (installs to `~/.claude/plugins/local/fullstack-studio`, `~/.claude/skills/fullstack-studio`, and updates Claude hooks).
- **OpenAI Codex:** Run `npx --yes github:delvagestio/fullstack-studio --agent codex` (installs to `~/.codex/plugins/fullstack-studio`, `~/.agents/skills/fullstack-studio`, and registers `./.codex/plugins/fullstack-studio` in `~/.agents/plugins/marketplace.json`), then approve hooks under `/plugins`.
- **Cursor:** Clone into `~/.cursor/plugins/local/fullstack-studio` or run `npx --yes github:delvagestio/fullstack-studio --agent cursor`, then run `Developer: Reload Window`.
- **Standalone skill:** `npx skills add delvagestio/fullstack-studio -g`, then run `node <skill>/scripts/studio.mjs setup --hook-target <agent>` once.

</details>

### Try Locally in 60 Seconds

Everything in the core workflow runs **100% locally offline**. Internet access is only required when installing companion skills (`npx skills add ...`) or calling the remote Google Stitch MCP during Stage 2A UI prototyping.

```bash
# 1. Initialize a local workspace with sample ERD & tech stack templates
mkdir demo-app && cd demo-app
node <plugin>/skills/fullstack-studio/scripts/studio.mjs init --name "Demo App" --with-samples

# 2. Add an Epic and a linked Sub-task, then render .studio/board.html
node <plugin>/skills/fullstack-studio/scripts/studio.mjs epic add --id core --name "Core API" --milestone 1
node <plugin>/skills/fullstack-studio/scripts/studio.mjs subtask add --ref core/health --title "Add health endpoint" --layer backend --files "src/health.js" --reqs "FR-1"
node <plugin>/skills/fullstack-studio/scripts/studio.mjs board

# 3. Inspect queue, start work, check scope, and close with a real exit-0 CLI test run
node <plugin>/skills/fullstack-studio/scripts/studio.mjs next
node <plugin>/skills/fullstack-studio/scripts/studio.mjs start core/health
node <plugin>/skills/fullstack-studio/scripts/studio.mjs scope-check core/health
node <plugin>/skills/fullstack-studio/scripts/studio.mjs complete core/health --test-cmd "node -e \"console.log('ok')\""
```

<details>
<summary>Verified v2.0.3 Traceability, Readiness &amp; Behavioral Review Walkthrough</summary>

```bash
# Evaluate lightweight task readiness and requirement traceability
node <plugin>/skills/fullstack-studio/scripts/studio.mjs readiness
node <plugin>/skills/fullstack-studio/scripts/studio.mjs link core/health --reqs "FR-1" --test-refs "tests/health.test.mjs"
node <plugin>/skills/fullstack-studio/scripts/studio.mjs audit --traceability --converge

# Record a behavioral convergence attestation (or exception)
node <plugin>/skills/fullstack-studio/scripts/studio.mjs review add --req FR-1 --status satisfied --impl "src/health.js" --test-refs "tests/health.test.mjs" --notes "Health endpoint returns 200 OK" --reviewer "TechLead"
```

</details>

## Stitch MCP Setup (Required for Stage 2A)

Google Stitch MCP turns `DESIGN.md` into visual UI screens that appear in the `board.html` Design tab.

1. Create an API key at [stitch.withgoogle.com](https://stitch.withgoogle.com): profile menu, **Stitch settings**, **API Keys**, **Create Key**.
2. Register the server for your agent:
   - **Any agent:** `node <plugin>/skills/fullstack-studio/scripts/studio.mjs setup --with-stitch --stitch-target antigravity|cursor|claude|codex` (with `STITCH_API_KEY` set; add `--use-env-ref` on Codex).
   - **Claude Code:** `claude mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: YOUR_STITCH_API_KEY" -s user`
   - **Manual config:** URL `https://stitch.googleapis.com/mcp` with header `X-Goog-Api-Key`. Reference template: [stitch-mcp-template.json](./skills/fullstack-studio/resources/stitch-mcp-template.json).
3. Restart your agent and ask: `"List my Google Stitch projects."`

> [!CAUTION]
> Never commit API keys, `.env*` files, or local MCP credential files to Git.

## Command Reference

Run from the target project root: `node <plugin>/skills/fullstack-studio/scripts/studio.mjs <command>`.

| Command | Purpose |
| --- | --- |
| `init --name "App" [--profile standard\|enterprise]` | Create `.studio/` (`--profile enterprise` adds `docs/specs/`, Scope Contract & checklists; add `--protect-existing` on existing repos) |
| `prd` / `design` / `techstack` / `erd` / `adr` | Inspect, auto-detect, mutate, check, or export PRD, `DESIGN.md`, 7-layer stack, ERD/SQL DDL, and ADRs |
| `backlog import --file <json>` / `check --stage 1\|2b..6\|post-deploy \| --readiness` | Atomically import Epics/Stories/Sub-tasks in 1 call; unified check entry for Stage 1 checks+sync, stage gates, or readiness (`--compact` saves tokens) |
| `epic add` / `story add` / `subtask add` | Create Epics, User Stories, and Sub-tasks atomically with optional `--reqs`, `--test-refs`, `--verification-plan`, and `--technical-only` |
| `link <ref> [--reqs ...] [--test-refs ...]` | Attach explicit requirement IDs, test references, evidence references, or files to an existing Sub-task |
| `scope` / `cr [add\|approve\|reject\|list]` | Protect read-only paths and manage non-destructive Change Requests (`CR-xx`) |
| `checklist [--init] [--sync-from-specs] [--pass\|--na\|--fail ...]` | Manage human-owned `RQ-01..RQ-06`, sync `SD-01..SD-07` from `03-sad.md`/`08-drp.md`, and track Web Launch, Pre-Deploy & Post-Deploy checklists |
| `audit [--consistency] [--converge] [--traceability] [--security]` | Audit markers, fences, Git `.env` hygiene, requirement traceability, and artifact/metadata convergence (`--create-tasks` is idempotent) |
| `review [add\|exception\|list]` | Record behavioral convergence attestations and policy-checked exceptions (`--owner`, `--by`, `--expires` or `--no-expiry`) in `.studio/reviews.json` |
| `scope-check <ref>` / `readiness` | Inspect actual Git changes against task declarations/Scope Contract and evaluate active task readiness |
| `signoff --stage 1\|2a-manual` | Record explicit Stage 1 plan sign-off or manual local Stage 2A prototype approval |
| `specs` / `handoff [add\|list]` / `context <ref>` | Manage `docs/specs/`, record secret-checked offline handoffs, and export fresh-session Context Packs |
| `next [--parallel]` / `start <ref>` / `retry <ref>` / `workers` | Dispatch parallel specialist tasks with `.tasks.lock` protection and Git baseline capture |
| `complete <ref> --test-cmd "<cmd>"` | Run a real CLI test command (or record `--test-proof` / `--skip-tests --skip-reason`, plus `--override-scope --override-reason`) |
| `gate --stage 2a..6\|post-deploy --strict` | Evaluate stage transition gates (`2a`, `2b`, `3`, `4`, `5`, `6`, `post-deploy` / `6b`) |
| `watch [--open] [--status] [--stop]` / `board` | Start/inspect/stop the live SSE board server or re-render `board.html` (compatibility alias: `stop`) |
| `doctor` / `setup` / `lesson` / `notes` | Inspect dependencies & duplicate skill installs, wire hooks/companions, log AI lessons, and sync board notes |

Run `node <plugin>/skills/fullstack-studio/scripts/studio.mjs --help` for full option details.

## Companion Skills & Integrations

- **[anti-slop](https://github.com/miqdadbadjuber/anti-slop)** (recommended): prevents generic AI UI patterns and enforces accessibility, copywriting, and mobile layout hygiene. Built-in guardrails apply when absent.
- **Optional:** `impeccable` and `design-taste-frontend` for UI polish, plus a memory MCP such as Supermemory for cross-session lessons.

## Contributing & Verification

Issues and pull requests are welcome. Before submitting changes, run:

```bash
npm run check
npm test
```

See [CHANGELOG.md](./CHANGELOG.md) for release history and documented limitations.

## License

[MIT](./LICENSE)
