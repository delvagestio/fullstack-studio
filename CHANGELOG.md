# Changelog

All notable changes to Fullstack Studio are documented in this file.

## [2.5.0] - 2026-12-29

### Added
- **Modular Core Architecture (`lib/design-loader.mjs`, `lib/board-export.mjs`, `ui/prompts.mjs`, `ui/quick-search.mjs`):** Extracted design loading/sync and Markdown/HTML export helpers out of `studio.mjs` (-630+ lines), and modularized prompt builders and global Quick Search out of `render-studio-ui.mjs`.
- **SHA-256 Prototype Approvals (`lib/design.mjs`, `lib/design-loader.mjs`, `lib/gate.mjs`, `render-studio-ui.mjs`):** Approving a Studio Prototype Canvas screen records its HTML SHA-256 hash; subsequent edits automatically mark the screen `Changed · Re-approve` and emit a Gate 2B advisory.
- **Runnable 5x4 Starter Scaffolding (`lib/scaffold.mjs`, `fstudio scaffold`):** Generates starter auth guards, Drizzle/SQLx schemas, `docker-compose.yml`, `.env.example`, dev-only `seed:dev`, `dev:lan` (`0.0.0.0`), and CI workflows without overwriting existing files.
- **Multi-ORM ERD Auto-Detection (`lib/erd.mjs`):** Added Rust SQLx (`Cargo.toml` feature detection + SQL migrations), Python Django & SQLAlchemy models, and Laravel PHP migrations alongside Prisma, Drizzle, and raw SQL.
- **Global `Ctrl+K` Quick Search & Universal Prompt Suite (`ui/quick-search.mjs`, `ui/prompts.mjs`):** Added keyboard-driven workspace search across Epics, Sub-tasks, ERD tables, PRD chapters, Design screens, Tech Stack layers, ADRs, and Wiki pages, plus universal **Copy Design Prompt** (1-Anchor-Screen-First), **Copy Test Prompt** (PRD-driven desktop/mobile QA + demo account + LAN preview), and context-rot 60–70% session-handoff guidance.
- **Short CLI & Clean Uninstall (`scripts/studio-bin.mjs`, `scripts/install.mjs`):** Exposed `fstudio` via `package.json` `bin` and local `~/.local/bin/fstudio` shims, and added `--uninstall` that cleans plugin directories, Studio-managed hooks (preserving user hooks), and shims.
- **Pre-Commit & Integrity Guards (`lib/audit.mjs`, `scripts/generate-manifest.mjs`, `lib/doctor-setup.mjs`):** Added `audit --staged` (`.env`/forbidden/secret/Scope Contract/optional `--no-ai-attribution` guard), `audit --freshness` (Git-vs-`.studio/` drift check), and LF-normalized `MANIFEST.sha256` verification via `doctor --verify-integrity`.
- **Working Modes, Scenarios & Agent Install Guide (`SKILL.md`, `stage-1a-discovery.md`, `INSTALL-FOR-AGENTS.md`):** Documented the 4 Working Modes (`Discussion`, `Analysis Only`, `Execution`, `Autopilot`), added `init --scenario new|existing|revamp|merger|maintenance|upgrade` with the Graduated Stack Upgrade protocol, and added `INSTALL-FOR-AGENTS.md`.
- **Automated `board.html` DOM/VM Smoke Tests (`tests/v250-improvements.test.mjs`):** Added automated checks covering SHA-256 approvals, multi-ORM ERD detection, starter scaffolding, `fstudio` install/uninstall, `audit --staged`, `audit --freshness`, `doctor --verify-integrity`, `--scenario`, plugin manifest parity, token budgets, and inline `board.html` VM/DOM behavior.

## [2.4.2] - 2026-12-29

### Fixed (Rollback Overlapping v2.3-v2.4 Additions to Unified Architecture)
- **Restored Unified Single-Board & Single-CLI Architecture (`render-studio-ui.mjs`, `studio.mjs`, `lib/design.mjs`, `lib/gate.mjs`, `lib/watch.mjs`):** Reverted commits `dbf226c..553604c` back to the clean `v2.2.1` + universal Copy Build/Task Prompt baseline (`9af8dc4`). Removed the overlapping light-green `workspace.mjs` header bar/dialog, duplicate sidecar CLIs (`delivery.mjs`, `impact.mjs`, `revisions.mjs`, `exchange.mjs`), out-of-scope Python logo scripts (`scripts/logo/`), duplicate `references/*.md` guides, broken root `DESIGN.md`, and 8 unused Orbit screenshots.
- **Kept Safe Hardening Fixes (`render-studio-ui.mjs`, `studio.mjs`):** Retained tighter inline JSON escaping in `safeJsonEmbed()` (`replace(/</g, "\\u003c")`) and combined `.studio/prototypes/tokens.css` + `shell.css` injection for offline prototype previews.
- **Manifest & README Alignment:** Bumped all 5 plugin manifests and the `README.md` version badge to `2.4.2` alongside the six-stage single-board documentation.

## [2.2.1] - 2026-12-24

### Improved (Stitch / BikinPakeAI Whiteboard Studio Prototype Canvas & Stitch Deduplication)
- **Horizontal Whiteboard Canvas (`render-studio-styles.mjs`, `render-studio-ui.mjs`):** Matched the exact dotted canvas background and bottom-left `.zoom-controls` stack used by Roadmap, Workflow, Tech Stack, and ERD tabs while arranging unclipped artboards in a clean horizontal strip with minimalist top labels, floating selection action bars, draggable per-screen positions (`localStorage`) with Auto-Align reset, cursor-centered mouse wheel zoom (18% to 200%), a floating bottom-center Tool Dock (`Select`, `Hand`, `Note`, `Focus`, `Full`), and a clickable bottom-right Minimap with live viewport indicator.
- **Interactive Focus Mode (`render-studio-ui.mjs`, `render-studio-styles.mjs`):** Upgraded Focus mode to a centered full artboard with interactive iframe pointer events, screen-switcher pills, Prev/Next navigation, double-click entry from Canvas mode, inline revision notes, and approval toggles.
- **Live `tokens.css` Injection, PRD Scaffold & Stitch Deduplication (`studio.mjs`):** Inlined `.studio/prototypes/tokens.css` into preview `srcdoc` HTML so design tokens render consistently both online and offline, updated the default `PRD.md` Section 5 scaffold heading to `Studio Prototype Canvas`, prioritized `.studio/prototypes/` screens over legacy `.stitch/designs/` / `.figcraft/designs/` entries when `canvas` or `foldline` is selected, and suppressed stale Stitch sync banners.
- **Regression Tests (`tests/v220-regressions.test.mjs`):** Added coverage for whiteboard tool dock, minimap, auto-align, artboard label selectors, `.studio/prototypes/` prioritization over `.stitch/designs/`, and `data-studio-tokens` CSS injection.

## [2.2.0] - 2026-12-24

### Added (Studio Prototype Canvas, Foldline MCP, Modular 5x4 Stack Templates, PRD Diff/Multi-Plan)
- **Built-in Studio Prototype Canvas (`lib/design.mjs`, `lib/watch.mjs`, `render-studio-ui.mjs`, `render-studio-styles.mjs`):** Added `.studio/prototypes/` as the default local/offline Stage 2A workspace (`canvas` provider) with `tokens.css` + `shell.css` generation (`design --sync-tokens`), screen approval toggles (`design --approve-screen` / `--unapprove-screen` and `POST /api/prototypes/approve`), Canvas vs Focus mode, Desktop/Tablet/Mobile viewport presets, zoom controls, sandboxed `/prototypes/*` serving, and an inline Design System Color Token Editor (`POST /api/design/tokens`).
- **Foldline MCP Integration (`lib/doctor-setup.mjs`, `stage-1c-design.md`, `stage-build.md`):** Added `foldline` as an official design provider and MCP doctor check (dynamic user-account invocation only; zero proprietary prompts/code bundled), documenting `as-is` vs `reference` mode and reduced-motion live backgrounds while keeping FigCraft MCP and Google Stitch MCP as optional fallbacks.
- **PRD Diff, Inline Edit & Multi-Plan (`lib/prd.mjs`, `lib/watch.mjs`, `render-studio-ui.mjs`):** Added `prd --diff` and live `GET /api/prd/diff` + `POST /api/prd/save` endpoints alongside `Diff` and `Edit` controls in `board.html`. Added `plan list` and `plan new --name "<Name>"` to archive completed plans under `.studio/plans/plan-<N>/` without deleting history while keeping schemas, ADRs, Wiki, and DESIGN.md intact.
- **Modular 5x4 Starter Templates + Unrestricted Enterprise Stack (`lib/techstack.mjs`, `stage-1b-architecture.md`):** Added `techstack templates` and `techstack apply-template --stack <id> --db <id>` covering `nextjs-fullstack`, `tanstack-monorepo`, `mobile-monorepo`, `rust-hybrid`, and `rust-pure` paired independently with `mariadb`, `postgresql`, `sqlite`, or `none`, plus explicit Track A2 unrestricted 7-layer consultation with mandatory cross-layer compatibility checks.
- **Incremental Monorepo Index, Phase Checkpoints & Installer Pruning (`studio.mjs`, `scripts/install.mjs`):** Added `index --changed` (Git-scoped incremental scanning with monorepo Wiki page suggestions), `phaseCheckpoint` review notices on `next` stage transitions, and stale-file pruning in `scripts/install.mjs` `copyTree()` preserving `COPY_SKIP_DIRS`.
- **Regression Tests:** Added `tests/v220-regressions.test.mjs` covering templates, PRD diff, Multi-Plan, prototype canvas tokens/approvals, board controls, incremental index, phase checkpoints, and installer pruning.

