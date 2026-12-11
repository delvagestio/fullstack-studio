---
name: fullstack-studio
description: >-
  [Fullstack Studio] 100% local, offline end-to-end workflow bundle for building fullstack apps:
  Planning (vibe blueprint, two-stage code scan, flexible wiki, comprehensive PRD, 7-layer tech stack consultation with an icon-based Tech Stack map,
  interactive commented ERD, draggable Roadmap with Auto Align, animated Kanban with automatic retry),
  Frontend (DESIGN.md, Stitch MCP prototypes shown automatically in the Design tab, mock-data code; optional antislop quality passes),
  Backend (DB schema, migrations, API, secure auth), Integration (remove dummy data, real endpoints),
  Testing (automated, browser, optional k6/pentest), and Deploy with Supermemory sync.
---

# Fullstack Studio (100% Local & Offline)

A complete six-stage engineering workflow, from a raw idea or an existing repository to a release-ready app, with no paid subscription service. All planning artifacts live in `.studio/` (or `.kanban/` for legacy projects) and `docs/`.

> Language note: all skill instructions, stage guides, templates, schemas, CLI output, and the interactive `board.html` UI are in English. Always reply to the user in their preferred chat language.

## Core Principles (Mandatory)

1. **Beginner-friendly consultation at every stage.** Explain each technical term in one plain phrase. Ask the user detailed questions before locking a major decision. Offer 2 to 3 options with one recommendation and the reason for it.
2. **Tech Stack, ERD and box comments.** Build the Tech Stack map (`.studio/techstack.json` or auto-detection) and the full RDBMS ERD (`.studio/erd.json`) before writing code. Always fill in a simple `comment` for every table, column, relation and layer so the user can understand it in `.studio/board.html`.
3. **Atomic Kanban execution with automatic repair on failure.** Work one task at a time with `scripts/studio.mjs`, in the order `phase -> layer -> feature -> position`. If a task fails, do not wait to be asked. Diagnose the root cause, run `retry <ref>` to move it back to `In Progress`, fix the code until verification passes, then record the lesson with `lesson add` and sync it to Supermemory.
4. **Automatic Stitch Design tab.** Whenever a Stitch MCP prototype is created, download the HTML or assets of every screen into `.stitch/designs/` and re-render `board.html`. If a page does not appear in the Design tab, inspect and repeat until all pages show up automatically.
5. **Data and security protection.** Never hardcode API keys or passwords. Never scan `.env*` files or secret keys. Always get explicit confirmation before touching live account or authentication schemas.
6. **Auto-start real-time watch on `.studio/` projects.** Whenever you begin working on or editing any project that already contains a `.studio/` directory, automatically launch `node $STUDIO watch --open` in the background (if not already running for that project; `.studio/.watch.json` prevents duplicate servers/tabs and `watch` auto-selects the next free localhost port if `4173` is busy) and share the `http://127.0.0.1:<port>` URL so the user can monitor Kanban progress and active subagents live without manual setup.

## The 6-Stage End-to-End Map

Load the stage reference files incrementally (on demand) for the active stage to save tokens.

| Stage | Main focus | Reference |
| --- | --- | --- |
| **1. Planning & System Design** | Two-stage code scan, flexible wiki, comprehensive PRD, 7-layer tech stack consultation (`.studio/techstack.json`), fully commented ERD (`erd.json`), plus a visual Roadmap and Kanban with a collapsible sidebar. | [stage-1-planning.md](./references/stage-1-planning.md) |
| **2A. Frontend Prototype** | Write `DESIGN.md` first for the chosen frontend stack, then send it to Stitch MCP (`upload_design_md`, `create_design_system_from_design_md`, `generate_screen_from_text`) for a visual prototype. Output format follows the stack. | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **2B. Frontend Code** | Set up the framework from the chosen stack (not limited to Next.js or TanStack), build the full UI with mock data and no backend yet, and polish. If the optional `antislop` skills are installed, use them for UI quality, accessibility, responsive layout, copy and code comments. | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **3. Backend Development** | Ask about and recommend the database schema (ERD), migrations, API layer and secure authentication for the chosen backend stack. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **4. Integration** | Ask about and recommend the integration method, connect the frontend to real endpoints, remove all dummy data and stop fake seeding. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **5. Testing** | Ask about test scope, run automated tests, web quality audits and browser QA (`agent-browser`), plus optional `k6` load tests and a basic pentest when relevant. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **6. Deploy** | Ask about the deploy target and recommend one, check the production build, sync docs, save a summary to Supermemory, and `git push` if approved. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |

## Companion Resources & Dependency Preflight

Fullstack Studio declares its external dependencies in [dependencies.json](./resources/dependencies.json) (`stitch-mcp` template in [stitch-mcp-template.json](./resources/stitch-mcp-template.json)):

