# Changelog

All notable changes to Fullstack Studio are documented in this file.

## [1.1.0] - 2026-12-12

### Added
- `studio.mjs stop` and `watch --stop` / `watch --status` / `watch --idle-minutes` lifecycle management commands with authenticated localhost `/api/health` and `/api/shutdown` endpoints.
- Direct Stitch MCP setup and detection support for Claude Code (`~/.claude.json`) and OpenAI Codex (`~/.codex/config.toml`) alongside Antigravity and Cursor.
- Polyglot Tech Stack auto-detection and icons for Python (FastAPI, Django, Flask, Pytest), Go (Gin, Fiber, Echo, Chi), Flutter, and Java/Spring Boot.
- Zero-dependency `package.json` scripts (`npm run check`, `npm test`), comprehensive `node:test` suite (`tests/studio.test.mjs`), and GitHub Actions CI matrix across Linux and Windows.

### Security
- Enforced strict relative path containment and malformed URI (`400`) handling when serving `.stitch/designs/` assets in `watch`.
- Removed `allow-same-origin` from design preview iframe sandboxes and validated Stitch project links with `safeHttpUrl` (`http:` / `https:` only).
- Set `0o600` file permissions on POSIX when writing local `.watch.json` and MCP API key configuration files.

### Fixed
- Eliminated `doctor` false positives when `STITCH_API_KEY` exists in environment variables without an editor MCP entry.
- Updated Codex and Cursor plugin hooks to resolve scripts reliably using `${CODEX_PLUGIN_ROOT}` and `${CURSOR_PLUGIN_ROOT}`.
- Verified live watch server health over HTTP before reusing `.watch.json` to prevent stale PID collisions.
- Clarified optional third-party skill integrations and added negative trigger boundaries in `SKILL.md`.
- Modularized `studio.mjs` and `render-studio-ui.mjs` helpers into `scripts/lib/` for maintainability.

## [1.0.0] - 2026-12-12

### Added
- Initial multi-platform plugin release for Antigravity, Claude Code, OpenAI Codex, and Cursor.
- Six-stage fullstack engineering workflow, interactive five-tab `board.html` (Roadmap, Tech Stack, ERD, Kanban, Stitch Design), real-time SSE watch server, parallel subagent dispatch, and dependency `doctor` / `setup`.