## [2.1.0] - 2026-12-22

### Changed & Fixed (Quiet, Race-Free Hooks & Single-Instance Watch Startup)
- **Quiet SessionStart Auto-Watch Hooks (`auto-watch-hook.mjs`, `hooks.json`):** Stopped popping browser tabs (`--open`) on every session restart and silenced repeated session-start banner injection when a watch server is already healthy (returns `{}` by default; opt in with `FULLSTACK_STUDIO_HOOK_VERBOSE=1`, `FULLSTACK_STUDIO_HOOK_OPEN=1`, or disable entirely with `FULLSTACK_STUDIO_NO_HOOK=1`). Added an explicit `--platform antigravity` flag in `hooks.json`.
- **Single-Instance Startup Lock & Faster Watch Boot (`lib/watch.mjs`, `lib/common.mjs`):** Added `.watch.starting.lock` coordination in both `auto-watch-hook.mjs` and `studio.mjs watch`, raised `verifyWatchHealth` timeout from 400ms to 1200ms with timeout-reason retry so busy servers are not replaced on duplicate ports, moved the initial state/code scan after `server.listen` binds, exposed `pluginVersion` in `/api/health` and `.watch.json`, added `windowsHide: true` for Windows browser launch, and debounced source-code watch events at 600ms (`.studio/` stays 140ms).
- **Removed Duplicate Global Hooks on Codex & Claude (`scripts/install.mjs`, `rules/AGENTS.md`, `cursor-rules/fullstack-studio.mdc`):** Stopped registering duplicate global hooks in `~/.codex/hooks.json` and `~/.claude/settings.json` when bundled plugin hooks (`hooks/codex-hooks.json`, `hooks/claude-hooks.json`) are already active, and automatically strips legacy Fullstack Studio duplicates while preserving user-managed hooks. Updated plugin rules to start `watch` quietly without `--open`.

### Fixed & Polished (Code Scan, CLI Compact JSON & Stale Messages)
- **Nested Page Detection (`lib/workflow.mjs`):** Updated the page-file matcher to detect nested screen paths (e.g. `frontend/src/pages/auth/LoginPage.tsx`) in `detectedPages`, and cleaned remaining internal `n8n` comments to `Flow Graph`.
- **Windows Lock Retry & Pure Boolean Flags (`lib/common.mjs`):** Added bounded retries for transient Windows NTFS `EPERM`/`EACCES`/`EBUSY` errors inside `withFileLock`, and added `compact`, `skip-existing`, `no-sync`, `reset`, `export-md`, `readiness`, and `sync-from-specs` to `BOOLEAN_FLAGS` (leaving `--status` as a string flag for `adr`/`review`).
- **Compact JSON & Stale Copy Cleanup (`lib/adr.mjs`, `lib/crud.mjs`, `lib/doctor-setup.mjs`, `lib/handoff.mjs`, `lib/reviews.mjs`, `lib/scope.mjs`, `lib/gate.mjs`, `studio.mjs`, `render-studio-ui.mjs`):** Wired `formatJsonOutput()` across the remaining 6 CLI modules plus `watch --status`/`stop`, removed stale `docs/feature-map.md` and `docs/prompt-guide.md` messages from Gate 2A and `--help`, updated `specs --help` to the 3 canonical enterprise docs, and updated the board Glossary for Dual-Track Workflow and FigCraft.
- **Regression Tests:** Added `tests/v210-regressions.test.mjs` covering quiet hooks, concurrent single-instance startup, `pluginVersion` health output, installer hook deduplication, nested page scanning, and `BOOLEAN_FLAGS` parsing.

## [2.0.11] - 2026-12-21

### Added & Redesigned (Dual-Track Workflow + n8n & BPMN Canvas)
- **Dual-Track Workflow (`lib/workflow.mjs`, `lib/common.mjs`, `studio.mjs`):** Split the Workflow tab into **Existing Flow (As-Is)** (`.studio/workflow.json`, prompted during Phase 1A for both new projects and existing repos adopting Fullstack Studio) and **App Flow** (live secret-safe code scan of UI pages, REST/GraphQL/upload endpoints, auth/validation gateways, backend services, database/ERD, and external integrations that updates automatically as code changes). Added `studio.mjs workflow [scan | set-existing | clear-existing]`.
- **Live Code Reactivity (`lib/watch.mjs`):** Added `workflow.json` to `WATCH_SOURCES` and attached source-code watchers across top-level app directories (`src`, `app`, `pages`, `backend`, `frontend`, `server`, `api`, `routes`, `lib`) while ignoring build/secret folders.
- **Authentic n8n + BPMN Visuals & Step-by-Step Animation (`render-studio-styles.mjs`, `render-studio-ui.mjs`):** Replaced idle marching-ants wires and infinite bouncing dots with calm dotted n8n canvas grid, hollow port sockets, orthogonal rounded smooth-step wires, elevated `#workflowLabelsSvg` non-clipping label overlay, authentic rotated **BPMN Diamond Gateways**, **BPMN Lanes** horizontal swimlane toggle, and single-pass emerald execution trace (`Run Flow`) honoring `prefers-reduced-motion`.
- **Docs & Regression Tests:** Updated `stage-1a-discovery.md`, `stage-build.md`, `SKILL.md`, `README.md`, manifests (`2.0.11`), and added `tests/v2011-regressions.test.mjs`.

## [2.0.10] - 2026-12-21

### Added (FigCraft MCP Local Stage 2A/2B Design Option)
- **FigCraft MCP as a First-Class Local/Offline Design Option:** Added FigCraft MCP (`.figcraft/` and `.figcraft/designs/`) alongside Google Stitch MCP (`.stitch/designs/`) and Manual Local Fallback (`signoff --stage 2a-manual`), supporting `figcraft`, `stitch`, `manual`, `auto`, and automatic `hybrid` detection.
- **Unified Design Loader, Sync & Gate 2B (`studio.mjs`, `lib/common.mjs`, `lib/design.mjs`, `lib/gate.mjs`):** Added `figcraftDir`/`figcraftMeta`/`figcraftDesigns` workspace paths, `init --design-provider auto|stitch|figcraft|manual`, `design --provider auto|stitch|figcraft|manual`, combined `designMeta`/`designPages`/`designSync` tracking (backward-compatible status enum), and provider-aware Gate 2B messages.
- **Dependency Doctor & Installer (`lib/doctor-setup.mjs`, `resources/dependencies.json`, `scripts/install.mjs`):** Added `figcraftMcp` detection across JSON and Codex TOML MCP configs (downgrading Stitch recommendation to `optional` when FigCraft is configured) and added `.figcraft` to installer `COPY_SKIP_DIRS`.
- **Live Watch Server & Provider-Aware Design Tab (`lib/watch.mjs`, `render-studio-ui.mjs`):** Watched `.figcraft/` and `.figcraft/designs/`, served `/.figcraft/designs/*` with shared symlink/traversal-safe asset handling, and updated `.studio/board.html` Design tab with dynamic headings, `.figcraft` file pill, per-card provider labels, and copyable FigCraft + Stitch prompts.
- **Documentation & Regression Tests:** Updated `SKILL.md`, `stage-1c-design.md`, `stage-build.md`, `design-md-template.md`, `prd-template.md`, `rules/AGENTS.md`, `cursor-rules/fullstack-studio.mdc`, and `README.md` with FigCraft tutorials; added `tests/v2010-regressions.test.mjs`.

## [2.0.9] - 2026-12-21

