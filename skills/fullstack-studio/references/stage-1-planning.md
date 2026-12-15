# Stage 1 — Comprehensive Planning (Vibe Pack + Index + Wiki + PRD + 7-Layer Stack + Kanban)

Complete all planning gates below in order before writing any feature code. Use `ask_question` or a numbered list that always includes a recommended option, so non-technical users can choose easily.

## 1.1 New Project vs. Existing Project (Auto-Detected Mode, Baseline Health & Reverse Planning)

Run `node $STUDIO init --name "<Project Name>"` (pass `--mode new|existing` to override auto-detection, or `--no-ui` / `--api-only` for backend/CLI services without frontend screens).

- **If `projectType` is `new` (Greenfield Project):** Go straight to the PRD interview, 7-layer stack selection, clean ERD creation, and `DESIGN.md` (steps 1.2–1.6).
- **If `projectType` is `existing` (Existing Repository / Reverse Planning):**
  1. **Baseline Health Check First:** Run existing `lint`, `typecheck`, `test`, and `build` commands before editing any code so pre-existing failures are recorded separately from new regressions.
  2. **Pass 1 (Secret-Safe Metadata Scan):** Run `node $STUDIO index --json` to generate `.studio/pending.json`. The script automatically skips `.env*`, `.npmrc`, private keys, `.tfstate`, `*credentials*`, `node_modules`, `.git`, and build folders.
  3. **Pass 2 (Summaries in the user's language):** Read the files listed in `pending.json`, then write `.studio/summaries.json` (a flat object keyed by file path, each entry holding a 1–3 sentence `summary` written in the user's language and an optional `sections[]` of key symbols; never store raw code or secrets).
  4. **Project Wiki (`.studio/wiki/`):** Create 3 core pages by default (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`). Create additional pages if requested.
  5. **Reverse-Map Architecture, ERD & Theme Tokens:** Run `node $STUDIO techstack --sync`, `node $STUDIO erd --sync` (extracts Prisma, Drizzle, and SQL migration schemas automatically), and `node $STUDIO design --detect` (plus `design --init` or `stitch::extract-design-md` if UI exists) before planning new changes. Record already-shipped features in Phase 1 (`status: "done"`) as the Roadmap baseline, then attach bug fixes (`kind: "revision"`) or new features cleanly without disturbing stable code.
  6. **Backend-Only / API-Only Changes:** On existing projects where no UI change or screen addition is needed, `gate --stage 2a` / `2b` automatically bypasses Stitch/DESIGN.md blockers (or pass `--skip-ui`).

## 1.2 Comprehensive 7-Chapter PRD Interview, Check & Revision (`.studio/PRD.md`)

Use [resources/prd-template.md](../resources/prd-template.md) as the 7-chapter product & software requirements structure (`1. Executive Summary & Business Goals` through `7. Release Milestones, Testing & Risks`, mapped to common requirements engineering practices), adding custom chapters (`8+`) only when extra regulatory, reporting, or integration flows require them. Always ask the user in-depth questions (`ask_question` or structured multiple-choice prompts, optionally using a `grilling` skill if installed) until every aspect is clear:

1. Background & business opportunity (why now), executive summary, core problem, measurable KPIs, and key glossary terms.
2. User personas, roles, and access permissions matrix.
3. In-scope MVP boundaries, business rules, **Explicit Non-Goals (what is intentionally NOT built yet)**, **Assumptions, Constraints & Dependencies**, and **Open Questions** (`[OQ-1]` with owner and target).
4. Feature details per scenario (*"User taps X -> system does Y"*), edge cases, API contracts, and stable-ID acceptance criteria (`- [ ] \`F1-AC1\` ...`).
5. UX direction & visual prototype plan (`DESIGN.md` -> Stitch screens).
6. 7-layer technical architecture, main data entities, authentication, integrations, and **Measurable Non-Functional Requirements** (latency, security/privacy, uptime, WCAG accessibility).
7. Release milestones, verification gates, and operational risks.

- **PRD Completeness Audit & User Revision Loop:**
- Run `node $STUDIO prd --check` (or `--strict` and `node $STUDIO gate --stage 2a --strict` before leaving Stage 1) to verify all 7 PRD chapters, Non-Goals, Chapter 4 acceptance criteria, resolved Chapter 3 Open Questions, measurable Non-Functional Requirements when declared, zero unresolved `...` / `TBD` placeholders, and advisories for missing rigor sections, missing AC IDs, or vague unmeasured criteria.
- Apply user-requested edits cleanly with `node $STUDIO prd --revise <chapter|slug> --content "..." [--title "..."] [--note "..."]` or add extra sections with `node $STUDIO prd --add-section "<Title>" --content "..."`, and review past changes via `node $STUDIO prd --history`. Users can also open the interactive **PRD** view in `.studio/board.html` to browse the Table of Contents, switch snapshots from the compact app-synced PRD version dropdown, search across chapters, and save inline revision notes directly per chapter (synced automatically into `.studio/notes.json` when Live Watch is active; inspect with `node $STUDIO notes`).

