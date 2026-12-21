---
name: fullstack-studio
description: >-
  [Fullstack Studio] Local-first six-stage workflow for building fullstack apps:
  Planning (code scan, rebuild boundaries, wiki, PRD, 7-layer tech stack, commented ERD, Roadmap and Kanban),
  Frontend (DESIGN.md, optional Stitch MCP prototypes or manual approval, mock-data UI), Backend (schema, migrations, API, auth),
  Integration, Testing, and Deploy (with optional Supermemory sync).
  Do not use for trivial single-line typos, quick Q&A, or non-software tasks.
---

# Fullstack Studio (Local-First CLI & Dashboard)

A six-stage engineering workflow from idea, rebuild, or existing repo to a release-ready fullstack app. Core planning, CLI state, and `.studio/board.html` run locally offline; Google Stitch MCP and companion skill installs are optional and require user consent.

> Language note: all skill guides, templates, CLI outputs, and `board.html` UI are in English. Always reply to the user in their preferred chat language.

## Core Principles

1. **Plan before coding (Phases 1A-1D):** Explain technical terms in one plain phrase and offer 2-4 options with trade-offs (support `"default"` / `"default untuk sisanya"` for low-risk defaults as `[ASSUMPTION: ...]`, never auto-defaulting auth, PII/billing, compliance, retention, or backup/DR). Confirm Discovery Brief (`1A`), Architecture & Data Summary (`1B`), Design Direction (`1C`), and pass `node $STUDIO check --stage 1 --strict --compact` before feature code.
2. **Per-stack Architecture Map, Commented ERD, and ADRs:** Set DB engine (`erd set-engine`), author commented RDBMS ERD (`.studio/erd.json`), revise PRD Chapter 6 first, log real ADRs (`adr add`), and sync `.studio/techstack.json`.
3. **Atomic Kanban, DoD Test Gate, and Bounded Recovery:** Execute one Sub-task at a time in `milestone -> layer -> epic -> position` order. Close code-layer tasks (`frontend`, `backend`, `integration`, `testing`) with `--test-cmd "<cmd>"` (or `--test-proof` / `--skip-tests --skip-reason`). Bound retries after `fail` to max 2 automatic attempts before escalating root cause to the user.
4. **Stitch MCP Consent & Local 2A Fallback:** Confirm user consent before sending `DESIGN.md` to Stitch MCP (never send secrets or `.env*`). Download screens to `.stitch/designs/` and re-render `board.html`. When Stitch is absent/declined, use local wireframes + `signoff --stage 2a-manual --by "<human-name>" --note "..."`.
5. **Security & Scope Guard:** Never hardcode secrets, scan `.env*`, or alter live auth/account schemas without explicit approval. Respect `.studio/scope.json` `readOnlyPaths` and `allowedPaths`.
6. **Auto-Watch on `.studio/` Projects:** Launch `node $STUDIO watch --open` in the background if not healthy (`watch --status`) and share `http://127.0.0.1:<port>`.
7. **Token Hygiene & Fresh Sessions:** Pass `--compact` (or `FULLSTACK_STUDIO_COMPACT=1`) on CLI commands. Load only the active Stage/Phase reference file. Export layer-filtered Context Packs (`node $STUDIO context <ref>`) and record `handoff add` across fresh sessions. For `--profile enterprise` governance, load [enterprise-governance.md](./references/enterprise-governance.md).

## The 6-Stage End-to-End Map

Load reference files on demand for the active stage or phase only to save tokens.

| Stage | Main Focus | Reference |
| --- | --- | --- |
| **1. Planning (Hub)** | Guardrails, quick-default rules, and Phase 1A-1D index | [stage-1-planning.md](./references/stage-1-planning.md) |
| **1A. Discovery** | Code scan (existing), rebuild boundaries, 5-cluster Discovery, PRD Ch. 1-4 & 7 | [stage-1a-discovery.md](./references/stage-1a-discovery.md) |
| **1B. Architecture** | Interactive 7-layer stack & hosting, DB fit, ADRs, commented ERD, PRD Ch. 6, techstack | [stage-1b-architecture.md](./references/stage-1b-architecture.md) |
| **1C. Design** | 4-cluster Design interview, anti-slop `DESIGN.md`, WCAG check, PRD Ch. 5 | [stage-1c-design.md](./references/stage-1c-design.md) |
| **1D. Backlog & Sign-Off** | `backlog import`, `check --stage 1 --strict`, `signoff --stage 1`, Context Packs | [stage-1d-backlog.md](./references/stage-1d-backlog.md) |
| **2A/2B. Frontend** | Stitch MCP prototype or manual 2A approval, then mock-data UI code | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **3. Backend** | Database schema, migrations, API endpoints, validation, and secure auth | [stage-3-backend.md](./references/stage-3-backend.md) |
| **4. Integration** | Connect frontend to real backend APIs and remove dummy mocks | [stage-4-integration.md](./references/stage-4-integration.md) |
| **5. Testing** | Automated tests, optional web quality/browser QA, load & security checks | [stage-5-testing.md](./references/stage-5-testing.md) |
| **6. Deploy** | Production build check, docs sync, optional Supermemory summary, approved push | [stage-6-deploy.md](./references/stage-6-deploy.md) |

