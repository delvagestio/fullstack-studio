# Stage 5 — Testing & Quality Gate

Confirm test coverage with the user before claiming release readiness.

## 5.1 Test Coverage Consultation

- **Required:** (1) `typecheck`, `lint`, `build`; (2) automated unit + integration tests; (3) web quality audit (performance, accessibility, SEO, security — optional `web-quality-audit` / Lighthouse); (4) real-flow browser testing (**ask user permission first**; use `agent-browser`, Playwright, or native browser).
- **Optional (by scale/sensitivity):** (5) `k6` load testing (smoke, average, spike on staging/local); (6) basic security checklist (secret leaks, IDOR, SQLi, XSS, CSP/CORS, rate limits).

## 5.2 Convergence & Web Launch Checklist

- Run `node $STUDIO audit --converge --create-tasks --compact` and `audit --traceability --compact`. Skipped tests (`--skip-tests --skip-reason`) stay visible risks and never count as passing.
- Enterprise behavioral reviews (`review add`) and Scope Diff rules (`scope-check`): see [enterprise-governance.md](./enterprise-governance.md).
- For UI projects, complete Web Launch Readiness (`WL-01..WL-20`) via `node $STUDIO checklist --pass <IDs> --evidence "<proof>"` (auto-`N/A` on `--no-ui`).

Pass `node $STUDIO check --stage 5 --strict --compact` before Stage 6.

## Bounded Failed-Task Recovery & AI Self-Learning

Safe local retries are allowed within the task's approved scope, subject to these strict safety and honesty limits:

1. **Bounded automated retries (max 2 retry cycles):** When a task fails (`node $STUDIO fail "<ref>" "<reason>"`), diagnose the root cause, run `node $STUDIO retry "<ref>" --note "<fix explanation>"` (never overwrite an active `doing` task's baseline), fix the issue within approved scope, and re-test. **If it still fails after 2 automated retry attempts (`retryAttempt >= 3` warning), stop retrying**, leave the failure visible, and present the root cause, options, and impact to the user before proceeding.
2. **Hard escalation boundaries (never auto-execute):** Always ask for explicit user approval before modifying production data, auth/account schemas, running live migrations, running destructive commands, triggering paid API calls, or deploying externally. Never hide a failure or force-close a failing task just to make it look done.
3. **Record the Lesson & Optionally Sync to Memory:** Run `node $STUDIO lesson add --phase <number> --category <preference|mistake|guardrail|architecture> --trigger "<what failed or was corrected>" --summary "<lesson essence>" --action "<how the AI should behave going forward>" --scope <project|global>`. If a memory MCP such as Supermemory is installed and consented, pass `--synced` and save the lesson with `add_memory` (tag `[global]` or `[<project-name>]`); otherwise `.studio/lessons.json` and `.studio/LESSONS.md` store the lesson locally offline.
4. **Permanent Rule Updates:** If the user sets a permanent working standard across all projects, also update the relevant guideline or contract file and tell the user in the final summary.
