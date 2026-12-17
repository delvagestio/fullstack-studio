# Stage 1 — Comprehensive Planning (Phases 1A–1D: Discovery, Architecture, Design & Sign-Off)

**MANDATORY GUARDRAIL:** Never write application or feature code during Stage 1. Complete Phases **1A through 1D** in strict order, obtain explicit user confirmation on the **Discovery Brief** (1A), **Architecture & Data Summary** (1B), **Design Direction Summary** (1C), and **Final Stage 1 Plan** (1D), and pass `node $STUDIO gate --stage 2a --strict` before entering Stage 2A or 2B.

Use `ask_question` or concise numbered choices (2–3 options plus 1 primary recommendation with its reason) so both non-technical and technical users can decide quickly without endless loops.

### Interactive Question & Quick-Default Protocol

- **Portable Multi-Harness Question Fallback:** Use your host's structured choice tool when available (`ask_question` in Antigravity, `AskUserQuestion` in Claude Code, `request_user_input` in OpenAI Codex), or present concise numbered choices (`1..3`, with a primary recommendation) cleanly in Cursor or plain chat environments.
- **Low-Risk Quick-Default Shortcut:** If the user replies `"default"`, `"default untuk sisanya"`, or `"use defaults for the rest"`, fill the remaining **low-risk** choices using your primary recommendations and mark them explicitly as `[ASSUMPTION: ...]`. **Never** auto-default high-risk decisions—always confirm authentication/RBAC, PII/billing, regulatory compliance, data retention/deletion rules, and backup/DR targets (`RTO`/`RPO`) directly with the user.

---

## Phase 1A — Context Scan & Structured Discovery Interview (Core PRD Chapters 1–4 & 7)

### 1A.1 New Project vs. Existing Project (Auto-Detected Mode & Baseline Health)

Run `node $STUDIO init --name "<Project Name>"` (pass `--mode new|existing` to override auto-detection, `--profile standard|enterprise` to select lean vs. full enterprise documentation & governance checklists, `--protect-existing` to auto-lock existing design/schema/infra paths as read-only, or `--no-ui` / `--api-only` for backend/CLI services without frontend screens).

- **Clarification & Assumption Discipline:** Never silently guess critical unknowns (auth, sensitive data, billing, compliance, retention, backup/DR). Mark unknowns with `[NEEDS CLARIFICATION: <question>]` and non-critical defaults with `[ASSUMPTION: <statement>]`. Resolve or formally waive every clarification (`node $STUDIO checklist --waive --marker "..." --reason "..."`) before Gate 2A sign-off.