When executing tasks later, read the PRD in a token-efficient way using:
- `node $STUDIO prd --outline` to list chapters and character counts.
- `node $STUDIO prd --section <number|slug>` to read only the relevant chapter.

- **Context Boundary (Recommended):** After the user approves `.studio/PRD.md`, start a fresh AI session (or compact context) with the approved PRD as input before Architecture, ERD, ADR, and Backlog design so long brainstorming does not cause context poisoning.

## 1.3 Architecture & 7-Layer Stack Consultation (Always Ask and Recommend)

Before locking the architecture spec, consult [resources/techstack-presets.md](../resources/techstack-presets.md) to offer **2–3 tailored end-to-end combinations** (from Frontend through Deploy) along with mix-and-match options across all 7 components. Include pros, cons, estimated operating cost, and one primary recommendation:

1. **Frontend:** UI framework & styling (e.g. Next.js, Vite + React/Vue/Svelte, Astro, React Native/Flutter, etc.).
2. **Backend:** Runtime & server-logic framework (e.g. Next.js Route Handlers/Server Actions, Express/Hono/Fastify, Laravel, Go/Rust, or a BaaS such as Supabase).
3. **Database & ORM:** Primary storage & data-access tooling (e.g. PostgreSQL + Drizzle/Prisma, SQLite/LibSQL, MySQL, etc.; give a clear reason when choosing a non-RDBMS).
4. **Backend API Layer:** Data communication style (e.g. REST JSON, end-to-end type-safe tRPC, GraphQL, or Server Actions).
5. **Frontend & Backend Integration:** How the UI connects to the API (e.g. TanStack Query, SDK/OpenAPI client generator, tRPC client, fetch + shared Zod schemas).
6. **Testing:** Automated testing & QA strategy (e.g. Vitest/Jest + Playwright/agent-browser, plus optional `k6` load testing & a basic pentest).
7. **Deploy & Hosting:** Release target (e.g. Linux VPS/Docker + reverse proxy, Vercel/Cloudflare, Coolify/Dokploy on a home server, or a managed PaaS).

## 1.3A Non-Tech-Friendly RDBMS Selection Guide

When helping the user choose a database for item 3 above, ask 4 simple questions: (1) does the data involve transactions and relations between tables, such as users, stock, orders, or payments? (2) where will the app be hosted? (3) how much initial traffic is expected? (4) what is the main backend stack?

| Option | Best For | Key Strengths | Notes |
| --- | --- | --- | --- |
| **PostgreSQL** *(Primary Recommendation)* | Web/SaaS apps, warehouses, point of sale, strict access control, AI/search features. | Strongest relational integrity, feature-rich, supports JSONB columns when flexible data is needed. | A safe long-term choice for Next.js, Node.js, Go, and Docker home servers. |
| **MySQL / MariaDB** | Laravel/PHP business systems, classic online stores, shared hosting. | Lightweight, widely known, with broad VPS/cPanel panel support. | Ideal when the backend stack uses Laravel or an existing server already runs MariaDB. |
| **SQLite / LibSQL** | Local apps, browser extensions, personal tools, or early-traffic MVPs. | A single file with no separate DB server to install, fast, very easy backups. | Less suitable when many different servers write heavily at the same time. |
| **NoSQL (MongoDB / Firebase)** | Free-form logs, temporary chat sessions, data without a fixed column shape. | Flexible, with no rigid schema up front. | Not recommended for financial/stock data because of the risk of orphaned or out-of-sync records. |

## 1.3B Architecture Decision Records (ADRs in `.studio/adr/`)

After agreeing on runtime, framework, database engine, and authentication approach, run `node $STUDIO adr --init` and record every non-trivial technical decision via `node $STUDIO adr add --title "<Title>" --context "..." --decision "..." --consequences "..."`:
- Each ADR explains *why* a choice was made, what alternatives were considered, and expected trade-offs.
- Records sync automatically into `.studio/ADR.md` and appear under `Plan -> Documents -> Architecture Decisions (ADR)` inside `.studio/board.html`.

## 1.4 Vibe Pack, Architecture Map, & Commented ERD

Complete the supporting project documents and interactive visual diagrams so they are published to `.studio/board.html`:

1. **`docs/feature-map.md`** using [resources/feature-map-template.md](../resources/feature-map-template.md).
2. **`docs/prompt-guide.md`** using [resources/prompt-guide-template.md](../resources/prompt-guide-template.md).
3. **Root contract (`AGENTS.md` or `GEMINI.md`, target <= 120 lines):** Respect any contract file that already exists in the repository root (do not create a new `AGENTS.md`/`CLAUDE.md` if the repository already locks `GEMINI.md`). Use the structure in [resources/agents-template.md](../resources/agents-template.md).
4. **Tech Stack Map (`.studio/techstack.json`):** Compose or adjust the technology layer summary using the [resources/techstack-schema.json](../resources/techstack-schema.json) format, including an icon for each tool and dynamic topology connections aligned with the project's real architecture (`fullstack-server`, `baas-serverless`, `monolith-ssr`, `static-site`, or `local-first`). Run `node $STUDIO techstack --detect` (or `node $STUDIO techstack --sync` to persist) to automatically extract versions, icons, and architecture nodes from local manifests (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, `pubspec.yaml`, `pom.xml`, `composer.json`), `erd.json`, and `PRD.md`.
5. **RDBMS ERD design (`.studio/erd.json` -> `.studio/ERD.md`):** Follow the [resources/erd-schema.json](../resources/erd-schema.json) format. Include `engine` and `engineReason`, the `tables[]` list with `pk`/`fk`/`unique` columns, and `relations[]` (`1:1`, `1:N`, `M:N`). **A plain-language `comment` is required on every table, column, and relation** before creating migrations or backend code.

## 1.5 Atomic Kanban Breakdown (Epics, User Stories, Sub-tasks) & Synced Roadmap

1. Initialize `.studio/` with `node $STUDIO init --name "<Project Name>"` if it does not exist yet (creates clean empty `techstack.json` and `erd.json` by default).
2. Break the approved PRD into industry-standard work items without hand-editing JSON arrays:
   - **Epics (`epic add`):** Broad business capabilities assigned to a target Milestone (`--milestone <n>`, stored internally as `phase`).
   - **User Stories (`story add`):** User-facing slices written as *"As a [role], I want [action], so that [benefit]"* with explicit Acceptance Criteria (`--ac "c1|c2"`).
   - **Sprint 0 / Foundation vs. Feature Sub-tasks (`subtask add`):** Separate initial project setup, CI/CD, and base table creation into `--kind foundation` Sub-tasks instead of mixing repository bootstrap steps inside user-facing Stories. Declare exact `files[]`, `--layer` (`prototype -> frontend -> backend -> integration -> testing -> deploy`), and `--ac` on every Sub-task.
3. If the project already has `done` Sub-tasks, keep them. Do not delete or reset them without confirmation. **Roadmap Milestone & Revision Discipline:** Never create a new Milestone solely for revisions, bug fixes, or polish tweaks; attach `"kind": "revision"` Sub-tasks to the existing Epic's Milestone and open a new Milestone only for new Epics. Whenever an Epic or revision changes behavior, UI, architecture, or schema, also update `.studio/PRD.md` (`prd --revise`), `DESIGN.md` (`design --revise`), `.studio/adr/`, and `.studio/erd.json`.
4. Run `node $STUDIO erd --check --strict`, `node $STUDIO validate`, `node $STUDIO gate --stage 2a --strict`, then `node $STUDIO roadmap` and `node $STUDIO status` to sync `.studio/ROADMAP.md`, `.studio/ERD.md`, `.studio/BOARD.md`, `.studio/ADR.md`, and `.studio/board.html`.
5. **Fresh-Session Execution Prep:** Export a compact Context Pack (`node $STUDIO context <subtask-ref|epic-id>`) for each upcoming User Story or Milestone slice, then open a clean session (or dispatch a subagent) after Planning completes.

## 1.6 Anti-Slop & Business-Aligned `DESIGN.md` Generation (Ready for Stitch MCP Push)

Before finishing Planning and moving to Stage 2A, generate an anti-slop, business-aligned `DESIGN.md` contract matching Chapters 1, 2, and 5 of the PRD so Google Stitch produces cohesive, high-trust interfaces:

1. **Scaffold from PRD & check companion skills:** Run `node $STUDIO doctor` and `node $STUDIO design --init` (creates `DESIGN.md` in the project root from [resources/design-md-template.md](../resources/design-md-template.md) with PRD screen headings pre-filled).
2. **Apply Business & Anti-Slop Design Direction:** Confirm business conversion/operational goal, target persona fit, trust signals, visual mood, primary color accent, typography pairing, and target device frames (`DESKTOP`, `MOBILE`, `TABLET`) with the user. Apply `miqdadbadjuber/anti-slop` companion skills (`antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`) and optional `taste-design` when installed — otherwise follow the built-in business & anti-slop guardrails inside [resources/design-md-template.md](../resources/design-md-template.md) (no `#000000` pure black, no em dashes in UI copy, no generic AI neon gradients, no invented metrics or filler copy, mathematical WCAG AA `>= 4.5:1` ink/background contrast, `>= 44px` tap targets, single-column collapse below `768px`, and explicit `loading`/`empty`/`error` states).
3. **Verify Anti-Slop & Contrast Readiness:** Run `node $STUDIO design --check --strict` until all 8 sections, business purpose, hex color tokens, mathematical WCAG contrast pairs, and screen inventory pass with zero placeholders or slop violations, then run `node $STUDIO board` so `DESIGN.md`, color swatches, and its audit score appear in `.studio/board.html`.
4. Offer to let the user open `.studio/board.html` in a browser, review the PRD, Tech Stack, ERD, and `DESIGN.md` Design System tab, or send corrections before Stage 2A pushes `DESIGN.md` to Stitch MCP.
