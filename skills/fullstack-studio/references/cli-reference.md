# Fullstack Studio — Complete CLI Flag Reference

Load this file only when you need exact flags for advanced, audit, or enterprise CLI commands. Pass `--compact` (or set `FULLSTACK_STUDIO_COMPACT=1`) on any command for compact 1-line output, or `--json` for structured machine output.

## Installer & Platform Paths

- **1-Command Universal Installer:** `npx --yes github:delvagestio/fullstack-studio` installs Fullstack Studio + auto-watch hooks + `miqdadbadjuber/anti-slop` across Antigravity, Claude Code, Codex, and Cursor (`STITCH_API_KEY` env var wires Stitch MCP in the same run).
- **Installer Flags:** `--agent antigravity,claude,codex,cursor|all`, `--home <dir>`, `--no-antislop`, `--no-stitch`, `--dedupe-skills` (removes redundant standalone copies when a plugin install is active), `--use-env-ref`, `--dry-run`, `--json`.
- **Antigravity plugin:** `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs` (Windows PowerShell: `"$env:USERPROFILE\.gemini\config\plugins\fullstack-studio\skills\fullstack-studio\scripts\studio.mjs"`)
- **Claude Code / Codex / Cursor plugin:** `<plugin-dir>/skills/fullstack-studio/scripts/studio.mjs` using `$CLAUDE_PLUGIN_ROOT`, `$CODEX_PLUGIN_ROOT`, or `$CURSOR_PLUGIN_ROOT`
- **Standalone skill (`npx skills -g`):** `~/.agents/skills/fullstack-studio/scripts/studio.mjs` or `~/.gemini/config/skills/fullstack-studio/scripts/studio.mjs`

## Setup & Planning

- `node $STUDIO init [--name "App"] [--mode new|existing] [--profile standard|enterprise] [--protect-existing] [--no-ui | --api-only] [--with-samples] [--compact] [--json]`
- `node $STUDIO index [--if-changed] [--json]` — Stage-1 secret-safe code scan into `.studio/pending.json`.
- `node $STUDIO prd [--outline | --section <id> | --check [--strict] | --revise <id> --content "..." [--title "..."] [--note "..."] | --add-section "<Title>" --content "..." | --history] [--compact] [--json]`
- `node $STUDIO design [--detect | --init [--studio] | --outline | --section <id> | --revise <id> --content "..." | --check [--strict] | --history] [--compact] [--json]`
- `node $STUDIO techstack [--detect | --sync] [--compact] [--json]`
- `node $STUDIO erd [set-engine --engine "<Engine>" --reason "..." | add-table --name "<t>" --cols "col:type:pk,..." --comment "..." | add-relation --from "<p>" --to "<c>" --to-col "<fk>" [--from-col id] [--cardinality 1:N] [--on-delete CASCADE] --comment "..." | --detect | --sync | --check [--strict] | --export-sql [--dialect postgres|mysql|sqlite] [--out <file>]] [--compact] [--json]`
- `node $STUDIO adr [--init | add --title "..." --decision "..." [--context "..."] [--consequences "..."] | supersede --id <ADR-id> [--by <new-id>] | list] [--compact] [--json]`
- `node $STUDIO vibepack [--init [--force] | --check [--strict]] [--compact] [--json]` — Optional (advisory) in `standard` profile; required in `enterprise` profile. Scaffolds lean `docs/feature-map.md` (Mermaid flow + integrations only) and `docs/prompt-guide.md`. Respects existing `GEMINI.md`.
- `node $STUDIO specs [--init [--force] [--subset brd,srs,...]] [--list] [--check [--strict]] [--sync-index] [--compact] [--json]` — Enterprise Specs `00-index.md` + `01-brd.md`..`08-drp.md` with Single-Source Ownership Matrix.

## Backlog & Execution

- `node $STUDIO backlog import --file <path.json> [--stdin] [--skip-existing] [--compact] [--json]` — Atomically import multiple `epics[]` (with nested `stories[]`) and `subtasks[]` in a single locked write + board sync.
- `node $STUDIO epic add --id <slug> --name "<Name>" [--milestone <n>] [--stories "a|b"] [--desc "..."] [--compact] [--json]`
- `node $STUDIO story add --epic <id> --title "<Title>" [--as "<role>"] [--want "<action>"] [--so "<benefit>"] [--ac "c1|c2"] [--reqs "FR-1"] [--compact] [--json]`
- `node $STUDIO subtask add --ref <epic/slug> --title "<Title>" --layer <prototype|frontend|backend|integration|testing|deploy> [--kind feature|foundation|revision] [--milestone <n>] [--story "<title>"] [--files "a,b"] [--deps "x/y"] [--ac "c1|c2"] [--reqs "FR-1"] [--role "<specialist>"] [--exclusive] [--compact] [--json]`
- `node $STUDIO link <ref> [--reqs "FR-1,F1-AC1"] [--test-refs "tests/..."] [--evidence-refs "..."] [--verification-plan "..."] [--technical-only] [--compact] [--json]`
- `node $STUDIO context <subtask-ref|epic-id> [--out <file>] [--compact] [--json]` — Exports a layer-filtered Context Pack to `.studio/context/<ref>.md`.
- `node $STUDIO next [--parallel] [--max 4] [--allow-unspecified-files] [--compact] [--json]`
- `node $STUDIO workers [--roles] [--stale-minutes 20] [--compact] [--json]`
- `node $STUDIO get <ref> [--json]` / `start <ref> [--parallel] [--agent "<name>"] [--role "<specialist>"] [--force --override-reason "..."] [--compact]`
- `node $STUDIO complete <ref> [--test-cmd "<cmd>"] [--test-proof "..."] [--skip-tests --skip-reason "..."] [--note "..."] [--compact]`
- `node $STUDIO fail <ref> "<reason>" [--compact]` / `retry <ref> [--note "..."] [--compact]` / `reset <ref> "<reason>" [--yes] [--compact]`