1. **Preflight before Stage 2:** Run `node $STUDIO doctor` when starting a new project or before Stage 2A/2B.
2. **Google Stitch MCP (Required for Stage 2A):** If `doctor` reports Stitch MCP missing, explain how to create an API key at `https://stitch.withgoogle.com`, set `STITCH_API_KEY`, and install directly with `node $STUDIO setup --with-stitch` (or follow the platform snippet in `dependencies.json`).
3. **`miqdadbadjuber/anti-slop` (Strongly Recommended for Stage 2B+):** If `doctor` reports missing `antislop` companion skills, offer to install them directly with `npx skills add miqdadbadjuber/anti-slop` or `node $STUDIO setup --with-antislop`. When installed, use the sub-skills below during Stage 2; otherwise skip cleanly.

| Companion Resource | Role in Fullstack Studio |
| --- | --- |
| Google Stitch MCP (`StitchMCP`) | Stage 2A: generates visual UI screens from `DESIGN.md` for the `Design` tab |
| `antislop-ui`, `antislop-human`, `antislop-layoutmobile` | Stage 2B: visual quality, accessibility, responsive layout |
| `antislop-copywriting`, `antislop-code` | Stage 2B and later: interface copy, code comment hygiene |
| `antislop-pixel` | Stage 2A only when the user wants to reproduce a UI from an image or link |
| `impeccable`, `design-taste-frontend` | Stage 2B: optional polish and audits |

## Parallel Subagent Execution & Live Monitoring

When multiple tasks in the same `phase` and `layer` have zero unmet dependencies and modify disjoint files, dispatch them concurrently across up to 4 subagents instead of working sequentially:

1. **Discover a parallel batch:** Run `node $STUDIO next --parallel [--max 4] [--json]`. Keep database migrations, auth schema edits, and shared router files sequential.
2. **Claim each task before launching its subagent:** Run `node $STUDIO start "<ref>" --parallel --agent "<worker-name>"` for each task in the batch so every worker appears live in the Kanban **Live Subagent Monitor**.
3. **Verify centrally before marking complete:** After subagents finish, inspect diffs and run `lint`, `typecheck`, and `test`, then mark each task `complete` (or `retry` automatically on failure).
4. **Real-time browser monitoring:** Whenever a project already contains `.studio/`, automatically start `node $STUDIO watch --open` in the background (it prevents duplicate servers via `.studio/.watch.json`, auto-picks the next free localhost port if `4173` is in use, and opens the default browser automatically on first launch) and share `http://127.0.0.1:<port>` so Kanban cards, worker timers, and diagrams update live via Server-Sent Events with zero manual refresh. When installed as an Antigravity plugin, `hooks.json` activates `scripts/auto-watch-hook.mjs` on `SessionStart` automatically with zero manual setup; when installed as a standalone skill via `npx skills`, run `node $STUDIO setup` once to safely merge the hook into `~/.gemini/config/hooks.json` (or `node $STUDIO setup --remove` to detach).

## Local CLI (`scripts/studio.mjs`)

Always run from the target project root with Node.js (`$STUDIO = "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"` in PowerShell or `"$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"` in bash; or under `skills\fullstack-studio\scripts\studio.mjs` if installed as a standalone skill via `npx skills`):

- `node $STUDIO init [--name "App"]`: Initialize `.studio/` (`PRD.md`, `techstack.json`, `erd.json`, `ERD.md`, `lessons.json`, `LESSONS.md`, `tasks.json`, `ROADMAP.md`, `BOARD.md`, `board.html`, `wiki/`).
- `node $STUDIO index [--if-changed] [--json]`: Stage-1 code scan into `.studio/pending.json` (skips secret and build files).
- `node $STUDIO prd --outline` / `node $STUDIO prd --section <number|slug>`: Read the PRD structure or one chapter to save tokens.
- `node $STUDIO roadmap [--json]`: Sync and render `board.html`. The board shows the official Fullstack Studio logo (`../../assets/logo.svg` in the plugin root) in the project header, restores the last opened tab on reload, and offers 5 tabs: animated Roadmap with drag and Auto Align, n8n-style Tech Stack with original brand icons, animated ERD with drag and Auto Align, animated Kanban, and an automatic Stitch Design tab.
- `node $STUDIO lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--synced]`: Silently record AI self-improvement lessons to `lessons.json` and `LESSONS.md` for Supermemory sync.
- `node $STUDIO validate` / `node $STUDIO status [--json]` / `node $STUDIO board` / `node $STUDIO watch [--port 4173] [--open]`: Validate, re-render `board.html`, or start the real-time SSE watch server (`--open` launches the browser).
- `node $STUDIO doctor [--json]` / `node $STUDIO setup [--with-stitch] [--with-antislop] [--remove] [--hooks-file <path>] [--json]`: Check Node.js, Google Stitch MCP, and `miqdadbadjuber/anti-slop` companion skills, and directly configure the `SessionStart` hook, `StitchMCP` (via `STITCH_API_KEY`), or `anti-slop` installation.
- `node $STUDIO next [--parallel] [--max 4] [--json]` / `start <ref> [--parallel] [--agent "<name>"]` / `retry <ref> --note "..."` / `complete <ref> --note "..."` / `fail <ref> "<reason>"` / `reset <ref> "<reason>" [--yes]`: Manage atomic or parallel subagent tasks. Roadmap, Kanban, and live watchers update automatically.