## Companion Resources

Run `node $STUDIO doctor --compact` before Phase 1C / Stage 2 (manifest: [dependencies.json](./resources/dependencies.json)).

| Companion Resource | Role |
| --- | --- |
| Google Stitch MCP (`StitchMCP`) | Stage 2A visual UI prototypes from `DESIGN.md` (`setup --with-stitch`) |
| `miqdadbadjuber/anti-slop` | Phase 1C+ UI, WCAG, responsive, copy, and comment hygiene (`setup --with-antislop`) |
| `impeccable`, `design-taste-frontend`, `Supermemory` | Optional UI polish and cross-session memory sync (skipped cleanly if absent) |

## Parallel Subagent Execution

Dispatch up to 4 concurrent subagents only when tasks share `phase` + `layer`, have zero unmet deps, and edit disjoint `files[]` (keep DB migrations `exclusive: true`, auth, and shared routers sequential):

1. Discover batch: `node $STUDIO next --parallel --max 4 --json`
2. Claim per specialist (`frontend`, `mobile`, `backend`, `data`, `ai-ml`, `qa`, `devops`): `node $STUDIO start "<ref>" --parallel --agent "<name>" --role "<specialist>" --compact`
3. Monitor locks/stale workers (`>= 20m`): `node $STUDIO workers --compact`
4. Verify centrally (`lint`, `typecheck`, `test`) then `complete` or `retry`.

## Daily CLI Quick Reference (`scripts/studio.mjs`)

Resolve `$STUDIO` for your host (Antigravity: `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs`; Claude/Codex/Cursor: `$<HOST>_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs`; standalone: `~/.agents/skills/fullstack-studio/scripts/studio.mjs`). Add `--compact` to keep CLI output concise.

- `node $STUDIO init [--name "App"] [--mode new|existing] [--profile standard|enterprise] [--no-ui]`
- `node $STUDIO index [--if-changed] [--json]` (existing repos only)
- `node $STUDIO prd [--outline | --section <id> | --revise <id> --content "..." | --check --strict]`
- `node $STUDIO design [--detect | --init | --outline | --revise <id> --content "..." | --check --strict]`
- `node $STUDIO erd [set-engine | add-table | add-relation | --sync | --check --strict]`
- `node $STUDIO techstack [--detect | --sync]` and `node $STUDIO adr [add --title "..." --decision "..." | list]`
- `node $STUDIO backlog import --file <path.json> [--skip-existing] --compact` (batch epics/stories/subtasks in 1 call; single-item commands: `epic add`, `story add`, `subtask add`)
- `node $STUDIO check --stage 1|2a|2b|3|4|5|6|post-deploy [--strict] [--compact] [--json]` / `check --readiness` (single-call Stage 1 checks+sync, stage gates, or readiness)
- `node $STUDIO checklist [--init] [--sync-from-specs [--force]] [--kind <group>] [--pass|--na|--fail <IDs>] [--reviewer "<human-name>"]`
- `node $STUDIO signoff --stage 1|2a-manual [--by "<name>"] [--note "..."]` and `node $STUDIO gate --stage 2a|2b|3|4|5|6 --strict --compact`
- `node $STUDIO next` / `start <ref>` / `complete <ref> --test-cmd "<cmd>"` / `fail <ref> "<reason>"` / `retry <ref>`
- `node $STUDIO context <ref>` and `node $STUDIO handoff add --summary "..." --next "..."`
- `node $STUDIO watch --open` / `stop` / `board` / `status --compact`

Full flag reference, Knowledge Store boundaries, and enterprise commands (`specs`, `scope`, `cr`, `checklist`, `audit`, `link`, `review`, `vibepack`, `doctor`, `setup`): see [cli-reference.md](./references/cli-reference.md).
