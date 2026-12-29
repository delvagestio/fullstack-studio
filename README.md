<div align="center">

<img src="./assets/logo.svg" width="64" alt="" />

# Fullstack Studio

Plan, prototype and track software projects with your coding agent.

![Antigravity](https://img.shields.io/badge/Antigravity-334155?style=flat-square)
![Claude Code](https://img.shields.io/badge/Claude_Code-334155?style=flat-square)
![Codex](https://img.shields.io/badge/Codex-334155?style=flat-square)
![Cursor](https://img.shields.io/badge/Cursor-334155?style=flat-square)

</div>

![Orbit roadmap showing room reservations, team calendars and space analytics](./assets/screenshots/roadmap.png)

Fullstack Studio keeps requirements, prototypes, tasks and test evidence in your repository. Open the local board to review progress or switch agents without losing project context.

## Quick start

Install with Node.js 18+ and Git. Replace `codex` with `claude`, `cursor` or `antigravity` as needed.

```sh
npx --yes github:delvagestio/fullstack-studio --agent codex --no-stitch --no-antislop
```

Follow the installer prompts, then open your project and ask your agent:

> Use Fullstack Studio to plan Orbit, a room booking app. Ask how to handle overlapping reservations, then show me the roadmap before writing code.

## Workflow

- **Plan** · Define requirements, map the workflow and model the database.
- **Design** · Compare prototypes, request edits and approve screen versions.
- **Build** · Track implementation tasks and dependencies on the Kanban board.
- **Ship** · Review test evidence, acceptance criteria and release readiness.

<details>
<summary>Orbit · Design canvas</summary>

![Orbit room search, booking calendar and usage screens with a targeted edit request](./assets/screenshots/point.png)

</details>

<details>
<summary>Orbit · Kanban board</summary>

![Orbit booking tasks grouped by implementation status](./assets/screenshots/kanban.png)

</details>

## Guides

<details>
<summary>Enterprise specifications</summary>

The [enterprise profile](./skills/fullstack-studio/references/enterprise-governance.md) adds `01-requirements.md`, `02-architecture-api.md` and `03-ops-release.md` under `docs/specs/`.

</details>

[Workspace](./skills/fullstack-studio/references/workspace.md) · [Change impact](./skills/fullstack-studio/references/impact.md) · [Testing and UAT](./skills/fullstack-studio/references/delivery.md) · [Changelog](./CHANGELOG.md) · [MIT license](./LICENSE)
