<div align="center">

<img src="./assets/logo.svg" alt="Fullstack Studio Logo" width="112" height="112" />

# Fullstack Studio

**Local-first, six-stage engineering workflow and interactive dashboard for AI coding agents.**

[![Version](https://img.shields.io/badge/version-2.4.0-0f7b6c?style=flat-square)](./CHANGELOG.md)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Local-First](https://img.shields.io/badge/state-local--first-1e293b?style=flat-square)](#single-source-project-layout)
[![License](https://img.shields.io/badge/license-MIT-2563eb?style=flat-square)](./LICENSE)

Works with **Antigravity**, **Claude Code**, **Codex**, and **Cursor**.

</div>

---

## Why Fullstack Studio?

Fullstack Studio turns an idea, rebuild, or existing repository into a structured, verifiable build without leaving your machine:

- **Plan before coding:** Structured discovery interviews yielding a concise PRD (with diff, inline edit, and Multi-Plan archiving), modular 5x4 starter templates or unrestricted 7-layer architecture consultation, commented ERD, ADRs, and anti-slop `DESIGN.md` tokens locked before feature code starts.
- **Single source of truth:** Canonical state lives in `.studio/*.json`, `.studio/PRD.md`, `.studio/adr/*.md`, and `.studio/wiki/*.md`, rendered live into `.studio/board.html` (zero bloated auto-generated `.md` mirrors; static export stays opt-in via `board --export-md`).
- **Token-efficient by design:** Lean on-demand stage guides, compact CLI output (`--compact`), layer-filtered Context Packs (`context <ref>`), and metadata-only `prd-versions.json`.
- **Safe parallel execution:** Exclusive file locking and disjoint `files[]` checks let up to 4 subagents execute simultaneously without overwriting each other.

---

## The Six-Stage Workflow

| Stage | Goal | Guide (Loaded On Demand) |
| --- | --- | --- |
| **1A. Discovery** | Repo health scan, rebuild boundaries, PRD Ch. 1–4 & 7 | [stage-1a-discovery.md](./skills/fullstack-studio/references/stage-1a-discovery.md) |
| **1B. Architecture** | Layer-by-layer stack & hosting choice, commented ERD, ADRs, PRD Ch. 6 | [stage-1b-architecture.md](./skills/fullstack-studio/references/stage-1b-architecture.md) |
| **1C. Design** | Taste dials, WCAG-AA palette, component/icon choice, `DESIGN.md` | [stage-1c-design.md](./skills/fullstack-studio/references/stage-1c-design.md) |
| **1D. Backlog** | Atomic Epics -> Stories -> Sub-tasks, single-command `check --stage 1` | [stage-1d-backlog.md](./skills/fullstack-studio/references/stage-1d-backlog.md) |
| **2–4. Build** | FigCraft/Stitch/manual prototypes (2A), mock UI (2B), backend (3), integration (4) | [stage-build.md](./skills/fullstack-studio/references/stage-build.md) |
| **5–6. Verify & Release** | Testing, bounded recovery, Web Launch, `SEC-*`/`PD-*` gates, handoff | [stage-verify-release.md](./skills/fullstack-studio/references/stage-verify-release.md) |

Enterprise controls (`--profile enterprise`) live in [enterprise-governance.md](./skills/fullstack-studio/references/enterprise-governance.md).

---

## Live Workspace (`board.html`)

Running `node studio.mjs watch` starts a quiet real-time SSE dashboard at `http://127.0.0.1:4173` (add `--open` to launch a browser tab; works offline with no build step):

- **Kanban & Roadmap:** Milestone-by-layer matrix, live subagent monitor, and dependency tracking.
- **Dual-Track Workflow (Flow Graph + BPMN):** Toggle **App Flow** (live code scan updating on revisions) and **Existing Flow (As-Is)** (`.studio/workflow.json`), switch **Flow Graph** vs. **BPMN Lanes**, and trace steps via `Run Flow`.
- **C4 Architecture View:** Sequential left-to-right runtime pipeline (`Frontend -> [Edge & Ingress] -> API -> Auth -> Backend -> Database`) with a dedicated dashed bottom **Foundation** band (`Testing & Deploy`) and non-clipping wire labels.
- **ERD Explorer:** Cluster-colored tables, PK/FK integrity audit, comments, and SQL DDL preview.
- **Docs & Governance:** Live viewer for `PRD.md` (with `Diff` & `Edit` controls), **Studio Prototype Canvas** (`.studio/prototypes/` HTML previews with Canvas/Focus, Desktop/Tablet/Mobile, zoom, approve toggles, and Color Token Editor), optional Foldline/FigCraft/Stitch integrations, ADRs, Wiki, Scope Contracts, Checklists, and Enterprise Specs.

---

## Single-Source Project Layout

```text
your-project/
├── .studio/
│   ├── PRD.md                 # 7-chapter product requirements & user flows
│   ├── prd-versions.json      # Metadata-only revision log (full diffs stay in Git)
│   ├── tasks.json             # Epics, User Stories & atomic Sub-tasks
│   ├── techstack.json         # C4 runtime pipeline + Foundation band topology
│   ├── erd.json               # Commented relational schema & SQL DDL source
│   ├── board.html             # Live interactive dashboard (zero manual refresh)
│   ├── adr/                   # Architecture Decision Records (ADR-xxx.md)
│   ├── wiki/                  # Existing-repo architecture & module summaries
│   ├── handoff.json           # Cross-session baton passes
│   ├── lessons.json           # Reusable AI preferences & guardrails
│   └── notes.json             # Two-way human review comments from board.html
├── AGENTS.md (or GEMINI.md)   # Root AI contract (optional in standard, required in enterprise)
└── docs/specs/                # Enterprise only (--profile enterprise)
    ├── 01-requirements.md     # BRD + SRS (BR-xx, FR-xx, NFR-xx)
    ├── 02-architecture-api.md # SAD + API (STRIDE, MFA, 3-2-1-1-0; SD-01..SD-06)
    └── 03-ops-release.md      # Test + Deploy + Runbook + DRP (RTO/RPO; SD-07)
```

Need static Markdown exports (`BOARD.md`, `ROADMAP.md`, `ERD.md`, `LESSONS.md`, `ADR.md`, `SCOPE.md`, `GOVERNANCE.md`, `HANDOFF.md`, `REVIEWS.md`)? Run `node $STUDIO board --export-md` (or alias `export-md`). Existing 8-file legacy `docs/specs/` projects (`01-brd.md`..`08-drp.md`) stay readable and auditable automatically.

---

## Profiles: Standard vs. Enterprise

| Capability | `standard` *(default)* | `enterprise` (`--profile enterprise`) |
| --- | --- | --- |
| Planning (PRD, Tech Stack, ERD, `DESIGN.md`, Kanban) | Required | Required |
| Root AI Contract (`vibepack`) | Optional | Required (`AGENTS.md` or existing `GEMINI.md`) |
| Enterprise Specs (`docs/specs/`) | Not required | 3 canonical specs (`01-requirements`, `02-architecture-api`, `03-ops-release`) |
| Scope Contract & Change Requests (`scope`, `cr`) | Optional | Required; post-test Scope Diff blocks Gate 6 |
| Checklists (`RQ-*`, `SD-*`, `WL-*`, `SEC-*`, `PD-*`) | Advisory (`WL-*` / `SEC-*` / `PD-*` on release) | Human-owned `RQ-*`; `SD-*` syncs via `checklist --sync-from-specs` |
| Behavioral Convergence Reviews (`review`) | Advisory | Required for cataloged requirements before Gate 6 |

---

## Quick Start

### 1. Install (One Command)

Installs Fullstack Studio, auto-watch hooks, and optional companion skills across Antigravity, Claude Code, Codex, and Cursor:

```bash
npx --yes github:delvagestio/fullstack-studio
```

Useful installer flags:

```bash
# Install for specific agents only and remove duplicate standalone skill copies
npx --yes github:delvagestio/fullstack-studio --agent antigravity,codex --dedupe-skills

# Skip optional Stitch MCP or anti-slop setup
npx --yes github:delvagestio/fullstack-studio --no-stitch --no-antislop

# Preview changes without writing files
npx --yes github:delvagestio/fullstack-studio --dry-run
```

### 2. Initialize a Project

```bash
STUDIO="$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"

node "$STUDIO" init --name "My App" --compact
node "$STUDIO" watch --open
```

> Windows PowerShell: `$STUDIO = "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"`.

---

## Visual workspaces (v2.4.0)

Start with **Home → Plan → Design → Build → Ship** on the generated board. The project map routes to existing artifacts. The separate Design canvas groups screens, compares HTML snapshots, pins feedback, previews linked screens and hands off version-bound approvals. Static files support copied briefs; localhost watch adds note queues and revision actions. No paid provider is required.

- [Canvas, CLI and migration](skills/fullstack-studio/references/workspace.md): older unbound approvals require fresh review. Use standalone HTML; scripts are disabled in the new preview.
- [Delivery](skills/fullstack-studio/references/delivery.md): portable starter, acceptance-test outlines, guided UAT and revision drafts. Test outlines are not passing assertions.
- [Change impact](skills/fullstack-studio/references/impact.md): local dependency graph, context snapshots and reviewed flags. Does not rewrite source documents.

## Hybrid engineering checks (v2.3.0)

Run from the project Git root with `STUDIO` set to the absolute path to `skills/fullstack-studio/scripts/studio.mjs`.

```sh
node "$STUDIO" standards --stack "React,GraphQL,Rust,MariaDB"
node "$STUDIO" premerge --base origin/main
node "$STUDIO" gate --stage 6 --strict --base origin/main
node "$STUDIO" upgrade --component Node --from 18 --to 20
```

`premerge` blocks detected credentials, sensitive filenames and incomplete Git scans. Large files, possible documentation drift and missing companion tests warn. Without `--base`, only staged changes are inspected. Use a fetched base on feature branches, or the previous release tag on main. Studio does not install hooks or change remote branch protection. See [Engineering & upgrades](skills/fullstack-studio/references/engineering.md) and [Day-2 operations](skills/fullstack-studio/references/operations.md). No new Node dependencies, monitoring or automatic upgrades.

## Optional Stage 2A.1: Brand Identity

Ask Studio to design a logo before prototyping. The agent develops three original directions and pauses for your choice. [Workflow and commands](skills/fullstack-studio/references/brand-identity.md) cover offline comparison, SVG audit and monochrome, brand, favicon and app-icon SVG export. The optional helper uses Python 3.8+ (standard library); the core CLI remains Node-only. Includes [MIT-licensed audit tools](skills/fullstack-studio/scripts/logo/LICENSE) from kaankiziltug, not the third-party logo library. No automatic trademark clearance.

## Stage 2A Design Options (Studio Prototype Canvas + Optional Foldline / FigCraft / Stitch)

Core planning, CLI state, `board.html`, and the built-in **Studio Prototype Canvas** (`.studio/prototypes/`) work completely offline. Optionally accelerate `DESIGN.md` and reference layouts with your own **Foldline MCP** account, or switch to **FigCraft MCP**, **Google Stitch MCP**, or manual wireframes:

| Option | Runs | Needs API Key? | Output Directory | Best For |
| --- | --- | --- | --- | --- |
| **Studio Prototype Canvas** (`--provider canvas`, *default*) | 100% local/offline | No | `.studio/prototypes/` | Standalone HTML previews linked to `tokens.css` with Canvas/Focus zoom, approvals, and notes |
| **Foldline MCP** (`--provider foldline`) | User MCP + local Canvas | User account | `.studio/prototypes/` | Curated `DESIGN.md`, `reference`/`as-is` layouts, and reduced-motion backgrounds |
| **FigCraft MCP** (`--provider figcraft`) | 100% local/offline | No | `.figcraft/designs/` | Private vector/frame editing (`.figcraft`/`.fig`), reusable components, `design.audit`, and `compare_design` visual checks |
| **Google Stitch MCP** (`--provider stitch`) | Cloud (user consent) | Yes (`STITCH_API_KEY`) | `.stitch/designs/` | Rapid AI-generated multi-screen HTML prototypes from sanitized `DESIGN.md` |
| **Manual Fallback** (`--provider manual`) | 100% local/offline | No | Local wireframes | Offline sign-off via `node "$STUDIO" signoff --stage 2a-manual --by "<name>"` |

### Using FigCraft MCP (Local / Offline)

1. Connect your local FigCraft MCP server in your editor and confirm with `node "$STUDIO" doctor --compact`.
2. Set the project provider: `node "$STUDIO" design --provider figcraft --compact` (or pass `--design-provider figcraft` to `init`).
3. Create or open `.figcraft/<project>.figcraft`, apply tokens (`design.configure`), build components and screen frames, and run `design.audit`.
4. Export screen previews to `.figcraft/designs/<screen>.png`, write `.figcraft/metadata.json`, and run `node "$STUDIO" board --compact`.
5. In Stage 2B, read layout/tokens with `design_context` and compare built UI screenshots with `compare_design`.

### Using Google Stitch MCP (Cloud, Optional)

```bash
export STITCH_API_KEY="<your-key>"
node "$STUDIO" setup --with-stitch --stitch-target antigravity --use-env-ref
```

---

## CLI Overview

Pass `--compact` (or set `FULLSTACK_STUDIO_COMPACT=1`) for token-saving 1-line output, or `--json` for machine output. Run `node "$STUDIO" --help` for the complete flag reference.

| Group | Commands |
| --- | --- |
| **Setup & Planning** | `init`, `index [--changed]`, `prd [--diff]`, `plan [list\|new]`, `design [--sync-tokens]`, `workflow`, `techstack [templates\|apply-template]`, `erd`, `adr`, `vibepack`, `specs` |
| **Backlog & Execution** | `backlog import`, `epic\|story\|subtask add`, `link`, `context`, `next`, `workers`, `get`, `start`, `complete`, `fail`, `retry`, `reset` |
| **Verification & Governance** | `check --stage 1\|2a..6\|post-deploy --strict`, `gate`, `validate`, `readiness`, `audit`, `review`, `scope`, `scope-check`, `cr`, `checklist`, `signoff` |
| **Dashboard & Utilities** | `status`, `roadmap`, `board [--export-md]`, `export-md`, `watch`, `stop`, `handoff`, `notes`, `lesson`, `doctor`, `setup` |

---

## Verification & Contributing

```bash
npm run check                  # Syntax checks across all scripts & tests
npm test                       # Full automated unit & regression suite
agy plugin validate --strict . # Strict plugin manifest validation
```

## License

[MIT](./LICENSE) © delvagestio
