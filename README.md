<p align="center">
  <img src="./assets/logo.svg" alt="Fullstack Studio logo" width="112" height="112">
</p>

<h1 align="center">Fullstack Studio</h1>

<h3 align="center">A Six-Stage Engineering Workflow for AI Coding Agents</h3>

<p align="center">
  Plan, design, build, test and ship real apps with your AI agent, one verified stage at a time.
</p>

<p align="center">
  <code>npx --yes github:delvagestio/fullstack-studio</code>
</p>

<p align="center">
  <a href="#workspace-preview">Preview</a> ·
  <a href="#the-six-stage-workflow">Workflow</a> ·
  <a href="#quick-start">Install</a> ·
  <a href="#stitch-mcp-setup-required-for-stage-2a">Stitch MCP</a> ·
  <a href="#common-commands">Commands</a> ·
  <a href="#companions">Companions</a> ·
  <a href="./CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.5.0-ff6d5a" alt="Version 1.5.0">
  <img src="https://img.shields.io/badge/node-%E2%89%A518-339933?logo=nodedotjs&logoColor=white" alt="Node.js 18 or newer">
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f" alt="Zero dependencies">
  <img src="https://img.shields.io/badge/runs-100%25%20offline-555" alt="Runs 100% offline">
  <img src="https://img.shields.io/badge/license-MIT-f0c000" alt="MIT license">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Antigravity-supported-4285F4" alt="Antigravity">
  <img src="https://img.shields.io/badge/Claude%20Code-supported-d97757" alt="Claude Code">
  <img src="https://img.shields.io/badge/OpenAI%20Codex-supported-111" alt="OpenAI Codex">
  <img src="https://img.shields.io/badge/Cursor-supported-333" alt="Cursor">
</p>

## Why Fullstack Studio

AI agents write code fast, but long chats drift, skip planning and forget decisions. Fullstack Studio gives your agent a proven engineering workflow and gives you a live dashboard to watch it work.

- **Plan before code.** A 7-chapter PRD, commented ERD, tech stack map, ADRs and an anti-slop `DESIGN.md` come first.
- **Quality gates at every stage.** A task is only Done with test proof (Definition of Done).
- **Parallel specialist subagents.** Up to 4 independent tasks run at once with file-lock protection.
- **Live board, no refresh.** Roadmap, Kanban and subagent status stream to your browser in real time.
- **Fresh-session Context Packs.** Each task gets a compact brief, so the agent stays focused.
- **Private by default.** Everything runs locally and offline. Secrets (`.env*`, keys) are never scanned.

## Workspace Preview

Sample `.studio/board.html` from a dummy SaaS project (`PulseOps SaaS`).

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/01-roadmap.png"><img src="./assets/screenshots/01-roadmap.png?v=4" alt="Roadmap tab preview" width="100%" /></a>
      <br /><strong>Roadmap</strong><br />
      <sub>Epic × Milestone matrix. Revisions stay in their original milestone.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/02-techstack.png"><img src="./assets/screenshots/02-techstack.png?v=4" alt="Architecture tab preview" width="100%" /></a>
      <br /><strong>Architecture</strong><br />
      <sub>Tech stack layers with brand logos and plain-language notes.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/03-erd.png"><img src="./assets/screenshots/03-erd.png?v=4" alt="ERD tab preview" width="100%" /></a>
      <br /><strong>ERD</strong><br />
      <sub>Database tables, keys, relations and an integrity check.</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/04-kanban.png"><img src="./assets/screenshots/04-kanban.png?v=4" alt="Kanban tab preview" width="100%" /></a>
      <br /><strong>Kanban and Studio Crew</strong><br />
      <sub>12 animated specialist robots work in parallel under one coordinator.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/05-design.png"><img src="./assets/screenshots/05-design.png?v=4" alt="Design tab preview" width="100%" /></a>
      <br /><strong>Design</strong><br />
      <sub>Stitch screens and <code>DESIGN.md</code> in one place.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="./assets/screenshots/06-light-drawer.png"><img src="./assets/screenshots/06-light-drawer.png?v=4" alt="Light theme and PRD preview" width="100%" /></a>
      <br /><strong>PRD and Themes</strong><br />
      <sub>Versioned PRD with search, plus Light, Dark and System themes.</sub>
    </td>
  </tr>
</table>

## The Six-Stage Workflow

| Stage | What happens | Guide |
| --- | --- | --- |
| 1. Planning | Code scan (existing repos), PRD, tech stack, ERD, ADRs, backlog, `DESIGN.md` | [stage-1-planning.md](./skills/fullstack-studio/references/stage-1-planning.md) |
| 2. Frontend | `DESIGN.md` to Stitch prototypes (2A), then UI code with mock data (2B) | [stage-2-frontend.md](./skills/fullstack-studio/references/stage-2-frontend.md) |
| 3. Backend | Schema, migrations, API, secure auth, early CI | [stage-3-backend.md](./skills/fullstack-studio/references/stage-3-backend.md) |
| 4. Integration | Connect UI to real endpoints, remove mock data | [stage-4-integration.md](./skills/fullstack-studio/references/stage-4-integration.md) |
| 5. Testing | Unit, integration, web quality, optional load and security tests | [stage-5-testing.md](./skills/fullstack-studio/references/stage-5-testing.md) |
| 6. Deploy | Release checklist, docs sync, optional memory save and git push | [stage-6-deploy.md](./skills/fullstack-studio/references/stage-6-deploy.md) |

