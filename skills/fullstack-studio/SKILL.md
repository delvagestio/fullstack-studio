---
name: fullstack-studio
description: >-
  [Fullstack Studio] 100% local, offline six-stage workflow for building fullstack apps:
  Planning (code scan, wiki, PRD, 7-layer tech stack, commented ERD, interactive Roadmap and Kanban),
  Frontend (DESIGN.md, Stitch MCP prototypes, mock-data UI), Backend (schema, migrations, API, auth),
  Integration, Testing, and Deploy (with optional Supermemory sync).
  Do not use for trivial single-line typos, quick Q&A, or non-software tasks.
---

# Fullstack Studio (100% Local & Offline)

A complete six-stage engineering workflow, from a raw idea or an existing repository to a release-ready app, with no paid subscription service. All planning artifacts live in `.studio/` (or `.kanban/` for legacy projects) and `docs/`.

> Language note: all skill instructions, stage guides, templates, schemas, CLI output, and the interactive `board.html` UI are in English. Always reply to the user in their preferred chat language.

## Core Principles (Mandatory)

1. **Structured discovery, layer-by-layer architecture, & intensive design consultation before any coding.** Explain each technical term in one plain phrase and offer 2 to 4 options with clear trade-offs so the user decides consciously. Complete the **5-cluster PRD discovery interview** (`1A`), confirm the Discovery Brief, conduct the **layer-by-layer tech stack, database-fit, & hosting interview** (`1B`) with **Architecture & Data Summary** confirmation, complete the **4-cluster intensive `DESIGN.md` interview** (`1C`), and pass `node $STUDIO gate --stage 2a --strict` with user sign-off before writing any feature code.
2. **Per-stack Architecture Map, Commented ERD, and ADRs.** Define the database engine explicitly (`erd set-engine`), build a commented RDBMS ERD (`.studio/erd.json`), revise PRD Chapter 6 first, record concrete ADRs (`adr add`), and build the per-stack Architecture Map (`.studio/techstack.json`) showing every chosen technology and its role individually in `.studio/board.html`.
3. **Atomic Kanban, Roadmap Milestone Discipline, DoD Test Gate, and Spec Sync.** Work one Sub-task at a time with `scripts/studio.mjs`, in the order `milestone -> layer -> epic -> position` (internal schema keys remain `phase`, `feature`, `tasks` for full compatibility). Keep revisions, bug fixes, and UI refinements inside their existing Epic's Milestone (`kind: "revision"`), separate foundational repo/schema setup into Sprint 0 / foundation sub-tasks (`kind: "foundation"`), and advance to a new Milestone only when adding new Epics. Whenever a revision changes behavior, visual design, or data requirements, also update `.studio/PRD.md` (`prd --revise`), `DESIGN.md` (`design --revise`), `.studio/adr/` (`adr add`), and `.studio/erd.json`, then re-sync `board.html`. Every code-layer Sub-task (`frontend`, `backend`, `integration`, `testing`) enforces Definition of Done by requiring test verification proof (`complete "<ref>" --test-proof "..."`) unless explicitly bypassed with `--skip-tests`. If a Sub-task fails, diagnose the root cause immediately, run `retry <ref>` back to `In Progress`, fix until verified, and log with `lesson add`.
7. **Context Engineering & Fresh-Session Boundaries.** Start a clean session after PRD sign-off and again after Stage 1 Planning (ERD + ADRs + Backlog) to prevent context poisoning. When executing an individual User Story or Sub-task in a fresh session or subagent, export a concise bundle with `node $STUDIO context "<subtask-ref|epic-id>"` (`.studio/context/<ref>.md`) instead of loading the entire codebase into history.
4. **Automatic Stitch Design tab.** Whenever a Stitch MCP prototype is created, download the HTML or assets of every screen into `.stitch/designs/` and re-render `board.html`. If a page does not appear in the Design tab, inspect and repeat until all pages show up automatically.
5. **Data and security protection.** Never hardcode API keys or passwords. Never scan `.env*` files or secret keys. Always get explicit confirmation before touching live account or authentication schemas.
6. **Auto-start real-time watch on `.studio/` projects.** Whenever you begin working on or editing any project that already contains a `.studio/` directory, automatically launch `node $STUDIO watch --open` in the background (if not already running for that project; `.studio/.watch.json` prevents duplicate servers/tabs and `watch` auto-selects the next free localhost port if `4173` is busy) and share the `http://127.0.0.1:<port>` URL so the user can monitor Kanban progress and active subagents live without manual setup.

## The 6-Stage End-to-End Map

Load the stage reference files incrementally (on demand) for the active stage to save tokens.

