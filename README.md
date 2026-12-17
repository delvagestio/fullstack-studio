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
  <img src="https://img.shields.io/badge/version-2.0.3-ff6d5a" alt="Version 2.0.3">
  <img src="https://img.shields.io/badge/node-%E2%89%A518-339933?logo=nodedotjs&logoColor=white" alt="Node.js 18 or newer">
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

- **Plan before code (`standard` or `enterprise` profile).** A 7-chapter PRD, commented ERD, tech stack map, ADRs, and an anti-slop `DESIGN.md` come first—plus an optional `--profile enterprise` suite in `docs/specs/` (BRD, SRS, SAD with STRIDE & 3-2-1-1-0 backup, API Spec, Test Plan, Deployment Plan, Operations Runbook, DRP).
- **Mechanical Scope Guard & Change Requests (`CR-xx`).** Protect read-only existing design, schema, and infra paths in `.studio/scope.json`; `start`/`retry` block unauthorized edits until an explicit `CR-xx` is approved.
- **Quality gates, traceability & honest convergence audits.** `audit --converge` explicitly separates automated **artifact/metadata checks** from **behavioral convergence attestations** (`review add|exception`). `link` and `audit --traceability` connect Requirements → Tasks → Test/Evidence with boundary-safe ID matching (`FR-1` never hits `FR-10`). `test skipped` is surfaced as an explicit risk/exception rather than passing tests.
- **Actual file change detection vs. Scope Contract.** `start` captures a non-secret Git baseline, and `complete` / `scope-check` compares declared, undeclared, renamed, deleted, and ambiguous concurrent file changes against `.studio/scope.json` (change detection and guard, not a filesystem sandbox; non-Git repos report `unverifiable`).
- **Definition of Done verified by real CLI test runs.** Passing `--test-cmd` executes the command from the project root via shell (trusted commands only, not sandboxed) and marks Done only after exit code `0`, storing commit/dirty metadata and secret-redacted summaries while distinguishing `Tests Executed`, `Proof Reported`, `Tests Skipped (Risk)`, and `Legacy Proof`.
- **Live board, no refresh.** Roadmap, Workflow, Architecture, ERD, Kanban, Governance, and Enterprise Specs stream to your browser in real time (`board.html`) with exclusive file locking preventing lost updates across parallel agents.
- **Fresh-session Context Packs & Offline Handoffs.** Each task gets a compact brief with Scope Guard boundaries and the latest append-only `.studio/handoff.json` continuity record.
- **Private by default.** Everything runs locally and offline. Secrets (`.env*`, keys) are never scanned or stored.

## Workspace Preview

Sample live `.studio/board.html` views from a dummy SaaS project (`PulseOps SaaS`, v1.5.4).

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/01-roadmap.png"><img src="./assets/screenshots/01-roadmap.png?v=5" alt="Roadmap Epic x Milestone matrix preview" width="100%" /></a>
      <br /><strong>Roadmap</strong><br />
      <sub>Epic × Milestone matrix. Revisions stay in their original milestone while new Epics advance the phase.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/02-workflow.png"><img src="./assets/screenshots/02-workflow.png?v=5" alt="Workflow Blueprint node graph preview" width="100%" /></a>
      <br /><strong>Workflow (Blueprint)</strong><br />
      <sub>Visualizes <code>blueprint.md</code> Mermaid flows as interactive graphs with animated Run Flow packets.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/03-architecture.png"><img src="./assets/screenshots/03-architecture.png?v=5" alt="Architecture tech stack map preview" width="100%" /></a>
      <br /><strong>Architecture Map</strong><br />
      <sub>Connected tech stack layers from Frontend to Deploy with brand logos and plain-language notes.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/04-erd.png"><img src="./assets/screenshots/04-erd.png?v=5" alt="ERD database schema and relations preview" width="100%" /></a>
      <br /><strong>ERD &amp; SQL Export</strong><br />
      <sub>Commented relational tables, PK/FK/UQ keys, relationship wires, integrity audit, and SQL DDL export.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/05-kanban-swarm.png"><img src="./assets/screenshots/05-kanban-swarm.png?v=5" alt="Kanban board and Swarm Coordinator Arena preview" width="100%" /></a>
      <br /><strong>Kanban &amp; Swarm Arena</strong><br />
      <sub>Interactive Swarm Coordinator dispatches 7 non-overlapping specialist robots and streams live SSE progress.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/06-prd-versions.png"><img src="./assets/screenshots/06-prd-versions.png?v=5" alt="Versioned PRD viewer with search and revision notes preview" width="100%" /></a>
      <br /><strong>Versioned PRD</strong><br />
      <sub>7-chapter PRD with application version selector, Table of Contents navigation, full-text search, and inline revision notes.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/07-design-stitch.png"><img src="./assets/screenshots/07-design-stitch.png?v=5" alt="Stitch prototypes showcase preview" width="100%" /></a>
      <br /><strong>Stitch Prototypes</strong><br />
      <sub>Desktop and mobile UI screens generated from <code>DESIGN.md</code> synced right alongside development tasks.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/08-design-system.png"><img src="./assets/screenshots/08-design-system.png?v=5" alt="DESIGN.md anti-slop audit and live token preview" width="100%" /></a>
      <br /><strong>Design System (<code>DESIGN.md</code>)</strong><br />
      <sub>Anti-slop UI audit score, WCAG AA contrast ratio verification, and interactive Dark/Light token specimens.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/09-wiki-adr.png"><img src="./assets/screenshots/09-wiki-adr.png?v=5" alt="Codebase Wiki and Architecture Decision Records preview" width="100%" /></a>
      <br /><strong>Codebase Wiki &amp; ADRs</strong><br />
      <sub>Unified documentation reader covering codebase architecture notes and accepted Architecture Decision Records.</sub>
    </td>
    <td width="50%" valign="top">
      <a href="./assets/screenshots/10-light-theme-drawer.png"><img src="./assets/screenshots/10-light-theme-drawer.png?v=5" alt="Light theme and Task Detail Drawer preview" width="100%" /></a>
      <br /><strong>Light Theme &amp; Task Details</strong><br />
      <sub>System, Dark, and Light themes with task drawer inspection for Test Proof, locked files, CLI packs, and review notes.</sub>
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

