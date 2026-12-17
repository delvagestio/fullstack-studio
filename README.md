<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="112" height="112">
</p>

<h1 align="center">Fullstack Studio</h1>

<h3 align="center">A Six-Stage Engineering Workflow for AI Coding Agents</h3>

<p align="center">
  Plan, design, build, test, and ship real applications with your AI coding agent, one verified stage at a time.
</p>

<p align="center">
  <code>npx --yes github:delvagestio/fullstack-studio</code>
</p>

<p align="center">
  <a href="#workspace-preview">Preview</a> ·
  <a href="#the-six-stage-workflow">Workflow</a> ·
  <a href="#profiles-standard-vs-enterprise">Profiles</a> ·
  <a href="#verification--guardrail-boundaries">Boundaries</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#stitch-mcp-setup-required-for-stage-2a">Stitch MCP</a> ·
  <a href="#command-reference">Commands</a> ·
  <a href="./CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/delvagestio/fullstack-studio/releases/tag/v2.0.3"><img src="https://img.shields.io/badge/version-2.0.3-ff6d5a" alt="Version 2.0.3"></a>
  <a href="https://github.com/delvagestio/fullstack-studio/actions/workflows/ci.yml"><img src="https://github.com/delvagestio/fullstack-studio/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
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

## Why Fullstack Studio

Long AI coding sessions drift, skip architecture decisions, overwrite protected files, and report tasks as done before real checks pass. Fullstack Studio gives your agent a deterministic, local CLI workflow and streams progress to a live browser dashboard (`board.html`) with zero external backend dependencies.

- **Plan before code.** Build a 7-chapter PRD, commented RDBMS ERD, 7-layer Architecture Map, ADRs, and an anti-slop `DESIGN.md` before writing application code.
- **Requirement-to-evidence traceability.** Link requirements (`FR-1`, `BR-1`, `F1-AC1`) to Epics, Stories, Sub-tasks, and test/evidence references (`link`, `audit --traceability`) with boundary-safe ID matching (`FR-1` never matches `FR-10`).
- **Honest Definition of Done.** `complete --test-cmd` executes the test command from the project root and closes the task only on exit code `0`, while distinguishing executed tests, reported proof, skipped test risks, and pre-v2.0.2 legacy proof.
- **Artifact checks separated from behavioral attestations.** `audit --converge` verifies file and metadata hygiene, while `review add` and `review exception` capture human or agent attestations against acceptance criteria.
- **Scope Contract & actual change detection.** Protect read-only paths in `.studio/scope.json` with Change Requests (`CR-xx`), capture a Git working-tree baseline on `start`/`retry`, and detect undeclared, renamed, deleted, or out-of-scope edits via `scope-check` and `complete`.
- **Parallel subagents without lost updates.** Dispatch up to 4 independent tasks with specialist roles (`next --parallel`) protected by exclusive cross-OS file locks (`.tasks.lock`) and atomic writes.
- **Fresh-session Context Packs & Offline Handoffs.** Generate focused briefs (`context <ref>`) and secret-checked append-only handoffs (`handoff add`) so new agent sessions resume cleanly.
- **100% local & secret-safe by default.** Core state lives offline in `.studio/` (or `.kanban/` for legacy projects). `.env*` files, private keys, and tokens are excluded from indexing and redacted from CLI diagnostics.

## Workspace Preview

