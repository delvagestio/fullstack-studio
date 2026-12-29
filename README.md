<div align="center">

<img src="./assets/logo.svg" alt="Fullstack Studio Logo" width="104" height="104" />

# Fullstack Studio

**Structured, local-first six-stage engineering workflow and live dashboard for AI coding agents.**

[Overview](#overview) · [Preview](#preview) · [Workflow](#six-stage-workflow) · [Quick Start](#quick-start) · [Scaffolding](#starter-scaffolding--erd-detection) · [Design Canvas](#design-canvas--optional-providers-stage-2a) · [Profiles](#profiles-standard-vs-enterprise) · [CLI](#cli-reference) · [Verification](#verification--contributing)

[![Version](https://img.shields.io/badge/version-2.5.0-0f7b6c?style=flat-square)](./CHANGELOG.md)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-2563eb?style=flat-square)](./LICENSE)

![Antigravity](https://img.shields.io/badge/Antigravity-supported-4285F4?style=flat-square)
![Claude Code](https://img.shields.io/badge/Claude_Code-supported-D97757?style=flat-square)
![OpenAI Codex](https://img.shields.io/badge/OpenAI_Codex-supported-111827?style=flat-square)
![Cursor](https://img.shields.io/badge/Cursor-supported-6366F1?style=flat-square)

</div>

---

## Overview

Fullstack Studio brings disciplined software engineering to AI-assisted development. Rather than issuing ad-hoc coding prompts that scatter architecture decisions across chat logs and inflate token usage, every project maintains a single canonical `.studio/` workspace rendered in real time to an interactive browser dashboard.

- **Specification-First Planning:** Guided discovery interviews produce a concise 7-chapter PRD (`Diff`, inline `Edit`, and Multi-Plan archiving), modular 5x4 starter stacks or unrestricted 7-layer architecture consultation, a commented ERD, ADRs, and `DESIGN.md` tokens before feature code begins.
- **Single Local Source of Truth:** Project state resides in `.studio/*.json`, `.studio/PRD.md`, `.studio/adr/*.md`, and `.studio/wiki/*.md`, served live to `.studio/board.html` over Server-Sent Events (SSE). Static Markdown mirrors remain opt-in via `board --export-md`.
- **Context & Token Discipline:** Stage references load strictly on demand, `--compact` compresses CLI output to one line, `context <ref>` exports layer-filtered task packs, and session-hygiene guidance prompts clean `handoff add` transitions around 60–70% context utilization.
- **Agent-Agnostic Execution:** Native hooks and plugins support Antigravity, Claude Code, Codex, and Cursor, alongside universal **Copy Design Prompt**, **Copy Build Prompt**, **Copy Task Prompt**, and **Copy Test Prompt** controls inside `board.html`. Disjoint sub-tasks execute safely across up to 4 concurrent subagents with exclusive file locks.

---

## Preview

Launch the live workspace with `fstudio watch --open` (or `node "$STUDIO" watch --open`) at `http://127.0.0.1:4173`. Screenshots below reflect the v2.0.x UI baseline and will be refreshed after live browser QA.

<p align="center">
  <img src="./assets/screenshots/01-roadmap.png" alt="Fullstack Studio Roadmap Dashboard" width="900" />
  <br />
  <sub>Milestone-by-layer Roadmap displaying live task progress and artifact links.</sub>
</p>

<details>
<summary><b>View additional dashboard screens</b> (Workflow, Architecture, ERD, Kanban, PRD, Design System, Wiki, Light Theme &amp; Governance)</summary>

<br />

<table>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/02-workflow.png" alt="Dual-Track Workflow" /><br /><sub><b>Dual-Track Workflow</b> — App Flow vs. Existing Flow (Graph &amp; BPMN).</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/03-architecture.png" alt="C4 Architecture" /><br /><sub><b>C4 Architecture</b> — Runtime pipeline with Foundation band.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/04-erd.png" alt="ERD Explorer" /><br /><sub><b>ERD Explorer</b> — Clusters, PK/FK audit, comments, and SQL DDL.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/05-kanban-swarm.png" alt="Kanban & Subagents" /><br /><sub><b>Kanban &amp; Subagents</b> — Live worker status and task states.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/06-prd-versions.png" alt="PRD Versions" /><br /><sub><b>PRD &amp; Revisions</b> — Chapter viewer, diffs, and archived plans.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/08-design-system.png" alt="Design System" /><br /><sub><b>Design System</b> — `DESIGN.md` tokens, typography, and contrast.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/09-wiki-adr.png" alt="Wiki & ADRs" /><br /><sub><b>Wiki &amp; ADRs</b> — Module summaries and architecture decisions.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/10-light-theme-drawer.png" alt="Light Theme & Drawer" /><br /><sub><b>Light Theme &amp; Drawer</b> — Dual themes and detail drawer logs.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/11-governance-verification.png" alt="Governance & Checklists" /><br /><sub><b>Governance</b> — Stage gates, scope guard, and checklists.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/12-behavioral-reviews.png" alt="Behavioral Reviews" /><br /><sub><b>Behavioral Reviews</b> — Requirement attestations and exceptions.</sub></td>
</tr>
</table>

</details>

---

## Six-Stage Workflow

| Stage | Scope & Deliverable | Reference |
| --- | --- | --- |
| **1A. Discovery** | Repository scan, rebuild boundaries, PRD Ch. 1–4 & 7 | [stage-1a-discovery.md](./skills/fullstack-studio/references/stage-1a-discovery.md) |
| **1B. Architecture** | 5x4 templates or 7-layer stack, hosting, ERD, ADRs, PRD Ch. 6 | [stage-1b-architecture.md](./skills/fullstack-studio/references/stage-1b-architecture.md) |
| **1C. Design** | Reference/taste dials, WCAG-AA tokens, `DESIGN.md`, Anchor-Screen-First | [stage-1c-design.md](./skills/fullstack-studio/references/stage-1c-design.md) |
| **1D. Backlog** | Epics -> User Stories -> atomic Sub-tasks, `check --stage 1` | [stage-1d-backlog.md](./skills/fullstack-studio/references/stage-1d-backlog.md) |
| **2–4. Build** | Prototypes (2A), mock UI (2B), backend (3), integration (4) | [stage-build.md](./skills/fullstack-studio/references/stage-build.md) |
| **5–6. Verify & Release** | PRD-driven QA, pre-manual demo/LAN helper, `SEC-*`/`PD-*`, handoff | [stage-verify-release.md](./skills/fullstack-studio/references/stage-verify-release.md) |

Enterprise governance rules (`--profile enterprise`) reside in [enterprise-governance.md](./skills/fullstack-studio/references/enterprise-governance.md).

### Key Dashboard Capabilities

- **Global Quick Search (`Ctrl+K` / `Cmd+K`):** Jump immediately across Epics, Sub-tasks, ERD tables/columns, PRD chapters, Design screens, Tech Stack layers, ADRs, and Wiki entries.
- **Content-Hashed Approvals (`SHA-256`):** Approving a Studio Prototype Canvas screen records its HTML hash; subsequent edits automatically flag `Changed · Re-approve` and raise a Gate 2B advisory.
- **Universal Prompt Controls:** Copy context-aware prompts for Design (Anchor-Screen-First), Build, individual Tasks, and PRD-driven automated/pre-manual QA testing into any AI coding agent.
- **Visual Topology & Data Views:** Dual-track Workflow (Graph/BPMN + `Run Flow`), C4 Architecture with Foundation band, and cluster-colored ERD Explorer with SQL DDL export.

---

## Quick Start

### 1. Install

Installs the plugin, auto-watch hooks, optional companions, and the local `fstudio` CLI shim (`~/.local/bin/fstudio`), or hand [INSTALL-FOR-AGENTS.md](./INSTALL-FOR-AGENTS.md) to your AI coding agent:

```bash
npx --yes github:delvagestio/fullstack-studio
```

Selected options:

```bash
# Target specific agents and remove duplicate standalone skill copies
npx --yes github:delvagestio/fullstack-studio --agent antigravity,codex --dedupe-skills

# Skip optional Stitch MCP, anti-slop setup, or fstudio shim; or preview with --dry-run
npx --yes github:delvagestio/fullstack-studio --no-stitch --no-antislop --no-bin --dry-run

# Cleanly remove installed plugin files, Studio hooks, and fstudio shims
npx --yes github:delvagestio/fullstack-studio --uninstall
```

### 2. Initialize & Launch Live Board

```bash
fstudio init --name "My App" --compact
fstudio watch --open
```

Without `~/.local/bin` on `PATH`, invoke `node "$STUDIO"` directly (`~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs`).

---

## Starter Scaffolding & ERD Detection

Apply architectural metadata to `.studio/techstack.json` or generate runnable starter files (auth guard, Drizzle/SQLx schema, Docker Compose, `.env.example`, dev-only `seed:dev`, `dev:lan`, and CI workflow) without overwriting existing files:

```bash
fstudio techstack templates
fstudio scaffold --stack rust-hybrid --db mariadb --compact
```

- **Stack Presets (5):** `nextjs-fullstack`, `tanstack-monorepo`, `mobile-monorepo`, `rust-hybrid`, `rust-pure`
- **Databases (4):** `mariadb`, `postgresql`, `sqlite`, `none`
- **Multi-ORM ERD Detection (`fstudio erd --detect`):** Prisma, Drizzle, raw SQL & Rust SQLx (`Cargo.toml` feature detection), Python Django/SQLAlchemy models, and Laravel PHP migrations.

---

## Design Canvas & Optional Providers (Stage 2A)

Core planning, CLI state, `board.html`, and **Studio Prototype Canvas** execute locally without external accounts. External design providers remain optional:

| Provider | Execution | Key Required | Output Directory | Primary Use Case |
| --- | --- | --- | --- | --- |
| **Studio Prototype Canvas** (`--provider canvas`, *default*) | Local | No | `.studio/prototypes/` | Standalone HTML previews sharing `tokens.css`, SHA-256 approvals, notes |
| **Foldline MCP** (`--provider foldline`) | User MCP | Account | `.studio/prototypes/` | Curated `DESIGN.md`, `reference`/`as-is` layouts, reduced-motion backgrounds |
| **FigCraft MCP** (`--provider figcraft`) | Local | No | `.figcraft/designs/` | Vector frames, components, `design.audit`, `compare_design` visual diff |
| **Google Stitch MCP** (`--provider stitch`) | Cloud | Yes | `.stitch/designs/` | AI multi-screen HTML prototypes from sanitized `DESIGN.md` |
| **Manual Fallback** (`--provider manual`) | Local | No | Local wireframes | Offline approval via `fstudio signoff --stage 2a-manual --by "<name>"` |

<details>
<summary><b>Provider Setup: FigCraft MCP &amp; Google Stitch MCP</b></summary>

- **FigCraft (local):** Connect the FigCraft MCP server, verify with `fstudio doctor --compact`, select `fstudio design --provider figcraft --compact`, export PNGs to `.figcraft/designs/`, write `.figcraft/metadata.json`, and run `fstudio board --compact`.
- **Google Stitch (cloud, optional):**
  ```bash
  export STITCH_API_KEY="<your-key>"
  fstudio setup --with-stitch --stitch-target antigravity --use-env-ref
  ```

</details>

---

## Profiles: Standard vs. Enterprise

| Capability | `standard` *(default)* | `enterprise` (`--profile enterprise`) |
| --- | --- | --- |
| Planning (PRD, Stack, ERD, `DESIGN.md`, Kanban) | Required | Required |
| Root AI Contract (`vibepack`) | Optional | Required (`AGENTS.md` or `GEMINI.md`) |
| Enterprise Specs (`docs/specs/`) | Not required | `01-requirements`, `02-architecture-api`, `03-ops-release` |
| Scope Contract & CRs (`scope`, `cr`) | Optional | Required; Scope Diff blocks Gate 6 |
| Checklists (`RQ-*`, `SD-*`, `WL-*`, `SEC-*`, `PD-*`) | Advisory (`WL`/`SEC`/`PD` at release) | Human `RQ-*`; `SD-*` syncs from specs |
| Behavioral Reviews (`review`) | Advisory | Required before Gate 6 |

---

## Project Layout

```text
your-project/
├── .studio/
│   ├── PRD.md                 # 7-chapter product requirements & user flows
│   ├── prd-versions.json      # Metadata-only revision log (diffs live in Git)
│   ├── tasks.json             # Epics, User Stories & atomic Sub-tasks
│   ├── techstack.json         # C4 runtime pipeline + Foundation topology
│   ├── erd.json               # Commented relational schema & SQL DDL source
│   ├── workflow.json          # Existing Flow (As-Is) & live App Flow scan
│   ├── board.html             # Live dashboard (Ctrl+K search, SHA-256 approvals)
│   ├── prototypes/            # Canvas HTML, tokens.css & manifest.json
│   ├── adr/                   # Architecture Decision Records (ADR-xxx.md)
│   ├── wiki/                  # Existing-repo architecture & module notes
│   ├── handoff.json           # Cross-session baton passes
│   ├── lessons.json           # Reusable AI preferences & guardrails
│   └── notes.json             # Two-way review comments from board.html
├── AGENTS.md (or GEMINI.md)   # Root AI contract (required in enterprise)
└── docs/specs/                # Enterprise only (--profile enterprise)
    ├── 01-requirements.md     # BRD + SRS (BR-xx, FR-xx, NFR-xx)
    ├── 02-architecture-api.md # SAD + API (STRIDE, MFA, backup; SD-01..SD-06)
    └── 03-ops-release.md      # Test + Deploy + Runbook + DRP (SD-07)
```

Export static Markdown mirrors (`BOARD.md`, `ROADMAP.md`, `ERD.md`, etc.) on demand via `fstudio board --export-md`. Legacy 8-file `docs/specs/` directories remain readable automatically.

---

## CLI Reference

Pass `--compact` (or set `FULLSTACK_STUDIO_COMPACT=1`) for single-line output, or `--json` for structured JSON. Run `fstudio --help` for the complete flag matrix.

| Group | Commands |
| --- | --- |
| **Setup & Planning** | `init [--scenario]`, `index [--changed]`, `prd [--diff]`, `plan`, `design [--sync-tokens]`, `workflow`, `techstack`, `scaffold`, `erd`, `adr`, `vibepack`, `specs` |
| **Backlog & Execution** | `backlog import`, `epic\|story\|subtask add`, `link`, `context`, `next`, `workers`, `get`, `start`, `complete`, `fail`, `retry`, `reset` |
| **Verify & Governance** | `check --stage 1\|2a..6\|post-deploy --strict`, `gate`, `validate`, `readiness`, `audit [--staged\|--freshness]`, `review`, `scope`, `scope-check`, `cr`, `checklist`, `signoff` |
| **Dashboard & Utils** | `status`, `roadmap`, `board [--export-md]`, `export-md`, `watch`, `stop`, `handoff`, `notes`, `lesson`, `doctor [--verify-integrity]`, `setup` |

---

## Verification & Contributing

```bash
npm run check                  # Syntax checks across all scripts & tests
npm test                       # Automated unit, regression & board DOM smoke tests (86 tests)
agy plugin validate --strict . # Strict Antigravity manifest validation
fstudio doctor --verify-integrity --compact # Verify MANIFEST.sha256 plugin integrity
```

Automated verification covers syntax validation, CLI lifecycle and regression suites, multi-ORM ERD parsing, starter scaffolding, installer/uninstaller round-trips, and an isolated VM/DOM smoke test of `board.html` (Quick Search, Copy Prompts, stale SHA-256 UI). Live browser layout checks and screenshot refreshes remain manual QA steps.

## License

[MIT](./LICENSE) © delvagestio
