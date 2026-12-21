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

1. **Plan before coding (1A–1D):** Explain terms in one plain phrase with 2–4 options (`"default"` / `"default untuk sisanya"` marks low-risk `[ASSUMPTION: ...]`; never auto-default auth, PII/billing, compliance, retention, or backup/DR). Confirm 1A/1B/1C summaries and pass `check --stage 1 --strict --compact` before feature code.
2. **ERD, ADRs & Techstack:** Run `erd set-engine`, author commented `.studio/erd.json`, revise PRD Ch. 6 first, log `adr add`, then `techstack --sync`.
3. **Atomic Kanban & DoD:** Run one Sub-task at a time (`milestone -> layer -> epic -> position`). Close code tasks with `--test-cmd` (or `--test-proof` / `--skip-tests --skip-reason`). Max 2 auto-retries after `fail` before escalating.
4. **Stitch Consent & 2A Fallback:** Confirm consent before sending sanitized `DESIGN.md` to Stitch MCP; download screens to `.stitch/designs/` and run `board`. Offline fallback: local wireframes + `signoff --stage 2a-manual --by "<human>"`.
5. **Security & Watch:** Never hardcode secrets, scan `.env*`, or alter live auth schemas without approval; respect `.studio/scope.json`. On `.studio/` repos, keep `watch --open` healthy.
6. **Token Hygiene:** Pass `--compact` (or `FULLSTACK_STUDIO_COMPACT=1`), load only the active stage/phase doc, use `context <ref>` + `handoff add` across sessions. Enterprise rules: [enterprise-governance.md](./references/enterprise-governance.md).

## The 6-Stage End-to-End Map

Load **only** the active stage or phase file on demand.

| Stage | Reference |
| --- | --- |
| **1. Planning (Hub: 1A–1D)** | [stage-1-planning.md](./references/stage-1-planning.md) |
| **1A. Discovery & Scan** | [stage-1a-discovery.md](./references/stage-1a-discovery.md) |
| **1B. Architecture, ERD & ADRs** | [stage-1b-architecture.md](./references/stage-1b-architecture.md) |
| **1C. Design & `DESIGN.md`** | [stage-1c-design.md](./references/stage-1c-design.md) |
| **1D. Backlog & Sign-Off** | [stage-1d-backlog.md](./references/stage-1d-backlog.md) |
| **2A/2B. Frontend** | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **3. Backend** | [stage-3-backend.md](./references/stage-3-backend.md) |
| **4. Integration** | [stage-4-integration.md](./references/stage-4-integration.md) |
| **5. Testing & QA** | [stage-5-testing.md](./references/stage-5-testing.md) |
| **6. Deploy & Post-Deploy** | [stage-6-deploy.md](./references/stage-6-deploy.md) |

## Companion Resources

Run `node $STUDIO doctor --compact` before Phase 1C / Stage 2 (manifest: [dependencies.json](./resources/dependencies.json)). Optional companions: **Google Stitch MCP** (`setup --with-stitch`), **`miqdadbadjuber/anti-slop`** (`setup --with-antislop`), `impeccable`, `design-taste-frontend`, `Supermemory`.

## Parallel Subagent Execution

Run up to 4 concurrent subagents only for same `phase` + `layer`, zero unmet deps, disjoint `files[]` (keep migrations `exclusive: true`, auth, and shared routers sequential):
`next --parallel --max 4 --json` -> `start "<ref>" --parallel --agent "<name>" --role "<specialist>" --compact` -> `workers --compact` -> verify centrally -> `complete` / `retry`.

## Daily CLI Quick Reference (`scripts/studio.mjs`)

`$STUDIO`: Antigravity `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs` · Claude/Codex/Cursor `$<HOST>_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs` · standalone `~/.agents/skills/fullstack-studio/scripts/studio.mjs`. Always add `--compact`.

- **Setup & Specs:** `init`, `index`, `prd`, `design`, `erd`, `techstack`, `adr`, `vibepack`, `specs`
- **Backlog & Run:** `backlog import --file <path>`, `epic|story|subtask add`, `link`, `context <ref>`, `next`, `start`, `complete`, `fail`, `retry`
- **Verify & Ops:** `check --stage 1|2a..6|post-deploy --strict`, `checklist --sync-from-specs`, `signoff`, `gate`, `audit`, `review`, `scope`, `cr`, `handoff`, `notes`, `lesson`, `watch --open|stop`, `board`, `status`, `doctor`, `setup`

Exact flags, aliases, and Knowledge Store boundaries: [cli-reference.md](./references/cli-reference.md).