Live `.studio/board.html` views streamed via Server-Sent Events (screenshots captured from the `PulseOps SaaS` sample workspace; v2.0.0–v2.0.3 also add Governance/Scope, Enterprise Specs, and Verification & Traceability tabs).

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/01-roadmap.png"><img src="./assets/screenshots/01-roadmap.png?v=5" alt="Roadmap Epic x Milestone matrix preview" width="100%" /></a>
      <br /><strong>Roadmap</strong><br />
      <sub>Epic × Milestone matrix. Revisions stay in their original milestone while new Epics advance the phase.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/02-workflow.png"><img src="./assets/screenshots/02-workflow.png?v=5" alt="Workflow Blueprint node graph preview" width="100%" /></a>
      <br /><strong>Workflow (Blueprint)</strong><br />
      <sub>Visualizes <code>blueprint.md</code> Mermaid flows as interactive graphs with animated Run Flow packets.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/03-architecture.png"><img src="./assets/screenshots/03-architecture.png?v=5" alt="Architecture tech stack map preview" width="100%" /></a>
      <br /><strong>Architecture Map</strong><br />
      <sub>Connected tech stack layers from Frontend to Deploy with brand logos and plain-language notes.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/04-erd.png"><img src="./assets/screenshots/04-erd.png?v=5" alt="ERD database schema and relations preview" width="100%" /></a>
      <br /><strong>ERD &amp; SQL Export</strong><br />
      <sub>Commented relational tables, PK/FK/UQ keys, relationship wires, integrity audit, and SQL DDL export.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/05-kanban-swarm.png"><img src="./assets/screenshots/05-kanban-swarm.png?v=5" alt="Kanban board and Swarm Coordinator Arena preview" width="100%" /></a>
      <br /><strong>Kanban &amp; Swarm Arena</strong><br />
      <sub>Interactive Swarm Coordinator dispatches 7 non-overlapping specialist roles and streams live SSE progress.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/06-prd-versions.png"><img src="./assets/screenshots/06-prd-versions.png?v=5" alt="Versioned PRD viewer with search and revision notes preview" width="100%" /></a>
      <br /><strong>Versioned PRD</strong><br />
      <sub>7-chapter PRD with application version selector, Table of Contents navigation, full-text search, and inline revision notes.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/07-design-stitch.png"><img src="./assets/screenshots/07-design-stitch.png?v=5" alt="Stitch prototypes showcase preview" width="100%" /></a>
      <br /><strong>Stitch Prototypes</strong><br />
      <sub>Desktop and mobile UI screens generated from <code>DESIGN.md</code> synced right alongside development tasks.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/08-design-system.png"><img src="./assets/screenshots/08-design-system.png?v=5" alt="DESIGN.md anti-slop audit and live token preview" width="100%" /></a>
      <br /><strong>Design System (<code>DESIGN.md</code>)</strong><br />
      <sub>Anti-slop UI audit score, WCAG AA contrast ratio verification, and interactive Dark/Light token specimens.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/09-wiki-adr.png"><img src="./assets/screenshots/09-wiki-adr.png?v=5" alt="Codebase Wiki and Architecture Decision Records preview" width="100%" /></a>
      <br /><strong>Codebase Wiki &amp; ADRs</strong><br />
      <sub>Unified documentation reader covering codebase architecture notes and accepted Architecture Decision Records.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/10-light-theme-drawer.png"><img src="./assets/screenshots/10-light-theme-drawer.png?v=5" alt="Light theme and Task Detail Drawer preview" width="100%" /></a>
      <br /><strong>Light Theme &amp; Task Details</strong><br />
      <sub>System, Dark, and Light themes with task drawer inspection for Test Proof, Scope Checks, locked files, CLI packs, and review notes.</sub>
    </td>
  </tr>
</table>

## The Six-Stage Workflow

Fullstack Studio supports both **new projects** (`--mode new`) and **existing repositories** (`--mode existing`, which records a codebase health baseline first, reverse-maps the stack/ERD/design tokens, and optionally locks existing directories with `--protect-existing`).

| Stage | What happens | Reference Guide |
| --- | --- | --- |
| **1. Planning** | Code scan (existing repos), 7-chapter PRD, tech stack, ERD, ADRs, backlog, `DESIGN.md`, Gate 2A | [stage-1-planning.md](./skills/fullstack-studio/references/stage-1-planning.md) |
| **2. Frontend** | `DESIGN.md` to Google Stitch prototypes (2A), then UI implementation with mock data (2B) | [stage-2-frontend.md](./skills/fullstack-studio/references/stage-2-frontend.md) |
| **3. Backend** | Schema, migrations, API endpoints, authentication guardrails, early CI | [stage-3-backend.md](./skills/fullstack-studio/references/stage-3-backend.md) |
| **4. Integration** | Wire UI to real backend endpoints and remove temporary mock data | [stage-4-integration.md](./skills/fullstack-studio/references/stage-4-integration.md) |
| **5. Testing** | Executed tests, convergence & traceability audits, checklists, optional load & security QA | [stage-5-testing.md](./skills/fullstack-studio/references/stage-5-testing.md) |
| **6. Deploy** | Production checklist, docs sync, Gate 6 & Post-Deploy Gate 6B, handoff, approved `git push` | [stage-6-deploy.md](./skills/fullstack-studio/references/stage-6-deploy.md) |