### Try Locally in 60 Seconds

Everything in the core workflow (CLI state, exclusive task locks, real `--test-cmd` execution, ERD/SQL export, Scope Guard, checklists, and `.studio/board.html`) runs **100% locally offline**. Internet access is only needed when installing companion skills (`npx skills add miqdadbadjuber/anti-slop`) or calling the remote Google Stitch MCP during Stage 2A UI prototyping.

```bash
# 1. Initialize a local sandbox workspace with sample ERD & tech stack templates
mkdir demo-app && cd demo-app
node <plugin>/skills/fullstack-studio/scripts/studio.mjs init --name "Demo App" --with-samples

# 2. Add an Epic and a Sub-task, then render .studio/board.html
node <plugin>/skills/fullstack-studio/scripts/studio.mjs epic add --id core --name "Core API" --milestone 1
node <plugin>/skills/fullstack-studio/scripts/studio.mjs subtask add --ref core/health --title "Add health endpoint" --layer backend --files "src/health.js"
node <plugin>/skills/fullstack-studio/scripts/studio.mjs board

# 3. Inspect the queue, start work, and close with a real exit-0 CLI test run
node <plugin>/skills/fullstack-studio/scripts/studio.mjs next
node <plugin>/skills/fullstack-studio/scripts/studio.mjs start core/health
node <plugin>/skills/fullstack-studio/scripts/studio.mjs complete core/health --test-cmd "node -e \"console.log('ok')\""
```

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
| `init --name "App" [--profile standard\|enterprise]` | Create `.studio/` (use `--profile enterprise` for full `docs/specs/`, Scope Contract & checklists) |
| `prd --check` / `design --check` | Audit the PRD and `DESIGN.md` |
| `scope --init` / `cr add --paths ... --approve` | Protect read-only paths and approve Change Requests (`CR-xx`) |
| `checklist --init` / `checklist --pass ... [--reviewer "..."]` | Track reviewer-owned `RQ-01..RQ-06`, Security Design, Web Launch (`WL-01..WL-20`), Pre/Post-Deploy checklists |
| `audit --consistency\|--converge\|--traceability\|--all --strict` | Check docs, boundary-safe traceability, artifact convergence, and secrets |
| `review add --req ...` / `link <ref> --reqs ...` | Record behavioral review attestations and explicit Requirement → Task → Evidence links |
| `scope-check <ref>` / `readiness` | Inspect actual Git changes vs. declared files/Scope Contract and task readiness |
| `specs --init` / `specs --check --strict` | Scaffold or audit `docs/specs/` (BRD, SRS, SAD, API, Test, Deploy, Runbook, DRP) |
| `handoff add --summary "..." --next "..."` | Save secret-checked offline session handoffs (`H-001`, ...) embedded in Context Packs |
| `epic add` / `story add` / `subtask add` | Build the backlog |
| `next --parallel` / `start <ref> --parallel --agent --role` | Dispatch tasks to specialist subagents (with Scope Guard enforcement) |
| `complete <ref> --test-cmd "<cmd>"` / `--test-proof "..."` | Execute a real CLI test command (or record reported proof / `--skip-tests --skip-reason`) to close a task |
| `gate --stage <id\|post-deploy> --strict` | Run a stage quality gate (including Post-Deploy 6B) |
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
