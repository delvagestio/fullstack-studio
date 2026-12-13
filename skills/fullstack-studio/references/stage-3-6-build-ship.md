# Stage 3–6 — Backend, Integration, Testing, and Deploy

Mandatory principle for these four stages: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

---

## Stage 3 — Backend Development

Align the whole implementation with the backend tech stack and database the user chose in Stage 1.

1. **Consultation, Early CI/CD & Recommendations Before Coding:**
   - **Early CI/CD Pipeline Setup (Recommended):** Configure automated `lint`, `typecheck`, and `test` workflow checks (such as GitHub Actions `.github/workflows/ci.yml` or local pre-commit checks) at the start of Stage 3 as a `kind: "foundation"` sub-task so every User Story merges against continuous automated verification.
   - **Database Schema & Table Layout (plus Conditional ERD Sync):** Design entities, column types, *Primary Keys*, *Foreign Keys* (`1:1`, `1:N`, `M:N`), indexes, delete rules (`RESTRICT`/`CASCADE`/`SET NULL`), mutate `.studio/erd.json` cleanly with `node $STUDIO erd add-table` / `erd add-relation`, and verify integrity with `node $STUDIO erd --check --strict` or preview baseline DDL with `node $STUDIO erd --export-sql`. Whenever any new Epic or revision requires adding or altering database tables, columns, keys, or relations, update `.studio/erd.json` (with plain-language `comment` entries on every table, column, and relation), record a matching ADR if architectural (`adr add`), and run `node $STUDIO board` before writing migrations. Also keep revisions inside the existing Epic's Milestone (`kind: "revision"`) and revise `.studio/PRD.md` (`prd --revise`) to stay aligned. Before crossing into any next stage (`2b`, `3`, `4`, `5`, `6`), run `node $STUDIO gate --stage <id> --strict` and inspect synced board feedback via `node $STUDIO notes`.
   - **Migration Strategy:** Recommend a safe migration flow for the chosen ORM/tool (e.g. Drizzle Kit push/migrate, Prisma migrate, Flyway/SQL migrations, Laravel/Alembic), including how to roll back on failure.
   - **API Layer:** Explain the endpoint/router structure, server-side input validation (e.g. Zod/valibot/form requests), and a safe error response format that does not leak stack traces.
   - **Secure Authentication:** Offer 2–3 suitable authentication methods (e.g. HttpOnly cookie sessions, Better Auth/Lucia, JWT refresh tokens, OAuth providers) along with their risks.
   - **WARNING:** Respect the rule against touching live account data. If the project already has a running database or users table, you must get explicit permission and confirm a backup exists before running migrations or changing the login flow.
2. **Fresh-Session Context Pack & Incremental/Parallel Execution (`layer: "backend"`):** Keep database migrations and auth changes sequential (`exclusive: true`), declare exact `files[]` on each Sub-task, export a Context Pack (`node $STUDIO context "<ref>"`) per User Story or Sub-task when running in a fresh session or subagent, then use `next --parallel` + `start <ref> --parallel --agent "<name>" --role "<specialist>"` to run independent API endpoints concurrently across specialist subagents (`backend`, `data`, `analytics`, `ai-ml`, etc.) with `workers` live monitoring. Every code-layer Sub-task enforces Definition of Done by requiring unit/integration test proof on close: `node $STUDIO complete "<ref>" --test-proof "<summary>"` (or `--test-cmd "<cmd>"`).

---

## Stage 4 — Integration (Real / Production Data)

This stage connects all frontend screens (Stage 2B) to real backend endpoints (Stage 3) and removes mock data.

1. **Consultation & Integration Method Recommendations:**
   Give 2–3 options relevant to the Stage 1 tech stack before starting to connect code:
   - Examples for Next.js/React/Vite/TS: TanStack Query + shared types, an end-to-end tRPC client, an OpenAPI client generator, or Server Actions / a Zod-validated fetch wrapper.
   - Examples for Laravel/Inertia or an SSR monolith: Inertia props/forms, HTMX, or a typed REST adapter.
   - Also ask about the initial *seeding* policy: required reference data (e.g. category lists or an initial admin) vs. fake sample data that must be discarded.
