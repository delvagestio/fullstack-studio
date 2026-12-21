# Stage 2 — Frontend Development (2A Prototype + 2B Code)

Two sequential gates: lock the visual prototype (2A), then build UI code with mock data and no backend (2B).

## Stage 2A — Frontend Prototype (`DESIGN.md` -> Stitch MCP or Manual Fallback)

Prototype format follows the chosen stack (React/TSX, Tailwind, Vue, Flutter, or Stitch HTML).

> **Network & Consent:** Core CLI/`board.html` run offline. **Google Stitch MCP** is external; confirm user consent and strip secrets/`.env*` before uploading `DESIGN.md`.

1. **Verify `DESIGN.md`:** Run `node $STUDIO design --check --strict --compact`. If missing, complete Phase 1C in [stage-1c-design.md](./stage-1c-design.md) first.
2. **Option A — Google Stitch MCP (Consented):**
   - `list_projects` / `create_project` -> `upload_design_md` (sanitized base64 UTF-8) -> `create_design_system_from_design_md`.
   - Call `generate_screen_from_text` (omit hex codes to avoid Design System conflicts) for target `deviceType` (`DESKTOP`, `MOBILE`, `TABLET`, `AGNOSTIC`).
   - Download **all** screen HTML via `download_file` to `.stitch/designs/<screenId>.html`, run `node $STUDIO board`, and confirm file count matches `.stitch/metadata.json`.
   - On visual revisions (`edit_screens` / `generate_variants`), sync `prd --revise`, `design --revise`, re-download HTML to `.stitch/designs/`, and re-run `board`.
3. **Option B — Manual Local Fallback (Offline / Declined):** Draft local wireframes/mockups matching `DESIGN.md`, get user visual approval, and run `node $STUDIO signoff --stage 2a-manual --by "<human-name>" --note "..."` (never fake Stitch metadata).
4. **2A Gate:** Pass `node $STUDIO gate --stage 2b --strict --compact` before Stage 2B. If fields/tables change, update `.studio/erd.json` and run `board`.

## Stage 2B — Frontend Code (Chosen Framework + Mock Data)

1. **Scaffold & Tokens:** Configure the Stage 1 frontend framework and apply `DESIGN.md` color, typography, and spacing tokens.
2. **Build per Sub-task (`layer: "frontend"`):**
   - Export `node $STUDIO context <ref> --compact` for fresh sessions/subagents.
   - Keep components modular and responsive; handle *loading*, *empty*, *validation error*, and *success* states.
   - *New project:* isolate sample data in `src/mocks/` (no migrations/real server logic yet). *Existing project:* use stable existing endpoints; mock only net-new Stage 3 routes.
   - Never run destructive DB or auth schema edits from frontend tasks. Close with `node $STUDIO complete "<ref>" --test-proof "<summary>" --compact`.
3. **Optional Polish:** Use installed `impeccable` (dashboards), `design-taste-frontend` (landing pages), or `antislop-*` companions if present; otherwise audit hierarchy, breakpoints, and WCAG contrast manually without installing anything unprompted.
4. **Checkpoint:** Once all `frontend` tasks are `done`, pause for user visual confirmation (start a dev server only if requested/approved) before Stage 3.
