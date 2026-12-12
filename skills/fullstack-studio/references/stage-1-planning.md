# Stage 1 — Comprehensive Planning (Vibe Pack + Index + Wiki + PRD + 7-Layer Stack + Kanban)

Complete all planning gates below in order before writing any feature code. Use `ask_question` or a numbered list that always includes a recommended option, so non-technical users can choose easily.

## 1.1 New Project vs. Existing Project (Two-Pass Scan & Flexible Wiki)

- **If the project is brand new:** Go straight to the PRD interview and Vibe Pack (steps 1.2–1.4).
- **If the repository already contains code (Reverse Planning):**
  1. **Pass 1 (Metadata Scan):** Run `node $STUDIO index --json` to generate `.studio/pending.json`. The script automatically skips `.env*`, secret keys, `node_modules`, `.git`, and build folders.
  2. **Pass 2 (Summaries in the user's language):** Read the files listed in `pending.json`, then write `.studio/summaries.json` (a flat object keyed by file path, each entry holding a 1–3 sentence `summary` written in the user's language and an optional `sections[]` of key symbols; never store raw code or secrets).
  3. **Project Wiki (`.studio/wiki/`):** Create 3 core pages by default (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`). If the user asks for more pages (for example an API module, security architecture, payment schema, or operations guide), create as many additional pages as requested.

## 1.2 Comprehensive PRD Interview (`.studio/PRD.md`)

Use [resources/prd-template.md](../resources/prd-template.md) as a starting point, but **do not limit the PRD to 7 sections** if the project needs additional chapters. Always ask the user in-depth questions (`ask_question` or structured multiple-choice prompts, optionally using a `grilling` skill if installed) until every aspect is clear:

1. The core problem, business goals, and MVP success metrics.
2. User roles and the permissions of each role.
3. Feature details per scenario (*"User taps X -> system does Y"*), edge cases, and the data each screen needs.
4. **Non-Goals (what is intentionally NOT built yet)** to prevent scope creep and save tokens.
5. Additional requirements where relevant: special business rules, reports, notifications, import/export, third-party integrations, or data retention policies.

When executing tasks later, read the PRD in a token-efficient way using:
- `node $STUDIO prd --outline` to list chapters and character counts.
- `node $STUDIO prd --section <number|slug>` to read only the relevant chapter.

## 1.3 7-Layer Tech Stack Consultation (Always Ask and Recommend)

Before locking the architecture spec, ask the user for their preference on each of the following seven components. Present 2–3 options per layer with pros, cons, estimated operating cost, and one primary recommendation:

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

## 1.4 Vibe Pack, Tech Stack Map, & Commented ERD

Complete the supporting project documents and interactive visual diagrams so they are published to `.studio/board.html`:

1. **`docs/feature-map.md`** using [resources/feature-map-template.md](../resources/feature-map-template.md).
2. **`docs/prompt-guide.md`** using [resources/prompt-guide-template.md](../resources/prompt-guide-template.md).
3. **Root contract (`AGENTS.md` or `GEMINI.md`, target <= 120 lines):** Respect any contract file that already exists in the repository root (do not create a new `AGENTS.md`/`CLAUDE.md` if the repository already locks `GEMINI.md`). Use the structure in [resources/agents-template.md](../resources/agents-template.md).
4. **Tech Stack Map (`.studio/techstack.json`):** Compose or adjust the technology layer summary using the [resources/techstack-schema.json](../resources/techstack-schema.json) format, including an icon for each tool and connection lines between layers (`frontend`, `api-auth`, `backend`, `database`, `integration-testing`, `deploy`). If the file does not exist yet, `studio.mjs` can also detect it automatically from `package.json`, `Cargo.toml`, `composer.json`, and `PRD.md`.
5. **RDBMS ERD design (`.studio/erd.json` -> `.studio/ERD.md`):** Follow the [resources/erd-schema.json](../resources/erd-schema.json) format. Include `engine` and `engineReason`, the `tables[]` list with `pk`/`fk`/`unique` columns, and `relations[]` (`1:1`, `1:N`, `M:N`). **A plain-language `comment` is required on every table, column, and relation** before creating migrations or backend code.

## 1.5 Atomic Kanban Task Breakdown & Synced Roadmap

1. Initialize `.studio/` with `node $STUDIO init --name "<Project Name>"` if it does not exist yet.
2. Break all PRD features into `.studio/tasks.json` following [resources/tasks-schema.json](../resources/tasks-schema.json). Fill in the `subFeatures[]` list (2–6 concise sub-features) on each entry in `features[]` so the **Roadmap** map clearly shows the 4-column structure (*Project -> Feature -> Sub-Feature -> Tasks*). Set `phase` (1..N) and `layer` in order: `prototype` -> `frontend` -> `backend` -> `integration` -> `testing` -> `deploy` (plus `infra` if needed).
3. If the project already has `done` tasks, keep them. Do not delete or reset them without confirmation.
4. Run `node $STUDIO validate`, then `node $STUDIO roadmap` and `node $STUDIO status` to sync `.studio/ROADMAP.md`, `.studio/ERD.md`, `.studio/BOARD.md`, and the interactive workspace `.studio/board.html` (which has 5 main tabs: Roadmap with drag & Auto Align, Tech Stack with icons & connection animation, a full ERD table view with drag & Auto Align, an animated Kanban, and Stitch Design with a minimizable side panel).
5. Offer to let the user open `.studio/board.html` in a browser, review the Tech Stack/ERD cards and their comments, or send corrections before moving on to Stage 2A.