### Consolidated & Cleaned Up (3-Layer Document Deduplication)
- **Plugin Reference & Resource Consolidation:** Removed 12 redundant files (`stage-1-planning.md`, `cli-reference.md`, `techstack-presets.md`, `design-consultation-guide.md`, `hooks-template.json`, `feature-map-template.md`, `prompt-guide-template.md`, and the 5 small `stage-2..6` files). Added two focused guides (`stage-build.md` for Stages 2–4 and `stage-verify-release.md` for Stages 5–6), folded starter stack combos into `stage-1b-architecture.md`, folded taste/palette/library tables into `stage-1c-design.md`, and added the Knowledge Stores boundary table to `SKILL.md`.
- **Single-Source `.studio/` (Zero Auto-Generated Markdown Mirrors):** Stopped auto-writing the 9 redundant `.md` mirror files (`BOARD.md`, `ROADMAP.md`, `ERD.md`, `LESSONS.md`, `ADR.md`, `SCOPE.md`, `GOVERNANCE.md`, `HANDOFF.md`, `REVIEWS.md`) on default commands. `board.html` renders all views directly from canonical JSON in memory; static Markdown mirrors remain opt-in via `node studio.mjs board --export-md` (or alias `export-md`).
- **Metadata-Only `prd-versions.json` (`lib/prd.mjs`, `render-studio-ui.mjs`):** Stopped duplicating full `PRD.md` bodies on every edit. Revision entries now store `{ versionNumber, appVersion, label, createdAt, summary, source, hash, chars }` (capped at 30 entries) and automatically strip legacy `markdown` fields on the next dirty write.
- **3-Document Enterprise Specs & Legacy Compatibility (`lib/specs.mjs`, `lib/governance.mjs`, `lib/traceability.mjs`):** Consolidated `00-index.md` + `01-brd.md`..`08-drp.md` into 3 canonical documents: `01-requirements.md` (BRD + SRS), `02-architecture-api.md` (SAD + API; `SD-01..SD-06`), and `03-ops-release.md` (Test + Deploy + Runbook + DRP; `SD-07`). Legacy 8-file workspaces remain readable, auditable, and syncable with `checklist --sync-from-specs`.
- **Lean `vibepack` (`lib/vibepack.mjs`, `resources/agents-template.md`):** Removed `docs/feature-map.md` and `docs/prompt-guide.md`; `vibepack` now scaffolds and audits a single root AI contract (`AGENTS.md` or existing `GEMINI.md`).
- **Professional GitHub `README.md` Overhaul:** Rewrote `README.md` from 32 KB down to ~10 KB with accurate v2.0.9 layouts, badges, and concise command tables.

## [2.0.8] - 2026-12-21

### Improved (C4 Architecture View & Foundation Band)
- **Sequential C4 Runtime Pipeline & Foundation Separation (`lib/techstack.mjs`, `resources/techstack-schema.json`):** Refactored `fullstack-server`/`fullstack-monorepo` topology from parallel `frontend -> api` + `frontend -> auth` wires into a clean sequential request pipeline (`frontend -> [ingress] -> api -> auth -> backend -> database`). Marked `deploy-testing` with `band: "foundation"` and removed downstream runtime arrows to `deploy-testing` across all 5 topologies (`local-first`, `static-site`, `baas-serverless`, `monolith-ssr`, `fullstack-server`).
- **Automatic Edge & Ingress Placement (`lib/techstack.mjs`):** Detected `Cloudflare Tunnel`, `Caddy`, and `Nginx` now appear in a dedicated `ingress` node positioned at the entry point (col 2, before API) instead of behind the backend in `deploy-testing`, avoiding duplicate entries.
- **2-Zone Architecture Canvas & Non-Clipping Wire Labels (`render-studio-ui.mjs`, `render-studio-styles.mjs`):** Split the Architecture canvas into a **Runtime Request Flow** zone (with connection-accurate `.wf-port` rendering and wider `148px` column spacing) and a dashed **Infrastructure, Testing & Deployment Foundation** band at the bottom. Added an elevated `#techStackLabelsSvg` overlay (`z-index: 5`) with 22-char truncation + full `<title>` tooltips so edge labels never clip behind cards, plus runtime-only wire filtering for legacy `.studio/techstack.json` files.
- **Compact JSON on `techstack` CLI (`lib/techstack.mjs`):** Wired `formatJsonOutput()` so `techstack --detect --compact --json` emits minified single-line JSON.

## [2.0.7] - 2026-12-21

### Performance & Token Optimization
- **Slimmer Always-Loaded Cursor Rule & Deduplicated Hook Output (`cursor-rules/fullstack-studio.mdc`, `scripts/auto-watch-hook.mjs`):** Trimmed `cursor-rules/fullstack-studio.mdc` from 3,194 chars (~799 tokens) to under 1,450 chars (~360 tokens) to match `rules/AGENTS.md`. Separated the Claude/Codex `SessionStart` hook banner (`systemMessage`) from the compact AI instruction (`hookSpecificOutput.additionalContext`) instead of emitting the same paragraph twice.
- **Deduplicated Stage Guides & Templates (`SKILL.md`, `resources/techstack-presets.md`, `references/stage-1-planning.md`, `stage-1c-design.md`, `stage-2-frontend.md`..`stage-6-deploy.md`, `resources/agents-template.md`):**
  - `SKILL.md`: 8,289 -> 5,135 chars (~38% smaller).
  - `resources/techstack-presets.md`: 9,441 -> 4,695 chars (~50% smaller, keeping the 8-combo starter table and linking to `stage-1b-architecture.md`).
  - `references/stage-1c-design.md`: 5,300 -> 2,511 chars (~53% smaller, referencing `design-consultation-guide.md`).
  - `references/stage-1-planning.md`: 2,427 -> 1,601 chars (~34% smaller).
  - `references/stage-2-frontend.md`..`stage-6-deploy.md`: 20,108 -> 10,501 chars (~48% smaller combined), fixing the broken recovery anchor link in `stage-3-backend.md`.
  - Updated `resources/agents-template.md` so `docs/feature-map.md` no longer mentions removed data-entity tables.
- **Full `--compact` CLI Mode & Minified `--compact --json` (`lib/common.mjs`, `studio.mjs`, `lib/gate.mjs`, `lib/audit.mjs`, `lib/prd.mjs`, `lib/design.mjs`, `lib/erd.mjs`, `lib/governance.mjs`, `lib/specs.mjs`, `lib/context-pack.mjs`):** Added `formatJsonOutput()` so `--compact --json` emits single-line minified JSON instead of 2-space pretty-printed payloads. Extended compact text output to `next`, `get`, `roadmap`, and `workers`.
- **Leaner Context Packs (`lib/context-pack.mjs`):** Omitted skipped ERD headings on `prototype` and table-free `frontend` tasks while keeping section numbering contiguous, and omitted duplicated `markdown` bodies from `context --compact --json` output (returning `chars` + `outPath`; non-compact `context --json` remains unchanged for compatibility).

## [2.0.6] - 2026-12-21

### Cleaned Up & Improved (Internal Overlap Cleanup)
- **Duplicate Skill Detection & Installer Deduplication (`lib/doctor-setup.mjs`, `scripts/install.mjs`):** `inspectDependencies()` and `doctor` now detect redundant standalone copies (`~/.agents/skills/fullstack-studio`, `~/.gemini/config/skills/fullstack-studio`) sitting alongside plugin installs. Added `--dedupe-skills` to `scripts/install.mjs` to skip creating duplicate standalone copies and remove existing redundant ones when a plugin install is active (default behavior preserved for backward compatibility).
- **Single-Source Enterprise Specs & Lean Vibe Pack Templates (`lib/specs.mjs`, `resources/feature-map-template.md`, `resources/prompt-guide-template.md`):** Added a **Single-Source Ownership Matrix** to `docs/specs/00-index.md`, narrowed `01-brd.md` (ROI KPIs, sponsors, budget), `02-srs.md` (formal traceable catalog & RBAC criteria), and `03-sad.md` (canonical `SD-01..SD-06`) away from duplicating `.studio/PRD.md`, trimmed `feature-map-template.md` to Mermaid flow + external integrations, and trimmed `prompt-guide-template.md` to project-specific verification commands and boundaries.
- **Canonical Spec-to-Checklist Sync (`lib/governance.mjs`):** Added `checklist --sync-from-specs [--force]` to deterministically mark `SD-01..SD-07` `pass` from finalized `docs/specs/03-sad.md` (`SD-01..SD-06`) and `08-drp.md` (`SD-07`) when required anchors exist and zero placeholders remain, while never self-approving human-reviewer-owned `RQ-01..RQ-06`. Clarified the 3-moment lifecycle (`SD-*` Blueprint -> `SEC-*` Pre-Deploy -> `PD-*` Live Post-Deploy) in `GOVERNANCE.md`.
- **Unified `check` CLI & Grouped Help Surface (`studio.mjs`, `references/cli-reference.md`):** Extended `check` to handle `--stage 1|2a|2b|3|4|5|6|post-deploy|6b` and `--readiness` alongside existing Stage 1 checks+sync, grouped `--help` into 4 canonical sections (`Setup & Planning`, `Backlog & Execution`, `Verification & Governance`, `Dashboard & Utilities`), and documented legacy aliases (`feature`, `task`, `trace`, `stop`) on a single compatibility line without breaking them.
- **Knowledge Store Boundaries (`lib/handoff.mjs`, `references/cli-reference.md`, `references/enterprise-governance.md`, `SKILL.md`):** Added a crisp 5-store ownership boundary table (`adr`, `handoff`, `lesson`, `notes`, `wiki`) and scope note in `HANDOFF.md` while keeping `SKILL.md` and `rules/AGENTS.md` inside v2.0.5 token budgets.

