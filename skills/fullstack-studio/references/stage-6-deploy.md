# Stage 6 — Deploy, Documentation, Supermemory & Git Push

Mandatory principle: **always ask the user for details first, offer 2–3 recommended, non-tech-friendly options with reasons, then execute after the user agrees.**

## 6.1 Deploy Target Consultation

Ask in detail where the app will run, then give 2–3 recommended options with cost estimates, ease of maintenance, and scaling readiness (e.g. Vercel + Managed Postgres, Linux VPS + Docker/Dokploy/Coolify on a home server, Cloudflare, or a PaaS such as Railway/Fly.io).

## 6.2 Pre-Launch Release Checklist

- Make sure the production build is clean with no errors and `.env.example` is complete without any real secret values.
- Refresh `.studio/pending.json` and `.studio/summaries.json` incrementally (`node $STUDIO index --if-changed --json`) and update any affected `.studio/wiki/*.md` pages whenever new modules, API routes, or workflows shipped.
- Review all project `.md` documentation files (`README.md`, `docs/`, `.studio/PRD.md`, `.studio/wiki/`) so they match the actual code (optionally using `repo-docs-audit` if installed; write project `.md` files in professional English if they will be published to GitHub).
- Make sure no leftover temporary files, mock data, or fake seeds ship in the production build.
- Run `node $STUDIO gate --stage 6 --strict`.

## 6.3 Save to Memory & Git Push

- Save a summary of the final architecture, key decisions, core schema, deploy location, and maintenance notes to `.studio/lessons.json` (and optionally sync via `add_memory` if a memory MCP such as Supermemory is connected).
- Ask the user whether they want to run **`git push`** to the project's GitHub repository (if a Git remote exists) and whether they want help with the initial deployment steps (optionally creating an interactive setup checklist/wizard if there are manual steps in a cloud provider dashboard).
