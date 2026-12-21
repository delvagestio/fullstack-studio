# Stage 3 — Backend Development

Align implementation with the Stage 1 backend stack and database. Consult the user on choices before coding.

## 3.1 Foundation, Schema & Security Checklist

- **Early CI/CD (`kind: "foundation"`):** Add automated `lint`, `typecheck`, and `test` checks (e.g., `.github/workflows/ci.yml`) early so every story merges verified.
- **Database Schema & ERD Sync:** Confirm keys, indexes, and delete rules (`RESTRICT`/`CASCADE`/`SET NULL`), verify with `node $STUDIO erd --check --strict --compact` (or preview DDL via `erd --export-sql`), and update `.studio/erd.json`, `PRD.md`, ADRs, and `board` before migrations whenever schema changes.
- **Migrations:** Pick a reversible migration flow matching the ORM (`drizzle-kit`, `prisma migrate`, `flyway`, `laravel`/`alembic`) with explicit rollback steps.
- **API & Validation:** Validate every input server-side (`Zod`, `Pydantic`, `Serde`, form requests) and return safe error envelopes without stack traces.
- **Auth & Live Data Warning:** Offer 2–3 fitting auth options with trade-offs. Never alter, re-hash, migrate, or drop live account/auth tables without explicit user approval and verified backup.

## 3.2 Execution (`layer: "backend"`)

Keep migrations and auth tasks sequential (`exclusive: true`). Declare exact `files[]`, export `node $STUDIO context "<ref>" --compact` per fresh session/subagent, and run independent routes concurrently via `next --parallel` + `start --parallel`. Close every code task with `--test-cmd` or `--test-proof`.

On task failure, follow [stage-5-testing.md](./stage-5-testing.md#bounded-failed-task-recovery--ai-self-learning). Pass `node $STUDIO check --stage 3 --strict --compact` before Stage 4.