## [2.0.5] - 2026-12-18

### Performance & Token Optimization
- **Slim Always-Loaded Rules & Modular Skill Docs (`rules/AGENTS.md`, `SKILL.md`, `references/cli-reference.md`, `references/enterprise-governance.md`):** Reduced always-loaded `rules/AGENTS.md` by ~70% and core `SKILL.md` by ~65%, moving full CLI flag documentation and `--profile enterprise` governance rules to on-demand reference files.
- **On-Demand Stage 1 Phase Split (`references/stage-1-planning.md`, `stage-1a-discovery.md`, `stage-1b-architecture.md`, `stage-1c-design.md`, `stage-1d-backlog.md`):** Split the monolithic Stage 1 guide into four incremental phase guides behind a lean hub, cutting initial Stage 1 prompt load by ~65–70%.
- **Compact CLI Output (`--compact` / `FULLSTACK_STUDIO_COMPACT=1` in `lib/common.mjs`, `studio.mjs`):** Added global `--compact` flag so `printVisualCard()` emits concise 1-line/bullet output without ASCII borders across all commands.
- **Single-Call Stage 1 Verification & Batch Backlog Import (`studio.mjs`, `lib/crud.mjs`):** Added `studio.mjs check --stage 1 [--strict] [--compact] [--json]` (replaces 9 sequential Stage 1 validation commands while syncing `ROADMAP.md` and `board.html`) and `studio.mjs backlog import --file <path.json> [--stdin] [--skip-existing] [--compact]` (atomically imports Epics, Stories, and Sub-tasks in 1 locked write).
- **Lean Standard Profile & Layer-Aware Context Packs (`lib/gate.mjs`, `lib/context-pack.mjs`):** Made Vibe Pack advisory in `--profile standard` (still strictly blocking in `--profile enterprise`), filtered Context Pack PRD excerpts and ERD tables by task layer (`prototype`/`frontend` skip unrelated ERD dumps; `backend`/`integration` focus on ERD + Ch. 6 NFRs), capped ADRs at 5 most relevant, and tightened default PRD excerpt cap to 1,800 chars.

## [2.0.4] - 2026-12-17

### Fixed & Changed
- **Critical Unreviewed & Orphaned Review Enforcement (`lib/reviews.mjs`, `lib/gate.mjs`, `lib/audit.mjs`):** `summarizeBehavioralReviews()` now evaluates every cataloged critical requirement individually (from `PRD.md`/`02-srs.md` `[CRITICAL]`/`critical`/`P0` markers or `review add --critical`), placing unreviewed critical IDs directly into `criticalOpen` (`status: "not-reviewed"`) and `unreviewedCritical[]`. Out-of-catalog / orphaned reviews are tracked separately (`orphanedReviews[]`) and can no longer make unreviewed critical requirements appear covered in Enterprise Gate 6. Standard profile keeps transparent advisories.
- **Post-Test Scope Re-evaluation & Concurrency Guard (`studio.mjs`):** `complete` re-evaluates `evaluateTaskScopeDiff()` and reloads `scope.json` under `.tasks.lock` **after** `--test-cmd` executes (while keeping the task lock released during the command itself) so protected/undeclared changes caused by the test script or concurrent activity are detected before committing `done`. Completion also verifies task status, worker ownership, `startedAt`, and baseline timestamp match the pre-command snapshot to prevent stale overwrites.
- **Bidirectional Dirty Baseline Diff (`lib/scope-diff.mjs`):** `evaluateTaskScopeDiff()` now checks `baseline.dirtyEntries` against current `git status` in both directions, surfacing `baselineDisappeared[]` and `baselineChangesUncertain[]` when pre-existing dirty files return to HEAD, change staging status, disappear, or become ignored—marking `status: "unverifiable/ambiguous"` instead of silently claiming `clean`.
- **Explicit Task Lifecycle & Baseline Protection (`studio.mjs`):** `start` rejects already-`doing` tasks unless `reset` is run first (or `--force --override-reason "<why>"` is logged); `retry` requires `failed` status (with bounded retry notice at attempt `>= 3`); normal `complete` requires `doing` status unless explicit `--force --override-reason "<why>"` is recorded.
- **Refined Evidence Classification & Full `NFR-*` Catalog Support (`lib/traceability.mjs`, `render-studio-ui.mjs`):** Added `NFR-\d+` to requirement catalog extraction with boundary-safe matching (`NFR-1` never hits `NFR-10`). Separated `declaredRefs`, `resolvedLocalRefs`, `brokenLocalRefs`, `unverifiableExternalRefs` (offline mode does not fetch URLs), `cli-executed`, `reported`, `skipped`, and `legacy`. Missing local test files no longer yield `hasEvidence: true` and block Enterprise Gate 6 on critical requirements.
- **Exception Lifecycle Policy & Manual Stage 2A Fallback (`lib/reviews.mjs`, `lib/gate.mjs`, `studio.mjs`, stage references, `SKILL.md`):** Behavioral exceptions require explicit `--owner`, named human `--by "<approver>"` (no `"user"` default or AI self-approval), and either `--expires "YYYY-MM-DD"` or explicit `--no-expiry`; legacy exceptions missing those fields are flagged `legacy-incomplete` and do not satisfy Enterprise Gate 6. Added `1A.1b Rebuild, Replacement & Data Boundary Checkpoint` (`stage-1-planning.md`), bounded automatic recovery (`stage-5-testing.md`), Stitch network/consent clarity (`stage-2-frontend.md`, `SKILL.md`), and `signoff --stage 2a-manual` fallback for Gate 2B when Stitch is absent/declined without faking missing screens.

## [2.0.3] - 2026-12-17

### Added & Changed
- **Artifact Audit vs. Behavioral Convergence Attestation (`lib/reviews.mjs`, `lib/audit.mjs`, `lib/gate.mjs`):** `audit --converge` explicitly labels its automated output as `artifact-metadata` checks with a non-semantic disclaimer and separates `testExecutionSummary` (`executed`, `reported`, `skipped` as explicit risk/exception, `legacy`). Added `studio.mjs review [add|exception|list]` storing behavioral attestations (`.studio/reviews.json` & `REVIEWS.md`) with requirement status (`satisfied|partial|missing|contradicts|unverifiable`), implementation/test refs, reviewer (attestor), timestamp, source (`manual-review|agent-reported`), and expiring exceptions. Enterprise Gate 6 blocks when behavioral reviews are absent (no auto-pass for legacy enterprise projects) or critical items lack satisfaction/active exception; Standard profile keeps non-blocking warnings. `appendConvergeTasks()` now tracks `gapKey` for idempotent `CT-xx` creation.
- **Explicit Requirement → Task → Test/Evidence Traceability (`lib/traceability.mjs`, `lib/crud.mjs`, `audit --traceability`):** Added structured `requirementIds[]`, `testRefs[]`, `evidenceRefs[]`, `technicalOnly`, `readinessPlan`, and `filesUnknownReason` fields via `story add`, `subtask add`, and `studio.mjs link <ref>`, plus lightweight `studio.mjs readiness`. Boundary-safe regex matching ensures `FR-1` never matches `FR-10`, while legacy text-only matches are explicitly labeled `inferred/legacy`.
- **Actual Scope Change Detection & Hardened Evidence (`lib/scope-diff.mjs`, `studio.mjs`):** `start` and `retry` capture a non-secret Git working-tree baseline (`scopeBaseline`) ignoring `.studio/` and `.kanban/`. `complete` and `scope-check <ref>` classify declared, undeclared, renamed, deleted, concurrent-ambiguous (`unverifiable/ambiguous`), and non-Git (`unverifiable`) states against `.studio/scope.json`. Enterprise mode blocks unapproved scope violations on `complete` unless `--override-scope --override-reason "<why>"` leaves a logged audit trail; Standard warns transparently. CLI `--test-cmd` execution records Git commit, dirty-tree status, and secret-redacted diagnostic summaries (`redactSecretText`).
- **UI & Board Updates (`render-studio-ui.mjs`):** Added the `Verification & Traceability` governance tab (displaying the 6-card separation matrix and Requirement Matrix) plus task badges/drawer blocks for `Scope Violation`, `Undeclared Files`, `Scope Unverifiable`, `Tests Skipped (Risk)`, and secret-free evidence metadata while keeping `.kanban/` and pre-v2.0.2 legacy proof support intact.