## Profiles: Standard vs. Enterprise

Choose the governance depth when running `init`, without forcing heavy specs onto smaller apps:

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
| **Behavioral Attestation (`review add`)** | Structured human or agent sign-off per requirement (`satisfied`, `partial`, `missing`, `contradicts`, `unverifiable`) plus optional expiring exceptions. | Recorded **attestation** only, not cryptographic reviewer identity verification or automated semantic proof. |
| **Test Execution (`--test-cmd` vs. `--test-proof` vs. `--skip-tests`)** | `--test-cmd` runs the command via shell from the project root and marks `done` only on exit code `0`, storing commit & secret-redacted output summary. | `--test-cmd` runs in the user shell without a sandbox (trusted commands only). `--test-proof` is unverified reported text; `--skip-tests` is an open risk/exception, never a passing test; pre-v2.0.2 records stay `Legacy Proof`. |
| **Scope Detection (`scope-check`, `complete`)** | Compares Git working-tree changes against task start baselines and `.studio/scope.json` (ignoring `.studio/` and `.kanban/`). | Guard and change detection only, **not** a filesystem sandbox. Projects without Git report `unverifiable`; concurrent overlapping work reports `unverifiable/ambiguous`. |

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

Installer flags: `--agent antigravity,claude,codex,cursor|all`, `--home <dir>`, `--no-antislop`, `--no-stitch`, `--use-env-ref`, `--dry-run`, `--json`.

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
| `epic add` / `story add` / `subtask add` | Create Epics, User Stories, and Sub-tasks atomically with optional `--reqs`, `--test-refs`, `--verification-plan`, and `--technical-only` |
| `link <ref> [--reqs ...] [--test-refs ...]` | Attach explicit requirement IDs, test references, evidence references, or files to an existing Sub-task |
| `scope` / `cr [add\|approve\|reject\|list]` | Protect read-only paths and manage non-destructive Change Requests (`CR-xx`) |
| `checklist [--init] [--pass\|--na\|--fail ...]` | Manage reviewer-owned `RQ-01..RQ-06` (`--reviewer "<human-name>"`), Security Design, Web Launch, Pre-Deploy & Post-Deploy checklists |
| `audit [--consistency] [--converge] [--traceability] [--security]` | Audit markers, fences, Git `.env` hygiene, requirement traceability, and artifact/metadata convergence (`--create-tasks` is idempotent) |
| `review [add\|exception\|list]` | Record behavioral convergence attestations and expiring exceptions in `.studio/reviews.json` |
| `scope-check <ref>` / `readiness` | Inspect actual Git changes against task declarations/Scope Contract and evaluate active task readiness |
| `specs` / `handoff [add\|list]` / `context <ref>` | Manage `docs/specs/`, record secret-checked offline handoffs, and export fresh-session Context Packs |
| `next [--parallel]` / `start <ref>` / `retry <ref>` / `workers` | Dispatch parallel specialist tasks with `.tasks.lock` protection and Git baseline capture |
| `complete <ref> --test-cmd "<cmd>"` | Run a real CLI test command (or record `--test-proof` / `--skip-tests --skip-reason`, plus `--override-scope --override-reason`) |
| `gate --stage 2a..6\|post-deploy --strict` | Evaluate stage transition gates (`2a`, `2b`, `3`, `4`, `5`, `6`, `post-deploy` / `6b`) |
| `watch [--open] [--status] [--stop]` / `stop` / `board` | Start/inspect/stop the live SSE board server or re-render `board.html` |
| `doctor` / `setup` / `lesson` / `notes` | Inspect dependencies, wire hooks/companions, log AI lessons, and sync board notes |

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
