# Stage 6 — Deploy, Documentation, Supermemory & Git Push

Mandatory principle: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

## 6.1 Deploy Target Consultation

Ask in detail where the app will run, then give 2–3 recommended options with cost estimates, ease of maintenance, and scaling readiness (e.g. Vercel + Managed Postgres, Linux VPS + Docker/Dokploy/Coolify on a home server, Cloudflare, or a PaaS such as Railway/Fly.io).

## 6.2 Pre-Launch Security & Convergence Release Checklist

- Make sure the production build is clean with no errors and `.env.example` is complete without any real secret values.
- Refresh `.studio/pending.json` and `.studio/summaries.json` incrementally (`node $STUDIO index --if-changed --json`) and update any affected `.studio/wiki/*.md` pages whenever new modules, API routes, or workflows shipped.
- Review all project `.md` documentation files (`README.md`, `docs/`, `docs/specs/`, `.studio/PRD.md`, `.studio/wiki/`) so they match the actual code (optionally using `repo-docs-audit` if installed; write project `.md` files in professional English if they will be published to GitHub).
- Make sure no leftover temporary files, mock data, or fake seeds ship in the production build.
- Verify Pre-Deploy Security items (`SEC-01`..`SEC-05`: attack surface reduction, MFA & separate prod/backup credentials, secret scan, monitoring/backups, and convergence) via `node $STUDIO checklist --pass ... --evidence "..."` and confirm `node $STUDIO audit --all --strict` is clean.
- For `--profile enterprise` releases (and recommended for `standard`), record behavioral convergence attestations via `node $STUDIO review add --req <ID> --status satisfied --impl "..." --test-refs "..." --notes "..." --reviewer "<name>"` (legacy enterprise projects are not auto-reviewed; critical open items require satisfaction or an active `review exception`).
- Run `node $STUDIO gate --stage 6 --strict`.

## 6.3 Post-Deploy Gate (Gate 6B: Restore Drill & Live Verification)

After deploying to production or staging, verify Gate 6B before closing the release:
- Execute a **0-error backup restore drill** (`PD-01`), confirm production and backup credentials remain strictly separate (`PD-02`), verify live production monitoring/alerts (`PD-03`), update the Operations Runbook & DRP with live endpoints (`PD-04`), and re-check live web meta/OG, `robots.txt`, `sitemap.xml`, analytics, and real-device smoke (`PD-05`, auto-N/A for `--no-ui`).
- Pass `node $STUDIO gate --stage post-deploy --strict` (alias `6b`).

## 6.4 Save Offline Handoff, Memory & Git Push

- Record the final deployment architecture, restore evidence, and maintenance notes in an offline append-only handoff (`node $STUDIO handoff add --stage "Stage 6 Deploy" --summary "..." --next "..."`) and `.studio/lessons.json` (plus optional `add_memory` if a memory MCP such as Supermemory is connected).
- Ask the user whether they want to run **`git push`** to the project's GitHub repository (if a Git remote exists) and whether they want help with the initial deployment steps (optionally creating an interactive setup checklist/wizard if there are manual steps in a cloud provider dashboard).
