# Stage 4 — Integration (Real / Production Data)

Connect Stage 2B screens to Stage 3 endpoints and remove dummy mocks.

## 4.1 Integration Method & Seeding

Offer 2–3 stack-aligned options (e.g., TanStack Query + shared types, tRPC client, generated OpenAPI client, Server Actions/fetch wrapper, or Inertia/HTMX). Confirm seeding policy: required reference records vs. fake demo rows that must not ship.

## 4.2 Integration Execution (`layer: "integration"`)

- Connect every page, form, filter, and delete/update action to real endpoints.
- **Remove all dummy/mock data** (`src/mocks/`, fake static arrays, mock fallbacks in components).
- **Stop seeding fake data** from production boot scripts so it does not pollute the real database.
- Verify the *Create -> Read -> Update -> Delete* flow, expired-session handling, server error validation, and the *empty state* when the database is still empty.
- Close each Sub-task with `node $STUDIO complete "<ref>" --test-proof "<summary>"` (Definition of Done).
- Run `node $STUDIO gate --stage 4 --strict` before moving to Stage 5.