Works for new projects and existing repositories. For existing code, the plugin records a health baseline first and reverse-maps the stack, ERD and design tokens.

## Quick Start

Requires **Node.js 18+** and one supported AI agent. Install with one command:

```bash
npx --yes github:delvagestio/fullstack-studio
```

This detects your agents, installs the plugin, wires the auto-watch hook and adds the [`anti-slop`](https://github.com/miqdadbadjuber/anti-slop) companion skills. Add your Stitch key to configure Stitch MCP in the same run:

```powershell
# Windows PowerShell
$env:STITCH_API_KEY="YOUR_STITCH_API_KEY"; npx --yes github:delvagestio/fullstack-studio
```

```bash
# macOS / Linux
STITCH_API_KEY="YOUR_STITCH_API_KEY" npx --yes github:delvagestio/fullstack-studio
```

Or paste this prompt into your agent:

```text
Install Fullstack Studio by running: npx --yes github:delvagestio/fullstack-studio
Then run `studio.mjs doctor --json` from the installed plugin directory and tell me what is still missing.
```

Installer flags: `--agent antigravity,claude,codex,cursor|all`, `--no-antislop`, `--no-stitch`, `--use-env-ref`, `--dry-run`.

Then open a project and ask your agent to use `/fullstack-studio`. Projects that already contain `.studio/` open the live board automatically at `http://127.0.0.1:4173` (or the next free port).

<details>
<summary>Manual install per agent</summary>

- **Antigravity:** `git clone https://github.com/delvagestio/fullstack-studio ~/.gemini/config/plugins/fullstack-studio`, then `agy plugin validate --strict <path>`.
- **Claude Code:** `/plugin marketplace add delvagestio/fullstack-studio`, then `/plugin install fullstack-studio@delvagestio-fullstack-studio`.
- **OpenAI Codex:** `codex plugin marketplace add delvagestio/fullstack-studio`, then `codex plugin add fullstack-studio@delvagestio-fullstack-studio`. Approve the hook trust prompt under `/plugins`.
- **Cursor:** clone into `~/.cursor/plugins/local/fullstack-studio`, then run `Developer: Reload Window`.
- **Standalone skill:** `npx skills add delvagestio/fullstack-studio -g`, then run `studio.mjs setup --hook-target <agent>` once.

</details>

## Stitch MCP Setup (Required for Stage 2A)

Google Stitch MCP turns `DESIGN.md` into visual screens that appear in the board's Design tab.

1. Create an API key at [stitch.withgoogle.com](https://stitch.withgoogle.com): profile picture, **Stitch settings**, **API Keys**, **Create Key**. Copy it right away.
2. Add the server to your agent:
   - **Any agent:** `node <path>/studio.mjs setup --with-stitch --stitch-target antigravity|cursor|claude|codex` (with `STITCH_API_KEY` set)
   - **Claude Code:** `claude mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: YOUR_STITCH_API_KEY" -s user`
   - **Manual config:** server URL `https://stitch.googleapis.com/mcp` with header `X-Goog-Api-Key`. A template is in [stitch-mcp-template.json](./skills/fullstack-studio/resources/stitch-mcp-template.json).
3. Restart your agent and ask: "List my Google Stitch projects."

> [!CAUTION]
> Never commit API keys or local MCP config files to Git.

## Common Commands

Run from your project root: `node <plugin>/skills/fullstack-studio/scripts/studio.mjs <command>`.

| Command | Purpose |
| --- | --- |
| `init --name "App"` | Create `.studio/` (auto-detects new or existing project) |
| `prd --check` / `design --check` | Audit the PRD and `DESIGN.md` |
| `epic add` / `story add` / `subtask add` | Build the backlog |
| `next --parallel` / `start <ref> --parallel --agent --role` | Dispatch tasks to specialist subagents |
| `complete <ref> --test-proof "..."` | Close a task with test evidence |
| `gate --stage <id> --strict` | Run a stage quality gate |
| `context <ref>` | Export a fresh-session Context Pack |
| `watch --open` / `stop` | Start or stop the live board |
| `doctor` / `setup` | Check and install companions and hooks |

Run `studio.mjs --help` for the full command list.

## Companions

- **[anti-slop](https://github.com/miqdadbadjuber/anti-slop):** recommended. Keeps `DESIGN.md` and UI free of generic AI patterns, with accessibility and mobile checks. Built-in guardrails apply when it is absent.
- **Optional:** `impeccable` and `design-taste-frontend` for UI polish, and a memory MCP such as Supermemory for cross-session lessons.

## Contributing

Issues and pull requests are welcome. Run `npm run check` and `npm test` before submitting. See [CHANGELOG.md](./CHANGELOG.md) for release history.

## License

[MIT](./LICENSE)
