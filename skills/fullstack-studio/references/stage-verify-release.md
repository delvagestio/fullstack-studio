# Stages 5–6 — Verify, Recover & Release Guide

Load this guide during testing, failure recovery, release gating, deployment, and post-deploy verification.

## Stage 5 — Testing & Quality Gate

1. **Test Coverage Consultation (Required):**
   - `typecheck`, `lint`, and clean production `build`.
   - Automated unit + integration tests.
   - Web quality audit (performance, accessibility, SEO, security — optional `web-quality-audit` / Lighthouse).
   - Real-flow browser QA (**ask user permission first**; use `agent-browser`, Playwright, or native browser). Derive **desktop (1280px) + mobile viewport (390px)** test scenarios directly from `.studio/PRD.md` Ch. 4, fix discovered defects within scope, and re-verify affected flows before advancing.
2. **Pre-Manual QA Readiness Helper (Dev-Only, Never Ship Fake Rows to Prod):**
   - Provide a local demo account, run a dev-only dummy seed (`npm run seed:dev` or `scripts/seed-dev.sql` guarded against `NODE_ENV=production`), and expose a LAN Wi-Fi preview URL (`HOST=0.0.0.0` / `npm run dev:lan`) so the user can test directly on a phone before deploy.
3. **Optional (by scale/sensitivity):** `k6` load testing on local/staging and basic security checklist (secret leaks, IDOR, SQLi, XSS, CSP/CORS, rate limits).
4. **Convergence & Web Launch Checklist:**
   - Run `node $STUDIO audit --converge --create-tasks --compact` and `audit --traceability --compact`. Skipped tests (`--skip-tests --skip-reason`) stay visible risks and never count as passing.
   - On UI projects, complete Web Launch Readiness (`WL-01..WL-20`) via `node $STUDIO checklist --pass <IDs> --evidence "<proof>" --compact` (auto-`N/A` on `--no-ui`).
   - Enterprise behavioral reviews (`review add`) and Scope Diff rules (`scope-check`): see [enterprise-governance.md](./enterprise-governance.md).
5. **Gate 5:** Pass `node $STUDIO check --stage 5 --strict --compact` before Stage 6.

## Bounded Failed-Task Recovery & AI Self-Learning

Safe local retries stay inside the task's approved scope with strict honesty limits:

1. **Max 2 Automated Retry Cycles:** Run `node $STUDIO fail "<ref>" "<reason>" --compact`, diagnose the root cause, run `node $STUDIO retry "<ref>" --note "<fix>" --compact` (never overwrite an active `doing` task's baseline), fix, and re-test. **If it fails again after 2 retries (`retryAttempt >= 3`), stop retrying**, keep the failure visible, and escalate root cause, options, and impact to the user.
2. **Hard Escalation Boundaries:** Always obtain explicit user approval before modifying production data, auth/account schemas, live migrations, destructive commands, paid API calls, or external deploys. Never hide failures or force-close failing tasks.
3. **Record Lessons Locally:** Run `node $STUDIO lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --trigger "<what happened>" --summary "<essence>" --action "<next behavior>" --scope <project|global>`. Sync to optional memory MCP (e.g., Supermemory) only when installed and consented (`--synced`).
4. **Permanent Rules:** When the user sets a cross-project standard, update the active contract/rule file and note it in the final summary.

## Stage 6 — Deploy, Gate 6B & Handoff

1. **Deploy Target Consultation:** Offer 2–3 hosting options with cost, maintenance, and scaling trade-offs (Vercel + Managed Postgres, VPS + Docker/Coolify/Dokploy, Homelab + Cloudflare Tunnel, Cloudflare Workers/Pages, Railway/Fly.io).
2. **Pre-Launch Security & Docs Sync:**
   - Confirm clean production build, complete `.env.example` (zero real secrets), and zero leftover mocks or temp files.
   - Refresh `node $STUDIO index --if-changed --json`, update affected `.studio/wiki/*.md`, and sync project docs (`README.md`, `docs/`, `.studio/PRD.md`; professional English for GitHub).
   - Pass Pre-Deploy Security (`SEC-01..SEC-05`) via `checklist --pass`, run `node $STUDIO audit --all --strict --compact`, and satisfy enterprise behavioral reviews if `--profile enterprise`.
   - Pass `node $STUDIO check --stage 6 --strict --compact`.
3. **Post-Deploy Gate (Gate 6B):** After cutover, verify `PD-01..PD-05` (0-error restore drill, separate prod/backup credentials, live alerts, updated ops/DRP endpoints, and live web/device smoke; auto-`N/A` on `--no-ui`) and pass `node $STUDIO check --stage post-deploy --strict --compact`.
4. **Handoff & Git Push:** Log release summary and restore proof via `node $STUDIO handoff add --stage "Stage 6 Deploy" --summary "..." --next "..." --compact`. Confirm before live deployments or `git push` when user approval is required (generate a concise checklist if manual cloud steps remain).