| Stage | Main focus | Reference |
| --- | --- | --- |
| **1. Planning & System Design** | Ordered Phases **1A–1D**: `1A` code scan & 5-cluster Discovery -> PRD (`1–4 & 7`); `1B` interactive 7-layer stack & hosting interview, DB fit vs. chosen stack, Architecture Summary sign-off, commented ERD, real ADRs, PRD Ch. `6` -> per-stack `techstack --sync`; `1C` 4-cluster intensive Design interview, `DESIGN.md` & PRD Ch. `5`; `1D` Vibe Pack, Roadmap/Kanban, `gate --stage 2a --strict` & user sign-off. | [stage-1-planning.md](./references/stage-1-planning.md) |
| **2A. Frontend Prototype** | Push the verified anti-slop `DESIGN.md` directly to Stitch MCP (`upload_design_md`, `create_design_system_from_design_md`, `generate_screen_from_text`, optionally using `stitch-ui-workflow` / `stitch-generate-design` if installed) for visual prototypes. Output format follows the stack. | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **2B. Frontend Code** | Set up the framework from the chosen stack (not limited to Next.js or TanStack), build the full UI with mock data and no backend yet, and polish. Optionally apply `anti-slop`, `impeccable`, or `design-taste-frontend` if installed; otherwise apply built-in UI/a11y best practices. | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **3. Backend Development** | Ask about and recommend the database schema (ERD), migrations, API layer and secure authentication for the chosen backend stack. | [stage-3-backend.md](./references/stage-3-backend.md) |
| **4. Integration** | Ask about and recommend the integration method, connect the frontend to real endpoints, remove all dummy data and stop fake seeding. | [stage-4-integration.md](./references/stage-4-integration.md) |
| **5. Testing** | Ask about test scope, run automated tests, and optionally run web quality audits (`web-quality-audit`) or browser QA (`agent-browser`, or Playwright/native browser checks when absent), plus optional `k6` load tests and a basic pentest. | [stage-5-testing.md](./references/stage-5-testing.md) |
| **6. Deploy** | Ask about the deploy target and recommend one, check the production build, sync docs, optionally save a summary to Supermemory (fallback: `.studio/lessons.json` and `README.md`), and `git push` if approved. | [stage-6-deploy.md](./references/stage-6-deploy.md) |

## Companion Resources & Dependency Preflight

Fullstack Studio declares its external dependencies in [dependencies.json](./resources/dependencies.json) (`stitch-mcp` template in [stitch-mcp-template.json](./resources/stitch-mcp-template.json)):

1. **Preflight before Phase 1C / Stage 2:** Run `node $STUDIO doctor` when starting a new project, before generating `DESIGN.md` in Phase 1C, and before Stage 2A/2B.
2. **Google Stitch MCP (Required for Stage 2A):** If `doctor` reports Stitch MCP missing, explain how to create an API key at `https://stitch.withgoogle.com`, set `STITCH_API_KEY`, and install directly with `node $STUDIO setup --with-stitch --stitch-target antigravity|cursor|claude|codex` (or follow the platform snippet in `dependencies.json`).
3. **`miqdadbadjuber/anti-slop` (Strongly Recommended for Phase 1C+):** If `doctor` reports missing `antislop` companion skills, offer to install them directly with `npx skills add miqdadbadjuber/anti-slop` or `node $STUDIO setup --with-antislop`. When installed, apply them alongside `resources/design-md-template.md` (and optional `taste-design` if installed) when drafting `DESIGN.md` in Phase 1C and during Stage 2+; otherwise apply Fullstack Studio's built-in anti-slop guardrails cleanly.

| Companion Resource | Role in Fullstack Studio |
| --- | --- |
| Google Stitch MCP (`StitchMCP`) | Stage 2A: generates visual UI screens from `DESIGN.md` for the `Design` tab |
| `antislop-ui`, `antislop-human`, `antislop-layoutmobile` | Stage 2B: visual quality, accessibility, responsive layout |
| `antislop-copywriting`, `antislop-code` | Stage 2B and later: interface copy, code comment hygiene |
| `antislop-pixel` | Stage 2A only when the user wants to reproduce a UI from an image or link |
| `impeccable`, `design-taste-frontend`, `Supermemory` | Optional third-party UI polish and cross-session memory sync (skipped cleanly if absent) |

## Parallel Subagent Execution & Live Monitoring

When multiple tasks in the same `phase` and `layer` have zero unmet dependencies and modify disjoint files, dispatch them concurrently across up to 4 subagents instead of working sequentially:

1. **Discover a parallel batch:** Run `node $STUDIO next --parallel [--max 4] [--allow-unspecified-files] [--json]`. Keep database migrations (`exclusive: true`), auth schema edits, and shared router files sequential. Tasks without declared `files[]` are guarded automatically so only one runs at a time unless `--allow-unspecified-files` is passed.
2. **Claim each task with its specialist role before launching its subagent:** Run `node $STUDIO start "<ref>" --parallel --agent "<worker-name>" --role "<specialist>"` for each task in the batch. The CLI enforces strict file-lock & exclusive-lock checks and streams active specialist satellites (`frontend`, `mobile`, `backend`, `data`, `ai-ml`, `qa`, `devops`) with animated Swarm Coordinator beams into the Kanban **Studio Swarm Coordinator Arena** (legacy aliases map cleanly).
3. **Inspect active or stale workers:** Run `node $STUDIO workers [--stale-minutes 20] [--roles] [--json]` to monitor active specialists, locked files, stale alerts (`>= 20m`), and recent failures.
4. **Verify centrally before marking complete:** After subagents finish, inspect diffs and run `lint`, `typecheck`, and `test`, then mark each task `complete` (or `retry` automatically on failure).
5. **Real-time browser monitoring:** Whenever a project already contains `.studio/`, automatically start `node $STUDIO watch --open` in the background (it prevents duplicate servers via `.studio/.watch.json` and `/api/health`, auto-picks the next free localhost port if `4173` is in use, auto-shuts down after 120 minutes idle with zero connected tabs, and opens the default browser automatically on first launch) and share `http://127.0.0.1:<port>` so Kanban cards, worker timers, and diagrams update live via Server-Sent Events with zero manual refresh. Run `node $STUDIO stop` (or `watch --stop`) to shut down cleanly. When installed as a native plugin (Antigravity, Claude Code, Codex, or Cursor), the platform manifest triggers `scripts/auto-watch-hook.mjs` on `SessionStart` / `sessionStart` automatically with zero manual setup; when installed as a standalone skill via `npx skills`, run `node $STUDIO setup` once to safely merge the hook into `~/.gemini/config/hooks.json` (or `node $STUDIO setup --remove` to detach).

## Local CLI (`scripts/studio.mjs`)

Resolve `$STUDIO` for your installed platform and always run it from the target project root with Node.js:

- **1-Command Universal Installer:** `npx --yes github:delvagestio/fullstack-studio` installs Fullstack Studio + auto-watch hooks + `miqdadbadjuber/anti-slop` across Antigravity, Claude Code, Codex, and Cursor (`STITCH_API_KEY` env var wires Stitch MCP in the same run).
- **Antigravity plugin:** `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs` (Windows PowerShell: `"$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"`)
- **Claude Code / Codex / Cursor plugin:** `<plugin-dir>/skills/fullstack-studio/scripts/studio.mjs` using `$CLAUDE_PLUGIN_ROOT`, `$CODEX_PLUGIN_ROOT`, or `$CURSOR_PLUGIN_ROOT` (Windows PowerShell: `$env:CLAUDE_PLUGIN_ROOT`, `$env:CODEX_PLUGIN_ROOT`, `$env:CURSOR_PLUGIN_ROOT`)
- **Standalone skill (`npx skills -g`):** `<skills-dir>/fullstack-studio/scripts/studio.mjs` (for example `~/.agents/skills/fullstack-studio/scripts/studio.mjs` or `~/.gemini/config/skills/fullstack-studio/scripts/studio.mjs`)

Core commands:

