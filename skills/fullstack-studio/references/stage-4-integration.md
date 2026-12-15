# Stage 4 — Integration (Real / Production Data)

Mandatory principle: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

This stage connects all frontend screens (Stage 2B) to real backend endpoints (Stage 3) and removes mock data.

## 4.1 Consultation & Integration Method Recommendations

Give 2–3 options relevant to the Stage 1 tech stack before starting to connect code:

- Examples for Next.js/React/Vite/TS: TanStack Query + shared types, an end-to-end tRPC client, an OpenAPI client generator, or Server Actions / a Zod-validated fetch wrapper.
- Examples for Laravel/Inertia or an SSR monolith: Inertia props/forms, HTMX, or a typed REST adapter.
- Also ask about the initial *seeding* policy: required reference data (e.g. category lists or an initial admin) vs. fake sample data that must be discarded.

## 4.2 Integration Execution (`layer: "integration"`)

- Connect every page, form, filter, and delete/update action to real endpoints.
- **Remove all dummy/mock data** (`src/mocks/`, fake static arrays, mock fallbacks in components).
- **Stop seeding fake data** from production boot scripts so it does not pollute the real database.
- Verify the *Create -> Read -> Update -> Delete* flow, expired-session handling, server error validation, and the *empty state* when the database is still empty.
- Close each Sub-task with `node $STUDIO complete "<ref>" --test-proof "<summary>"` (Definition of Done).
- Run `node $STUDIO gate --stage 4 --strict` before moving to Stage 5.
