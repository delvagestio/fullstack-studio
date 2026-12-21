# AGENTS.md — <Project Name>

> Project contract for AI coding agents working in this repository. Keep instructions concrete and concise. If this repo already locks `GEMINI.md`, do not create `AGENTS.md` or `CLAUDE.md`.

## Tech Stack
- **Frontend:** <e.g. React 19 + Vite + Tailwind CSS>
- **Backend / API:** <e.g. Node/Hono REST API>
- **Database:** <e.g. PostgreSQL + Drizzle ORM>
- **Testing:** <e.g. Vitest + Playwright>

## Commands
- Install: `<npm install>`
- Dev: `<npm run dev>`
- Typecheck / Lint: `<npm run check>`
- Test: `<npm test>`
- Build: `<npm run build>`

## Canonical Sources of Truth (Single Source)
- Product & Flows: `.studio/PRD.md`
- Database Schema: `.studio/erd.json`
- Stack Topology: `.studio/techstack.json`
- Tasks & Board: `.studio/tasks.json` -> `.studio/board.html` (export static `.md` via `board --export-md`)
- Decisions: `.studio/adr/*.md`
- Enterprise Specs (if enabled): `docs/specs/01-requirements.md`, `02-architecture-api.md`, `03-ops-release.md`

## Core Guardrails
- Follow active `.studio/tasks.json` subtasks (`start` -> verify -> `complete`) and respect `.studio/scope.json` read-only paths.
- Never hardcode secrets, commit `.env*`, or alter live auth/account schemas without explicit user approval.
- Work in small vertical slices, reuse existing patterns, and run verification checks before reporting done.
