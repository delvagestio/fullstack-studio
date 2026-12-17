# Stage 2 — Frontend Development (2A Prototype + 2B Code)

The Frontend stage has two sequential gates: first lock the visual design prototype (2A), then build the UI code with mock data and no backend (2B).

## Stage 2A — Frontend Prototype (`DESIGN.md` -> Stitch MCP or Manual Fallback)

Run this stage after the frontend tech stack and Phase 1C anti-slop `DESIGN.md` are approved in Stage 1. The prototype output format follows the user's chosen tech stack and is **not required** to be plain HTML and CSS (it can be React/TSX, Tailwind, Vue, Flutter, or Stitch assets depending on the target stack).

> **Network & Consent Boundary:** Core Fullstack Studio CLI and `board.html` run locally offline, whereas **Google Stitch MCP is an external networked service**. Before sending `DESIGN.md` or prompts to Stitch, confirm explicit user consent and verify zero secrets, credentials, `.env*` values, or unnecessary sensitive data are included.

1. **Verify or scaffold `DESIGN.md` with Anti-Slop rules:**
   - If `DESIGN.md` was already created and verified in Phase 1C, re-run `node $STUDIO design --check --strict` to confirm it passes anti-slop checks with zero unresolved placeholders.
   - If `DESIGN.md` does not exist yet, run the 4-cluster intensive design interview in `stage-1-planning.md` (Phase 1C) and confirm the Design Direction Summary with the user, run `node $STUDIO design --init`, fill all 8 sections following `miqdadbadjuber/anti-slop` (and optional `taste-design` if installed) or [resources/design-md-template.md](../resources/design-md-template.md), and verify with `node $STUDIO design --check --strict` before proceeding.
2. **Option A — Google Stitch MCP Path (Online, User-Consented):**
   - Call the Stitch MCP tools directly (optionally guided by `stitch-ui-workflow` and `stitch-generate-design` if installed):
     - Select or create a Stitch project (`list_projects` / `create_project`).
     - Call `upload_design_md` with the sanitized `DESIGN.md` content (base64 UTF-8).
     - Call `create_design_system_from_design_md` so the official design system is created in Stitch.
     - Call `generate_screen_from_text` with a structured prompt (without repeating hex codes, to avoid conflicts with the project's Design System) to generate the core screens for the target `deviceType` (`DESKTOP`, `MOBILE`, `TABLET`, `AGNOSTIC`).
     - Download **all** generated screen HTML using the Stitch MCP `download_file` to `.stitch/designs/<screenId>.html`, then run `node $STUDIO board` so each page appears automatically in the **Design** tab of `.studio/board.html`.
     - **Mandatory automatic verification:** Make sure `.stitch/designs/` contains `.html` (or image) files matching the number of screens in `.stitch/metadata.json`. If any are missing from the Design tab, download the missing ones again and run `node $STUDIO board` until every page appears.
     - Run `edit_screens` or `generate_variants` when the user requests visual revisions, update both `.studio/PRD.md` (`node $STUDIO prd --revise`) and `DESIGN.md` (`node $STUDIO design --revise`) to reflect the visual/functional changes, re-download the latest HTML files into `.stitch/designs/`, and run `node $STUDIO board`.
3. **Option B — Local / Manual Prototype Fallback (Offline / Stitch Absent or Declined):**
   - When Stitch MCP is unavailable, offline, or declined by the user, draft concrete local wireframes or component mockups matching `DESIGN.md`, present them directly to the user for visual approval, and record the explicit human approval via `node $STUDIO signoff --stage 2a-manual --by "<human-name>" --note "<approved local design/wireframe summary>"` (requires passing `design --check --strict`; never fakes missing Stitch screens in `.stitch/metadata.json`).
4. **2A Approval Gate:** Make sure the user approves either the Stitch screen prototypes or the manual local design checkpoint (`gate --stage 2b --strict`) before writing application code in Stage 2B. If any prototype revision requires new data fields or tables, update `.studio/erd.json` and run `node $STUDIO board` right away.

## Stage 2B — Frontend Code (Chosen Framework + Mock Data)

Build the interface using the **frontend tech stack agreed in Stage 1** (not locked to Next.js or TanStack only).

1. **Set up the frontend project:** Scaffold or verify the project for the chosen stack (Next.js, Vite + React/Vue/Svelte, Astro, Laravel Blade/Inertia, Nuxt, Flutter, or another stack) and apply the color, typography, and spacing tokens from `DESIGN.md`.
2. **Build the UI per Sub-task (`layer: "frontend"`):**
   - For fresh-session or subagent execution per User Story, run `node $STUDIO context <subtask-ref>` so the builder only loads the relevant PRD excerpt, design tokens, Acceptance Criteria, and target files.
   - Break the interface into clean, modular components that are responsive on desktop and mobile (optionally applying `responsive-design` and `frontend-tailwind`/`shadcn-ui` when installed).
   - **Data strategy (`new` vs. `existing` project):**
     - *New project:* Keep sample data in separate local mock files (`src/mocks/`) matching the Stage 1 & Stage 3 API contract, and do **not** create migrations or real server logic yet.
     - *Existing project:* Connect UI changes directly to existing stable backend API endpoints when available, using isolated mocks only for net-new endpoints not yet built in Stage 3.
   - Include all real UI states: *loading skeleton*, *empty state*, *validation error*, and *success feedback*.
   - **Do not** run destructive database or auth schema changes from frontend tasks.
   - Verify UI component behavior / unit tests and close with `node $STUDIO complete "<ref>" --test-proof "<summary>"` before advancing.
3. **Polish & Visual Audit (optional, depending on user choice):**
   - If the project is a SaaS dashboard or an interactive web app, optionally run `impeccable` (`/impeccable critique`, `polish`, `audit`) if installed, or manually audit layout hierarchy, spacing, and WCAG contrast.
   - If the project is a company profile page or landing page, optionally use `design-taste-frontend` if installed, or manually review typography, media framing, and responsive breakpoints.
   - **Anti-slop (optional, only if installed):** If the `antislop` companion skills are available, load them as needed (`antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`, `antislop-code`, `antislop-pixel`). If not installed, skip without error and do not download them without user confirmation.
4. **Frontend Layer Checkpoint:** After all `layer: "frontend"` tasks are `done`, pause execution, start a local server only if the user asks or lets you, so they can check directly in the browser, then wait for confirmation before moving on to Stage 3.