2. **Integration Execution (`layer: "integration"`):**
   - Connect every page, form, filter, and delete/update action to real endpoints.
   - **Remove all dummy/mock data** (`src/mocks/`, fake static arrays, mock fallbacks in components).
   - **Stop seeding fake data** from production boot scripts so it does not pollute the real database.
   - Verify the *Create -> Read -> Update -> Delete* flow, expired-session handling, server error validation, and the *empty state* when the database is still empty.

---

## Stage 5 — Testing & Quality Gate

Do not conclude the project is release-ready before consulting the user about test coverage.

1. **Test Coverage Consultation:**
   Explain the options in simple language and recommend the best package:
   - **Required (recommended for all projects):**
     1. Type & code style checks (`typecheck`, `lint`, `build`).
     2. Automated tests of business flows & the API (unit + integration tests, optionally using a `tdd` skill if installed).
     3. Web quality checks (performance, accessibility, SEO, basic security — optionally using `web-quality-audit` or Lighthouse if installed).
     4. Real-flow browser testing (**ask the user for permission first** before starting a local server and opening the browser; use `agent-browser` if installed, or Playwright / native browser tools).
   - **Optional (depending on scale & data sensitivity):**
     5. **Load testing with `k6`:** Recommended if the app serves many concurrent users or has heavy endpoints. Write basic load test scripts (smoke, average load, spike) and run them against staging/local.
     6. **Basic security testing / pentest checklist:** Recommended if the app handles public login, payments, or sensitive data (check for secret leaks, IDOR/cross-user authorization, SQL injection, XSS, CSP/CORS headers, rate limiting).

---

## Automatic Failed-Task Recovery & AI Self-Learning (No Permission Needed)

This rule runs **automatically** in two situations: (a) when a task hits a problem or fails (`failed`), and (b) whenever the user gives a correction or a phase finishes.

1. **Never leave a task stuck in Failed:** When a problem occurs and a task was marked `fail`, immediately analyze the root cause, run `node $STUDIO retry "<ref>" --note "<fix explanation>"` so the card moves back to **In Progress**, fix the implementation, then re-verify until it passes and becomes `done`.
2. **Record the Lesson & Optionally Sync to Memory:** Run `node $STUDIO lesson add --phase <number> --category <preference|mistake|guardrail|architecture> --trigger "<what failed or was corrected>" --summary "<lesson essence>" --action "<how the AI should behave going forward>" --scope <project|global>`. If a memory MCP such as Supermemory is installed, pass `--synced` and save the lesson with `add_memory` (tag `[global]` or `[<project-name>]`); otherwise `.studio/lessons.json` and `.studio/LESSONS.md` store the lesson locally offline.
3. **Permanent Rule Updates:** If the user sets a permanent working standard across all projects, also update the relevant guideline or contract file and tell the user in the final summary.

---

## Stage 6 — Deploy, Documentation, Supermemory & Git Push

1. **Deploy Target Consultation:**
   Ask in detail where the app will run, then give 2–3 recommended options with cost estimates, ease of maintenance, and scaling readiness (e.g. Vercel + Managed Postgres, Linux VPS + Docker/Dokploy/Coolify on a home server, Cloudflare, or a PaaS such as Railway/Fly.io).
2. **Pre-Launch Release Checklist:**
   - Make sure the production build is clean with no errors and `.env.example` is complete without any real secret values.
   - Refresh `.studio/pending.json` and `.studio/summaries.json` incrementally (`node $STUDIO index --if-changed --json`) and update any affected `.studio/wiki/*.md` pages whenever new modules, API routes, or workflows shipped.
   - Review all project `.md` documentation files (`README.md`, `docs/`, `.studio/PRD.md`, `.studio/wiki/`) so they match the actual code (optionally using `repo-docs-audit` if installed; write project `.md` files in professional English if they will be published to GitHub).
   - Make sure no leftover temporary files, mock data, or fake seeds ship in the production build.
3. **Save to Memory & Git Push:**
   - Save a summary of the final architecture, key decisions, core schema, deploy location, and maintenance notes to `.studio/lessons.json` (and optionally sync via `add_memory` if a memory MCP such as Supermemory is connected).
   - Ask the user whether they want to run **`git push`** to the project's GitHub repository (if a Git remote exists) and whether they want help with the initial deployment steps (optionally creating an interactive setup checklist/wizard if there are manual steps in a cloud provider dashboard).