- **If `projectType` is `new` (Greenfield Project):** Proceed directly to the 5-cluster Discovery Interview (`1A.2`).
- **If `projectType` is `existing` (Existing Repository / Reverse Planning):**
  1. **Baseline Health Check First:** Run existing `lint`, `typecheck`, `test`, and `build` commands before planning changes so pre-existing failures are recorded separately from new regressions.
  2. **Pass 1 (Secret-Safe Metadata Scan):** Run `node $STUDIO index --json` to generate `.studio/pending.json`. The indexer automatically skips `.env*`, `.npmrc`, private keys, `.tfstate`, `*credentials*`, `node_modules`, `.git`, and build folders.
  3. **Pass 2 (English Summaries):** Read the files listed in `pending.json`, then write `.studio/summaries.json` in English (a flat object keyed by file path, each entry holding a 1–3 sentence `summary` in English and an optional `sections[]` of key symbols; never store raw code or secrets). Gate 2A requires `.studio/wiki/` pages plus at least `50%` file summary coverage before entering Stage 2.
  4. **Project Wiki (`.studio/wiki/`):** Create 3 core pages by default (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`), adding extra pages if needed.
  5. **Reverse-Map Architecture, ERD & Theme Tokens:** Run `node $STUDIO techstack --sync`, `node $STUDIO erd --sync` (extracts Prisma, Drizzle, and SQL migration schemas automatically), and `node $STUDIO design --detect` (plus `design --init` or `stitch::extract-design-md` if UI exists) before planning changes. Record already-shipped features in Milestone 1 (`status: "done"`) as the Roadmap baseline.
  6. **Backend-Only / API-Only Changes:** On existing projects where no UI change or screen addition is needed, `gate --stage 2a` / `2b` automatically bypasses Stitch/DESIGN.md blockers (or pass `--skip-ui`).

### 1A.1b Rebuild, Replacement & Data Boundary Checkpoint

Whenever the user is rebuilding, replacing, or migrating an existing application (compatible with both `standard` and `enterprise` profiles), clarify these 6 boundaries before authoring architecture or feature code—never assume live stacks, schemas, users, or deployments without explicit confirmation:

1. **Strategy:** Is this (a) a brand-new app using the old app only as reference, (b) an in-place refactor, (c) a replacement with data/account migration, or (d) another user-defined path?
2. **Inspection & Read-Only Scope:** Which existing repos, docs, screenshots, or environments may be inspected, and which must remain strictly read-only (`scope --add-readonly`)?
3. **Preservation List:** Which existing assets, user behaviors, data schemas, and external integrations must be preserved?
4. **Isolation:** Should old and new repositories, containers, databases, local ports, and deployments remain strictly separated?
5. **Existing Data Policy:** Is old data untouched, exported manually, or migrated? Never alter, re-hash, reset, or drop live user/account schemas or databases without explicit user approval.
6. **Migration Safety (only if migration is in scope):** Require verified backup + 0-error restore drill, non-destructive migration rehearsal, rollback plan, and explicit cutover approval.

### 1A.2 Structured PRD Discovery Interview Protocol (`.studio/PRD.md`)

Draft [resources/prd-template.md](../resources/prd-template.md) Chapters **1–4 and 7** first (Chapters **6** and **5** are completed after dedicated consultations in Phases **1B** and **1C**). Follow the calibrated interview cadence below (optionally using a `grilling` skill if installed):

#### Track A — New Projects & Major Epics (5 Mandatory Clusters, 3–5 Rounds, 2–3 Questions/Round)

Ask 2–3 focused questions per turn with 2–3 options and 1 recommendation until all 5 clusters are clear:

- **Cluster 1 — Purpose, Background & Success Metrics:** Why is this app needed now, what core pain point does it solve, who are the primary users and admin roles, and what 2–4 measurable KPIs define success?
- **Cluster 2 — MVP Scope, Explicit Non-Goals, Compliance & Dependencies:** Which capabilities ship in MVP vs. stay intentionally out of scope (`Non-Goals`), what business assumptions or third-party dependencies exist, which **regulatory compliance scope** applies (`UU PDP`, `GDPR`, `PCI-DSS`, `HIPAA`, or `None / Internal Only`), and what **data retention / deletion rules** govern user or transaction records?
- **Cluster 3 — Core User Flows, Rules & Open Questions:** Step-by-step journeys per feature (*"User taps X -> system does Y"*), error/edge cases, role permissions matrix, stable AC IDs (`F1-AC1`), and unresolved decisions tracked under **Open Questions** (`[OQ-1]` with owner and target).
- **Cluster 4 — Measurable Quality, Security & Web Presence Targets:** Expected user volume/concurrency, target API latency, data sensitivity/privacy rules, uptime/backup needs, and primary user devices. When UI is enabled (skip cleanly on `--no-ui` / internal-only services), also confirm web visibility and conversion basics: primary CTA / conversion event, authentic contact/legal footer links, public SEO indexability (`robots.txt` / `sitemap.xml`) vs. private routes, and privacy-safe analytics / cookie consent.
- **Cluster 5 — Stop Rule & Discovery Brief Confirmation:** As soon as Clusters 1–4 are clear, **stop interviewing** and present a concise **1-page Discovery Brief** summarizing purpose, personas, MVP vs. Non-Goals, main flows, and measurable NFR targets. Ask the user to confirm or adjust before writing `.studio/PRD.md` (Chapters 1–4 & 7, leaving explicit `[OQ-x]` items only for genuinely pending stakeholder answers).

#### Track B — Existing Projects: Small Features & Bug Fixes (2-Cluster Fast-Track)

For scoped additions or bug fixes in an existing repository, avoid a multi-hour interview and run 2 focused rounds:

- **Cluster 1 — Goal, Behavior & Verification:** Exact problem/feature goal, expected behavior step by step, edge cases, and stable-ID acceptance criteria (`F1-AC1`).
- **Cluster 2 — Existing System Impact & Confirmation:** Affected existing screens, tables, or API routes, plus any Non-Goals; present a brief summary for confirmation before updating `.studio/PRD.md` via `node $STUDIO prd --revise`.

#### PRD Revision & Token-Efficient Reading

- Inspect existing chapters cheaply via `node $STUDIO prd --outline` and `node $STUDIO prd --section <number|slug>`.
- Apply revisions cleanly via `node $STUDIO prd --revise <chapter|slug> --content "..." [--title "..."] [--note "..."]` or add custom chapters (`8+`) via `node $STUDIO prd --add-section "<Title>" --content "..."`. Review history with `node $STUDIO prd --history`, or inspect inline chapter feedback saved in `.studio/board.html` via `node $STUDIO notes`.

---

## Phase 1B — Interactive Layer-by-Layer Architecture, Hosting, Commented ERD & ADRs (Completes PRD Chapter 6)

After the Discovery Brief and core PRD Chapters 1–4 & 7 are confirmed, run a thorough, educational architecture consultation so the user understands and chooses every technical building block before any schema or code is written:

- **Track A — New Projects & Major Architectural Additions:** Walk step by step through the comprehensive **Layer-by-Layer Tech Stack & Hosting Consultation** (`1B.1`) below, confirm the **Architecture & Data Summary** (`1B.2`), log real **ADRs** (`1B.3`), and finalize the ERD, PRD Chapter 6, and Per-Stack Architecture Map (`1B.4`).
- **Track B — Existing Projects (Inspect & Extend):** First run `node $STUDIO techstack --sync` and `node $STUDIO erd --sync` to inspect the current stack and schema. Consult interactively only on **newly added** layers, integrations, hosting changes, or schema additions. **Strict Account & Auth Data Protection:** Never modify, migrate, re-hash, reset, or drop existing `users`/`roles`/auth tables or alter login flows without explicit user approval and backup verification.

### 1B.1 Comprehensive Layer-by-Layer Tech Stack & Hosting Consultation

**Never pitch a single pre-bundled end-to-end preset package up front** as a take-it-or-leave-it bundle (only inspect the optional Quick-Reference Combinations table in [resources/techstack-presets.md](../resources/techstack-presets.md) if the user explicitly asks for a fast starter combo). Instead, guide the user **one layer at a time** using `ask_question` or numbered choices (**2–4 tailored options per layer**), explaining in plain language **what each option does, why it fits their project, pros/cons, learning/maintenance curve, and compatibility with earlier choices** so the user learns and decides consciously:

1. **Step 1 — Frontend (Client UI Layer):**
   Present 2–4 fitting UI frameworks (`Next.js`, `Vite + React`, `Vue / Nuxt`, `SvelteKit`, `Astro`, `Flutter`, `React Native Expo`, or `Chrome Extension MV3`, or skip cleanly when `--no-ui`), explaining SSR/SEO vs. SPA vs. native client behavior, pros/cons, and why one option is recommended. Let the user choose.
2. **Step 2 — Backend (Server Engine & Runtime):**
   Present 2–4 backend options compatible with Step 1 (`Hono / NestJS / Fastify` on Node/Bun, `Next.js Route Handlers`, `Go (Gin/Fiber/Chi)`, `Rust (Axum + Tokio)`, `Python (FastAPI/Django)`, `Laravel PHP`, or Managed BaaS like `Supabase / Firebase`), explaining concurrency, ecosystem fit, hosting cost, and single-language vs. compiled trade-offs. Let the user choose.
3. **Step 3 — API Contract & Frontend Integration (Layers 4 & 5):**
   Based on the chosen Frontend + Backend pair, explain and let the user choose both the transport contract (`REST OpenAPI + JSON`, `tRPC`, `GraphQL`, `Server Actions / Inertia`, or `BaaS SDK`) and the client data-fetching layer (`TanStack Query + typed fetch`, `generated OpenAPI client`, `tRPC client`, etc.), clearly noting caching, error states, and multi-client support.
4. **Step 4 — Auth & Validation + Core API/RBAC Matrix (Layer 6):**
   Explain auth strategies fitting the chosen Backend (`HttpOnly Cookie Sessions + Argon2id + RBAC`, `Better Auth / Lucia`, `JWT + Refresh Token Rotation`, or `Managed BaaS Auth`) and schema validation (`Zod`, `Pydantic`, `Serde`, or framework validators). Draft a concise **Core API Endpoints & RBAC Matrix** (key routes/actions and which user roles can access them) and confirm it with the user.
5. **Step 5 — Database, Cache & Media Storage (Layer 3 — Evaluated Against Chosen Stack):**
   First ask 4 plain questions: (1) does the app store relational records or transactions such as users, stock, orders, or payments? (2) where will it run? (3) what initial concurrency/traffic is expected? (4) what media/file uploads or background jobs exist? Then present relevant engines (`PostgreSQL`, `MySQL / MariaDB`, `SQLite / LibSQL`, `NoSQL`, optional `Redis` / `S3 / Cloudflare R2`, or explicit `None` for stateless/static apps) and **explicitly evaluate how each option integrates with the stack already chosen in Steps 1–4** (ORM/driver ergonomics such as Drizzle/Prisma, SQLx, SQLAlchemy, GORM, Eloquent; deployment coupling; and transaction safety—evaluated against the current chosen stack, never unrelated past projects). Let the user choose.

| Database Option | Best For | Fit With Chosen Stack (Examples) | Key Notes |
| --- | --- | --- | --- |
| **PostgreSQL** *(Primary RDBMS Rec)* | SaaS, wallets, inventory, strict permissions, full-text or AI vector search. | Pairs cleanly with Drizzle/Prisma (TS), SQLx (Rust), pgx/GORM (Go), SQLAlchemy (Python), Supabase. | Strongest relational ACID integrity plus flexible `JSONB` columns. |
| **MySQL / MariaDB** | Laravel/PHP backoffice, classic commerce, shared hosting environments. | Native fit with Laravel Eloquent, Go/Node `mysql2`, Prisma, and cPanel/VPS MariaDB. | Lightweight and widely supported on traditional servers. |
| **SQLite / LibSQL** | Local-first tools, personal dashboards, browser extensions, low-write MVPs. | Embedded single-file with Drizzle/Better-SQLite3, LibSQL, or Turso edge replicas. | Zero DB server overhead; avoid for heavy concurrent multi-server writes. |
| **NoSQL (MongoDB / Firestore)** | Unstructured logs, ephemeral chat rooms, variable document shapes. | Rapid prototyping with Mongoose/Firebase SDKs when schemas stay fluid. | Avoid for accounting, stock, or order ledgers where orphan rows cause bugs. |

6. **Step 6 — Testing & Hosting / Deployment Target (Layer 7):**
   Explicitly ask where the user wants to host and deploy the app, presenting concrete options with plain explanations (cost, control, scaling, maintenance, and compatibility with Steps 1–5):
   - **VPS + Docker (Coolify / Dokploy / Nginx / Caddy):** Full control, predictable monthly cost, great for running app + PostgreSQL + Redis together in containers.
   - **Homelab / Local Server (Proxmox / Mini PC / Raspberry Pi + Docker + Cloudflare Tunnel or Tailscale):** Zero recurring cloud rent, ideal for private/internal tools or self-hosters; requires stable home power/network and safe tunnel exposure.
   - **Managed PaaS / Serverless (Vercel, Cloudflare Pages/Workers, Railway, Fly.io, Render):** Minimal server maintenance and fast Git-push deploys; watch serverless cold starts, connection pooling, or usage billing at scale.
   - **Shared Hosting / cPanel:** Economical for Laravel/PHP or static builds; limited for persistent WebSockets or custom Rust/Go binaries.
   - **App Store / Play Store / Chrome Web Store / Local Desktop:** Direct store or signed installer distribution when targeting mobile (`Flutter`/`Expo`) or browser extensions (`MV3`).
   Also confirm stack-aligned test suites (`Vitest`/`Pytest`/`Go Test`/`Cargo Test` + `Playwright`/`agent-browser` + optional `k6`).

### 1B.2 Architecture & Data Summary Confirmation (Mandatory Checkpoint)

Before writing ADRs, final ERD files, or PRD Chapter 6, present a concise **1-page Architecture & Data Summary** covering:
- All **7 chosen layers** (each specific tool and its plain-language role),
- Chosen **Hosting / Deployment Target** and testing stack,
- **Core API Endpoints & RBAC Matrix**, and
- Proposed **database engine, key tables, and relationships**.
Obtain explicit user confirmation or adjustments before locking the artifacts below.

### 1B.3 Architecture Decision Records (`.studio/adr/`)

Once the Architecture & Data Summary is confirmed, run `node $STUDIO adr --init` and record **real decisions** (not only the default baseline template) via `node $STUDIO adr add --title "<Title>" --context "..." --decision "..." --consequences "..."` for:
- Frontend/Backend & API strategy,
- Database engine & ORM choice (or explicit `None`),
- Authentication & session strategy, and
- Hosting/deployment target.
When revising an earlier architectural decision, record the new ADR and mark the old one superseded via `node $STUDIO adr supersede --id <ADR-001> --by <ADR-002>`. Records sync automatically to `.studio/ADR.md` and `Plan -> Documents -> ADR Decisions` in `.studio/board.html`.

### 1B.4 Commented ERD, PRD Chapter 6 & Per-Stack Architecture Map (Strict Order)

Execute these 3 steps **in exact order** so PRD Chapter 6 populates `techstack --sync` cleanly on New Projects:

1. **Commented ERD (`.studio/erd.json` -> `.studio/ERD.md`):**
   Explicitly set the agreed engine via `node $STUDIO erd set-engine --engine "<Engine>" --reason "<Reason>"` (for truly database-free apps, pass `--engine "None" --reason "<Why no DB is needed>"`). Define tables, columns (`pk`/`fk`/`unique`), and relations (`1:1`/`1:N`/`M:N`) using `erd add-table` / `erd add-relation` following [resources/erd-schema.json](../resources/erd-schema.json). **A plain-language `comment` is required on every table, column, and relation** (`erd add-relation` mirrors `fk` onto child columns automatically). Verify with `node $STUDIO erd --check --strict` (strict check blocks placeholder `Not chosen yet` engines, non-`None` engines with zero tables, and broken keys/missing comments).
2. **Sync PRD Chapter 6 First:**
   Run `node $STUDIO prd --revise 6` **before** running `techstack --sync`, recording the finalized 7-layer stack, hosting target, Core API & RBAC Matrix, main data entities, auth guardrails, and measurable **Non-Functional Requirements (NFRs)** in `.studio/PRD.md`.
3. **Per-Stack Architecture Map (`.studio/techstack.json`):**
   Run `node $STUDIO techstack --sync` (or refine `.studio/techstack.json` directly following [resources/techstack-schema.json](../resources/techstack-schema.json)). Verify that `.board.html` (`Architecture`) renders **each chosen technology individually with its own icon, name, and plain-language `role`** (never collapsed into one ambiguous label) alongside clear `connections[]` showing how layers communicate.

---

## Phase 1C — Intensive Design Interview & Anti-Slop `DESIGN.md` (Completes PRD Chapter 5)

Skip Phase 1C only for `--no-ui` / `--api-only` services or existing-project changes with zero UI edits.

1. **Preflight & Initialize:** Run `node $STUDIO doctor` and `node $STUDIO design --init` (on existing UI codebases, run `node $STUDIO design --detect` first so detected CSS/Tailwind v4 OKLCH, shadcn HSL, hex/RGB colors, and fonts populate `DESIGN.md`, or use `stitch::extract-design-md` if installed). Read `DESIGN.md` token-efficiently with `node $STUDIO design --outline` and `node $STUDIO design --section <number|slug>`.
2. **Mandatory 4-Cluster Intensive Design Interview (2–3 Rounds, 2–3 Questions/Round):**
   Never keep default template colors or generic screen descriptions without asking the user first. Interview across all 4 clusters:
   - **Cluster 1 — Visual References (Images / Links), Anti-References & Optional Theme Mode:**
     - **Design Reference Input:** Explicitly ask if the user wants to share a visual reference in any form: (a) a **local image or screenshot** (inspect layout hierarchy, spacing, and visual mood strictly as **inspiration — never clone it 1:1**; always adapt colors, typography, branding, and content to the user's request unless the user explicitly asks for exact replication with `antislop-pixel`), (b) a **public website URL / link** (scan public layout, typography, and component cues safely without bypassing auth or anti-bot protections, again strictly as inspiration and adapting colors to the user's preferences), or (c) **text style preferences** if the user has no image or link. Also ask for **Anti-References** (styles or clichés to avoid) and product personality.
     - **Theme Mode (Optional):** Offer theme choices — `Light only`, `Dark only`, `Light + Dark + System` (follows OS preference with a toggle), or a **single fixed theme without switcher** — and note that theme switching is completely optional if the user does not need it.
   - **Cluster 2 — Palette, Typography, Plain-Language Taste Dials, UI Library & Icons:** Consult [resources/design-consultation-guide.md](../resources/design-consultation-guide.md) so non-technical users never face raw hex or UI jargon alone:
     - **Color Mood or Custom Brand Colors:** Offer 3–4 plain-language WCAG-AA-verified **Color Mood Starters** (e.g., *Warm Editorial Stone*, *Executive Ledger Blue*, *Calm Botanical Forest*, *Warm Ochre Craft*, or *Midnight Console*) OR customize around the user's own brand colors/accent (never blindly keep the default `#0F766E` / `#F8FAFC` starter palette unless explicitly confirmed as `(user-approved)`). If `Light + Dark + System` was chosen in Cluster 1, define separate Light and Dark surface/ink tokens in Section 2 so WCAG AA contrast is verified per mode.
     - **Plain-Language Taste Dials & Typography:** Ask **Density** (*Spacious / Balanced / Compact*), **Variance** (*Uniform / Balanced Rhythm / Editorial*), and **Motion** (*Calm / Crisp / Expressive*) using everyday app examples, then translate the user's picks into numeric `1-10` dials plus heading/body typeface pairing and UI copy tone.
     - **UI Component Library & Icon Set:** Recommend 2–4 component libraries aligned with the Phase 1B Frontend stack (`shadcn/ui + Radix + Tailwind`, `Tailwind + Headless UI`, `MUI / Ant Design`, `shadcn-vue / Nuxt UI`, `Flutter Material 3`, etc.) and 2–3 icon sets (`Lucide`, `Phosphor`, `Tabler`, `Heroicons`, `Material Symbols`), explaining pros/cons and how each preserves Stitch tokens in Stage 2B.
   - **Cluster 3 — Device & Real-World Usage Context:** Confirm target frames (`DESKTOP`, `MOBILE`, `TABLET`), field vs. desk ergonomics (lighting, one-handed tap frequency, glanceability), WCAG AA contrast (`>= 4.5:1` for text and accent CTA buttons), `44px` tap targets, and `prefers-reduced-motion` rules.
   - **Cluster 4 — Core Screen Priority & Summary Confirmation:** For each core screen from PRD Chapter 4, confirm what metric/info must appear at first glance, the single primary CTA, and required `loading`/`empty`/`error` states. Present a concise **Design Direction Summary** for user approval before finalizing `DESIGN.md`.
3. **Author & Verify Anti-Slop `DESIGN.md`:**
   Fill all 8 sections of [resources/design-md-template.md](../resources/design-md-template.md) (including `Visual References (Likes)`, `Anti-References (Dislikes)`, `Device & Real-World Context`, optional `Theme Mode`, and concrete numeric Taste Dials). Apply `miqdadbadjuber/anti-slop` companion skills and optional `taste-design` when installed—otherwise apply the built-in anti-slop & WCAG AA contrast rules. Replace every placeholder and generic scaffold screen sentence, then run `node $STUDIO design --check --strict` (it strictly verifies Visual References, Device Context, numeric Taste Dials, Accent CTA contrast, custom palette confirmation, and non-generic Section 8 screens; Theme Mode remains optional) until it passes with zero errors and zero warnings.
4. **Sync PRD Chapter 5 (`DESIGN.md` = Single Source of Truth):**
   Run `node $STUDIO prd --revise 5` so PRD Chapter 5 captures only the high-level UX direction and core Stitch screen list, keeping `DESIGN.md` as the single source of truth for colors, typography, spacing, components, and motion.

---

## Phase 1D — Vibe Pack, Atomic Backlog, Final Stage 1 Gate & User Sign-Off

Now that PRD (all 7 chapters), tech stack, ERD, ADRs, and `DESIGN.md` are all finalized and synchronized, finish planning and verify the Stage 2A gate:

1. **Complete & Verify Vibe Pack Documents (`vibepack`):**
   Run `node $STUDIO vibepack --init` to scaffold missing Vibe Pack files while respecting an already-locked root `GEMINI.md` (never create `AGENTS.md`/`CLAUDE.md` when `GEMINI.md` exists), then customize every placeholder:
   - **`docs/feature-map.md`** using [resources/feature-map-template.md](../resources/feature-map-template.md).
   - **`docs/prompt-guide.md`** using [resources/prompt-guide-template.md](../resources/prompt-guide-template.md).
   - **Root contract (`AGENTS.md` or existing `GEMINI.md`, target <= 120 lines)** using [resources/agents-template.md](../resources/agents-template.md).
   Verify with `node $STUDIO vibepack --check --strict`.
2. **Atomic Backlog Breakdown (`Epics` -> `User Stories` -> `Sub-tasks`):**
   - **Epics (`epic add`):** Business capabilities assigned to a target Milestone (`--milestone <n>`, stored internally as `phase`).
   - **User Stories (`story add`):** User-facing slices written as *"As a [role], I want [action], so that [benefit]"* with Acceptance Criteria (`--ac "F1-AC1 ...|F1-AC2 ..."`). Every Epic with feature Sub-tasks requires at least one User Story.
   - **Foundation vs. Feature Sub-tasks (`subtask add`):** Separate repository bootstrap, CI/CD, and base schema setup into `--kind foundation` Sub-tasks instead of mixing bootstrap work into user-facing Stories. Declare exact `files[]` on every code-layer Sub-task (`prototype`, `frontend`, `backend`, `integration`, `testing`) for parallel locking, `--layer`, concrete PRD `--ac` IDs, and `--deps`.
   - Preserve any existing `done` Sub-tasks (`Milestone & Revision Discipline`: attach revisions/bug fixes to their existing Epic Milestone via `--kind revision` and only advance Milestones for new Epics).
3. **Run All Stage 1 Artifact Checks (Including Consistency & Enterprise Governance):**
   ```bash
   node $STUDIO prd --check --strict
   node $STUDIO erd --check --strict
   node $STUDIO design --check --strict   # skip when --no-ui / backend-only
   node $STUDIO vibepack --check --strict
   node $STUDIO audit --consistency --strict
   node $STUDIO specs --check --strict    # when --profile enterprise or docs/specs/ is used
   node $STUDIO validate
   node $STUDIO roadmap
   node $STUDIO status
   ```
4. **Final Stage 1 User Sign-Off, Strict Gate 2A, Offline Handoff & Fresh-Session Context Boundary:**
   Offer `.studio/board.html` (`node $STUDIO watch --open` on `.studio/` projects) so the user can review the PRD, Architecture, ERD, ADRs, Scope Contract, Checklists, Enterprise Specs, Design System tokens, and Roadmap. When `--profile enterprise` (or governance checklists) is active, ask the user or human reviewer to verify the reviewer-owned **Requirements Quality** items (`RQ-01..RQ-06`) and record approval explicitly via `node $STUDIO checklist --pass all-rq --reviewer "<human-name>" --evidence "..."` (AI agents must never self-approve `RQ-*`). Once the user gives **final Stage 1 sign-off**, record it explicitly via `node $STUDIO signoff --stage 1 --note "..."`, pass `node $STUDIO gate --stage 2a --strict`, record an offline handoff (`node $STUDIO handoff add --stage "Stage 1" --summary "..." --next "..."`), export Context Packs (`node $STUDIO context <subtask-ref|epic-id>`), and recommend starting a **clean AI session** (or compacting context) before Stage 2A/2B execution so long planning brainstorming does not cause context poisoning.
