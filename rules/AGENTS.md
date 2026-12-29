# Fullstack Studio Plugin Rules

- On any project with `.studio/`, ensure `node "<plugin_root>/skills/fullstack-studio/scripts/studio.mjs" watch` runs quietly in the background if `watch --status` is unhealthy (add `--open` only when asked to open the browser), and share `http://127.0.0.1:<port>`. Use `stop` when asked.
- Track every non-trivial Epic, User Story, feature revision, bug fix, or UI change in `.studio/tasks.json` (`backlog import`, `epic`/`story`/`subtask`, `start`/`complete`/`fail`/`retry`, `board`) without deleting completed tasks. Pass `--compact` on CLI calls to save tokens.
- Keep revisions/bug fixes inside their Epic Milestone (`kind: "revision"`), bootstrap in `kind: "foundation"`, new Milestones for new Epics. Update `PRD.md`, `DESIGN.md` (+ Canvas/FigCraft/Stitch sync on UI change), `erd.json`, and `board`.
- Complete Stage 1 (Phases 1A-1D) with user confirmation and pass `check --stage 1 --strict` + `gate --stage 2a --strict` before writing feature code.
- Never hardcode secrets, scan `.env*`, or alter live auth/account schemas without explicit user approval. Respect `.studio/scope.json` read-only paths.
- When `--profile enterprise` is active, keep `RQ-01..RQ-06` human-reviewer owned, run `audit --converge`, and verify `gate --stage post-deploy --strict`.
