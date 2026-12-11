<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="96" height="96">
</p>

<h1 align="center">Fullstack Studio</h1>

<p align="center">
  A 100% local, offline, zero-dependency agent skill that guides an AI coding agent through the full software lifecycle: planning, frontend, backend, integration, testing and deploy.
</p>

## Overview

Fullstack Studio is an agent skill (a `SKILL.md` plus references, templates and a Node.js CLI). It turns a raw idea or an existing repository into a structured, six-stage workflow and renders everything in one interactive, self-contained `board.html`. No subscription, no cloud service and no npm install are required.

> [!TIP]
> All skill instructions, stage guides, templates, JSON schemas, CLI output, and the `board.html` workspace UI are written in English. Your AI agent automatically replies and drafts project-specific content in whatever language you use in chat.

## Features

- **Six-stage workflow:** Planning, Frontend Prototype, Frontend Code, Backend, Integration, Testing, Deploy. Stage guides load on demand to save tokens.
- **Interactive board (`board.html`):** one offline HTML file with a Dark, Light or System theme.
  - **Roadmap:** phases and features with animated wires, free drag and move, and an Auto Align button.
  - **Tech Stack:** n8n-style node canvas with original brand logos and plain-language explanations.
  - **ERD:** relationship-colored table cards, drag and move, Auto Align, and per-table notes.
  - **Kanban:** Task Created, In Progress, Task Done and Task Failed, with transition animations.
  - **Design:** renders Stitch prototype screens automatically from `.stitch/designs/`.
  - PRD and codebase wiki live in a collapsible sidebar. The last opened tab is restored on refresh.
- **Atomic task CLI:** start, complete, fail and retry tasks. A failed task is diagnosed, fixed and moved back to In Progress automatically.
- **Self-improvement log:** lessons are recorded to `lessons.json` and can sync to a memory service.
- **Safe by default:** the indexer skips `.env*`, keys and build output.

## Requirements

- Node.js 18 or newer
- An agent that supports `SKILL.md` skills (for example Antigravity, Claude Code or Codex)
- Optional: [Stitch MCP](https://stitch.withgoogle.com) for the Design tab
- Optional: a memory MCP such as Supermemory for lesson sync

## Installation

Copy this folder into your agent skills directory:

```bash
# Antigravity (Windows PowerShell)
git clone https://github.com/delvagestio/fullstack-studio "$env:USERPROFILE\.gemini\config\skills\fullstack-studio"

# macOS / Linux
git clone https://github.com/delvagestio/fullstack-studio "$HOME/.gemini/config/skills/fullstack-studio"
```

Or use the skills installer: `npx skills add delvagestio/fullstack-studio`.

### Recommended: Install the `anti-slop` Companion Skills Together

For the best UI, UX, copywriting, and code-hygiene output in Stage 2 and beyond, we strongly recommend installing [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) alongside Fullstack Studio:

```bash
npx skills add miqdadbadjuber/anti-slop
# or via its interactive installer:
npx antislop-ai
```

## Usage

Ask your agent to use `/fullstack-studio` in a project folder, or call the CLI directly from the project root:

```bash
node path/to/fullstack-studio/scripts/studio.mjs init --name "My App"
node path/to/fullstack-studio/scripts/studio.mjs board
```

Open `.studio/board.html` in any browser.

## CLI reference

| Command | Purpose |
| --- | --- |
| `init [--name "App"]` | Create the `.studio/` workspace |
| `index [--if-changed] [--json]` | Two-stage local code scan |
| `prd --outline` / `prd --section <n>` | Read the PRD cheaply |
| `roadmap [--json]` | Sync Roadmap and render the board |
| `board` | Re-render `board.html` |
| `validate` / `status [--json]` | Validate and summarize the project |
| `next [--json]` / `get <ref>` | Pick or inspect tasks |
| `start` / `complete` / `fail` / `retry` / `reset <ref>` | Manage the task lifecycle |
| `lesson add ...` | Record a self-improvement lesson |

## Repository layout

```
SKILL.md              Skill entry point
references/           Stage guides, loaded on demand
resources/            PRD, AGENTS and prompt templates plus JSON schemas
scripts/              studio.mjs CLI and board renderers
assets/logo.svg       Project logo
```

## Companion Skills & Optional Integrations

### Recommended Companion Suite: `anti-slop` ([miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop))

[miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) equips AI coding agents with strict rules to filter out generic AI-generated UI designs ("AI slop"), bland marketing copy, accessibility oversights, mobile overflow bugs, and redundant code comments. It is intentionally kept separate rather than redistributed in this repository so you always receive upstream updates directly. When installed, Fullstack Studio automatically integrates its sub-skills during Stage 2 (and skips silently if absent):

| Companion Skill | Role in Fullstack Studio |
| --- | --- |
| `antislop` (core) | Resolves `during` vs. `after` mode and enforces anti-AI-slop baseline rules |
| `antislop-ui` | Stage 2B visual hierarchy, color tokens, spacing, components, and motion |
| `antislop-human` | Stage 2B contrast checks, keyboard navigation, focus rings, and interactive states |
| `antislop-layoutmobile` | Stage 2B mobile-first reflow, tap targets, and overflow prevention |
| `antislop-copywriting` | Stage 2B+ plain, authentic interface copy, headings, and CTAs |
| `antislop-code` | Stage 2B+ code comment hygiene without altering functional logic |
| `antislop-pixel` | Stage 2A optional 1:1 UI reproduction or design spec extraction from screenshots or links |

### Other Optional Integrations

- **[Stitch MCP](https://stitch.withgoogle.com):** Generates visual prototypes from `DESIGN.md` that automatically render inside the `Design` tab of `board.html`.
- **Additional UI polish skills (`impeccable`, `design-taste-frontend`):** Optional design critique and landing-page polish passes in Stage 2B if installed.
- **Memory MCP (e.g. Supermemory):** Optional cross-session sync for self-improvement entries recorded by `studio.mjs lesson add`.

## Contributing

Issues and pull requests are welcome. Run `node --check` on each file in `scripts/` before submitting.

## License

[MIT](./LICENSE)
