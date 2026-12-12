# Changelog

All notable changes to Fullstack Studio are documented in this file.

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
