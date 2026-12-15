# Stage 1 — Comprehensive Planning (Phases 1A–1D: Discovery, Architecture, Design & Sign-Off)

**MANDATORY GUARDRAIL:** Never write application or feature code during Stage 1. Complete Phases **1A through 1D** in strict order, obtain explicit user confirmation on the **Discovery Brief** (1A), **Design Direction Summary** (1C), and **Final Stage 1 Plan** (1D), and pass `node $STUDIO gate --stage 2a --strict` before entering Stage 2A or 2B.

Use `ask_question` or concise numbered choices (2–3 options plus 1 primary recommendation with its reason) so both non-technical and technical users can decide quickly without endless loops.

---

## Phase 1A — Context Scan & Structured Discovery Interview (Core PRD Chapters 1–4 & 7)

### 1A.1 New Project vs. Existing Project (Auto-Detected Mode & Baseline Health)

Run `node $STUDIO init --name "<Project Name>"` (pass `--mode new|existing` to override auto-detection, or `--no-ui` / `--api-only` for backend/CLI services without frontend screens).

- **If `projectType` is `new` (Greenfield Project):** Proceed directly to the 5-cluster Discovery Interview (`1A.2`).
- **If `projectType` is `existing` (Existing Repository / Reverse Planning):**
  1. **Baseline Health Check First:** Run existing `lint`, `typecheck`, `test`, and `build` commands before planning changes so pre-existing failures are recorded separately from new regressions.
  2. **Pass 1 (Secret-Safe Metadata Scan):** Run `node $STUDIO index --json` to generate `.studio/pending.json`. The indexer automatically skips `.env*`, `.npmrc`, private keys, `.tfstate`, `*credentials*`, `node_modules`, `.git`, and build folders.
  3. **Pass 2 (Summaries in the User's Language):** Read the files listed in `pending.json`, then write `.studio/summaries.json` (a flat object keyed by file path, each entry holding a 1–3 sentence `summary` in the user's language and an optional `sections[]` of key symbols; never store raw code or secrets).
  4. **Project Wiki (`.studio/wiki/`):** Create 3 core pages by default (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`), adding extra pages if needed.
  5. **Reverse-Map Architecture, ERD & Theme Tokens:** Run `node $STUDIO techstack --sync`, `node $STUDIO erd --sync` (extracts Prisma, Drizzle, and SQL migration schemas automatically), and `node $STUDIO design --detect` (plus `design --init` or `stitch::extract-design-md` if UI exists) before planning changes. Record already-shipped features in Phase 1 (`status: "done"`) as the Roadmap baseline.
  6. **Backend-Only / API-Only Changes:** On existing projects where no UI change or screen addition is needed, `gate --stage 2a` / `2b` automatically bypasses Stitch/DESIGN.md blockers (or pass `--skip-ui`).

### 1A.2 Structured PRD Discovery Interview Protocol (`.studio/PRD.md`)

Draft [resources/prd-template.md](../resources/prd-template.md) Chapters **1–4 and 7** first (Chapters **6** and **5** are completed after dedicated consultations in Phases **1B** and **1C**). Follow the calibrated interview cadence below (optionally using a `grilling` skill if installed):

#### Track A — New Projects & Major Epics (5 Mandatory Clusters, 3–5 Rounds, 2–3 Questions/Round)

Ask 2–3 focused questions per turn with 2–3 options and 1 recommendation until all 5 clusters are clear:

- **Cluster 1 — Purpose, Background & Success Metrics:** Why is this app needed now, what core pain point does it solve, who are the primary users and admin roles, and what 2–4 measurable KPIs define success?
- **Cluster 2 — MVP Scope, Explicit Non-Goals & Dependencies:** Which capabilities ship in MVP vs. stay intentionally out of scope (`Non-Goals`), and what business assumptions, compliance rules, or third-party dependencies exist?
- **Cluster 3 — Core User Flows, Rules & Open Questions:** Step-by-step journeys per feature (*"User taps X -> system does Y"*), error/edge cases, role permissions matrix, stable AC IDs (`F1-AC1`), and unresolved decisions tracked under **Open Questions** (`[OQ-1]` with owner and target).
- **Cluster 4 — Measurable Quality & Security Targets:** Expected user volume/concurrency, target API latency, data sensitivity/privacy rules, uptime/backup needs, and primary user devices.
- **Cluster 5 — Stop Rule & Discovery Brief Confirmation:** As soon as Clusters 1–4 are clear, **stop interviewing** and present a concise **1-page Discovery Brief** summarizing purpose, personas, MVP vs. Non-Goals, main flows, and measurable NFR targets. Ask the user to confirm or adjust before writing `.studio/PRD.md` (Chapters 1–4 & 7, leaving explicit `[OQ-x]` items only for genuinely pending stakeholder answers).

#### Track B — Existing Projects: Small Features & Bug Fixes (2-Cluster Fast-Track)

For scoped additions or bug fixes in an existing repository, avoid a multi-hour interview and run 2 focused rounds:

- **Cluster 1 — Goal, Behavior & Verification:** Exact problem/feature goal, expected behavior step by step, edge cases, and stable-ID acceptance criteria (`F1-AC1`).
- **Cluster 2 — Existing System Impact & Confirmation:** Affected existing screens, tables, or API routes, plus any Non-Goals; present a brief summary for confirmation before updating `.studio/PRD.md` via `node $STUDIO prd --revise`.

#### PRD Revision & Token-Efficient Reading

- Inspect existing chapters cheaply via `node $STUDIO prd --outline` and `node $STUDIO prd --section <number|slug>`.
- Apply revisions cleanly via `node $STUDIO prd --revise <chapter|slug> --content "..." [--title "..."] [--note "..."]` or add custom chapters (`8+`) via `node $STUDIO prd --add-section "<Title>" --content "..."`. Review history with `node $STUDIO prd --history`, or inspect inline chapter feedback saved in `.studio/board.html` via `node $STUDIO notes`.

---

## Phase 1B — Architecture, Uniform 7-Layer Stack, Commented ERD & ADRs (Completes PRD Chapter 6)

After the Discovery Brief and core PRD Chapters 1–4 & 7 are confirmed, consult on technical architecture and data storage so PRD Chapter 6 reflects real agreed decisions rather than guesses:

### 1B.1 Uniform 7-Layer Tech Stack Consultation

Consult [resources/techstack-presets.md](../resources/techstack-presets.md) to present **2–3 tailored end-to-end presets** (with pros, cons, estimated operating cost, and 1 primary recommendation) or mix and match across the exact 7 layers used in `techstack-presets.md`:

1. **Frontend:** UI framework & styling (e.g., Next.js, Vite + React/Vue/Svelte, Astro, React Native/Flutter, Chrome Extension MV3).
2. **Backend:** Server runtime & framework (e.g., Next.js Route Handlers/Hono/NestJS, Go, Rust, Python FastAPI/Django, Laravel, or Supabase/Firebase BaaS).
3. **Database & Cache:** Primary storage, ORM, cache/queue, and media store (e.g., PostgreSQL + Drizzle/Prisma + Redis + S3/R2; state an explicit reason when picking non-RDBMS).
4. **API Contract:** Data transport & schema contract (e.g., REST OpenAPI + JSON, tRPC, GraphQL, Server Actions/Inertia).
5. **Frontend Integration:** Client data layer (e.g., TanStack Query + typed fetch, OpenAPI generated client, tRPC client).
6. **Auth & Validation:** Authentication & input validation (e.g., HttpOnly cookie sessions + Argon2id + RBAC + Zod/Pydantic).
7. **Testing & Deploy:** Automated QA & release target (e.g., Vitest/Pytest + Playwright/`agent-browser` + optional `k6`; Docker + Coolify/Dokploy VPS, Vercel, Cloudflare, or Railway/Fly.io).

#### Non-Tech-Friendly RDBMS Selection Guide (Layer 3)

Ask 4 simple questions before picking the database: (1) does the data involve transactions and relations between tables such as users, stock, orders, or payments? (2) where will the app be hosted? (3) how much initial traffic is expected? (4) what is the main backend stack?

| Option | Best For | Key Strengths | Notes |
| --- | --- | --- | --- |
| **PostgreSQL** *(Primary Recommendation)* | Web/SaaS apps, warehouses, point of sale, strict access control, AI/search features. | Strongest relational integrity, feature-rich, supports JSONB columns when flexible data is needed. | Safe long-term choice for Next.js, Node.js, Go, Python, and Docker servers. |
| **MySQL / MariaDB** | Laravel/PHP business systems, classic online stores, shared hosting. | Lightweight, widely known, with broad VPS/cPanel support. | Ideal when the backend stack uses Laravel or an existing server runs MariaDB. |
| **SQLite / LibSQL** | Local apps, browser extensions, personal tools, or early-traffic MVPs. | Single file with no separate DB server, fast, simple backups. | Less suitable when many separate servers write heavily at the same time. |
| **NoSQL (MongoDB / Firebase)** | Free-form logs, temporary chat sessions, unfixed shapes. | Flexible without an upfront rigid schema. | Not recommended for financial or stock ledgers due to orphan/sync risk. |

### 1B.2 Architecture Decision Records (`.studio/adr/`)

Once runtime, framework, database engine, and authentication are chosen, run `node $STUDIO adr --init` and log each non-trivial architectural trade-off via `node $STUDIO adr add --title "<Title>" --context "..." --decision "..." --consequences "..."`. Records sync automatically to `.studio/ADR.md` and `Plan -> Documents -> ADR Decisions` in `.studio/board.html`.

### 1B.3 Architecture Map (`.studio/techstack.json`) & Commented ERD (`.studio/erd.json`)

1. **Tech Stack Map (`.studio/techstack.json`):** Compose or detect layers with brand icons and dynamic topology (`fullstack-server`, `baas-serverless`, `monolith-ssr`, `static-site`, or `local-first`) following [resources/techstack-schema.json](../resources/techstack-schema.json). Run `node $STUDIO techstack --detect` / `node $STUDIO techstack --sync` to extract versions from local manifests (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, `pubspec.yaml`, `pom.xml`, `composer.json`), `erd.json`, and `PRD.md`.
2. **Commented RDBMS ERD (`.studio/erd.json` -> `.studio/ERD.md`):** Follow [resources/erd-schema.json](../resources/erd-schema.json) (`engine`, `engineReason`, `tables[]` with `pk`/`fk`/`unique` columns, and `relations[]` `1:1`/`1:N`/`M:N`). **A plain-language `comment` is required on every table, column, and relation** before writing migrations. Verify integrity with `node $STUDIO erd --check --strict`.
3. **Sync PRD Chapter 6:** Run `node $STUDIO prd --revise 6` to record the finalized 7-layer stack, main data entities, auth strategy, and measurable **Non-Functional Requirements (NFRs)** in `.studio/PRD.md`.

---

## Phase 1C — Intensive Design Interview & Anti-Slop `DESIGN.md` (Completes PRD Chapter 5)

Skip Phase 1C only for `--no-ui` / `--api-only` services or existing-project changes with zero UI edits.

1. **Preflight & Initialize:** Run `node $STUDIO doctor` and `node $STUDIO design --init` (on existing UI codebases, run `node $STUDIO design --detect` first so detected CSS/Tailwind colors and fonts populate `DESIGN.md`, or use `stitch::extract-design-md` if installed).
2. **Mandatory 4-Cluster Intensive Design Interview (2–3 Rounds, 2–3 Questions/Round):**
   Never keep default template colors or generic screen descriptions without asking the user first. Interview across all 4 clusters:
   - **Cluster 1 — Visual References, Anti-References & Brand Mood:** Ask for 1–2 real sites or apps the user likes (and *why*—layout, density, typography, or tone), styles/clichés to explicitly avoid (*Anti-References*), product personality, and **Default Theme Mode** (`Light`, `Dark`, or `System` + toggle policy).
   - **Cluster 2 — Palette, Typography & Component Language:** Confirm a deliberate accent hex (never blindly keep the default `#0F766E` / `#F8FAFC` starter palette unless the user intentionally picks it), heading/body typeface pairing, calibrated taste dials (`Density 1-10`, `Variance 1-10`, `Motion 1-10`), border radius/elevation style, and UI copy tone.
   - **Cluster 3 — Device & Real-World Usage Context:** Confirm target frames (`DESKTOP`, `MOBILE`, `TABLET`), field vs. desk ergonomics (lighting, one-handed tap frequency, glanceability), WCAG AA contrast (`>= 4.5:1`), `44px` tap targets, and `prefers-reduced-motion` rules.
   - **Cluster 4 — Core Screen Priority & Summary Confirmation:** For each core screen from PRD Chapter 4, confirm what metric/info must appear at first glance, the single primary CTA, and required `loading`/`empty`/`error` states. Present a concise **Design Direction Summary** for user approval before finalizing `DESIGN.md`.
3. **Author & Verify Anti-Slop `DESIGN.md`:**
   Fill all 8 sections of [resources/design-md-template.md](../resources/design-md-template.md) (including `Visual References (Likes)`, `Anti-References (Dislikes)`, `Device & Real-World Context`, and `Default Theme Mode`). Apply `miqdadbadjuber/anti-slop` companion skills and optional `taste-design` when installed—otherwise apply the built-in anti-slop & WCAG AA contrast rules. Replace every placeholder and generic scaffold screen sentence, then run `node $STUDIO design --check --strict` until it passes with zero errors, zero warnings, and zero uncustomized template defaults.
4. **Sync PRD Chapter 5 (`DESIGN.md` = Single Source of Truth):**
   Run `node $STUDIO prd --revise 5` so PRD Chapter 5 captures only the high-level UX direction and core Stitch screen list, keeping `DESIGN.md` as the single source of truth for colors, typography, spacing, components, and motion.

---

## Phase 1D — Vibe Pack, Atomic Backlog, Final Stage 1 Gate & User Sign-Off

Now that PRD (all 7 chapters), tech stack, ERD, ADRs, and `DESIGN.md` are all finalized and synchronized, finish planning and verify the Stage 2A gate:

1. **Complete Vibe Pack Documents:**
   - **`docs/feature-map.md`** using [resources/feature-map-template.md](../resources/feature-map-template.md).
   - **`docs/prompt-guide.md`** using [resources/prompt-guide-template.md](../resources/prompt-guide-template.md).
   - **Root contract (`AGENTS.md` or existing `GEMINI.md`, target <= 120 lines):** Respect whichever contract file already exists in the repository root (do not create `AGENTS.md`/`CLAUDE.md` if `GEMINI.md` is already locked), using [resources/agents-template.md](../resources/agents-template.md).
2. **Atomic Backlog Breakdown (`Epics` -> `User Stories` -> `Sub-tasks`):**
   - **Epics (`epic add`):** Business capabilities assigned to a target Milestone (`--milestone <n>`, stored internally as `phase`).
   - **User Stories (`story add`):** User-facing slices written as *"As a [role], I want [action], so that [benefit]"* with Acceptance Criteria (`--ac "F1-AC1 ...|F1-AC2 ..."`).
   - **Foundation vs. Feature Sub-tasks (`subtask add`):** Separate repository bootstrap, CI/CD, and base schema setup into `--kind foundation` Sub-tasks instead of mixing bootstrap work into user-facing Stories. Declare exact `files[]`, `--layer` (`prototype -> frontend -> backend -> integration -> testing -> deploy`), `--ac`, and `dependsOn`.
   - Preserve any existing `done` Sub-tasks (`Milestone & Revision Discipline`: attach revisions/bug fixes to their existing Epic Milestone via `--kind revision` and only advance Milestones for new Epics).
3. **Run All Stage 1 Closing Checks (All Artifacts Ready):**
   ```bash
   node $STUDIO prd --check --strict
   node $STUDIO erd --check --strict
   node $STUDIO design --check --strict   # skip when --no-ui / backend-only
   node $STUDIO validate
   node $STUDIO gate --stage 2a --strict
   node $STUDIO roadmap
   node $STUDIO status
   ```
4. **Final Stage 1 User Sign-Off & Fresh-Session Context Boundary:**
   Offer `.studio/board.html` (`node $STUDIO watch --open` on `.studio/` projects) so the user can review the PRD, Architecture, ERD, Design System tokens, and Roadmap. Once the user gives **final Stage 1 sign-off**, export Context Packs (`node $STUDIO context <subtask-ref|epic-id>`) and recommend starting a **clean AI session** (or compacting context) before Stage 2A/2B execution so long planning brainstorming does not cause context poisoning.
