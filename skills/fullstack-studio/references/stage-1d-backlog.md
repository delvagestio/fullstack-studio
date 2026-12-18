# Phase 1D — Atomic Backlog, Single-Command Stage 1 Check & User Sign-Off

Now that PRD (all 7 chapters), tech stack, ERD, ADRs, and `DESIGN.md` are finalized and synchronized, build the atomic backlog and verify Stage 1 in minimal CLI calls:

1. **Atomic Backlog Breakdown (`Epics` -> `User Stories` -> `Sub-tasks`):**
   - **Token-Saving Batch Import (Preferred for >= 3 items):** Write a temporary JSON payload (`.studio/backlog.json`) with `epics[]` (including nested `stories[]`) and `subtasks[]`, then run **one atomic command**:
     ```bash
     node $STUDIO backlog import --file .studio/backlog.json --compact
     ```
     For single additions or revisions later, use `epic add`, `story add`, or `subtask add --compact`.
   - **Epics:** Business capabilities assigned to a target Milestone (`milestone`, stored internally as `phase`).
   - **User Stories:** User-facing slices written as *"As a [role], I want [action], so that [benefit]"* with Acceptance Criteria (`ac`). Every Epic with feature Sub-tasks requires at least one User Story.
   - **Foundation vs. Feature Sub-tasks:** Separate repository bootstrap, CI/CD, and base schema setup into `kind: "foundation"` Sub-tasks instead of mixing bootstrap work into user-facing Stories. Declare exact `files[]` on every code-layer Sub-task (`prototype`, `frontend`, `backend`, `integration`, `testing`) for parallel locking, `layer`, concrete PRD `ac` IDs, and `deps`.
   - **Milestone & Revision Discipline:** Preserve existing `done` Sub-tasks; attach revisions/bug fixes to their existing Epic Milestone via `kind: "revision"` and advance Milestones only for new Epics.
2. **Optional Vibe Pack (`standard` advisory / `enterprise` required):**
   - On `--profile standard` (default), Vibe Pack (`docs/feature-map.md`, `docs/prompt-guide.md`, root `AGENTS.md`/`GEMINI.md`) is **optional (advisory)** so lean fullstack builds avoid extra boilerplate.
   - On `--profile enterprise` (or if the user wants Vibe Pack), run `node $STUDIO vibepack --init --compact` (respecting any already-locked root `GEMINI.md` without creating `AGENTS.md`/`CLAUDE.md`), fill [resources/feature-map-template.md](../resources/feature-map-template.md), [resources/prompt-guide-template.md](../resources/prompt-guide-template.md), and [resources/agents-template.md](../resources/agents-template.md), and verify with `node $STUDIO vibepack --check --strict --compact`.
3. **Single-Command Stage 1 Check & Board Sync:**
   Replace 9 sequential validation calls with one combined command that validates PRD, ERD, DESIGN, Consistency, tasks, Enterprise Specs/Vibe Pack (when enterprise), and Gate 2A while syncing `ROADMAP.md` and `board.html`:
   ```bash
   node $STUDIO check --stage 1 --strict --compact
   ```
4. **Final Stage 1 User Sign-Off, Strict Gate 2A, Offline Handoff & Fresh-Session Context Boundary:**
   - Offer `.studio/board.html` (`node $STUDIO watch --open`) so the user can review the PRD, Architecture, ERD, ADRs, Design System tokens, and Roadmap.
   - When `--profile enterprise` is active, follow [enterprise-governance.md](./enterprise-governance.md) so a human reviewer approves `RQ-01..RQ-06` (`checklist --pass all-rq --reviewer "<human-name>" --evidence "..."`).
   - Once the user gives **final Stage 1 sign-off**, record it explicitly via `node $STUDIO signoff --stage 1 --note "..." --compact`, pass `node $STUDIO gate --stage 2a --strict --compact`, record an offline handoff (`node $STUDIO handoff add --stage "Stage 1" --summary "..." --next "..." --compact`), export layer-filtered Context Packs (`node $STUDIO context <subtask-ref|epic-id> --compact`), and recommend starting a **clean AI session** (or compacting context) before Stage 2A/2B execution to prevent context poisoning.
