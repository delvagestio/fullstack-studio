---
name: fullstack-studio
description: >-
  [Fullstack Studio] Local-first six-stage workflow for building fullstack apps:
  Planning (code scan, rebuild boundaries, wiki, PRD, modular 5x4 or custom 7-layer stack, commented ERD, Roadmap and Kanban),
  Frontend (DESIGN.md, built-in Studio Prototype Canvas + optional Foldline/FigCraft/Stitch MCP, mock-data UI), Backend (schema, migrations, API, auth),
  Integration, Testing, and Deploy (with optional Supermemory sync).
  Do not use for trivial single-line typos, quick Q&A, or non-software tasks.
---

# Fullstack Studio (Local-First CLI & Dashboard)

Six stages. Planning, CLI, `.studio/board.html` and optional **FigCraft MCP** work offline. Google Stitch MCP and companion installs require consent.

> Language note: skill guides, templates, CLI outputs, and `board.html` are in English. Always reply in the user's preferred chat language.

## Core Principles

1. **Plan before coding (1A–1D):** Explain terms in one plain phrase with 2–4 options (`"default"` / `"default untuk sisanya"` marks low-risk `[ASSUMPTION: ...]`; never auto-default auth, PII/billing, compliance, retention, or backup/DR). Confirm 1A/1B/1C summaries and pass `check --stage 1 --strict --compact` before feature code.
2. **Single Source of Truth:** Canonical state lives in `.studio/*.json` plus `.studio/PRD.md`, `.studio/adr/*.md`, and `.studio/wiki/*.md`, rendered live in `.studio/board.html` (export static `.md` mirrors on demand via `board --export-md`).
3. **ERD, ADRs & Techstack Order:** Run `erd set-engine`, author commented `.studio/erd.json`, revise PRD Ch. 6 first, log `adr add`, then `techstack --sync`.
4. **Atomic Kanban & DoD:** Run one Sub-task at a time (`milestone -> layer -> epic -> position`). Close code tasks with `--test-cmd` (or `--test-proof` / `--skip-tests --skip-reason`). Max 2 auto-retries after `fail` before escalating.
- Logo/rebrand requests only: before prototype use [Stage 2A.1 Brand Identity](./references/brand-identity.md). Get user choice before export; otherwise preserve branding.

5. **Stage 2A Prototypes:** Default to **Studio Prototype Canvas** (`.studio/prototypes/` via `design --sync-tokens`, optionally accelerated by **Foldline MCP** `reference`/`as-is` templates). Keep **FigCraft MCP** (local), **Google Stitch MCP** (cloud, consented), or manual wireframes + `signoff --stage 2a-manual` as optional alternatives.
6. **Security & Watch:** Never hardcode secrets, scan `.env*`, or alter live auth schemas without approval; respect `.studio/scope.json`. On `.studio/` repos, keep `watch --open` healthy.
7. **Token Hygiene:** Pass `--compact` (or `FULLSTACK_STUDIO_COMPACT=1`), load only the active stage file below, and pass context via `context <ref>` + `handoff add`.

## The 6-Stage Reference Map (Load On Demand)

| Stage | Reference |
| --- | --- |
| **1A. Discovery & Scan** | [stage-1a-discovery.md](./references/stage-1a-discovery.md) |
| **1B. Architecture, ERD & ADRs** | [stage-1b-architecture.md](./references/stage-1b-architecture.md) |
| **1C. Design & `DESIGN.md`** | [stage-1c-design.md](./references/stage-1c-design.md) |
| **1D. Backlog & Sign-Off** | [stage-1d-backlog.md](./references/stage-1d-backlog.md) |
| **2–4. Build (UI, Backend, Integration)** | [stage-build.md](./references/stage-build.md) |
| **5–6. Verify, Recover & Release** | [stage-verify-release.md](./references/stage-verify-release.md) |
| **Enterprise (`--profile enterprise`)** | [enterprise-governance.md](./references/enterprise-governance.md) |

## Studio Knowledge Stores (Single-Source Boundaries)

| Store | CLI / Path | Owns Exclusively |
| --- | --- | --- |
| **ADR** | `adr` (`.studio/adr/`) | Durable architecture decisions & trade-offs (`ADR-xxx`) |
| **Handoff** | `handoff` (`.studio/handoff.json`) | Cross-session baton pass (summary, risks, next step) |
| **Lessons** | `lesson` (`.studio/lessons.json`) | Reusable AI preferences, mistakes & guardrails |
| **Notes** | `notes` (`.studio/notes.json`) | Two-way human review comments from `board.html` |
| **Wiki** | `index` (`.studio/wiki/`) | Existing-repo architecture notes & module summaries |

## Parallel Subagent Execution

Run up to 4 concurrent subagents only for same `phase` + `layer`, zero unmet deps, disjoint `files[]` (keep migrations `exclusive: true`, auth, and shared routers sequential):
`next --parallel --max 4 --json` -> `start "<ref>" --parallel --agent "<name>" --role "<specialist>" --compact` -> `workers --compact` -> verify centrally -> `complete` / `retry`.

## CLI Quick Reference (`scripts/studio.mjs`)

`$STUDIO`: Antigravity `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs` · Claude/Codex/Cursor `$<HOST>_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs` · standalone `~/.agents/skills/fullstack-studio/scripts/studio.mjs`. Run `node $STUDIO --help` for full flag lists.

- **Plan:** `init`, `index [--changed]`, `prd [--diff]`, `plan [list|new]`, `design [--sync-tokens]`, `workflow`, `erd`, `techstack [templates|apply-template]`, `adr`, `vibepack`, `specs`
- **Build:** `backlog import`, `epic|story|subtask add`, `link`, `context`, `next`, `start`, `complete`, `fail`, `retry`
- [Engineering](./references/engineering.md): run `standards` after stack selection; before push resolve `premerge --base REF` blockers. [Ops](./references/operations.md) on request.
- [Visual workspace, revisions, UAT and impact](./references/workspace.md) for design or delivery changes.
- **Verify & Ops:** `check --stage 1|2a..6|post-deploy --strict`, `checklist --sync-from-specs`, `signoff`, `gate`, `audit`, `review`, `scope`, `cr`, `handoff`, `notes`, `lesson`, `watch --open|stop`, `board [--export-md]`, `status`, `doctor`, `setup`
