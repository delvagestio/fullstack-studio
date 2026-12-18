# Phase 1B — Interactive Layer-by-Layer Architecture, Hosting, Commented ERD & ADRs (Completes PRD Chapter 6)

After the Discovery Brief and core PRD Chapters 1–4 & 7 are confirmed, run a thorough, educational architecture consultation so the user understands and chooses every technical building block before any schema or code is written:

- **Track A — New Projects & Major Architectural Additions:** Walk step by step through the **Layer-by-Layer Tech Stack & Hosting Consultation** (`1B.1`), confirm the **Architecture & Data Summary** (`1B.2`), log real **ADRs** (`1B.3`), and finalize the ERD, PRD Chapter 6, and Per-Stack Architecture Map (`1B.4`).
- **Track B — Existing Projects (Inspect & Extend):** Run `node $STUDIO techstack --sync --compact` and `node $STUDIO erd --sync --compact` to inspect the current stack and schema. Consult interactively only on **newly added** layers, integrations, hosting changes, or schema additions. **Strict Account & Auth Data Protection:** Never modify, migrate, re-hash, reset, or drop existing `users`/`roles`/auth tables or alter login flows without explicit user approval and backup verification.

## 1B.1 Comprehensive Layer-by-Layer Tech Stack & Hosting Consultation

**Never pitch a single pre-bundled end-to-end preset package up front** as a take-it-or-leave-it bundle (only inspect the optional Quick-Reference Combinations table in [resources/techstack-presets.md](../resources/techstack-presets.md) if the user explicitly asks for a fast starter combo). Instead, guide the user **one layer at a time** using `ask_question` or numbered choices (**2–4 tailored options per layer**), explaining in plain language **what each option does, why it fits their project, pros/cons, learning/maintenance curve, and compatibility with earlier choices**:

1. **Step 1 — Frontend (Client UI Layer):**
   Present 2–4 fitting UI frameworks (`Next.js`, `Vite + React`, `Vue / Nuxt`, `SvelteKit`, `Astro`, `Flutter`, `React Native Expo`, or `Chrome Extension MV3`, or skip cleanly when `--no-ui`), explaining SSR/SEO vs. SPA vs. native client behavior, pros/cons, and why one option is recommended. Let the user choose.
2. **Step 2 — Backend (Server Engine & Runtime):**
   Present 2–4 backend options compatible with Step 1 (`Hono / NestJS / Fastify` on Node/Bun, `Next.js Route Handlers`, `Go (Gin/Fiber/Chi)`, `Rust (Axum + Tokio)`, `Python (FastAPI/Django)`, `Laravel PHP`, or Managed BaaS like `Supabase / Firebase`), explaining concurrency, ecosystem fit, hosting cost, and single-language vs. compiled trade-offs. Let the user choose.
3. **Step 3 — API Contract & Frontend Integration (Layers 4 & 5):**
   Based on the chosen Frontend + Backend pair, explain and let the user choose both the transport contract (`REST OpenAPI + JSON`, `tRPC`, `GraphQL`, `Server Actions / Inertia`, or `BaaS SDK`) and the client data-fetching layer (`TanStack Query + typed fetch`, `generated OpenAPI client`, `tRPC client`, etc.), noting caching, error states, and multi-client support.
4. **Step 4 — Auth & Validation + Core API/RBAC Matrix (Layer 6):**
   Explain auth strategies fitting the chosen Backend (`HttpOnly Cookie Sessions + Argon2id + RBAC`, `Better Auth / Lucia`, `JWT + Refresh Token Rotation`, or `Managed BaaS Auth`) and schema validation (`Zod`, `Pydantic`, `Serde`, or framework validators). Draft a concise **Core API Endpoints & RBAC Matrix** (key routes/actions and which user roles can access them) and confirm it with the user.
5. **Step 5 — Database, Cache & Media Storage (Layer 3 — Evaluated Against Chosen Stack):**
   First ask 4 plain questions: (1) does the app store relational records or transactions such as users, stock, orders, or payments? (2) where will it run? (3) what initial concurrency/traffic is expected? (4) what media/file uploads or background jobs exist? Then present relevant engines (`PostgreSQL`, `MySQL / MariaDB`, `SQLite / LibSQL`, `NoSQL`, optional `Redis` / `S3 / Cloudflare R2`, or explicit `None` for stateless/static apps) and **explicitly evaluate how each option integrates with the stack already chosen in Steps 1–4** (ORM/driver ergonomics such as Drizzle/Prisma, SQLx, SQLAlchemy, GORM, Eloquent; deployment coupling; and transaction safety). Let the user choose.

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

## 1B.2 Architecture & Data Summary Confirmation (Mandatory Checkpoint)

Before writing ADRs, final ERD files, or PRD Chapter 6, present a concise **1-page Architecture & Data Summary** covering:
- All **7 chosen layers** (each specific tool and its plain-language role),
- Chosen **Hosting / Deployment Target** and testing stack,
- **Core API Endpoints & RBAC Matrix**, and
- Proposed **database engine, key tables, and relationships**.
Obtain explicit user confirmation or adjustments before locking the artifacts below.

## 1B.3 Architecture Decision Records (`.studio/adr/`)

Once the Architecture & Data Summary is confirmed, run `node $STUDIO adr --init --compact` and record **real decisions** via `node $STUDIO adr add --title "<Title>" --context "..." --decision "..." --consequences "..." --compact` for:
- Frontend/Backend & API strategy,
- Database engine & ORM choice (or explicit `None`),
- Authentication & session strategy, and
- Hosting/deployment target.
When revising an earlier architectural decision, record the new ADR and supersede the old one via `node $STUDIO adr supersede --id <ADR-001> --by <ADR-002> --compact`.

## 1B.4 Commented ERD, PRD Chapter 6 & Per-Stack Architecture Map (Strict Order)

Execute these 3 steps **in exact order** so PRD Chapter 6 populates `techstack --sync` cleanly on New Projects:

1. **Commented ERD (`.studio/erd.json` -> `.studio/ERD.md`):**
   Set the agreed engine via `node $STUDIO erd set-engine --engine "<Engine>" --reason "<Reason>" --compact` (for database-free apps, pass `--engine "None" --reason "..."`). Define tables, columns (`pk`/`fk`/`unique`), and relations (`1:1`/`1:N`/`M:N`) using `erd add-table` / `erd add-relation` following [resources/erd-schema.json](../resources/erd-schema.json). **A plain-language `comment` is required on every table, column, and relation** (`erd add-relation` mirrors `fk` onto child columns automatically). Verify with `node $STUDIO erd --check --strict --compact`.
2. **Sync PRD Chapter 6 First:**
   Run `node $STUDIO prd --revise 6 --compact` **before** running `techstack --sync`, recording the finalized 7-layer stack, hosting target, Core API & RBAC Matrix, main data entities, auth guardrails, and measurable **Non-Functional Requirements (NFRs)** in `.studio/PRD.md`.
3. **Per-Stack Architecture Map (`.studio/techstack.json`):**
   Run `node $STUDIO techstack --sync --compact` (or refine `.studio/techstack.json` following [resources/techstack-schema.json](../resources/techstack-schema.json)). Verify that `.studio/board.html` (`Architecture`) renders **each chosen technology individually with its own icon, name, and plain-language `role`** alongside clear `connections[]`.

When Phase 1B is complete, load [stage-1c-design.md](./stage-1c-design.md) (or skip directly to [stage-1d-backlog.md](./stage-1d-backlog.md) when `--no-ui`).