## Verification & Governance

- `node $STUDIO check [--stage 1|2a|2b|3|4|5|6|post-deploy|6b | --readiness] [--strict] [--no-sync] [--skip-ui] [--compact] [--json]` — Unified check entry point (Stage 1 artifact checks + sync, stage gate delegation, or `--readiness`).
- `node $STUDIO gate [--stage 2a|2b|3|4|5|6|post-deploy|6b] [--skip-ui] [--strict] [--compact] [--json]`
- `node $STUDIO validate [--strict] [--compact]` / `readiness [--compact] [--json]`
- `node $STUDIO audit [--consistency | --converge | --traceability | --security | --all] [--create-tasks] [--strict] [--compact] [--json]`
- `node $STUDIO review [add|exception|list] [--req <ID>] [--status satisfied|partial|missing|contradicts|unverifiable] [--owner "<owner>"] [--by "<human-name>"] [--expires "<YYYY-MM-DD>" | --no-expiry] [--compact] [--json]`
- `node $STUDIO scope [--init [--protect-existing] [--force]] [--show] [--add-in-scope|--add-readonly|--add-allowed|--add-forbidden "..."] [--compact] [--json]` and `scope-check <ref> [--compact] [--json]`
- `node $STUDIO cr [add|approve|reject|list] [--compact] [--json]`
- `node $STUDIO checklist [--init] [--sync-from-specs [--force]] [--kind requirements-quality|security-design|web-launch|pre-deploy|post-deploy] [--pass|--na|--fail <IDs>] [--reviewer "<human-name>"] [--evidence "..."] [--waive --marker "..." --reason "..."] [--compact] [--json]`
- `node $STUDIO signoff [--stage 1|2a-manual] [--by "<name>"] [--note "..."] [--status | --reset] [--compact] [--json]`

## Dashboard & Utilities

- `node $STUDIO status [--compact] [--json]` / `roadmap [--compact] [--json]` / `board [--compact]`
- `node $STUDIO watch [--port 4173] [--open] [--status] [--stop] [--idle-minutes 120]`
- `node $STUDIO handoff [add|list] [--summary "..."] [--next "..."] [--stage "..."] [--decisions "..."] [--risks "..."] [--latest] [--compact] [--json]`
- `node $STUDIO notes [--clear <key> | --clear-all] [--compact] [--json]`
- `node $STUDIO lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--synced]`
- `node $STUDIO doctor [--compact] [--json]` (also checks duplicate standalone skill copies alongside plugin installs)
- `node $STUDIO setup [--hook-target antigravity|cursor|claude|codex] [--with-stitch] [--stitch-target antigravity|cursor|claude|codex] [--use-env-ref] [--with-antislop] [--remove] [--hooks-file <path>] [--compact] [--json]`

Compatibility aliases: `feature` (`epic`), `task` (`subtask`), `trace` (`audit --traceability`), `stop` (`watch --stop`).

## Studio Knowledge Stores (Single-Source Boundaries)

| Store | CLI / Path | Owns Exclusively | Do Not Put Here |
| --- | --- | --- | --- |
| **ADR** | `adr` (`.studio/adr/`) | Durable architecture decisions, trade-offs, and superseded history (`ADR-xxx`) | Temporary task notes or session TODOs |
| **Handoff** | `handoff` (`.studio/handoff.json`) | Cross-session baton pass (done summary, open risks, immediate next step) | Full ADR essays or reusable global rules |
| **Lessons** | `lesson` (`.studio/lessons.json`) | Reusable AI preferences, mistakes, and guardrails to repeat/avoid | One-off project status updates |
| **Notes** | `notes` (`.studio/notes.json`) | Two-way human review comments synced from `board.html` | Permanent architecture specs |
| **Wiki** | `index` (`.studio/wiki/`) | Existing-repo codebase architecture notes & module summaries | Task state or approval records |
