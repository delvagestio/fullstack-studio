# Stages 2–4 — Build Guide (Frontend, Backend & Integration)

Load this guide during active coding. Keep changes inside the active Sub-task's declared `files[]` and close every code task with `--test-cmd` or `--test-proof` (`--skip-tests --skip-reason` stays a visible risk).

## Stage 2A — Frontend Prototype (`DESIGN.md` -> Studio Prototype Canvas + Optional Foldline / FigCraft / Stitch)

For an explicit logo or rebrand request run [Stage 2A.1 Brand Identity](./brand-identity.md) first. This optional checkpoint does not replace screen approval.

> **Privacy & Offline First:** Core CLI, `.studio/board.html`, **Studio Prototype Canvas** (`.studio/prototypes/`), and **FigCraft MCP** run 100% locally offline. **Foldline MCP** accelerates `DESIGN.md` and reference layouts using the user's own account. **Google Stitch MCP** is an optional cloud fallback requiring explicit consent.

1. **Verify & Sync Tokens:** Run `node $STUDIO design --check --strict --compact` and `node $STUDIO design --sync-tokens --compact`. Set provider with `node $STUDIO design --provider canvas|foldline|figcraft|stitch|manual --compact`.
2. **Primary — Studio Prototype Canvas (+ Optional Foldline MCP):**
   - Generate standalone HTML screens inside `.studio/prototypes/<screen>.html` linked to `tokens.css` and `shell.css` (zero framework boilerplate). Optionally invoke Foldline MCP (`install_design` with `use: "reference"` for brand adaptation or `use: "as-is"`, plus `install_background` honoring `prefers-reduced-motion`).
   - Run `node $STUDIO board --compact`, review in `board.html` (Canvas/Focus, Desktop/Tablet/Mobile, inline notes), and approve screens via the UI toggle or `design --approve-screen <id>`.
3. **Optional — FigCraft MCP / Stitch MCP / Manual Fallback:**
   - **FigCraft MCP (Local):** Open `.figcraft/<project>.figcraft`, build frames, run `design.audit`, export PNGs to `.figcraft/designs/`, update `.figcraft/metadata.json`, run `board`.
   - **Google Stitch MCP (Cloud, Consented):** Push sanitized `DESIGN.md`, download HTML to `.stitch/designs/`, match `.stitch/metadata.json`, run `board`.
   - **Manual:** Run `node $STUDIO signoff --stage 2a-manual --by "<human-name>" --note "..." --compact`.
4. **Gate 2B:** Pass `node $STUDIO gate --stage 2b --strict --compact`. Update `.studio/erd.json` and `board` if fields change.

## Stage 2B — Frontend Code (Mock Data Only)

1. Apply `DESIGN.md` color, typography, and spacing tokens in the chosen Stage 1 framework. When prototyping in **FigCraft**, read exact layout, tokens, and component bindings via `design_context` + `component_mappings`, and visually verify built browser captures against FigCraft frames via `compare_design`.
2. Per `layer: "frontend"` Sub-task, export `node $STUDIO context <ref> --compact`, handle *loading*, *empty*, *validation error*, and *success* states, and keep mock data isolated in `src/mocks/` (for existing repos, reuse stable endpoints and mock only net-new Stage 3 routes).
3. Never modify DB schemas or auth flows from frontend tasks. Close with `complete "<ref>" --test-proof "<summary>" --compact`.
4. Optional polish: use installed `impeccable`, `design-taste-frontend`, or `antislop-*` companions if present; otherwise check hierarchy, breakpoints, and WCAG AA contrast manually. Pause for visual confirmation before Stage 3.

## Stage 3 — Backend Development (`layer: "backend"`)

- **Zero-Setup Local Bootstrap:** Start local Docker DB (`mariadb:11` or `postgres:16`), fill missing non-secret dev defaults without overwriting existing `.env` or live credentials, run migrations, and verify server health before reporting ready.
- **Early CI/CD (`kind: "foundation"`):** Add automated `lint`, `typecheck`, and `test` checks early so every story merges verified.
- **Database Schema & ERD Sync:** Confirm PK/FK, indexes, and delete rules (`RESTRICT`/`CASCADE`/`SET NULL`). Verify with `node $STUDIO erd --check --strict --compact` (preview DDL via `erd --export-sql`). Update `.studio/erd.json`, `PRD.md`, ADRs, and `board` before migrations whenever schema changes.
- **Migrations:** Use a reversible migration tool matching the ORM (`drizzle-kit`, `prisma migrate`, `flyway`, `alembic`, `laravel`) with explicit rollback steps.
- **API & Validation:** Validate every input server-side (`Zod`, `Pydantic`, `Serde`, form requests) and return safe uniform error envelopes without stack traces or PII.
- **Auth & Live Data Safety:** Offer 2–3 fitting auth options with trade-offs. Never alter, re-hash, migrate, or drop live account/auth tables without explicit user approval and verified backup.
- **Execution:** Keep migrations/auth sequential (`exclusive: true`). Run independent routes via `next --parallel` + `start --parallel`. After code edits, `workflow scan`/`board` refreshes App Flow. Pass `check --stage 3 --strict --compact` before Stage 4.

On task failure, follow [stage-verify-release.md](./stage-verify-release.md#bounded-failed-task-recovery--ai-self-learning).

## Stage 4 — Integration (`layer: "integration"`)

1. Offer 2–3 stack-aligned client integration options (e.g., TanStack Query + shared types, tRPC client, generated OpenAPI client, Server Actions, Inertia/HTMX) and confirm seeding policy (required reference rows vs. fake demo rows that must not ship).
2. Connect every screen, form, filter, and mutation to real Stage 3 endpoints.
3. **Remove all dummy mocks** (`src/mocks/`, static fake arrays, component fallbacks) and stop seeding fake data from production boot scripts.
4. Verify full *Create -> Read -> Update -> Delete* flows, expired-session handling, server validation errors, and *empty states* on an empty DB.
5. Close each Sub-task with `complete "<ref>" --test-proof "<summary>" --compact` and pass `node $STUDIO gate --stage 4 --strict --compact` before Stage 5.
