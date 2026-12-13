<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="96" height="96">
</p>

<h1 align="center">Fullstack Studio</h1>

<p align="center">
  A 100% local, offline, zero-dependency agent skill that guides an AI coding agent through the full software lifecycle: planning, frontend, backend, integration, testing and deploy.
</p>

## Overview

Fullstack Studio is a **multi-platform native plugin** for **Antigravity**, **Claude Code**, **OpenAI Codex**, and **Cursor** (and can also run as a standalone `SKILL.md` bundle) with references, templates, workspace rules, a multi-platform `SessionStart` auto-watch hook, and a zero-dependency Node.js CLI. It turns a raw idea or an existing repository into a structured, six-stage workflow and renders everything in one interactive, self-contained `board.html`. No paid subscription and no npm install are required. The CLI and interactive board run 100% locally offline, while Google Stitch MCP is required for Stage 2A visual UI prototyping.

> [!TIP]
> All skill instructions, stage guides, templates, JSON schemas, CLI output, and the `board.html` workspace UI are written in English. Your AI agent automatically replies and drafts project-specific content in whatever language you use in chat.

## Workspace Preview

Below is a sample showcase of `.studio/board.html` generated from a dummy SaaS project (`PulseOps SaaS`) showing each interactive tab and theme:

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/01-roadmap.png"><img src="./assets/screenshots/01-roadmap.png?v=3" alt="Roadmap tab preview" width="100%" /></a>
      <br />
      <strong>Roadmap</strong>
      <br />
      <sub>Horizontal Epic &times; Milestone matrix over a dotted workflow canvas with animated flow wires, milestone status filters, free drag-and-move, and Auto Align.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/02-techstack.png"><img src="./assets/screenshots/02-techstack.png?v=3" alt="Architecture diagram tab preview" width="100%" /></a>
      <br />
      <strong>Architecture</strong>
      <br />
      <sub>Architecture layer node graph with original brand logos, animated connection wires, and plain-language explanations.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/03-erd.png"><img src="./assets/screenshots/03-erd.png?v=3" alt="ERD tab preview" width="100%" /></a>
      <br />
      <strong>ERD</strong>
      <br />
      <sub>Relational database cards with cluster color coding, animated cardinality wires, key badges (<code>PK</code>/<code>FK</code>/<code>UQ</code>), and column inspector notes.</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/04-kanban.png"><img src="./assets/screenshots/04-kanban.png?v=3" alt="Kanban tab preview" width="100%" /></a>
      <br />
      <strong>Kanban &amp; Studio Crew Robots</strong>
      <br />
      <sub>Animated Studio Coordinator and specialist robot avatars with live dispatch beams, collapsed icon rail, 4-column Kanban board, and automatic retry recovery.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/05-design.png"><img src="./assets/screenshots/05-design.png?v=3" alt="Design tab preview" width="100%" /></a>
      <br />
      <strong>Design (Stitch Prototypes)</strong>
      <br />
      <sub>Automatically renders desktop and mobile Stage 2A Stitch screens from <code>.stitch/designs/</code> alongside full-screen preview and <code>DESIGN.md</code>.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/06-light-drawer.png"><img src="./assets/screenshots/06-light-drawer.png?v=3" alt="Light theme and PRD versions preview" width="100%" /></a>
      <br />
      <strong>Light Theme &amp; App-Synced PRD</strong>
      <br />
      <sub>Light &amp; Dark theming with live SSE sync, collapsible Project Contents tree, bottom Theme &amp; Motion controls, and PRD version history synced to app versions.</sub>
    </td>
  </tr>
</table>

## Features

