<div align="center">

<img src="./assets/logo.svg" alt="Fullstack Studio Logo" width="104" height="104" />

# Fullstack Studio

**Plan, prototype, build, and ship real fullstack apps with your AI coding agent.**<br />
No guesswork, no bloated docs, all local.

[Why](#why-fullstack-studio) · [Preview](#preview) · [Workflow](#how-the-6-stage-workflow-works) · [Quick Start](#quick-start) · [Design Canvas](#design-canvas--optional-providers-stage-2a) · [Profiles](#standard-vs-enterprise-profile) · [CLI](#cli-cheatsheet) · [Changelog](./CHANGELOG.md)

[![Version](https://img.shields.io/badge/version-2.4.2-0f7b6c?style=flat-square)](./CHANGELOG.md)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-2563eb?style=flat-square)](./LICENSE)

![Antigravity](https://img.shields.io/badge/Antigravity-supported-4285F4?style=flat-square)
![Claude Code](https://img.shields.io/badge/Claude_Code-supported-D97757?style=flat-square)
![OpenAI Codex](https://img.shields.io/badge/OpenAI_Codex-supported-111827?style=flat-square)
![Cursor](https://img.shields.io/badge/Cursor-supported-6366F1?style=flat-square)

</div>

---

## Why Fullstack Studio?

Jumping straight into coding prompts usually burns tokens on rewrites, produces generic UI, and buries architecture decisions in chat history. Fullstack Studio keeps your PRD, stack choices, ERD, HTML prototypes, and Kanban board in one local `.studio/` folder with a live dashboard.

- **Plan before writing code:** Guided interviews yield a 7-chapter PRD (`Diff`, `Edit`, Multi-Plan), 5x4 stack templates or open 7-layer choices, commented ERD, ADRs, and `DESIGN.md` tokens before coding starts.
- **One local source of truth:** Canonical state lives in `.studio/*.json`, `.studio/PRD.md`, `.studio/adr/*.md`, and `.studio/wiki/*.md`, rendered live into `.studio/board.html`. Static Markdown exports stay opt-in via `board --export-md`.
- **Built to save tokens:** Stage guides load on demand, `--compact` shrinks CLI output to one line, `context <ref>` packs only layer context, and `prd-versions.json` keeps metadata only.
- **Works with any coding agent:** Native installs for Antigravity, Claude Code, Codex, and Cursor, plus one-click universal **Copy Build Prompt** and **Copy Task Prompt** buttons in `board.html` and file-locked parallel runs for up to 4 subagents.

---

## Preview

Run `node "$STUDIO" watch --open` to open the live SSE dashboard at `http://127.0.0.1:4173` with no build step.

<p align="center">
  <img src="./assets/screenshots/01-roadmap.png" alt="Fullstack Studio Roadmap Dashboard" width="900" />
  <br />
  <sub>Milestone-by-layer Roadmap with live progress tracking and links to every artifact.</sub>
</p>

<details>
<summary><b>Explore more dashboard views</b> (Workflow, Architecture, ERD, Kanban, PRD, Design, Wiki, Light Mode &amp; Governance)</summary>

<br />

<table>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/02-workflow.png" alt="Dual-Track Workflow" /><br /><sub><b>Dual-Track Workflow</b> — App Flow vs. Existing Flow (Graph &amp; BPMN).</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/03-architecture.png" alt="C4 Architecture" /><br /><sub><b>C4 Architecture</b> — Runtime pipeline plus Foundation band.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/04-erd.png" alt="ERD Explorer" /><br /><sub><b>ERD Explorer</b> — Clusters, PK/FK audit, comments, and SQL DDL.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/05-kanban-swarm.png" alt="Kanban & Subagents" /><br /><sub><b>Kanban &amp; Subagents</b> — Track active workers and task states.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/06-prd-versions.png" alt="PRD Versions" /><br /><sub><b>PRD &amp; Versions</b> — Read chapters, diffs, and archived plans.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/08-design-system.png" alt="Design System" /><br /><sub><b>Design System</b> — `DESIGN.md` tokens, type, and contrast.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/09-wiki-adr.png" alt="Wiki & ADRs" /><br /><sub><b>Wiki &amp; ADRs</b> — Module summaries and architecture decisions.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/10-light-theme-drawer.png" alt="Light Mode & Drawer" /><br /><sub><b>Light Mode &amp; Drawer</b> — Theme toggle and slide-over logs.</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="./assets/screenshots/11-governance-verification.png" alt="Governance & Checklists" /><br /><sub><b>Governance</b> — Stage gates, scope rules, and checklists.</sub></td>
<td width="50%" align="center"><img src="./assets/screenshots/12-behavioral-reviews.png" alt="Behavioral Reviews" /><br /><sub><b>Behavioral Reviews</b> — Requirement attestations and exceptions.</sub></td>
</tr>
</table>

</details>

---

## How the 6-Stage Workflow Works

Each stage loads its Markdown guide only when active, keeping context lean across long builds.

| Stage | What Happens | Guide |
| --- | --- | --- |
| **1A. Discovery** | Repo scan, rebuild boundaries, PRD Ch. 1–4 & 7 | [stage-1a-discovery.md](./skills/fullstack-studio/references/stage-1a-discovery.md) |
| **1B. Architecture** | Stack & hosting choices, commented ERD, ADRs, PRD Ch. 6 | [stage-1b-architecture.md](./skills/fullstack-studio/references/stage-1b-architecture.md) |
| **1C. Design** | Taste dials, WCAG-AA palette, UI/icon picks, `DESIGN.md` | [stage-1c-design.md](./skills/fullstack-studio/references/stage-1c-design.md) |
| **1D. Backlog** | Epics -> User Stories -> atomic Sub-tasks, `check --stage 1` | [stage-1d-backlog.md](./skills/fullstack-studio/references/stage-1d-backlog.md) |
| **2–4. Build** | Prototypes (2A), mock UI (2B), backend (3), integration (4) | [stage-build.md](./skills/fullstack-studio/references/stage-build.md) |
| **5–6. Verify & Release** | Testing, recovery, Web Launch, `SEC-*`/`PD-*`, handoff | [stage-verify-release.md](./skills/fullstack-studio/references/stage-verify-release.md) |

Enterprise rules (`--profile enterprise`) live in [enterprise-governance.md](./skills/fullstack-studio/references/enterprise-governance.md).

---

## Live Dashboard Highlights

- **Kanban & Roadmap:** Milestone-by-layer matrix, dependencies, live subagent monitor, and universal **Copy Build Prompt** / **Copy Task Prompt** buttons.
- **Dual-Track Workflow:** Toggle **App Flow** (live code scan) vs. **Existing Flow (As-Is)** (`.studio/workflow.json`), switch **Flow Graph** / **BPMN Lanes**, and trace via `Run Flow`.
- **C4 Architecture:** Left-to-right runtime pipeline (`Frontend -> [Edge & Ingress] -> API -> Auth -> Backend -> Database`) over a dashed **Foundation** band (`Testing & Deploy`).
- **ERD Explorer:** Color-coded clusters, PK/FK integrity audit, column comments, and SQL DDL export.
- **Studio Prototype Canvas:** Preview `.studio/prototypes/` HTML with Canvas/Focus, Desktop/Tablet/Mobile, zoom, approve toggles, notes, and Color Token Editor.
- **Docs & Governance:** Built-in viewers for `PRD.md` (`Diff` & `Edit`), Multi-Plan archive, ADRs, Wiki, Scope Contracts, Checklists, and Enterprise Specs.

---

## Quick Start

### 1. Install

```bash
npx --yes github:delvagestio/fullstack-studio
```

Common flags:

```bash
# Specific agents + prune duplicate standalone skills
npx --yes github:delvagestio/fullstack-studio --agent antigravity,codex --dedupe-skills

# Skip optional Stitch MCP or anti-slop setup, or dry-run
npx --yes github:delvagestio/fullstack-studio --no-stitch --no-antislop --dry-run
```

### 2. Initialize & Open the Live Board

macOS / Linux:

```bash
STUDIO="$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"
node "$STUDIO" init --name "My App" --compact
node "$STUDIO" watch --open
```

Windows PowerShell:

```powershell
$STUDIO = "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"
node "$STUDIO" init --name "My App" --compact
node "$STUDIO" watch --open
```

### 3. Pick a Starter Stack (Optional)

Use the 5x4 template matrix or skip templates for an open 7-layer consultation in Stage 1B:

```bash
node "$STUDIO" techstack templates
node "$STUDIO" techstack apply-template --stack nextjs-fullstack --db mariadb
```

- **Stacks (5):** `nextjs-fullstack`, `tanstack-monorepo`, `mobile-monorepo`, `rust-hybrid`, `rust-pure`
- **Databases (4):** `mariadb`, `postgresql`, `sqlite`, `none`

---

## Design Canvas & Optional Providers (Stage 2A)

Core CLI, `board.html`, and **Studio Prototype Canvas** run locally with no account required. Foldline, FigCraft, and Stitch are optional:

| Provider | Runs | Key? | Output | Best For |
| --- | --- | --- | --- | --- |
| **Studio Prototype Canvas** (`--provider canvas`, *default*) | Local | No | `.studio/prototypes/` | Standalone HTML previews sharing `tokens.css` with zoom, approvals, and notes |
| **Foldline MCP** (`--provider foldline`) | User MCP | Account | `.studio/prototypes/` | Curated `DESIGN.md`, `reference`/`as-is` layouts, reduced-motion backgrounds |
| **FigCraft MCP** (`--provider figcraft`) | Local | No | `.figcraft/designs/` | Private vector frames, components, `design.audit`, `compare_design` |
| **Google Stitch MCP** (`--provider stitch`) | Cloud | Yes | `.stitch/designs/` | AI multi-screen HTML prototypes from sanitized `DESIGN.md` |
| **Manual Fallback** (`--provider manual`) | Local | No | Local wireframes | Offline approval via `signoff --stage 2a-manual --by "<name>"` |

<details>
<summary><b>Setup: FigCraft MCP (local)</b></summary>

1. Connect FigCraft MCP in your editor and run `node "$STUDIO" doctor --compact`.
2. Switch provider: `node "$STUDIO" design --provider figcraft --compact` (or `init --design-provider figcraft`).
3. Create `.figcraft/<project>.figcraft`, run `design.configure`, build frames, and run `design.audit`.
4. Export previews to `.figcraft/designs/<screen>.png`, write `.figcraft/metadata.json`, and run `node "$STUDIO" board --compact`.
5. In Stage 2B, read tokens via `design_context` and compare captures via `compare_design`.

</details>

<details>
<summary><b>Setup: Google Stitch MCP (optional cloud)</b></summary>

```bash
export STITCH_API_KEY="<your-key>"
node "$STUDIO" setup --with-stitch --stitch-target antigravity --use-env-ref
```

</details>

---

## Standard vs. Enterprise Profile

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
│   ├── board.html             # Live interactive dashboard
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

Static Markdown mirrors (`BOARD.md`, `ROADMAP.md`, `ERD.md`, etc.) export on demand via `node "$STUDIO" board --export-md`. Legacy 8-file `docs/specs/` projects remain readable automatically.

---

## CLI Cheatsheet

Pass `--compact` (or `FULLSTACK_STUDIO_COMPACT=1`) for one-line output, or `--json` for machine output. Run `node "$STUDIO" --help` for all flags.

| Group | Commands |
| --- | --- |
| **Setup & Planning** | `init`, `index [--changed]`, `prd [--diff]`, `plan [list\|new]`, `design [--sync-tokens]`, `workflow`, `techstack [templates\|apply-template]`, `erd`, `adr`, `vibepack`, `specs` |
| **Backlog & Execution** | `backlog import`, `epic\|story\|subtask add`, `link`, `context`, `next`, `workers`, `get`, `start`, `complete`, `fail`, `retry`, `reset` |
| **Verify & Governance** | `check --stage 1\|2a..6\|post-deploy --strict`, `gate`, `validate`, `readiness`, `audit`, `review`, `scope`, `scope-check`, `cr`, `checklist`, `signoff` |
| **Dashboard & Utils** | `status`, `roadmap`, `board [--export-md]`, `export-md`, `watch`, `stop`, `handoff`, `notes`, `lesson`, `doctor`, `setup` |

---

## Verification & Contributing

```bash
npm run check                  # Syntax checks across scripts & tests
npm test                       # Unit & regression suite (75 tests)
agy plugin validate --strict . # Strict Antigravity manifest check
```

Automated checks cover CLI syntax, unit/regression logic (75 tests), and plugin manifest validation. Visual checks in `board.html` and rendered GitHub pages stay manual in a browser.

## License

[MIT](./LICENSE) © delvagestio
