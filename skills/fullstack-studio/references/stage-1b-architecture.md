# Phase 1B — Architecture, Hosting, Commented ERD & ADRs (PRD Ch. 6)

After confirming the Discovery Brief and PRD Ch. 1–4 & 7, guide the user through every building block before writing schema or code:

- **Track A — New Projects:** Complete `1B.1` (templates or custom 7-layer stack), confirm `1B.2`, log ADRs (`1B.3`), and finalize ERD, PRD Ch. 6, and Architecture Map (`1B.4`).
- **Track B — Existing Projects:** Run `techstack --sync --compact` and `erd --sync --compact`. Consult only on **new** layers, integrations, or tables. **Strict Account & Auth Protection:** Never alter, migrate, re-hash, reset, or drop live `users`/`roles`/auth tables without explicit user approval and backup verification.

## 1B.1 Two Tracks: Modular Starter Templates or Unrestricted Custom Stack

### Track A1 — Fast Modular Starter Templates (5 Stacks x 4 Databases)

Run `node $STUDIO techstack templates --compact`, then `node $STUDIO techstack apply-template --stack <id> --db <id> --compact`:

| Stack Preset ID | Core Stack | Notes |
| --- | --- | --- |
| `nextjs-fullstack` | Next.js + Tailwind + shadcn/ui + Better Auth + Drizzle | Unified web fullstack |
| `tanstack-monorepo` | TanStack Start + Express/Hono + Better Auth + Drizzle | Web + API monorepo |
| `mobile-monorepo` | Expo + Express/Rust API + shared Auth | Android & iOS monorepo |
| `rust-hybrid` *(Rec Rust)* | React + Vite + shadcn/ui + OpenAPI -> Rust Axum + Tokio + SQLx + Argon2id | Safe backend + fast UI DX |
| `rust-pure` *(100% Rust)* | Leptos/Dioxus WASM + Axum + SQLx + Argon2id | Slower WASM compile |

Independent database picker: `mariadb` (`mariadb:11`, Drizzle `mysql2` / `sqlx::MySqlPool`), `postgresql` (`postgres:16`, Drizzle `pg` / `sqlx::PgPool`), `sqlite` (zero-Docker local MVP), or `none`. Starter Combo *(Only If Requested)* maps cleanly via this 5x4 picker.

To generate runnable starter codebase files (auth guard, Drizzle/SQLx schema, Docker Compose, `.env.example`, dev-only `seed:dev`, and CI workflow) without overwriting existing files, run:
`node $STUDIO scaffold --stack <id> --db <id> --compact` (or `node $STUDIO techstack scaffold --stack <id> --db <id> --compact`).

### Track A2 — Unrestricted Custom / Enterprise 7-Layer Consultation

For enterprise builds, **users may pick any frontend, backend, API protocol, auth, database, cache/queue, or hosting stack in the world**. Walk layer by layer (**2–4 options per layer**), explaining role, pros/cons, and compatibility.

**Cross-Layer Compatibility Guardrail:** Verify ORM/driver maturity, auth transport (web HttpOnly cookies vs mobile Bearer tokens, CORS/CSRF), SSR/hydration fit, hosting runtime compatibility, and ACID transaction safety. Warn on mismatches and suggest concrete bridges before ADRs.

1. **Frontend:** `Next.js`, `Vite + React`, `Vue/Nuxt`, `SvelteKit`, `Astro`, `Flutter`, `Expo`, or `MV3` (skip if `--no-ui`).
2. **Backend:** `Hono/NestJS/Fastify`, `Next.js Routes`, `Go (Gin/Fiber/Chi)`, `Rust (Axum + Tokio)`, `Python (FastAPI/Django)`, `Laravel`, or BaaS.
3. **API & Client Sync:** `REST OpenAPI`, `tRPC`, `GraphQL`, `Server Actions/Inertia`, or BaaS SDK + `TanStack Query` / typed client.
4. **Auth & Validation + RBAC Matrix:** `HttpOnly Sessions + Argon2id`, `Better Auth`, `JWT + Refresh`, or BaaS Auth + `Zod`/`Pydantic`/`Serde`. Draft the **Core API & RBAC Matrix**.
5. **Database, Cache & Storage:** Evaluate `PostgreSQL` (strongest ACID + JSONB), `MySQL / MariaDB` (shared/VPS friendly), `SQLite / LibSQL` (zero-Docker local), `NoSQL` (unstructured logs only), optional `Redis`/`S3/R2`, or `None` against Steps 1–4.
6. **Testing & Hosting:** **VPS + Docker** (Coolify/Dokploy/Caddy), **Homelab + Docker** (Proxmox + Cloudflare Tunnel/Tailscale), **Managed PaaS** (Vercel/Cloudflare/Railway/Fly.io), **cPanel**, or **App/Web Stores**, plus `Vitest`/`Pytest`/`Go Test`/`Cargo Test` + `Playwright`.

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

1. **Commented ERD (`.studio/erd.json` -> rendered in `board.html`):**
   Set the agreed engine via `node $STUDIO erd set-engine --engine "<Engine>" --reason "<Reason>" --compact` (for database-free apps, pass `--engine "None" --reason "..."`). Define tables, columns (`pk`/`fk`/`unique`), and relations (`1:1`/`1:N`/`M:N`) using `erd add-table` / `erd add-relation` following [resources/erd-schema.json](../resources/erd-schema.json). **A plain-language `comment` is required on every table, column, and relation** (`erd add-relation` mirrors `fk` onto child columns automatically). Verify with `node $STUDIO erd --check --strict --compact`.
2. **Sync PRD Chapter 6 First:**
   Run `node $STUDIO prd --revise 6 --compact` **before** running `techstack --sync`, recording the finalized 7-layer stack, hosting target, Core API & RBAC Matrix, main data entities, auth guardrails, and measurable **Non-Functional Requirements (NFRs)** in `.studio/PRD.md`.
3. **Per-Stack Architecture Map (`.studio/techstack.json`):**
   Run `node $STUDIO techstack --sync --compact` (or refine `.studio/techstack.json` following [resources/techstack-schema.json](../resources/techstack-schema.json)). Verify that `.studio/board.html` (`Architecture`) renders **each chosen technology individually with its own icon, name, and plain-language `role`** alongside clear `connections[]`.

When Phase 1B is complete, load [stage-1c-design.md](./stage-1c-design.md) (or skip directly to [stage-1d-backlog.md](./stage-1d-backlog.md) when `--no-ui`).