- **Six-stage workflow:** Planning, Frontend Prototype, Frontend Code, Backend (with early CI/CD setup), Integration, Testing, Deploy. Stage guides load on demand, with explicit fresh-session Context Packs to prevent context poisoning.
- **Interactive board (`board.html`):** one offline HTML file with a Dark, Light, or System theme unified over a subtle dot-grid workflow canvas and crisp WCAG AA node cards.
  - **Roadmap:** horizontal Epic × Milestone swimlane matrix linking Epics, User Stories, Sprint 0 foundations, and Sub-tasks across Milestone columns with animated flow wires, `Revision`/`Rev` badges, status filters, free drag and move, Auto Align, and an `Open in PRD` drawer shortcut.
  - **Architecture:** topology-aware architecture node canvas (adapting between `fullstack-server`, `baas-serverless`, `monolith-ssr`, `static-site`, and `local-first`) with 50+ brand icons and plain-language explanations, backed by an 8-preset PRD consultation catalog and tracked Architecture Decision Records (`ADR`).
  - **ERD:** relationship-colored table cards with plain-language table summaries in `Plain View`, self-relation & parallel multi-relation wire routing, table filters (`All`/`Connected`/`Isolated`), integrity status pill (`erd --check`), baseline SQL DDL preview drawer, table indexes, `ON DELETE` rules, clickable relation jump links, drag and move, Auto Align, and `#cntErd` search hits.
  - **Kanban & Studio Crew Arena:** Sub-task Created, In Progress, Sub-task Done, and Sub-task Failed columns with transition animations, **Studio Crew & Subagent Arena** (compact standby bar that expands automatically when work is active, delegating colored SVG beams from **Studio Coordinator** to 12 distinct interactive animated robot specialists — Frontend, Backend, Full-Stack, Mobile, DevOps/Cloud, QA/Test, AI/ML, Game, Data Analyst, Analytics Engineer, BI Developer, Data Engineer — with click-to-filter Kanban cards, live elapsed timers, >20m stale alerts, full failed-task recovery list, interactive stat filters, worker/type filters, `Tests Verified` / `Sprint 0` badges, and Definition of Done test enforcement).
  - **Accessibility, Touch & Collapsible Contents Panel:** Unified 7-view lifecycle navigation (`PRD` to `Wiki`, plus `ADR` in Documents) with a collapsible Table-of-Contents right sidebar (`Plan` with PRD + ADR + Codebase Wiki + DESIGN.md + ERD + Design Pages, expandable `Architecture` breakdown with brand icons, `Roadmap`, `Kanban Sub-tasks`, and `Deploy`, top `?` shortcuts trigger, and a pinned bottom `Theme` + `Motion` toggle + `Plain View` preferences panel), WCAG AA dark/light/system contrast tokens over a unified dotted workflow canvas, Pointer Events touch panning/pinch-zoom/node-dragging, 44px mobile touch targets with a dismissible mobile drawer scrim, draft-safe SSE updates, and Keyboard Shortcuts (`1`–`7`, `/`, `]`, `Escape`).
  - **Design:** renders Stitch prototype screens automatically from `.stitch/designs/` with Stitch sync status detection, device filters, `Full Preview` Previous/Next + keyboard navigation, per-screen inline revision notes, visual color swatches with WCAG contrast badges, and an interactive `DESIGN.md` workspace.
  - PRD, ADRs, and codebase wiki live in a collapsible sidebar with an interactive 7-chapter PRD workspace (sticky Table of Contents, compact dropdown version selector synced directly with the active application version such as `Version 0.2.1`, full-text search highlighting, and inline per-chapter revision notes). The last opened tab is restored on refresh.
  - **Stage 1.6 Business & Anti-Slop `DESIGN.md`:** Generates, revises (`design --revise`), and validates a business-aligned `DESIGN.md` (PRD goals, personas, WCAG 2.1 contrast math, and `miqdadbadjuber/anti-slop` guardrails) before pushing to Google Stitch MCP in Stage 2A.
  - **Milestone & Spec Sync Discipline:** Keeps bug fixes and refinements in their existing Epic Milestone (`kind: "revision"`), separates initial setup into `kind: "foundation"`, advances Roadmap Milestones only when adding new Epics, keeps `.studio/PRD.md`, `.studio/adr/`, and `DESIGN.md` updated on revisions, and updates `.studio/erd.json` whenever database schema changes are required.
- **Parallel subagent dispatch:** `next --parallel` and `start --parallel --agent` run independent tasks concurrently across 2–4 subagents with file-collision guards.
- **Real-time watch mode (`watch`):** local SSE server (`http://127.0.0.1:4173`) pushes state updates straight to `board.html` so Kanban cards and active subagents update live without refreshing.
- **Atomic task CLI:** start, complete, fail and retry tasks. A failed task is diagnosed, fixed and moved back to In Progress automatically.
- **Self-improvement log:** lessons are recorded to `lessons.json` and can sync to a memory service.
- **Safe by default:** the indexer skips `.env*`, keys and build output.

## Requirements

