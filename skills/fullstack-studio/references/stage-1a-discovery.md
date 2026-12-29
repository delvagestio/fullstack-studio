# Phase 1A — Context Scan & Structured Discovery Interview (PRD Chapters 1–4 & 7)

## 1A.1 New Project vs. Existing Project (Auto-Detected Mode & Baseline Health)

Run `node $STUDIO init --name "<Project Name>" --compact` (optional flags: `--mode new|existing`, `--profile standard|enterprise`, `--protect-existing`, `--no-ui` / `--api-only`).

- **Clarification & Assumption Discipline:** Never silently guess critical unknowns (auth, sensitive data, billing, compliance, retention, backup/DR). Mark unknowns with `[NEEDS CLARIFICATION: <question>]` and non-critical defaults with `[ASSUMPTION: <statement>]`. Resolve or formally waive every clarification (`checklist --waive`) before Gate 2A sign-off.
- **If `projectType` is `new` (Greenfield Project):** Proceed directly to the 5-cluster Discovery Interview (`1A.2`).
- **If `projectType` is `existing` (Existing Repository / Reverse Planning):**
  1. **Baseline Health Check First:** Run existing `lint`, `typecheck`, `test`, and `build` commands before planning changes so pre-existing failures are recorded separately from new regressions.
  2. **Pass 1 (Secret-Safe Metadata Scan):** Run `node $STUDIO index --json` to generate `.studio/pending.json` (auto-skips `.env*`, `.npmrc`, private keys, `.tfstate`, `*credentials*`, `node_modules`, `.git`, and build folders).
  3. **Pass 2 (English Summaries):** Read the files listed in `pending.json`, then write `.studio/summaries.json` in English (a flat object keyed by file path, each entry holding a 1–3 sentence `summary` in English and an optional `sections[]` of key symbols; never store raw code or secrets). Gate 2A requires `.studio/wiki/` pages plus at least `50%` file summary coverage before entering Stage 2.
  4. **Project Wiki (`.studio/wiki/`):** Create 3 core pages by default (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`), adding extra pages if needed.
  5. **Reverse-Map Architecture, Workflow, ERD & Theme Tokens:** Run `node $STUDIO techstack --sync --compact`, `node $STUDIO workflow scan --compact` (live code-scanned **App Flow**), `node $STUDIO erd --sync --compact`, and `node $STUDIO design --detect --compact` (plus `design --init` or `stitch::extract-design-md` if UI exists) before planning changes. **Ask the user about their Existing Flow (As-Is)** (manual/legacy process before or outside the code) and record it with `node $STUDIO workflow set-existing --steps "..." --compact`. Record already-shipped features in Milestone 1 (`status: "done"`).
  6. **Backend-Only / API-Only Changes:** On existing projects where no UI change or screen addition is needed, `gate --stage 2a` / `2b` automatically bypasses Stitch/DESIGN.md blockers (or pass `--skip-ui`).

## 1A.1b Rebuild, Replacement & Data Boundary Checkpoint

Whenever the user is rebuilding, replacing, or migrating an existing application, clarify these 6 boundaries before authoring architecture or feature code—never assume live stacks, schemas, users, or deployments without explicit confirmation:

1. **Strategy:** Brand-new app using the old app only as reference, in-place refactor, replacement with data/account migration, or another user-defined path?
2. **Inspection & Read-Only Scope:** Which existing repos, docs, screenshots, or environments may be inspected, and which must remain strictly read-only (`scope --add-readonly`)?
3. **Preservation List:** Which existing assets, user behaviors, data schemas, and external integrations must be preserved?
4. **Isolation:** Should old and new repositories, containers, databases, local ports, and deployments remain strictly separated?
5. **Existing Data Policy:** Is old data untouched, exported manually, or migrated? Never alter, re-hash, reset, or drop live user/account schemas or databases without explicit user approval.
6. **Migration Safety (only if migration is in scope):** Require verified backup + 0-error restore drill, non-destructive migration rehearsal, rollback plan, and explicit cutover approval.

## 1A.1c Advanced Scenarios & Graduated Stack Upgrade

Pass `--scenario new|existing|revamp|merger|maintenance|upgrade` to `init` to record project intent in `.studio/tasks.json`:

- `new` / `existing`: standard greenfield or reverse-planning repository workflows.
- `revamp`: 1:1 rewrite of a legacy app (pair with `scope --add-readonly` on legacy paths).
- `merger`: N:1 consolidation of multiple legacy apps with overlap and data-mapping audit first.
- `maintenance`: production maintenance — take and verify a backup before applying scoped fixes.
- `upgrade`: in-place framework, runtime, or database platform upgrade.

**Graduated Stack Upgrade Protocol (`--scenario upgrade`):**

1. Plan first and verify official upgrade guides and release notes for every crossed version (never rely on memory).
2. Upgrade **one major version per step** (for example `10 -> 11 -> 12`) with a green test build and Git rollback checkpoint/tag after each step.
3. Preserve exact existing behavior — zero new features, UI redesigns, or database engine swaps mixed into an upgrade branch.
4. Never alter live user/auth tables or production data without verified backup, restore drill, and explicit user approval.

## 1A.2 Structured PRD Discovery Interview Protocol (`.studio/PRD.md`)

Draft [resources/prd-template.md](../resources/prd-template.md) Chapters **1–4 and 7** first (Chapters **6** and **5** are completed after Phases **1B** and **1C**). Follow the calibrated interview cadence below (optionally using a `grilling` skill if installed):

### Track A — New Projects & Major Epics (5 Mandatory Clusters, Intensive Interview -> Concise PRD)

Ask 2–3 focused questions per turn with 2–3 options and 1 recommendation until all 5 clusters are clear:

- **Concise Output Rule:** Keep the **interview thorough and detailed** so zero business rules or edge cases are missed, then synthesize `.studio/PRD.md` into a **concise, high-signal 7-chapter spec** (structured tables, bullet specs, stable AC IDs like `F1-AC1`, zero filler prose) for human readability and low token cost.

- **Cluster 1 — Purpose, Background & Success Metrics:** Why is this app needed now, what core pain point does it solve, who are the primary users and admin roles, and what 2–4 measurable KPIs define success?
- **Cluster 2 — MVP Scope, Explicit Non-Goals, Compliance & Dependencies:** Which capabilities ship in MVP vs. stay intentionally out of scope (`Non-Goals`), what business assumptions or third-party dependencies exist, which **regulatory compliance scope** applies (`UU PDP`, `GDPR`, `PCI-DSS`, `HIPAA`, or `None / Internal Only`), and what **data retention / deletion rules** govern user or transaction records?
- **Cluster 3 — Existing Flow (As-Is), Core User Flows & Open Questions:** First ask how the current manual/legacy **Existing Flow (As-Is)** works before this app and save it with `node $STUDIO workflow set-existing --steps "..." --compact`. Then capture step-by-step target journeys per feature (*"User taps X -> system does Y"*), error/edge cases, role permissions matrix, stable AC IDs (`F1-AC1`), and unresolved decisions under **Open Questions** (`[OQ-1]` with owner and target).
- **Cluster 4 — Measurable Quality, Security & Web Presence Targets:** Expected user volume/concurrency, target API latency, data sensitivity/privacy rules, uptime/backup needs, and primary user devices. When UI is enabled (skip cleanly on `--no-ui` / internal-only services), also confirm web visibility and conversion basics: primary CTA / conversion event, authentic contact/legal footer links, public SEO indexability (`robots.txt` / `sitemap.xml`) vs. private routes, and privacy-safe analytics / cookie consent.
- **Cluster 5 — Stop Rule & Discovery Brief Confirmation:** As soon as Clusters 1–4 are clear, **stop interviewing** and present a concise **1-page Discovery Brief** summarizing purpose, personas, MVP vs. Non-Goals, main flows, and measurable NFR targets. Ask the user to confirm or adjust before writing `.studio/PRD.md` (Chapters 1–4 & 7, leaving explicit `[OQ-x]` items only for genuinely pending stakeholder answers).

### Track B — Existing Projects: Small Features & Bug Fixes (2-Cluster Fast-Track)

For scoped additions or bug fixes in an existing repository, run 2 focused rounds:

- **Cluster 1 — Goal, Behavior & Verification:** Exact problem/feature goal, expected behavior step by step, edge cases, and stable-ID acceptance criteria (`F1-AC1`).
- **Cluster 2 — Existing System Impact & Confirmation:** Affected existing screens, tables, or API routes, plus any Non-Goals; present a brief summary for confirmation before updating `.studio/PRD.md` via `node $STUDIO prd --revise`.

### PRD Revision & Token-Efficient Reading

- Inspect existing chapters cheaply via `node $STUDIO prd --outline --compact` and `node $STUDIO prd --section <number|slug>`.
- Compare changes via `node $STUDIO prd --diff [--from <git-ref|plan-N>] --compact`.
- Manage Multi-Plan iterations (without deleting old plans) via `node $STUDIO plan list --compact` and `node $STUDIO plan new --name "<Plan Name>" --compact`.
- Apply revisions cleanly via `node $STUDIO prd --revise <chapter|slug> --content "..." [--title "..."] [--note "..."] --compact` or add custom chapters (`8+`) via `node $STUDIO prd --add-section "<Title>" --content "..." --compact`. Inspect board chapter notes via `node $STUDIO notes --compact`.

When Phase 1A is confirmed, load [stage-1b-architecture.md](./stage-1b-architecture.md).