- `node $STUDIO init [--name "App"] [--mode new|existing] [--no-ui | --api-only] [--with-samples]`: Initialize `.studio/` with auto-detected `projectType` (`new` or `existing`) and UI profile (`techstack.json` & `erd.json` start empty unless `--with-samples` or `--sync` is run).
- `node $STUDIO index [--if-changed] [--json]`: Stage-1 code scan into `.studio/pending.json` (skips secret and build files; coverage tracked with `.studio/summaries.json` in `status`, `gate`, and the `Wiki` view).
- `node $STUDIO epic add` / `story add` / `subtask add` (aliases: `feature add`, `task add`) & `erd set-engine` / `erd add-table` / `erd add-relation`: Atomically create Epics, structured User Stories ("As a..., I want..., so that..." + Acceptance Criteria), Sub-tasks (`--kind feature|foundation|revision`), and ERD engine/tables/relations (auto-syncing child FK columns) without hand-editing JSON arrays.
- `node $STUDIO adr [--init | add --title "..." --decision "..." | supersede --id <ADR-id> [--by <new-id>] | list]` & `node $STUDIO context <subtask-ref|epic-id>`: Record/supersede Architecture Decision Records (`.studio/adr/` + `.studio/ADR.md`) and generate fresh-session Context Packs (`.studio/context/<ref>.md` with PRD excerpt, ERD tables, ADRs, Acceptance Criteria, and DoD).
- `node $STUDIO gate [--stage 2a|2b|3|4|5|6] [--skip-ui] [--strict] [--json]` / `node $STUDIO notes [--clear <key> | --clear-all] [--json]`: Evaluate mode-aware workflow Quality Gates and read/clear user feedback notes synced two-way from `.studio/notes.json`.
- `node $STUDIO prd [--outline | --section <id> | --check [--strict] | --revise <id> --content "..." | --add-section "<Title>" --content "..." | --history]`: Read PRD cheaply, audit completeness, or apply tracked chapter revisions.
- `node $STUDIO design [--detect | --init [--studio] | --outline | --section <id> | --revise <id> --content "..." | --check [--strict] | --history] [--json]`: Auto-detect existing CSS/Tailwind v4 OKLCH/shadcn HSL theme tokens, generate/read/revise a business-aligned anti-slop `DESIGN.md`, or audit WCAG contrast & anti-slop rules before pushing to Stitch MCP.
- `node $STUDIO vibepack [--init [--force] | --check [--strict]] [--json]` / `node $STUDIO signoff [--stage 1] [--note "..."] [--status | --reset] [--json]`: Scaffold/verify `docs/feature-map.md`, `docs/prompt-guide.md`, and root `AGENTS.md`/`GEMINI.md`, and record explicit user Stage 1 sign-off before passing Gate 2A.
- `node $STUDIO techstack [--detect | --sync] [--json]`: Inspect, auto-detect from manifests/PRD with real versions & dynamic topology (`fullstack-server`, `baas-serverless`, `monolith-ssr`, `static-site`, `local-first`), or sync `.studio/techstack.json`.
- `node $STUDIO erd [--detect | --sync | --check [--strict] | --export-sql [--dialect postgres|mysql|sqlite] [--out <file>]] [--json]`: Auto-detect or sync Prisma, Drizzle, and SQL schemas, validate ERD primary/foreign keys, relations, indexes, and comments, or export baseline SQL DDL.
- `node $STUDIO roadmap [--json]`: Sync and render `ROADMAP.md` (with `Epic x Milestone Matrix`) and `board.html`. The board restores the last opened view on reload, keeps the top bar focused on 5 canvas views (`Roadmap`, `Workflow`, `Architecture`, `ERD`, `Kanban`), and opens documents (`PRD`, `Design`, `Wiki`, `ADR`) directly from the right `Project Contents` panel: horizontal Epic × Milestone Roadmap with drag and Auto Align, node-graph application `Workflow` flowchart parsed from `blueprint.md` / `docs/feature-map.md` with Run Flow trace, topology-aware Architecture diagram with 50+ brand icons, animated ERD (plain-language summaries, integrity pill, SQL DDL viewer, table relation jump links), animated Kanban with the 7-specialist Swarm Arena (specialists appear only while working), and an interactive Stitch Design showcase.
- `node $STUDIO lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--synced]`: Silently record AI self-improvement lessons to `lessons.json` and `LESSONS.md` (with optional Supermemory sync).
- `node $STUDIO validate` / `node $STUDIO status [--json]` / `node $STUDIO board` / `node $STUDIO watch [--port 4173] [--open] [--status] [--stop] [--idle-minutes 120]` / `stop [--json]`: Validate, re-render `board.html`, or start/inspect/stop the real-time SSE watch server.
- `node $STUDIO doctor [--json]` / `node $STUDIO setup [--hook-target antigravity|cursor|claude|codex] [--with-stitch] [--stitch-target antigravity|cursor|claude|codex] [--use-env-ref] [--with-antislop] [--remove] [--hooks-file <path>] [--json]`: Check Node.js, Google Stitch MCP, and `miqdadbadjuber/anti-slop` companion skills, and directly configure cross-agent `SessionStart` hooks, `StitchMCP`, or `anti-slop` installation.
- `node $STUDIO next [--parallel] [--max 4] [--allow-unspecified-files] [--json]` / `workers [--roles] [--stale-minutes 20] [--json]` / `start <ref> [--parallel] [--agent "<name>"] [--role "<specialist>"]` / `retry <ref> --note "..."` / `complete <ref> --test-proof "..." [--test-cmd "..."] [--note "..."]` / `fail <ref> "<reason>"` / `reset <ref> "<reason>" [--yes]`: Manage atomic or parallel specialist subagent Sub-tasks with file-lock checks and Definition of Done test enforcement. Roadmap, Kanban, and live watchers update automatically.
