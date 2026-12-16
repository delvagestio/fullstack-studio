# Stage 3 — Backend Development

Mandatory principle: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

Align the whole implementation with the backend tech stack and database the user chose in Stage 1.

## 3.1 Consultation, Early CI/CD & Recommendations Before Coding

- **Early CI/CD Pipeline Setup (Recommended):** Configure automated `lint`, `typecheck`, and `test` workflow checks (such as GitHub Actions `.github/workflows/ci.yml` or local pre-commit checks) at the start of Stage 3 as a `kind: "foundation"` sub-task so every User Story merges against continuous automated verification.
- **Database Schema & Table Layout (plus Conditional ERD Sync):** Design entities, column types, *Primary Keys*, *Foreign Keys* (`1:1`, `1:N`, `M:N`), indexes, delete rules (`RESTRICT`/`CASCADE`/`SET NULL`), mutate `.studio/erd.json` cleanly with `node $STUDIO erd add-table` / `erd add-relation`, and verify integrity with `node $STUDIO erd --check --strict` or preview baseline DDL with `node $STUDIO erd --export-sql`. Whenever any new Epic or revision requires adding or altering database tables, columns, keys, or relations, update `.studio/erd.json` (with plain-language `comment` entries on every table, column, and relation), record a matching ADR if architectural (`adr add`), and run `node $STUDIO board` before writing migrations. Also keep revisions inside the existing Epic's Milestone (`kind: "revision"`) and revise `.studio/PRD.md` (`prd --revise`) to stay aligned. Before crossing into any next stage (`2b`, `3`, `4`, `5`, `6`), run `node $STUDIO gate --stage <id> --strict` and inspect synced board feedback via `node $STUDIO notes`.
- **Migration Strategy:** Recommend a safe migration flow for the chosen ORM/tool (e.g. Drizzle Kit push/migrate, Prisma migrate, Flyway/SQL migrations, Laravel/Alembic), including how to roll back on failure.
- **API Layer:** Explain the endpoint/router structure, server-side input validation (e.g. Zod/valibot/form requests), and a safe error response format that does not leak stack traces.
- **Secure Authentication:** Offer 2–3 suitable authentication methods (e.g. HttpOnly cookie sessions, Better Auth/Lucia, JWT refresh tokens, OAuth providers) along with their risks.
- **WARNING:** Respect the rule against touching live account data. If the project already has a running database or users table, you must get explicit permission and confirm a backup exists before running migrations or changing the login flow.

## 3.2 Fresh-Session Context Pack & Incremental/Parallel Execution (`layer: "backend"`)

Keep database migrations and auth changes sequential (`exclusive: true`), declare exact `files[]` on each Sub-task, export a Context Pack (`node $STUDIO context "<ref>"`) per User Story or Sub-task when running in a fresh session or subagent, then use `next --parallel` + `start <ref> --parallel --agent "<name>" --role "<specialist>"` to run independent API endpoints concurrently across specialist subagents (`backend`, `data`, `ai-ml`, `qa`, `devops`, etc.) with `workers` live monitoring.

Every code-layer Sub-task enforces Definition of Done by requiring unit/integration test proof on close: `node $STUDIO complete "<ref>" --test-proof "<summary>"` (or `--test-cmd "<cmd>"`).

If a Sub-task fails, follow the recovery loop in [stage-5-testing.md](./stage-5-testing.md#automatic-failed-task-recovery--ai-self-learning-no-permission-needed).
