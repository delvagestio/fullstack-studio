# Stages 2–4 — Build Guide (Frontend, Backend & Integration)

Load this guide during active coding. Keep changes inside the active Sub-task's declared `files[]` and close every code task with `--test-cmd` or `--test-proof` (`--skip-tests --skip-reason` stays a visible risk).

## Stage 2A — Frontend Prototype (`DESIGN.md` -> FigCraft MCP, Stitch MCP, or Manual Fallback)

> **Privacy & Offline First:** Core CLI, `.studio/board.html`, and **FigCraft MCP** run 100% locally offline (no API key or cloud upload). Only **Google Stitch MCP** sends sanitized `DESIGN.md` to the cloud and requires explicit user consent.

1. **Verify `DESIGN.md`:** Run `node $STUDIO design --check --strict --compact` (complete Phase 1C in [stage-1c-design.md](./stage-1c-design.md) if missing). Optionally record your choice via `node $STUDIO design --provider figcraft|stitch|manual --compact`.
2. **Option A — FigCraft MCP (100% Local / Offline):**
   - Open/create `.figcraft/<project>.figcraft` (`open_file`/`save_file`), apply tokens (`design.configure`), and attach `DESIGN.md` rules (`design_documents`).
   - Build reusable components/variants (`component.create`, `component.combineVariants`) and auto-layout frames (`create_node`, `batch`), then run `design.audit` + `design.fix`.
   - Export previews via `export` to `.figcraft/designs/<screen>.png` (or `.webp`/`.svg`), write `.figcraft/metadata.json` (`{ documentPath, screens: [{ id, title, frameId, deviceType, width, height, file }] }`), and run `board --compact`. On edits, re-export and re-run `board`.
3. **Option B — Google Stitch MCP (Cloud, Consented):** `list_projects`/`create_project` -> `upload_design_md` (sanitized base64) -> `create_design_system_from_design_md` -> `generate_screen_from_text` (no hex codes; target `DESKTOP`/`MOBILE`/`TABLET`/`AGNOSTIC`). Download all HTML via `download_file` to `.stitch/designs/<screenId>.html`, match `.stitch/metadata.json`, and run `board --compact`. On edits, sync `prd`/`design --revise`, re-download, and run `board`.
4. **Option C — Manual Local Fallback (Offline / Declined):** Draft local wireframes matching `DESIGN.md`, get approval, and run `node $STUDIO signoff --stage 2a-manual --by "<human-name>" --note "..." --compact` (never fake metadata).
5. **Gate 2B:** Pass `node $STUDIO gate --stage 2b --strict --compact`. Update `.studio/erd.json` and run `board` if fields or tables change.

## Stage 2B — Frontend Code (Mock Data Only)

1. Apply `DESIGN.md` color, typography, and spacing tokens in the chosen Stage 1 framework. When prototyping in **FigCraft**, read exact layout, tokens, and component bindings via `design_context` + `component_mappings`, and visually verify built browser captures against FigCraft frames via `compare_design`.
2. Per `layer: "frontend"` Sub-task, export `node $STUDIO context <ref> --compact`, handle *loading*, *empty*, *validation error*, and *success* states, and keep mock data isolated in `src/mocks/` (for existing repos, reuse stable endpoints and mock only net-new Stage 3 routes).
3. Never modify DB schemas or auth flows from frontend tasks. Close with `complete "<ref>" --test-proof "<summary>" --compact`.
4. Optional polish: use installed `impeccable`, `design-taste-frontend`, or `antislop-*` companions if present; otherwise check hierarchy, breakpoints, and WCAG AA contrast manually. Pause for visual confirmation before Stage 3.

## Stage 3 — Backend Development (`layer: "backend"`)

- **Early CI/CD (`kind: "foundation"`):** Add automated `lint`, `typecheck`, and `test` checks early so every story merges verified.
- **Database Schema & ERD Sync:** Confirm PK/FK, indexes, and delete rules (`RESTRICT`/`CASCADE`/`SET NULL`). Verify with `node $STUDIO erd --check --strict --compact` (preview DDL via `erd --export-sql`). Update `.studio/erd.json`, `PRD.md`, ADRs, and `board` before migrations whenever schema changes.
- **Migrations:** Use a reversible migration tool matching the ORM (`drizzle-kit`, `prisma migrate`, `flyway`, `alembic`, `laravel`) with explicit rollback steps.
- **API & Validation:** Validate every input server-side (`Zod`, `Pydantic`, `Serde`, form requests) and return safe uniform error envelopes without stack traces or PII.
- **Auth & Live Data Safety:** Offer 2–3 fitting auth options with trade-offs. Never alter, re-hash, migrate, or drop live account/auth tables without explicit user approval and verified backup.
- **Execution:** Keep migrations and auth tasks sequential (`exclusive: true`). Run independent routes concurrently via `next --parallel` + `start --parallel`. Close with `--test-cmd` or `--test-proof`, then pass `node $STUDIO check --stage 3 --strict --compact` before Stage 4.

On task failure, follow [stage-verify-release.md](./stage-verify-release.md#bounded-failed-task-recovery--ai-self-learning).

## Stage 4 — Integration (`layer: "integration"`)

1. Offer 2–3 stack-aligned client integration options (e.g., TanStack Query + shared types, tRPC client, generated OpenAPI client, Server Actions, Inertia/HTMX) and confirm seeding policy (required reference rows vs. fake demo rows that must not ship).
2. Connect every screen, form, filter, and mutation to real Stage 3 endpoints.
3. **Remove all dummy mocks** (`src/mocks/`, static fake arrays, component fallbacks) and stop seeding fake data from production boot scripts.
4. Verify full *Create -> Read -> Update -> Delete* flows, expired-session handling, server validation errors, and *empty states* on an empty DB.
5. Close each Sub-task with `complete "<ref>" --test-proof "<summary>" --compact` and pass `node $STUDIO gate --stage 4 --strict --compact` before Stage 5.
