# Fullstack Studio Plugin Rules

- Whenever you begin working on or editing a project that already contains a `.studio/` directory, automatically ensure `node "<plugin_root>/skills/fullstack-studio/scripts/studio.mjs" watch --open` (using `PLUGIN_ROOT` or the installed plugin script path) is running in the background if `.studio/.watch.json` is not already active, and share the `http://127.0.0.1:<port>` URL with the user.
- Record every feature revision, bug fix, or UI change on a `.studio/` project (except trivial single-line typos) as an atomic task in `.studio/tasks.json` without deleting previously completed tasks, and run `studio.mjs` lifecycle commands (`start`, `complete`, `fail`, `retry`, `validate`, `roadmap`, `board`) so `.studio/board.html` stays continuously up to date.
- Never hardcode secrets, never scan `.env*` files or key material, and never modify, migrate, re-hash, or reset live account data or authentication schemas without explicit user approval.