### Documented Limitations
- Automated artifact checks do not prove behavioral satisfaction; behavioral reviews are attestations, not verified reviewer identities or automated semantic proofs.
- `--test-cmd` executes in the user shell (`shell: true`) and is not sandboxed; run only trusted commands.
- Actual file change detection relies on Git status/diff baselines and is a detection/guard mechanism, not a filesystem sandbox. Concurrent agents editing outside their declared files produce `unverifiable/ambiguous`, and non-Git repositories report `unverifiable`.

## [2.0.2] - 2026-12-17

### Fixed & Changed
- **Exclusive Cross-OS Locking for `tasks.json` & Outputs (`lib/common.mjs`, `lib/crud.mjs`, `lib/audit.mjs`, `studio.mjs`):** Added `withFileLock` / `withTasksLock` (`<studio|kanban>/.tasks.lock` with PID liveness and stale-lock recovery plus exit/fail cleanup) around all read-validate-mutate-save cycles (`init`, `epic`/`story`/`subtask`, `audit --create-tasks`, `start`, `complete`, `fail`, `retry`, `reset`, `signoff`, `board`) and switched Markdown/HTML renders (`writeBoard`, `writeRoadmap`, `writeErdMd`, `writeLessonsMd`, `board.html`) to `writeFileAtomic` so concurrent agents never lose task state or collide without rejection. Legacy `.kanban/` projects share the same lock path automatically via `paths.dir`.
- **Non-Destructive Change Request Approvals & Legacy `scope.json` Recovery (`lib/scope.mjs`):** Stopped removing base `readOnlyPaths` or mutating `allowedPaths` when approving `CR-xx`; `checkScopeAccess()` evaluates base rules together with active `status === "approved"` CRs, so `cr reject` revokes access while respecting any other active CR on overlapping paths. For legacy `scope.json` (`v1`) approvals that previously removed base protection, `cr reject` safely restores matching brownfield `readOnlyPaths` present on disk (`restoredRules`) and emits clear `legacyDiagnostics` with exact `scope --add-readonly` / `scope --remove-allowed` fix commands when the original rule cannot be inferred safely.
- **Real CLI Test Execution & Honest DoD (`studio.mjs`, `render-studio-ui.mjs`):** `complete --test-cmd "<cmd>"` now executes the command from the project root (`shell: true`) outside the task lock and transitions the sub-task to `done` only when `exitCode === 0` (preserving previous status and printing diagnostic output on non-zero exit, missing executable, or signal). `--test-proof` continues recording agent/user-reported proof (`source: "reported"`), `--skip-tests` now strictly enforces non-empty `--skip-reason` (`--force` bypass remains separate), and `board.html` distinguishes `Tests Executed`, `Proof Reported`, `Tests Skipped`, and untouched pre-v2.0.2 `Legacy Proof` records without retrofitting verification flags.
- **Official Codex Marketplace Registration (`.agents/plugins/marketplace.json`, `scripts/install.mjs`):** Updated repository and user `~/.agents/plugins/marketplace.json` entries to use `./` (repo) and `./.codex/plugins/fullstack-studio` (installed user home) relative to the marketplace root, `policy: { installation: "AVAILABLE", authentication: "ON_USE" }`, and `category: "Productivity"`, upgrading existing `fullstack-studio` entries in place while preserving unrelated plugins.

## [2.0.1] - 2026-12-17

