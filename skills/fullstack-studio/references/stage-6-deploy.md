# Stage 6 — Deploy, Documentation, Supermemory & Git Push

## 6.1 Deploy Target Consultation

Offer 2–3 hosting options with cost, maintenance, and scaling trade-offs (e.g., Vercel + Managed Postgres, VPS + Docker/Coolify/Dokploy, Homelab + Tunnel, Cloudflare, or Railway/Fly.io).

## 6.2 Pre-Launch Security & Convergence Checklist

- Confirm clean production build, complete `.env.example` (no real secrets), and zero leftover mocks or temp files.
- Refresh `node $STUDIO index --if-changed --json`, update affected `.studio/wiki/*.md`, and sync project `.md` docs (`README.md`, `docs/`, `.studio/PRD.md`; professional English for GitHub).
- Pass Pre-Deploy Security (`SEC-01..SEC-05`) via `checklist --pass`, run `node $STUDIO audit --all --strict --compact`, and satisfy enterprise behavioral reviews per [enterprise-governance.md](./enterprise-governance.md).
- Pass `node $STUDIO check --stage 6 --strict --compact`.

## 6.3 Post-Deploy Gate (Gate 6B)

After cutover, verify `PD-01..PD-05` (0-error restore drill, separate prod/backup credentials, live monitoring/alerts, updated Runbook/DRP endpoints, and live web/device smoke; auto-`N/A` on `--no-ui`) and pass `node $STUDIO check --stage post-deploy --strict --compact`.

## 6.4 Handoff, Memory & Git Push

- Log deployment summary and restore proof via `node $STUDIO handoff add --stage "Stage 6 Deploy" --summary "..." --next "..." --compact` and `.studio/lessons.json` (plus optional Supermemory sync if connected).
- Confirm before running **`git push`** or live deployment steps (create an interactive setup checklist if manual cloud steps remain).
