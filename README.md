<div align="center">

<img src="./assets/logo.svg" width="84" alt="Fullstack Studio" />

# Fullstack Studio

**A local-first plugin for planning, designing and shipping software with coding agents.**

[![Release](https://img.shields.io/github/v/release/delvagestio/fullstack-studio?style=flat-square&color=147768)](https://github.com/delvagestio/fullstack-studio/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/delvagestio/fullstack-studio/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/delvagestio/fullstack-studio/actions/workflows/ci.yml)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-417e38?style=flat-square)](https://nodejs.org/)
[![MIT](https://img.shields.io/badge/license-MIT-374151?style=flat-square)](./LICENSE)

![Antigravity](https://img.shields.io/badge/Antigravity-315CCE?style=for-the-badge)
![Claude Code](https://img.shields.io/badge/Claude_Code-A64528?style=for-the-badge)
![Codex](https://img.shields.io/badge/Codex-11695C?style=for-the-badge)
![Cursor](https://img.shields.io/badge/Cursor-222222?style=for-the-badge)

[Quick start](#quick-start) · [Feature tour](#feature-tour) · [CLI](#cli) · [Engineering guides](#engineering-guides) · [Changelog](./CHANGELOG.md)

</div>

![Orbit roadmap with room reservations, team calendar and analytics milestones](./assets/screenshots/roadmap.png)

Fullstack Studio keeps the product brief, screen approvals, implementation tasks and verification evidence in your project. Open the board to review decisions, then use your coding agent or the CLI to move work forward. Switch agents without rebuilding the plan from chat history.

## Quick start

With **Node.js 18+** and Git installed, preview the installer first. This example installs only the core plugin for Codex.

```sh
npx --yes github:delvagestio/fullstack-studio --agent codex --no-stitch --no-antislop --dry-run
npx --yes github:delvagestio/fullstack-studio --agent codex --no-stitch --no-antislop
```

Replace `codex` with `antigravity`, `claude`, `cursor` or a comma-separated list. Follow the installer’s reload or trust instructions. Open your project and ask the agent:

> Use Fullstack Studio to plan a room booking app. Ask me how to handle overlapping bookings, draft the requirements and show me the roadmap before writing code.

<details>
<summary>Run the board directly from a checkout</summary>

From the plugin repository root, point `STUDIO` at the CLI before changing to your project directory:

```sh
STUDIO="$PWD/skills/fullstack-studio/scripts/studio.mjs"
cd /path/to/your-project
node "$STUDIO" init --name "Orbit" --compact
node "$STUDIO" watch --open
```

In PowerShell, use `$STUDIO = (Resolve-Path ./skills/fullstack-studio/scripts/studio.mjs).Path`. Skip `init` for an existing Studio project. `watch` serves the board on loopback with live updates. For a static copy, run `node "$STUDIO" board` and open `.studio/board.html`.

</details>

## Feature tour

The board opens on **Roadmap**. Use **Home** to jump between four workspaces. The Orbit screenshots use sample booking data. Select any image to inspect the full-size view.

### Plan

| **Project overview** | **Requirements history** |
| :--- | :--- |
| ![Project overview](./assets/screenshots/home.png) | ![Requirements history](./assets/screenshots/06-prd-versions.png) |
| See how many screens are approved and how many tasks are complete. | Compare PRD versions before changing a requirement. |

| **Flow graph** | **BPMN lanes** |
| :--- | :--- |
| ![Flow graph](./assets/screenshots/workflow.png) | ![BPMN lanes](./assets/screenshots/lanes.png) |
| Follow a booking from room search to guest notification. Switch between the existing process and scanned app flow. | Review the same process by participant to spot handoffs. |

| **Architecture** | **Database relationships** |
| :--- | :--- |
| ![Architecture](./assets/screenshots/03-architecture.png) | ![Database relationships](./assets/screenshots/04-erd.png) |
| Trace connections between the client, API, services and storage. | Inspect keys and relationships before exporting SQL. |

### Design

![Design Canvas with a targeted request to show the next available time for each room](./assets/screenshots/point.png)

**Point and Edit** turns a selected location and your instructions into an agent brief. Here, the request adds availability beside each room without hiding capacity. The canvas does not rewrite the screen on click.

| **Reference comparison** | **Prototype navigation** |
| :--- | :--- |
| ![Reference comparison](./assets/screenshots/compare.png) | ![Prototype navigation](./assets/screenshots/preview.png) |
| Compare a screen with a reference or snapshot. Approval belongs to the reviewed version; editing the source invalidates it. | Link Explore to Calendar and walk through the screens before implementing booking logic. |

| **Prototype canvas** | **Design tokens** |
| :--- | :--- |
| ![Prototype canvas](./assets/screenshots/07-design-stitch.png) | ![Design tokens](./assets/screenshots/08-design-system.png) |
| Inspect HTML prototypes at different viewport sizes in Classic view. | Review the palette and adjust color tokens before handoff. |

Start with local HTML. [Brand identity](./skills/fullstack-studio/references/brand-identity.md) is optional, as are Foldline, FigCraft and Google Stitch. Cloud integrations are not required to use the board. See the [workspace guide](./skills/fullstack-studio/references/workspace.md) for snapshots, variations and live review.

### Build

| **Implementation board** | **Parallel work** |
| :--- | :--- |
| ![Implementation board](./assets/screenshots/kanban.png) | ![Parallel work](./assets/screenshots/05-kanban-swarm.png) |
| Filter work by milestone or epic and inspect tasks in progress. | Review worker assignments. Declare file boundaries before running tasks concurrently. |

| **Decision records** | **Task details** |
| :--- | :--- |
| ![Decision records](./assets/screenshots/09-wiki-adr.png) | ![Task details](./assets/screenshots/10-light-theme-drawer.png) |
| Keep architecture decisions and project notes alongside the implementation. | Inspect an individual task without leaving the board. |

**Change impact:** If a booking now needs multiple rooms, preview which linked artifacts need review. The [impact tool](./skills/fullstack-studio/references/impact.md) follows recorded dependencies. Applying an approved preview flags work for review rather than rewriting the documents.

### Ship

| **Verification checks** | **Behavioral reviews** |
| :--- | :--- |
| ![Verification checks](./assets/screenshots/11-governance-verification.png) | ![Behavioral reviews](./assets/screenshots/12-behavioral-reviews.png) |
| Inspect required artifacts and recorded test evidence before release. | Record whether the implementation satisfies each requirement, including gaps and exceptions. |

Use the [delivery tools](./skills/fullstack-studio/references/delivery.md) to generate a starter foundation, draft test outlines and walk through acceptance cases. A generated outline is not a passing test. Record the observed result separately.

## CLI

Run these from an initialized project using the `STUDIO` path above.

```sh
node "$STUDIO" doctor --compact       # Check project health
node "$STUDIO" next --compact         # Find the next task
node "$STUDIO" validate --compact     # Validate task data and inspect PRD warnings
node "$STUDIO" design --readiness     # Check screen approvals
node "$STUDIO" gate --stage 6         # Inspect release readiness
```

### Project files

| Source | Purpose |
| :--- | :--- |
| `.studio/PRD.md`, `.studio/adr/`, `.studio/wiki/` | Requirements, decisions and notes |
| `.studio/workflow.json`, `.studio/techstack.json`, `.studio/erd.json` | Process, architecture and data model |
| `DESIGN.md`, `.studio/prototypes/` | Design rules and screen sources |
| `.studio/tasks.json` | Backlog, task status and execution history |
| `.studio/board.html` | Generated view, not the source to edit |

The generated board can contain private documents and prototype content. Review it before sharing. Local storage does not change the data policies of your agent or external integrations.

## Engineering guides

The four workspaces group the underlying engineering stages. Use the stage guides for the checks and handoffs behind each view.

| Stage | Goal | Guide (Loaded On Demand) |
| --- | --- | --- |
| **1A. Discovery** | Repo health scan, rebuild boundaries, PRD Ch. 1–4 & 7 | [stage-1a-discovery.md](./skills/fullstack-studio/references/stage-1a-discovery.md) |
| **1B. Architecture** | Layer-by-layer stack & hosting choice, commented ERD, ADRs, PRD Ch. 6 | [stage-1b-architecture.md](./skills/fullstack-studio/references/stage-1b-architecture.md) |
| **1C. Design** | Taste dials, WCAG-AA palette, component/icon choice, `DESIGN.md` | [stage-1c-design.md](./skills/fullstack-studio/references/stage-1c-design.md) |
| **1D. Backlog** | Atomic Epics -> Stories -> Sub-tasks, single-command `check --stage 1` | [stage-1d-backlog.md](./skills/fullstack-studio/references/stage-1d-backlog.md) |
| **2–4. Build** | FigCraft/Stitch/manual prototypes (2A), mock UI (2B), backend (3), integration (4) | [stage-build.md](./skills/fullstack-studio/references/stage-build.md) |
| **5–6. Verify & Release** | Testing, bounded recovery, Web Launch, `SEC-*`/`PD-*` gates, handoff | [stage-verify-release.md](./skills/fullstack-studio/references/stage-verify-release.md) |

The [enterprise profile](./skills/fullstack-studio/references/enterprise-governance.md) adds three specifications under `docs/specs/`: `01-requirements.md`, `02-architecture-api.md` and `03-ops-release.md`. They are not required for standard projects.

## Contributing

Run `npm run check` and `npm test` from the repository root. For board changes, include a screenshot with sample data and describe which interactions you verified.

## License

[MIT](./LICENSE) © delvagestio
