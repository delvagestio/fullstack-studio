<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="96" height="96">
</p>

<h1 align="center">Fullstack Studio</h1>

<p align="center">
  A 100% local, offline, zero-dependency agent skill that guides an AI coding agent through the full software lifecycle: planning, frontend, backend, integration, testing and deploy.
</p>

## Overview

Fullstack Studio is an agent skill (a `SKILL.md` plus references, templates and a Node.js CLI). It turns a raw idea or an existing repository into a structured, six-stage workflow and renders everything in one interactive, self-contained `board.html`. No paid subscription and no npm install are required. The CLI and interactive board run 100% locally offline, while Google Stitch MCP is required for Stage 2A visual UI prototyping.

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

- **Node.js 18 or newer** (powers `scripts/studio.mjs` with zero npm dependencies)
- **An AI coding agent that supports `SKILL.md` skills** (for example Antigravity, Claude Code, Cursor, or Codex)
- **[Google Stitch MCP](https://stitch.withgoogle.com) (Required):** Required for Stage 2A visual prototyping (`DESIGN.md` -> Stitch screens -> automatic rendering in the `Design` tab of `board.html`). See [Stitch MCP Setup (Required)](#stitch-mcp-setup-required) below.
- **Optional:** A memory MCP such as Supermemory for cross-session self-improvement lesson sync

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

## Stitch MCP Setup (Required)

Fullstack Studio requires **Google Stitch MCP** so your agent can turn `DESIGN.md` into visual screen prototypes during Stage 2A and display them automatically inside `.studio/board.html`.

### Step 1: Generate a Stitch API Key

1. Open [stitch.withgoogle.com](https://stitch.withgoogle.com) and sign in with your Google account.
2. Click your profile picture in the top-right corner, then open **Stitch settings**.
3. Scroll to the **API Keys** section and click **Create Key**.
4. Copy the generated key right away and store it securely (Stitch only displays the key once).

### Step 2: Add Stitch MCP to Your AI Agent

Choose your AI coding tool below and add the Stitch MCP configuration:

- **Antigravity:** Open `~/.gemini/config/mcp_config.json` (on Windows: `%USERPROFILE%\.gemini\config\mcp_config.json`, or go to *Agent Panel -> MCP Servers -> Manage MCP Servers -> View raw config*) and add:

```json
{
  "mcpServers": {
    "StitchMCP": {
      "serverUrl": "https://stitch.googleapis.com/mcp",
      "headers": {
        "X-Goog-Api-Key": "YOUR_STITCH_API_KEY"
      }
    }
  }
}
```

- **Claude Code (CLI):** Run this command in your terminal:

```bash
claude mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: YOUR_STITCH_API_KEY" -s user
```

- **Cursor / Generic MCP JSON** (`.cursor/mcp.json` or `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "stitch": {
      "type": "remote",
      "url": "https://stitch.googleapis.com/mcp",
      "headers": {
        "X-Goog-Api-Key": "YOUR_STITCH_API_KEY"
      }
    }
  }
}
```

> [!CAUTION]
> Always replace `YOUR_STITCH_API_KEY` with your real key and never commit API keys or local MCP config files to Git.

<details>
<summary>Alternative: Using Google Cloud OAuth proxy (for setups that do not use an API key)</summary>

If your environment requires Google Cloud OAuth instead of an API key, authenticate with the Google Cloud CLI (`gcloud auth application-default login`, `gcloud config set project YOUR_PROJECT_ID`, and `gcloud services enable stitch.googleapis.com --project=YOUR_PROJECT_ID`), then configure the local proxy in `mcp_config.json` (use `"npx.cmd"` on Windows):

```json
{
  "mcpServers": {
    "StitchMCP": {
      "command": "npx",
      "args": ["-y", "@_davideast/stitch-mcp@latest", "proxy"],
      "env": {
        "STITCH_USE_SYSTEM_GCLOUD": "1",
        "GOOGLE_CLOUD_PROJECT": "YOUR_PROJECT_ID"
      }
    }
  }
}
```

</details>

### Step 3: Restart and Verify the Connection

1. Restart your IDE or CLI (or reload MCP servers).
2. Ask your AI agent: `"List my Google Stitch projects."`
3. If the agent returns your Stitch projects (or an empty list without authentication errors), Stitch MCP is ready for Fullstack Studio Stage 2A.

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

- **Additional UI polish skills (`impeccable`, `design-taste-frontend`):** Optional design critique and landing-page polish passes in Stage 2B if installed.
- **Memory MCP (e.g. Supermemory):** Optional cross-session sync for self-improvement entries recorded by `studio.mjs lesson add`.

## Contributing

Issues and pull requests are welcome. Run `node --check` on each file in `scripts/` before submitting.

## License

[MIT](./LICENSE)
