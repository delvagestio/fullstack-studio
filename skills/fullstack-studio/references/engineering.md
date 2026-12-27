# Hybrid engineering

Use `node "$STUDIO"` before each command. Read only the relevant section. Workflow concepts informed by [docs-ai](https://github.com/frandika06/docs-ai/tree/ef6e069cd62ebd2ce3a842aceac160c7abe93c43); independent implementation.

## Engineering and adaptive security

Run `standards` against synced `.studio/techstack.json` layers or `standards --stack "React,GraphQL,Rust,MariaDB"`. Map each applicable rule to a task acceptance test, including negative cases. Rules are guidance, not proof. For unknown stacks, use the core rules and consult the selected platform's official security guidance. Keep handlers thin, isolate data access, reuse domain logic, review duplicated branches and measure high complexity with the project's own linter. Keep custom stack choices intact.

## Pre-merge and documentation integrity

1. Run the project's lint, build and tests. Record failures as blockers, never as a successful review. Review public contract, migration, permission and downstream impact. Confirm that all intended files are staged or committed.
2. Run `premerge --base origin/main --json` on a branch after fetching history; on main compare against the prior tag. Git merge-base through index includes committed and staged changes, not unstaged or untracked files. Without `--base` only the index delta is checked. Empty range is not evidence. For CI require this command as a separate check; Studio does not enforce repository settings.
3. A nonzero result means stop: remove sensitive material, arrange revocation for exposed credentials, resolve conflicts or correct the base. Files over 4 MiB block review. Pattern detection scans final changed blobs, not history. Inspect binary, submodule and historical changes separately. Never paste secrets in tasks. Resolve warnings or record why no action is needed.
4. Compare schema changes to ERD, API shapes to contracts, features to PRD, configuration to deployment instructions, and versions to changelog. Companion-file checks use paths, not semantics. Review actual content even when both files changed. Check test assertions against affected flows. Size over 500 lines is not a failure.
5. Use `gate --stage 6 --strict --base REF` on the same index alongside existing sign-off. Non-Git projects need manual equivalent evidence. Do not infer readiness from a successful premerge alone.

## Stack Upgrade Mode

Run `upgrade --component Node --from 18 --to 20` and save the JSON as `upgrade.json` at project root only if it does not already exist. Integer majors are sequential placeholders: verify each supported hop and exact target against vendor guidance first. For unsupported steps stop and plan manually. Never replace an upgrade plan in progress.

For each hop, record baseline test references, cross-layer compatibility matrix, breaking changes, backup and tested rollback point before changing anything. Require separate approval for production, data or auth changes. Work in isolation, change one layer, run regression tests and record verification before the next hop. On failure stop, retain evidence and follow the approved rollback plan. Fill every evidence field with concrete non-secret references. Run `upgrade --component Node --from 18 --to 20 --verify` before closing the task. This checks structure and non-placeholder text, not truth or test success; review evidence manually. No installation is performed.