- **Node.js 18 or newer** (powers `scripts/studio.mjs` and the cross-platform `SessionStart` auto-watch hook with zero npm dependencies)
- **A supported AI coding agent:** native plugin support for **Antigravity**, **Claude Code**, **OpenAI Codex**, and **Cursor**, or standalone `SKILL.md` support via `npx skills`
- **[Google Stitch MCP](https://stitch.withgoogle.com) (Required):** Required for Stage 2A visual prototyping (`DESIGN.md` -> Stitch screens -> automatic rendering in the `Design` tab of `board.html`). See [Stitch MCP Setup (Required)](#stitch-mcp-setup-required) below.
- **Optional:** A memory MCP such as Supermemory for cross-session self-improvement lesson sync

## Installation

### Quick Install: 1 Command or 1 Prompt (Recommended)

Use either **1 terminal command** or **1 prompt** inside your AI coding agent to install **Fullstack Studio**, configure multi-agent `SessionStart` auto-watch hooks, and install the recommended **`miqdadbadjuber/anti-slop`** companion skills in a single pass.

#### Option A: 1-Command Installer (Windows, macOS, Linux)

```bash
# Auto-detects Antigravity, Claude Code, OpenAI Codex, and Cursor,
# installs Fullstack Studio + auto-watch hooks + miqdadbadjuber/anti-slop
npx --yes github:delvagestio/fullstack-studio
```

If you already have a Google Stitch API key from [stitch.withgoogle.com](https://stitch.withgoogle.com), include it in the same command to wire Stitch MCP automatically too:

```powershell
# Windows PowerShell (Fullstack Studio + anti-slop + Stitch MCP in 1 command)
$env:STITCH_API_KEY="YOUR_STITCH_API_KEY"; npx --yes github:delvagestio/fullstack-studio
```

```bash
# macOS / Linux (Fullstack Studio + anti-slop + Stitch MCP in 1 command)
STITCH_API_KEY="YOUR_STITCH_API_KEY" npx --yes github:delvagestio/fullstack-studio
```

Useful installer flags:
- `--agent antigravity,claude,codex,cursor` or `--agent all` — target specific agents instead of auto-detection
- `--use-env-ref` — for OpenAI Codex, store `[mcp_servers.stitch.env_http_headers]` pointing to `STITCH_API_KEY` instead of writing the literal key
- `--no-antislop` / `--no-stitch` — skip companion skills or Stitch MCP auto-configuration
- `--dry-run` — preview what would be installed without modifying files

#### Option B: 1-Prompt Install (Paste into Any AI Agent)

Open Antigravity, Claude Code, OpenAI Codex, or Cursor and send this single prompt:

```text
Install Fullstack Studio together with its recommended anti-slop companion skills in one step by running:
npx --yes github:delvagestio/fullstack-studio
Then run `studio.mjs doctor --json` from the newly installed plugin directory, tell me which AI agents and hooks are active, and if Google Stitch MCP is not configured yet, guide me through adding STITCH_API_KEY from https://stitch.withgoogle.com (plus mention optional polish tools like `impeccable` or Supermemory MCP).
```

---

### Manual / Per-Agent Installation

If you prefer installing manually for one specific tool:

#### 1. Antigravity Plugin (Zero-Config Auto-Watch)

```powershell
# Windows PowerShell
git clone https://github.com/delvagestio/fullstack-studio "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio"
agy plugin validate --strict "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio"
```

```bash
# macOS / Linux
git clone https://github.com/delvagestio/fullstack-studio "$HOME/.gemini/config/plugins/fullstack-studio"
agy plugin validate --strict "$HOME/.gemini/config/plugins/fullstack-studio"
```

Antigravity automatically loads `plugin.json`, `hooks.json` (`SessionStart` auto-watch), `rules/AGENTS.md`, and `skills/fullstack-studio/` together.

#### 2. Claude Code Plugin

Install directly via Claude Code's plugin marketplace commands (powered by `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, and `hooks/claude-hooks.json`):

```text
/plugin marketplace add delvagestio/fullstack-studio
/plugin install fullstack-studio@delvagestio-fullstack-studio
```

Or load a local clone directly for testing:

```bash
claude --plugin-dir ./fullstack-studio
```

#### 3. OpenAI Codex Plugin

Install via Codex CLI marketplace commands (powered by `.agents/plugins/marketplace.json`, `.codex-plugin/plugin.json`, and `hooks/codex-hooks.json`):

```bash
codex plugin marketplace add delvagestio/fullstack-studio
codex plugin add fullstack-studio@delvagestio-fullstack-studio
```

Or use the universal 1-command installer (`npx --yes github:delvagestio/fullstack-studio --agent codex`) so it clones into Codex's plugin directory, links `skills/fullstack-studio` into `~/.agents/skills/`, registers `~/.agents/plugins/marketplace.json`, and configures `~/.codex/hooks.json`:

```powershell
# Windows PowerShell (manual local clone fallback)
git clone https://github.com/delvagestio/fullstack-studio "$env:USERPROFILE\.codex\plugins\fullstack-studio"
```

```bash
# macOS / Linux (manual local clone fallback)
git clone https://github.com/delvagestio/fullstack-studio "$HOME/.codex/plugins/fullstack-studio"
```

> [!NOTE]
> Codex desktop and CLI require explicit user trust approval before executing plugin lifecycle hooks (`hooks/codex-hooks.json`). Open `/plugins` in Codex and approve the trust prompt when asked so `SessionStart` auto-watch runs automatically.

#### 4. Cursor Plugin

Clone into your local Cursor plugins folder (powered by `.cursor-plugin/plugin.json`, `cursor-rules/fullstack-studio.mdc`, and `hooks/cursor-hooks.json`):

```powershell
# Windows PowerShell
git clone https://github.com/delvagestio/fullstack-studio "$env:USERPROFILE\.cursor\plugins\local\fullstack-studio"
```

```bash
# macOS / Linux
git clone https://github.com/delvagestio/fullstack-studio "$HOME/.cursor/plugins/local/fullstack-studio"
```

Then open the Cursor command palette (`Ctrl+Shift+P` / `Cmd+Shift+P`), run **`Developer: Reload Window`**, and verify under **Customize / Plugins**.

#### 5. Standalone Skill (`npx skills`)

If you prefer installing only the skill layer globally via `npx skills`:

```bash
npx skills add delvagestio/fullstack-studio -g
```

Then run `setup` once targeting your agent to safely merge the `SessionStart` auto-watch hook without overwriting existing config entries (`--hook-target` supports `antigravity`, `claude`, `cursor`, and `codex`; pass `--remove` to cleanly remove only this hook later):

```powershell
# Windows PowerShell (replace antigravity with claude, cursor, or codex as needed)
node "$env:USERPROFILE\.agents\skills\fullstack-studio\scripts\studio.mjs" setup --hook-target antigravity
```

```bash
# macOS / Linux (replace antigravity with claude, cursor, or codex as needed)
node "$HOME/.agents/skills/fullstack-studio/scripts/studio.mjs" setup --hook-target antigravity
```

### Verify & Install Companion Resources (`doctor` and `setup`)

Fullstack Studio declares Google Stitch MCP and `miqdadbadjuber/anti-slop` in [`skills/fullstack-studio/resources/dependencies.json`](./skills/fullstack-studio/resources/dependencies.json) (with a copyable MCP config at [`skills/fullstack-studio/resources/stitch-mcp-template.json`](./skills/fullstack-studio/resources/stitch-mcp-template.json)). Check what is already installed and configure missing pieces directly from the CLI:

```powershell
# Windows PowerShell (Antigravity plugin path; adjust root for Claude, Codex, Cursor, or standalone skills)
$STUDIO = "$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"

# 1. Inspect Node.js, Google Stitch MCP, anti-slop, and optional companions
node $STUDIO doctor

# 2. Install miqdadbadjuber/anti-slop companion skills globally in one command
node $STUDIO setup --with-antislop

# 3. Safely merge Stitch MCP into editor config without overwriting existing servers
# Supported --stitch-target values: antigravity (default), cursor, claude, codex
$env:STITCH_API_KEY="YOUR_STITCH_API_KEY"
node $STUDIO setup --with-stitch --stitch-target antigravity
```

```bash
# macOS / Linux
STUDIO="$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"
node "$STUDIO" doctor
node "$STUDIO" setup --with-antislop
STITCH_API_KEY="YOUR_STITCH_API_KEY" node "$STUDIO" setup --with-stitch --stitch-target antigravity
```

Or install `anti-slop` directly via `npx`:

```bash
npx --yes skills add miqdadbadjuber/anti-slop -g -y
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
      "url": "https://stitch.googleapis.com/mcp",
      "headers": {
        "X-Goog-Api-Key": "YOUR_STITCH_API_KEY"
      }
    }
  }
}
```

- **OpenAI Codex** (`~/.codex/config.toml` — supports reading `STITCH_API_KEY` from your shell via `env_http_headers`, or static `http_headers`):

```toml
[mcp_servers.stitch]
url = "https://stitch.googleapis.com/mcp"

[mcp_servers.stitch.env_http_headers]
"X-Goog-Api-Key" = "STITCH_API_KEY"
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
# Antigravity Plugin path (or ~/.gemini/config/skills/fullstack-studio/... for standalone skill installs)
node ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs init --name "My App"
node ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs board
```

Open `.studio/board.html` directly in any browser (toggle `Offline · Auto` for 5s auto-reload), or start the flicker-free real-time watch server:

```bash
node ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs watch --open
node ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs watch --status
node ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs stop
```

`--open` launches `http://127.0.0.1:4173` automatically in your default browser (if a watch instance is already healthy via `/api/health`, `.studio/.watch.json` prevents duplicate servers and tabs). Background watch servers automatically exit after 120 minutes idle with zero connected browser tabs (`--idle-minutes 0` disables idle shutdown), and can be stopped cleanly any time with `studio.mjs stop` or `watch --stop`. When working with an AI agent on any project that already has `.studio/`, the agent automatically starts `studio.mjs watch --open` in the background (auto-picking the next free port if `4173` is busy) and shares the `http://127.0.0.1:<port>` link.

### Auto-Launch on Every Session (`SessionStart` Hook)

- **Native Plugin installs (Antigravity, Claude Code, Codex, Cursor):** Zero manual hook copying is required. Each platform loads its own manifest and triggers `scripts/auto-watch-hook.mjs` on session start (`SessionStart` / `sessionStart`), automatically formatting its `stdout` JSON (`injectSteps` for Antigravity, `systemMessage` for Claude Code and Codex, `additional_context` for Cursor). Every run starts `studio.mjs watch --open` detached, reuses `.studio/.watch.json` so duplicate tabs never open, and skips non-`.studio/` folders silently.
- **Standalone Skill installs (Option 5):** Run `node <path>/scripts/studio.mjs setup` once to safely merge the `fullstack-studio-auto-watch` hook into `~/.gemini/config/hooks.json` without touching existing entries (or copy [`skills/fullstack-studio/resources/hooks-template.json`](./skills/fullstack-studio/resources/hooks-template.json)). Run `studio.mjs setup --remove` to remove only this hook later.

## CLI reference

| Command | Purpose |
| --- | --- |
| `init [--name "App"] [--mode new\|existing] [--no-ui \| --api-only] [--with-samples]` | Create `.studio/` with auto-detected `new` or `existing` mode and UI profile |
| `index [--if-changed] [--json]` | Two-stage local code scan (`pending.json` -> `summaries.json` progress) |
| `prd --outline` / `--section <n>` / `--check [--strict]` / `--revise <id> [--app-version <ver>]` / `--add-section <title>` / `--history` / `--versions` | Read, audit, version, or revise the 7-chapter business PRD |
| `design --detect` / `--init [--studio]` / `--outline` / `--revise <id>` / `--check [--strict]` / `--history` | Auto-detect CSS/Tailwind theme tokens, or generate, revise, and audit `DESIGN.md` |
| `techstack [--detect \| --sync] [--json]` | Inspect, auto-detect dynamic topology, or sync `.studio/techstack.json` |
| `erd [--detect \| --sync \| --check [--strict] \| --export-sql [--dialect postgres\|mysql\|sqlite] [--out <file>]]` | Auto-detect/sync Prisma, Drizzle, and SQL schemas, validate PK/FK integrity, or export DDL |
| `erd add-table` / `erd add-relation` | Add or update ERD tables and relations atomically without hand-editing JSON |
| `epic add` / `story add` / `subtask add` (aliases: `feature add`, `task add`) | Add Epics, structured User Stories (with Acceptance Criteria), and Sub-tasks (`feature`/`foundation`/`revision`) atomically |
| `adr [--init \| add --title "..." --decision "..." \| list]` | Initialize, record, and list Architecture Decision Records (`.studio/adr/` + `.studio/ADR.md`) |
| `context <subtask-ref\|epic-id> [--out <file>] [--json]` | Export a compact fresh-session Context Pack (`.studio/context/<ref>.md` with PRD, ERD, ADRs, AC, and DoD) |
| `gate [--stage 2a\|2b\|3\|4\|5\|6] [--skip-ui] [--strict] [--json]` | Evaluate mode-aware and UI-aware 6-stage workflow Quality Gates |
| `notes [--clear <key> \| --clear-all] [--json]` | Inspect or clear board feedback notes synced two-way from `.studio/notes.json` |
| `roadmap [--json]` | Sync `ROADMAP.md` (`Epic x Milestone Matrix`) and render the board |
| `board` | Re-render `board.html` |
| `watch [--port 4173] [--open] [--status] [--stop] [--idle-minutes 120]` | Start, inspect, or stop the live localhost SSE server |
| `stop [--json]` | Stop the active watch server cleanly and remove `.watch.json` |
| `doctor [--json]` | Check Node.js, Google Stitch MCP, and `anti-slop` companion skills |
| `setup [--hook-target antigravity\|cursor\|claude\|codex] [--with-stitch] [--stitch-target antigravity\|cursor\|claude\|codex] [--use-env-ref] [--with-antislop] [--remove] [--hooks-file <path>]` | Merge/remove `SessionStart` hook, configure Stitch MCP, or install `anti-slop` |
| `validate` / `status [--json]` | Validate and summarize the project |
| `next [--parallel] [--max 4] [--allow-unspecified-files] [--json]` / `get <ref>` | Pick the next Sub-task, a collision-safe parallel batch, or inspect details |
| `workers [--roles] [--stale-minutes 20] [--json]` | Monitor active/stale/failed subagents or inspect the 12 specialist roles |
| `start <ref> [--parallel] [--agent "<name>"] [--role "<specialist>"]` | Start a single or parallel specialist subagent Sub-task with file-lock guard |
| `complete <ref> --test-proof "..."` / `fail` / `retry` / `reset <ref>` | Complete Sub-tasks with Definition of Done test verification or manage failure recovery |
| `lesson add ...` | Record a self-improvement lesson |

## Repository layout

```text
package.json                             Zero-dependency bin, check, & test scripts
scripts/install.mjs                      Universal 1-command multi-agent installer (`npx github:delvagestio/fullstack-studio`)
CHANGELOG.md                             Release history
plugin.json                              Antigravity plugin manifest
hooks.json                               Antigravity SessionStart real-time watch hook
rules/AGENTS.md                          Antigravity always-on rules while plugin is enabled
.claude-plugin/plugin.json               Claude Code plugin manifest
.claude-plugin/marketplace.json          Claude Code marketplace catalog entry
hooks/claude-hooks.json                  Claude Code SessionStart hook
.codex-plugin/plugin.json                OpenAI Codex plugin manifest
.agents/plugins/marketplace.json         OpenAI Codex local marketplace catalog entry
hooks/codex-hooks.json                   OpenAI Codex SessionStart hook
.cursor-plugin/plugin.json               Cursor plugin manifest
hooks/cursor-hooks.json                  Cursor sessionStart hook (version 1)
cursor-rules/fullstack-studio.mdc        Cursor alwaysApply workspace rules
.github/workflows/ci.yml                 Cross-platform Node.js syntax & test workflow
assets/logo.svg                          Plugin & board header logo
assets/screenshots/                      README preview screenshots of board.html
skills/fullstack-studio/SKILL.md         Cross-platform Skill entry point
skills/fullstack-studio/references/      Stage guides, loaded on demand
skills/fullstack-studio/resources/       PRD, AGENTS, dependency catalog, Stitch MCP template, hooks template, and schemas
skills/fullstack-studio/scripts/         studio.mjs CLI, board renderers, multi-platform hook, and lib/ modules
tests/studio.test.mjs                    Zero-dependency Node.js test suite
```

## Companion Skills & Optional Integrations

### Recommended Companion Suite: `anti-slop` ([miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop))

[miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) equips AI coding agents with strict rules to filter out generic AI-generated UI designs ("AI slop"), bland marketing copy, accessibility oversights, mobile overflow bugs, and redundant code comments. It is intentionally kept separate rather than redistributed in this repository so you always receive upstream updates directly. When installed, Fullstack Studio applies its rules when drafting `DESIGN.md` in Stage 1.6 and throughout Stage 2+ (while falling back cleanly to built-in anti-slop `DESIGN.md` guardrails when absent):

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

Issues and pull requests are welcome. Run `npm run check` and `npm test` before submitting.

## License

[MIT](./LICENSE)
