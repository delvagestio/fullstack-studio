# Stage 5 — Testing & Quality Gate

Mandatory principle: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

Do not conclude the project is release-ready before consulting the user about test coverage.

## 5.1 Test Coverage Consultation

Explain the options in simple language and recommend the best package:

- **Required (recommended for all projects):**
  1. Type & code style checks (`typecheck`, `lint`, `build`).
  2. Automated tests of business flows & the API (unit + integration tests, optionally using a `tdd` skill if installed).
  3. Web quality checks (performance, accessibility, SEO, basic security — optionally using `web-quality-audit` or Lighthouse if installed).
  4. Real-flow browser testing (**ask the user for permission first** before starting a local server and opening the browser; use `agent-browser` if installed, or Playwright / native browser tools).
- **Optional (depending on scale & data sensitivity):**
  5. **Load testing with `k6`:** Recommended if the app serves many concurrent users or has heavy endpoints. Write basic load test scripts (smoke, average load, spike) and run them against staging/local.
  6. **Basic security testing / pentest checklist:** Recommended if the app handles public login, payments, or sensitive data (check for secret leaks, IDOR/cross-user authorization, SQL injection, XSS, CSP/CORS headers, rate limiting).

## 5.2 Docs-to-Code Convergence & Web Launch Checklist

- Run `node $STUDIO audit --converge --create-tasks` (artifact/metadata checks: file presence, test proof/skip records, `.env.example`, `README.md`) and `node $STUDIO audit --traceability` (requirement → task → test/evidence coverage with boundary-safe ID matching). Behavioral satisfaction requires explicit review attestations (`node $STUDIO review add --req <ID> --status satisfied --impl "..." --test-refs "..." --notes "..." --reviewer "<name>"`), not just artifact existence. Skipped tests (`--skip-tests --skip-reason`) appear as explicit risks/exceptions and never count as passing tests.
- Actual file change detection (`scope-check <ref>` and `complete`) compares Git changes since task start against declared `files[]` and `.studio/scope.json` (non-Git projects report `unverifiable`; this is change detection/guard, not a filesystem sandbox). Enterprise mode blocks completion on detected scope violations unless `--override-scope --override-reason "<why>"` is recorded.
- For web UI projects, verify the 20-item Web Launch Readiness checklist (`WL-01`..`WL-20` covering mobile responsiveness, tap targets, contrast, CTA/trust proof, form validation, privacy/consent, SEO/OG, `robots.txt`/`sitemap.xml`, analytics, Core Web Vitals, and 404 handling) using `node $STUDIO checklist --pass <IDs> --evidence "<proof>"` (projects initialized with `--no-ui` auto-mark `WL-01`..`WL-20` as `N/A`).

Run `node $STUDIO gate --stage 5 --strict` before moving to Stage 6.

## Bounded Failed-Task Recovery & AI Self-Learning

Safe local retries are allowed within the task's approved scope, subject to these strict safety and honesty limits:

1. **Bounded automated retries (max 2 retry cycles):** When a task fails (`node $STUDIO fail "<ref>" "<reason>"`), diagnose the root cause, run `node $STUDIO retry "<ref>" --note "<fix explanation>"` (never overwrite an active `doing` task's baseline), fix the issue within approved scope, and re-test. **If it still fails after 2 automated retry attempts (`retryAttempt >= 3` warning), stop retrying**, leave the failure visible, and present the root cause, options, and impact to the user before proceeding.
2. **Hard escalation boundaries (never auto-execute):** Always ask for explicit user approval before modifying production data, auth/account schemas, running live migrations, running destructive commands, triggering paid API calls, or deploying externally. Never hide a failure or force-close a failing task just to make it look done.
3. **Record the Lesson & Optionally Sync to Memory:** Run `node $STUDIO lesson add --phase <number> --category <preference|mistake|guardrail|architecture> --trigger "<what failed or was corrected>" --summary "<lesson essence>" --action "<how the AI should behave going forward>" --scope <project|global>`. If a memory MCP such as Supermemory is installed and consented, pass `--synced` and save the lesson with `add_memory` (tag `[global]` or `[<project-name>]`); otherwise `.studio/lessons.json` and `.studio/LESSONS.md` store the lesson locally offline.
4. **Permanent Rule Updates:** If the user sets a permanent working standard across all projects, also update the relevant guideline or contract file and tell the user in the final summary.