### Added
- **Deterministic Markdown Fence, Git `.env` & Enterprise Anchor Audits (`lib/audit.mjs`, `lib/specs.mjs`, `lib/gate.mjs`):** `scanDocMarkers()` now detects unclosed `` ``` `` and `~~~` Markdown fences; `auditGitEnvHygiene()` flags `.env*` files tracked by Git (`git ls-files`) and missing `.gitignore` `.env` rules across `audit --consistency`, `audit --converge`, `audit --security`, and Gate 6; and `auditEnterpriseSpecs()` verifies required domain anchors (`STRIDE`, `3-2-1-1-0`, `MFA` in `03-sad.md`; `RTO`, `RPO` in `08-drp.md`, unless marked `N/A`).
- **Reviewer-Owned Requirements Quality Checklist (`RQ-01..RQ-06` in `lib/governance.mjs`, `lib/gate.mjs`):** Added `RQ-01`..`RQ-06` marked `human-reviewer` owned, requiring `--reviewer "<human-name>"` on `--pass`/`--na`, blocking AI/agent self-approval (`ai`, `agent`, `bot`, `claude`, `gemini`, `codex`, `cursor`, etc.), and enforcing `RQ-01..RQ-06` in Enterprise Gate 2A.
- **Discovery 1A Compliance, Web Presence & Quick-Default Protocol (`references/stage-1-planning.md`, `SKILL.md`):** Added explicit regulatory compliance (`UU PDP`, `GDPR`, `PCI-DSS`, `HIPAA`) and data retention questions in Cluster 2, public web CTA/SEO/analytics checks in Cluster 4 (skipped cleanly on `--no-ui`), portable multi-harness question guidance (`ask_question` / `AskUserQuestion` / `request_user_input`), and the low-risk `"default"` / `"default untuk sisanya"` shortcut (excluding high-risk security/compliance/DR decisions).

## [2.0.0] - 2026-12-17

### Added
- **Tiered Documentation Profiles (`--profile standard|enterprise`) & `docs/specs/` (`lib/specs.mjs`):** Added `node studio.mjs specs [--init [--subset ...]] [--list] [--check --strict] [--sync-index]` generating `00-index.md` plus 8 industry-standard specs (`01-brd.md` BRD, `02-srs.md` SRS, `03-sad.md` SAD with STRIDE & 3-2-1-1-0 backup architecture, `04-api-spec.md` API Spec, `05-test-plan.md` Test Plan, `06-deployment-plan.md` Deployment Plan, `07-operations-runbook.md` Operations Runbook, and `08-drp.md` Disaster Recovery Plan) while keeping `.studio/*.json` as Single Source of Truth.
- **Mechanical Scope Guard & Change Requests (`lib/scope.mjs`):** Added `node studio.mjs scope` and `node studio.mjs cr [add|approve|reject|list]` backed by `.studio/scope.json` and `.studio/SCOPE.md`, plus `--protect-existing` brownfield read-only auto-detection (`docs/design`, `prisma`, `drizzle`, `.stitch/designs`, etc.). `studio.mjs start` and `retry` block tasks targeting protected paths until an approved `CR-xx` unlocks them.
- **Cross-Document Consistency, Clarification & Convergence Audits (`lib/audit.mjs`, `lib/common.mjs`):** Added `node studio.mjs audit [--consistency | --converge | --security | --all] [--create-tasks] [--strict]` to detect unresolved `[NEEDS CLARIFICATION]`, `[Fill:]`, broken relative links, secret leaks (`detectSecretLeaks`), requirement ID traceability, and docs-to-code convergence gaps (appending `CT-xx` tasks).
- **Security Design, Web Launch (`WL-01..WL-20`), Pre-Deploy & Post-Deploy Gates (`lib/governance.mjs`, `lib/gate.mjs`):** Added `node studio.mjs checklist` supporting `SD-01`..`SD-07`, `WL-01`..`WL-20` (auto-N/A for `--no-ui`), `SEC-01`..`SEC-05`, `PD-01`..`PD-05`, and `--waive` clarification waivers; upgraded Gate 2A and Gate 6; and added `gate --stage post-deploy` (`6b`) requiring 0-error backup restore drill evidence and live web verification.
- **Offline Append-Only Session Handoffs & Board Views (`lib/handoff.mjs`, `lib/context-pack.mjs`, `render-studio-ui.mjs`, `watch.mjs`):** Added `node studio.mjs handoff [add|list]` (`.studio/handoff.json` & `HANDOFF.md`) with secret-leak rejection, automatic injection of Scope Guard boundaries and latest Session Handoff into `context <ref>` packs, live SSE watching of `docs/specs/`, and two new `Project Contents` views (`Governance & Scope` and `Enterprise Specs`) in `.studio/board.html`.

## [1.5.4] - 2026-12-16

### Added
- **Node-Graph `Workflow` Tab (`lib/workflow.mjs`, `render-studio-ui.mjs`, `watch.mjs`):** Added a dedicated `Workflow` view parsing Mermaid flowcharts (subgraphs, decision branches, database stores, external dashed links, loop-back edges) and plain Markdown arrow chains from `blueprint.md`, `docs/blueprint.md`, `docs/feature-map.md`, or embedded PRD diagrams with interactive **Run Flow** step tracing and live SSE watching.
- **Phase 1C Consultation Guide & Live Theme Previews (`resources/design-consultation-guide.md`, `stage-1-planning.md`, `render-studio-ui.mjs`):** Added screenshot/URL visual inspiration intake (strictly non-cloning), optional `Light`/`Dark`/`System` theme mode, plain-language Taste Dials (`1-10`), 5 WCAG-AA-verified Color Mood Starters, stack-aligned UI Component Library and Icon Set consultation tables, and live Light/Dark token preview cards on the `Design` view.
- **Vibe Pack Scaffold & Explicit Stage 1 Sign-Off (`lib/vibepack.mjs`, `studio.mjs`, `gate.mjs`, `lib/context-pack.mjs`):** Added `node studio.mjs vibepack --init|--check --strict` (respecting existing `GEMINI.md` without creating `AGENTS.md`), `node studio.mjs signoff --stage 1`, stricter Gate 2A checks for ADRs/techstack/files/sign-off, and `DESIGN.md` spec injection inside frontend Context Packs.

### Changed
- **Streamlined Board Header & Sidebar Focus (`render-studio-ui.mjs`, `render-studio-styles.mjs`):** Focused the top bar on 5 canvas views (`Roadmap`, `Workflow`, `Architecture`, `ERD`, `Kanban`) while keeping `PRD`, `Design`, and `Wiki` inside the `Project Contents` panel and collapsed icon rail, and moved the Live/Offline status indicator inline beside the project title with borderless styling.
- **Interactive Swarm Arena & 7 Non-Overlapping Specialists (`lib/agents.mjs`, `render-studio-ui.mjs`):** Consolidated 12 overlapping specialist roles into 7 clear roles (`frontend`, `mobile`, `backend`, `data`, `ai-ml`, `qa`, `devops`) with backward-compatible aliases, replaced the boxy crew strip with an interactive orbital Swarm Coordinator + dispatch preview, and hid specialists cleanly when no tasks are `doing`.
- **`antislop-ui` Hierarchy Polish & Token/Contrast Upgrades (`render-studio-styles.mjs`, `lib/design.mjs`, `lib/prd.mjs`):** Removed redundant shadows and nested boxes from static sidebar and stack cards while preserving the dot-grid canvas theme, separated Light/Dark contrast checks plus CTA contrast validation, added Tailwind v4 `oklch(...)` / shadcn HSL token extraction, and tightened PRD Non-Goals and `--no-ui` Chapter 5 audits.

## [1.5.3] - 2026-12-16

### Added
- **Interactive Layer-by-Layer Phase 1B Consultation & Hosting Interview (`stage-1-planning.md`, `techstack-presets.md`):** Replaced upfront preset pitching with an educational layer-by-layer consultation across Frontend, Backend, API/Integration, Auth/Validation (+ Core API & RBAC Matrix), Database & Storage (explicitly evaluated against earlier chosen stack layers), and Hosting/Deployment targets (VPS + Docker, Homelab, Managed PaaS/Serverless, Shared Hosting/cPanel, Store/Desktop), followed by a mandatory **Architecture & Data Summary** confirmation checkpoint and explicit Track A (New) vs. Track B (Existing + Account/Auth guardrail) flows.
- **Explicit ERD Engine Lock, Relation FK Auto-Sync & Strict Audits (`erd.mjs`, `crud.mjs`, `studio.mjs`):** Added `node studio.mjs erd set-engine --engine "<Engine|None>" --reason "..."`, automatic child column `fk`/`onDelete` mirroring in `erd add-relation`, and `--check --strict` enforcement rejecting placeholder `Not chosen yet` engines, non-`None` engines with zero tables, missing relation comments, and unsynced relation foreign keys.
- **ADR Baseline Gate & `adr supersede` (`adr.mjs`, `gate.mjs`):** Added `node studio.mjs adr supersede --id <ADR-id> [--by <new-id>]` and updated Stage 2A Gate advisories so uncustomized `001-architecture-baseline.md` scaffolds still prompt for real stack/database/auth/hosting ADRs.
- **Per-Stack Architecture Map Cards (`render-studio-ui.mjs`, `render-studio-styles.mjs`):** Upgraded `.wf-node` cards on `.studio/board.html` (`Architecture`) to display each chosen technology individually with its icon, name, and plain-language role alongside connection wires.

### Changed
- **PRD-Driven Tech Stack Detection & Cleanup (`techstack.mjs`):** Ordered PRD Chapter 6 updates before `techstack --sync` on New Projects, expanded word-boundary PRD detection across all 7 stack layers plus hosting targets (`Homelab`, `Coolify/Dokploy`, `VPS`, `Railway`, `Fly.io`, `cPanel`), handled `None` DB engines cleanly, and removed project-specific external API coupling.

## [1.5.2] - 2026-12-16

### Added
- **Ordered Stage 1 Planning (Phases 1A–1D) & Structured Interview Protocols (`stage-1-planning.md`):** Reorganized Stage 1 into forward-flowing Phases `1A` (Context Scan & 5-cluster Discovery Interview + 2-cluster fast-track -> Discovery Brief sign-off -> PRD Ch. 1–4 & 7), `1B` (Uniform 7-layer stack, commented ERD, ADRs -> PRD Ch. 6), `1C` (4-cluster intensive Design interview -> `DESIGN.md` -> PRD Ch. 5), and `1D` (Vibe Pack, atomic backlog, `gate --stage 2a --strict`, final sign-off, and fresh-session Context Packs).
- **`DESIGN.md` Reference Fields & Custom Design Audit (`design-md-template.md`, `design.mjs`):** Added `Visual References (Likes)`, `Anti-References (Dislikes)`, `Device & Real-World Context`, and `Default Theme Mode` to Section 1; replaced generic auto-filled Section 8 screen text with placeholders in `design --init`; warned under `--strict` on uncustomized generic Section 8 scaffolds; and surfaced non-blocking advisories for missing references or untouched default palettes.
- **Stage 2A Gate Artifact Advisories (`gate.mjs`):** Added non-blocking Stage 2A advisories when `.studio/techstack.json` layers are empty, `docs/feature-map.md` is missing, or `DESIGN.md` emits advisories.

### Changed
- **Workspace Rules & Prompt Guide Alignment:** Updated `SKILL.md`, `rules/AGENTS.md`, `cursor-rules/fullstack-studio.mdc`, `stage-2-frontend.md`, and `resources/prompt-guide-template.md` to enforce Stage 1 interviews and sign-off before coding, harmonize the 7 tech-stack layers across planning docs and `techstack-presets.md`, and treat `DESIGN.md` as already drafted in Phase 1C before Stage 2A.

## [1.5.1] - 2026-12-15

### Added
- **PRD Engineering Rigor Sub-sections & Honest Quality Audit (`prd --check`):** Added `Background & Business Opportunity` + `Glossary` (Chapter 1), `Assumptions, Constraints & Dependencies` + tracked `Open Questions` (`[OQ-1]`) (Chapter 3), stable Requirement/AC IDs (`F1-AC1`) (Chapter 4), and measurable `Non-Functional Requirements` (Chapter 6) to `prd-template.md`, `studio.mjs init`, and `auditPrd()`.
- **Strict Open-Question & Measurable-NFR Gates:** Unresolved Chapter 3 Open Questions and unmeasurable Chapter 6 NFR sections now fail `prd --check --strict` and `gate --stage 2a --strict` (without breaking legacy 7-chapter PRDs).
- **Vague Criteria & Rigor Advisories:** Scoped Chapter 4 Acceptance Criteria parsing away from Chapter 3 checkboxes, flagged unmeasured subjective terms (`DEFAULT_VAGUE_AC_TERMS`) and missing traceability IDs as non-blocking advisories with transparent scoring (`< 100` until resolved), and surfaced open-question/vague counts in `board.html` PRD view.

### Changed
- **Per-stage reference guides:** Split `stage-3-6-build-ship.md` into `stage-3-backend.md`, `stage-4-integration.md`, `stage-5-testing.md`, and `stage-6-deploy.md` (Stage 2A and 2B stay together in `stage-2-frontend.md`). The failed-task recovery and self-learning loop now lives in `stage-5-testing.md` and applies to Stages 2B to 5. `SKILL.md` links were updated.
- **Context Pack (`context-pack.mjs`) & PRD Wording:** Included Chapters 3 and 6 automatically in fresh-session Context Pack PRD excerpts (`maxChars` increased to `2400`) and replaced "business/industry standard" 7-chapter phrasing with accurate requirements-engineering wording.

## [1.5.0] - 2026-12-13

### Added
- **Industry-Standard Agile & Architecture CLI (`epic`, `story`, `subtask`, `adr`, `context`):** Added `studio.mjs epic add` (alias `feature add`), `studio.mjs story add` (`"As a..., I want..., so that..."` User Stories with Acceptance Criteria), `studio.mjs subtask add --kind foundation|feature|revision` (alias `task add`), `studio.mjs adr [--init | add | list]` for Architecture Decision Records (`.studio/adr/` + `.studio/ADR.md`), and `studio.mjs context <subtask-ref|epic-id>` generating compact fresh-session Context Packs (`.studio/context/<ref>.md`) to prevent context poisoning.
- **Definition of Done (DoD) Test Gate on `complete`:** Code-layer Sub-tasks (`frontend`, `backend`, `integration`, `testing`) now require `--test-proof "<summary>"` or `--test-cmd "<cmd>"` on completion (unless explicitly bypassed with `--skip-tests --skip-reason "<why>"`), recording verification metadata and displaying `Tests Verified` / `Tests Skipped` badges on Kanban cards and in the Sub-task drawer.
- **ADR Document Viewer in `board.html`:** Surfaced `.studio/ADR.md` and individual ADR records under `Plan -> Documents -> Architecture Decisions (ADR)` in the right sidebar TOC and `#view-doc`.

### Changed
- **Unified Workflow Canvas & Node-Card Redesign (`render-studio-styles.mjs`, `render-studio-ui.mjs`):** Unified all 7 workspace views + ADR under a consistent warm-charcoal / light-slate dot-grid workflow canvas (`#1b1b22` dark / `#f6f6f9` light) and coral-vermilion accent palette (`#ff6d5a` / `#d93b27`), WCAG AA verified across every surface, text, border, and focus ring (`antislop` + `antislop-human` compliant).
- **Industry-Standard UI & Workflow Terminology:** Standardized visible labels and guides across `Roadmap` (`Epics`, `User Stories`, `Milestones`, `Foundation (Sprint 0)`), `Architecture` (replacing generic `Tech Stack` label while preserving `data-view="techstack"` and internal aliases), `Kanban` (`Sub-tasks`, `Test Proof`), `Quality Gates` (`lib/gate.mjs`), and `SKILL.md` / reference guides (fresh-session context boundaries after PRD & Planning, plus early Stage 3 CI/CD setup).

## [1.4.1] - 2026-12-13

### Added
- **New vs. Existing Project Auto-Detection (`projectType` & `hasUi`):** `studio.mjs init` now detects greenfield vs. brownfield repositories automatically (`--mode new|existing`, `--no-ui`, `--api-only`) and persists `projectType` and `hasUi` in `tasks.json`, `status --json`, and live board payloads.
- **Mode-Aware & UI-Aware Stage Gates (`lib/gate.mjs`):** `studio.mjs gate` now requires reverse-planning (`summaries.json` + `.studio/wiki/`) on `existing` repositories and cleanly bypasses `DESIGN.md`/Stitch screen blockers for non-UI or backend-only changes (or `--skip-ui`).
- **Reverse-Engineering for Existing ERD & Design Tokens (`lib/erd.mjs`, `lib/design.mjs`):** Added zero-dependency `studio.mjs erd --detect` / `--sync` (extracting tables, columns, keys, and relations from Prisma, Drizzle, and SQL migration files) and `studio.mjs design --detect` (extracting CSS custom properties, Tailwind hex palettes, and fonts into `design --init`).

### Changed
- **Stage Workflow Guides (`stage-1-planning.md`, `stage-2-frontend.md`, `stage-3-6-build-ship.md`):** Added pre-edit baseline health check requirements for existing repositories, Stage 2B direct-to-API vs. mock data branching, and Stage 6 incremental `index --if-changed` + `.studio/wiki/` refresh before deployment.

## [1.4.0] - 2026-12-13

### Added
- **Universal 1-Command & 1-Prompt Multi-Agent Installer (`scripts/install.mjs`):** Added `npx --yes github:delvagestio/fullstack-studio` to auto-detect Antigravity, Claude Code, OpenAI Codex, and Cursor, install plugin/skill/hooks in one pass, install `miqdadbadjuber/anti-slop` globally (`-g -y`), and auto-configure Google Stitch MCP (plus OpenAI Codex `.agents/plugins/marketplace.json` catalog and `--use-env-ref`).
- **Two-Way Live Board Notes (`.studio/notes.json`):** Added authenticated localhost `GET`/`POST /api/notes` endpoints in `lib/watch.mjs`, client auto-sync in `render-studio-ui.mjs`, and `studio.mjs notes [--clear <key> | --clear-all]` CLI so feedback written in `board.html` persists into `.studio/notes.json` for AI agents automatically.
- **Safe CLI CRUD (`scripts/lib/crud.mjs`):** Added `feature add`, `task add`, `erd add-table`, and `erd add-relation` subcommands backed by atomic writes (`writeFileAtomic`) so agents never hand-edit large JSON arrays.
- **Unified 6-Stage Transition Gate Checker (`scripts/lib/gate.mjs`):** Added `studio.mjs gate [--stage 2a|2b|3|4|5|6] [--strict] [--json]` evaluating PRD readiness, Anti-Slop `DESIGN.md`, ERD integrity, Stitch downloads, layer task completion, and `README.md` presence.
- **Indexing Progress Visibility:** Surfaced `.studio/pending.json` vs `.studio/summaries.json` coverage in `studio.mjs status`, `gate`, and the `Wiki` view banner in `board.html`.

### Changed & Fixed
- **Clean New-Project Initialization:** `studio.mjs init` now initializes empty `techstack.json` and `erd.json` cleanly instead of seeding sample data (pass `--with-samples` if sample templates are wanted).
- **Stitch Metadata & Dynamic `.stitch/` Watch Resilience:** `studio.mjs` now handles object-map `metadata.json`, `screenId`/`name` aliases, and nested `.stitch/designs/` subdirectories without duplicates, while `watch.mjs` dynamically attaches watchers when `.stitch/` is created after watch startup, recovers from transient `tasks.json` write glitches, validates `Host` headers, enforces `realpathSync` symlink containment + `Content-Security-Policy: sandbox allow-scripts` on Stitch HTML previews, and uses `timingSafeEqual` for `/api/shutdown`.
- **Parser, DDL, Parallel Lock & UI Hardening:** Fixed `parsePrdSections` ignoring `##` inside fenced code blocks, `auditPrd` matching `feature.name`, `auditDesignMd` prioritizing swatch `name` over `role` text, `exportErdSql` supporting composite PKs + parent-first topological ordering + SQLite `serial`/`smallint`, strict concurrent unspecified-`files[]` lock enforcement in `checkFileCollision`, extended secret-skip filters in `index` (`.npmrc`, SSH private keys, `.tfstate`, `*credentials*.json`), entity-safe `highlightHtmlText`, compact app-synced PRD version `<select>` dropdown (`Version <appVersion>`), and single-line `.gate-tag` pills (`HTML Ready`).

## [1.3.3] - 2026-12-12

### Changed
- **WCAG AA Dual-Theme Contrast & Palette Overhaul (`render-studio-styles.mjs`, `lib/agents.mjs`):** Calibrated dark and light foreground, pill, status, role (`color` + `lightColor`), non-text control border (`--control-border`), and wire tokens across `System`, `Dark`, and `Light` themes to eliminate contrast failures while replacing hardcoded dark SVG fills and glow halos.
- **Full Keyboard Accessibility & Semantic Landmarks (`render-studio-ui.mjs`, `render-studio-styles.mjs`):** Added skip link, `<main>`, `<h1>`, unified 7-view `<nav>` (`PRD`, `Roadmap`, `Tech Stack`, `ERD`, `Kanban`, `Design`, `Wiki`), `aria-live="polite"` announcements, global high-contrast `:focus-visible` outlines, focus-trap + `Escape` support across drawers and modals, accessible control labels, native buttons for interactive checks/stats/failed cards, and keyboard shortcuts (`1`–`7`, `/`, `?`, `]`, Arrow/zoom keys on canvases).
- **Mobile & Touch Canvas Support:** Closed the mobile drawer by default under `960px` with a dismissible scrim backdrop, migrated canvas pan/zoom/node dragging from mouse-only events to Pointer Events (`touch-action: none` + two-finger pinch zoom) throttled with `requestAnimationFrame`, added horizontal `.table-scroll` wrappers, fixed viewport height to `100dvh`, and enforced 44px touch targets on coarse/narrow screens.
- **Anti-Slop Visual Restraint & Founder Plain-Language Lens:** Removed em-dash characters from UI chrome, raised minimum font sizes to `>= 12px`, removed endless loop animations and decorative left card stripes, replaced generic robot SVGs with geometric specialist emblems, added `Plain View` / `Tech Details` toggle (showing plain-language ERD table summaries by default and moving raw CLI/file locks into collapsible Technical Details), compact Kanban Crew standby bar, `Pause Motion` toggle, interactive Kanban stat filters, and `?` Glossary & Shortcuts drawer.
- **Draft-Safe Live Sync & Honest Clipboard Feedback:** Preserved live inline/drawer note drafts across SSE state updates and offline Auto-5s pauses, added visible SSE pause/recovery banner, debounced global search with dismissible active-filter banners, and verified clipboard copy status with a selectable manual fallback box when blocked.

## [1.3.2] - 2026-12-12

### Added
- **ERD Integrity & SQL DDL CLI (`scripts/lib/erd.mjs`):** Added `studio.mjs erd --check [--strict]` (validating primary keys, foreign-key references, relations, `onDelete` rules, indexes, and plain-language comments) and `erd --export-sql [--dialect postgres|mysql|sqlite] [--out <file>]` alongside SQL DDL output in `board.html`.
- **ERD Interactive Canvas Upgrades:** Added `engineReason` summary chip, `ERD Valid` / error status pill, `All` / `Connected` / `Isolated` table filter bar, `View SQL DDL` modal/drawer, table index chips, `ON DELETE` badges, `#cntErd` search hit counts, self-relation / multi-relation Bezier routing without overlap, and clickable `Jump to <table>` links in the Table Relations drawer.
- **Animated 12-Specialist Studio Crew Arena & Parallel Lock Guard (`scripts/lib/agents.mjs`):** Added custom animated SVG characters for **Studio Coordinator** + **12 Engineering Specialists** (`frontend`, `backend`, `fullstack`, `mobile`, `devops`, `qa`, `ai-ml`, `game`, `data-analyst`, `analytics`, `bi`, `data`) with animated Coordinator-to-worker delegation SVG beams, `>20m` stale alerts, failed-task recovery strip, collapsible `12 Specialists` roster, and `studio.mjs workers [--roles] [--stale-minutes 20]`.
- **Strict Parallel File-Collision & Exclusive Lock Guards:** Added unspecified-`files[]` guard (`--allow-unspecified-files` override), `exclusive: true` lock enforcement across `next --parallel`, `start --parallel --role`, and `retry --parallel`, plus `filterWorker`, `filterKind` (`New Feature`/`Revision`), `countKanbanMatches` in `#cntTasks`, and locked `files[]` / activity log in the task drawer.

### Fixed
- Fixed trailing extra commas in `.codex-plugin/plugin.json` and `.cursor-plugin/plugin.json` manifests.

## [1.3.1] - 2026-12-12

### Added
- Dynamic architecture topology auto-detection (`local-first`, `static-site`, `baas-serverless`, `monolith-ssr`, `fullstack-server` with optional Cache & Object Storage nodes) and `studio.mjs techstack [--detect | --sync]` CLI in `scripts/lib/techstack.mjs`.
- 17 additional SVG brand icons in `scripts/lib/brand-icons.mjs` (`vue`, `nuxt`, `svelte`, `astro`, `hono`, `fastify`, `nestjs`, `supabase`, `firebase`, `redis`, `mongodb`, `graphql`, `trpc`, `bun`, `playwright`, `vercel`, `s3`) plus real major semver detection from `package.json`.
- Horizontal **Feature x Phase Matrix** view in `.studio/board.html` and `ROADMAP.md`, connecting each feature across active phase columns with `Revision`/`Rev` chips, quick status filter chips, dynamic sub-feature dots, `Open in PRD` drawer shortcut, and `#cntRoadmap` / `#cntTechStack` search hit counters.
- 8 end-to-end Tech Stack presets & 7-layer mix-and-match decision catalog in `skills/fullstack-studio/resources/techstack-presets.md` for Stage 1.3 PRD planning.

## [1.3.0] - 2026-12-12

### Added
- Interactive Stitch Design tab upgrades in `.studio/board.html`: Stitch sync status banner (`missing_downloads`, `design_stale`, `synced`) with prompt copy actions, `ALL`/`DESKTOP`/`MOBILE`/`TABLET` device filters, direct inline revision notes per Stitch screen synced to `Your Notes` & `Copy All Notes for AI`, and `Full Preview` modal `Prev`/`Next` navigation with keyboard shortcuts (`ArrowLeft`/`ArrowRight`/`Escape`) and modal note editing.
- Interactive `DESIGN.md` Design System workspace in `board.html`: visual color palette swatches with live WCAG contrast badges, anti-slop & business audit banner, sticky Table of Contents, inline per-section revision note editors, `#globalSearch` coverage with `#cntDesign` match counts, and collapsible `DESIGN.md Revision Log`.
- Business-aligned `DESIGN.md` validation and revision CLI in `scripts/lib/design.mjs`: mathematical WCAG 2.1 contrast ratio checks (`>= 4.5:1`), em-dash UI copy guard, business/persona purpose check in Section 1, plus `design --outline`, `design --revise`, and `design --history` backed by `.studio/design-revisions.json`.

### Changed
- Enforced Roadmap phase discipline, automatic revision doc sync, and conditional ERD updates across `rules/AGENTS.md`, `cursor-rules/fullstack-studio.mdc`, `SKILL.md`, and stage guides: keep revisions (`kind: "revision"`) in their existing phase, advance phases only for new features, sync `PRD.md` and `DESIGN.md` on revisions, and update `erd.json` whenever schema changes are needed.

## [1.2.0] - 2026-12-12

### Added
- Interactive PRD workspace in `.studio/board.html`: sticky Table of Contents with active/warning/note/hit indicators, inline direct revision note editors per chapter synced to `Your Notes` & `Copy All Notes for AI`, completeness audit banner, and full-text PRD search with `<mark>` highlighting and `#cntPrd` match counters.
- Rich Markdown rendering in `board.html` supporting `h1`–`h4`, tables, ordered/unordered lists, `- [ ]` acceptance-criteria checkboxes, blockquotes, horizontal rules, and safe links.
- Modular PRD completeness auditor & revision CLI (`scripts/lib/prd.mjs`): `prd --check [--strict] [--json]`, `prd --revise <id|slug>`, `prd --add-section "<Title>"`, and `prd --history` backed by `.studio/prd-revisions.json`.
- Stage 1.6 Anti-Slop `DESIGN.md` Planning workflow (`scripts/lib/design.mjs`, `resources/design-md-template.md`, `design --init`, `design --check [--strict]`) integrated with `miqdadbadjuber/anti-slop` (and optional `taste-design`) plus live root `DESIGN.md` file watching in `watch`.

### Changed
- Unified `.studio/PRD.md` creation in `init` and `resources/prd-template.md` onto a single 7-chapter business-standard structure (`1. Executive Summary & Business Goals` through `7. Release Milestones, Testing & Risks`).

## [1.1.0] - 2026-12-12

### Added
- `studio.mjs stop` and `watch --stop` / `watch --status` / `watch --idle-minutes` lifecycle management commands with authenticated localhost `/api/health` and `/api/shutdown` endpoints.
- Direct Stitch MCP setup and detection support for Claude Code (`~/.claude.json`) and OpenAI Codex (`~/.codex/config.toml`) alongside Antigravity and Cursor.
- Polyglot Tech Stack auto-detection and icons for Python (FastAPI, Django, Flask, Pytest), Go (Gin, Fiber, Echo, Chi), Flutter, and Java/Spring Boot.
- Zero-dependency `package.json` scripts (`npm run check`, `npm test`), comprehensive `node:test` suite (`tests/studio.test.mjs`), and GitHub Actions CI matrix across Linux and Windows.

### Security
- Enforced strict relative path containment and malformed URI (`400`) handling when serving `.stitch/designs/` assets in `watch`.
- Removed `allow-same-origin` from design preview iframe sandboxes and validated Stitch project links with `safeHttpUrl` (`http:` / `https:` only).
- Set `0o600` file permissions on POSIX when writing local `.watch.json` and MCP API key configuration files.

### Fixed
- Eliminated `doctor` false positives when `STITCH_API_KEY` exists in environment variables without an editor MCP entry.
- Updated Codex and Cursor plugin hooks to resolve scripts reliably using `${CODEX_PLUGIN_ROOT}` and `${CURSOR_PLUGIN_ROOT}`.
- Verified live watch server health over HTTP before reusing `.watch.json` to prevent stale PID collisions.
- Clarified optional third-party skill integrations and added negative trigger boundaries in `SKILL.md`.
- Modularized `studio.mjs` and `render-studio-ui.mjs` helpers into `scripts/lib/` for maintainability.

## [1.0.0] - 2026-12-12

### Added
- Initial multi-platform plugin release for Antigravity, Claude Code, OpenAI Codex, and Cursor.
- Six-stage fullstack engineering workflow, interactive five-tab `board.html` (Roadmap, Tech Stack, ERD, Kanban, Stitch Design), real-time SSE watch server, parallel subagent dispatch, and dependency `doctor` / `setup`.
