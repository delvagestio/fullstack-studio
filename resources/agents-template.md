# AGENTS.md — <Project Name>

> A concise contract for AI coding agents. Read the documents in the *On-Demand Index* **only** when they are relevant to the active task, to save tokens.

## 1. Project Summary & Tech Stack
- **Application:** <1-sentence purpose of the application>
- **Frontend:** <e.g. React + Vite / Next.js / SvelteKit / Flutter>
- **Backend & API:** <e.g. Express / Hono / Laravel / Fastify>
- **Database & ORM:** <e.g. PostgreSQL + Drizzle / SQLite>
- **Testing & Deploy:** <e.g. Vitest + agent-browser / VPS Docker>

## 2. Build, Test & Lint Commands
```bash
# Install dependencies
<npm install>

# Run dev mode
<npm run dev>

# Run type check / lint / test / build before marking a task done
<npm run typecheck>
<npm run lint>
<npm run test>
<npm run build>
```

## 3. Architecture Conventions
- Keep UI code, API integration services, business logic/services, and database access separate.
- Follow existing naming patterns and folder structure before introducing new ones.
- Make the smallest possible change that fits the scope of the active task.

## 4. Guardrails ("Do Not Do This")
- Never hardcode API keys, passwords, or any secret (always use `.env` + `.env.example`).
- Never change the tech stack, core libraries, or folder structure without user permission.
- Never work on features outside `.studio/PRD.md` (respect the **Non-Goals** section).
- Never mark a task as done before running the verification commands in section 2.

## 5. On-Demand Knowledge Index
Read the following files **only when needed** by the task you are working on:
- `.studio/PRD.md` — Full specification (read it token-efficiently with `node $STUDIO prd --outline`, then `--section <n>`).
- `.studio/wiki/` — Codebase summary and application flows (for existing projects).
- `DESIGN.md` — Visual source of truth for Stitch MCP and the UI.
- `docs/feature-map.md` — Flow diagram of feature modules, data entities, and external integrations.
- `docs/prompt-guide.md` — Step-by-step prompt guide for users.
- `.studio/BOARD.md` & `.studio/board.html` — Current task progress status.
