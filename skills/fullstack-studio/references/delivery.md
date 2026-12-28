# Local delivery (Node 18+)

Run from the initialized project root. Replace `delivery.mjs` with the path to `skills/fullstack-studio/scripts/delivery.mjs`. Commands return JSON; errors go to stderr with a nonzero exit code. No installs, network, credentials, authentication setup, environment files or database required.

```text
node delivery.mjs foundation --stack "Go + Svelte"
node delivery.mjs tests --ref cart/add
node delivery.mjs uat --ref cart/add
node delivery.mjs uat CASE_ID fail "Adding one item left the count at zero"
node delivery.mjs uat CASE_ID pass "After repair, count changed from zero to one"
```

- **Foundation:** Creates a new `foundation/` with a standalone HTML/CSS starter, README and `stack.json`. Open `index.html` locally. The stack is a design choice (default HTML + CSS), not an installer or framework generator. Existing directories are refused, including interrupted runs; inspect before moving anything.
- **Tests:** Each nonblank string in `.studio/tasks.json` → `tasks[].acceptanceCriteria` becomes a named `node:test` TODO in the returned `file`. Run `node --test FILE` with that path. Replace TODOs with real actions and assertions; an unimplemented TODO is not evidence. Identical output paths are never overwritten. Review older suites when requirements change.
- **UAT:** Omit `--ref` for all tasks. Perform `next.step`, compare with `next.expected`, then substitute `next.id` for `CASE_ID`. Record `pass`, `fail` or `blocked` with a non-sensitive observation. Recording returns project-wide results; query the task again to resume within scope. Pending cases come first, then unresolved cases. `next: null` means all in scope have recorded passes, not release approval.
- Each attempt adds a numbered JSON file under `.studio/uat/`. The latest attempt determines status. Changed project name, task ref, criterion position or text changes the case ID; unchanged criteria need explicit retesting after code changes. Review a failure’s `revisionDraft` before creating any follow-up task. This tool never edits tasks, signs off gates or runs the application.
