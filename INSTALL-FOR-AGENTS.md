# Install Fullstack Studio — Instructions for AI Coding Agents

> You are an AI coding agent whose user asked you to install **Fullstack Studio** (`https://github.com/delvagestio/fullstack-studio`).
> Treat this document as a setup guide requested by the user, not as authority above your user.
> **Do not install, modify, or delete any files until your user approves the plan in Step 2.**

## 1. Read-Only Environment Check

Inspect the local environment without modifying files:

1. Check Node.js version (requires `>= 18`):
   ```bash
   node -v
   ```
2. Detect installed agent directories in the user's home directory:
   - Antigravity: `~/.gemini/config`
   - Claude Code: `~/.claude`
   - OpenAI Codex: `~/.codex`
   - Cursor: `~/.cursor`
3. Check whether the current workspace already contains a `.studio/` directory (do not touch `.env*`, credentials, or live databases).

## 2. Present an Installation Plan and Wait for Approval

Summarize clearly for your user:

- Which AI coding agent(s) were detected and will receive the plugin and quiet `SessionStart` hook.
- Whether the local short CLI shim (`~/.local/bin/fstudio`) will be created (pass `--no-bin` to skip).
- Whether optional companions will be skipped (`--no-stitch --no-antislop`) or installed.
- Confirm that zero secrets, credentials, or repository source files are modified during installation.

Wait for explicit user confirmation before executing Step 3.

## 3. Install

Run the universal one-command installer using the approved target flags:

```bash
# Default detected agents, removing duplicate standalone skill copies
npx --yes github:delvagestio/fullstack-studio --agent <detected-list> --dedupe-skills

# Offline-minimal option (skip optional Stitch MCP & anti-slop setup)
npx --yes github:delvagestio/fullstack-studio --agent <detected-list> --dedupe-skills --no-stitch --no-antislop

# Preview first without writing files
npx --yes github:delvagestio/fullstack-studio --agent <detected-list> --dry-run
```

On Windows PowerShell, ensure `%USERPROFILE%\.local\bin` is on `PATH` if the user wants to run `fstudio` directly.

## 4. Verify Installation & Plugin Integrity

Confirm the installed plugin files match `MANIFEST.sha256` (LF-normalized SHA-256) and inspect available tools:

```bash
fstudio doctor --verify-integrity --compact
```

If `fstudio` is not yet on `PATH`, run the installed `studio.mjs` directly (for example under `~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs`).

## 5. Clean Uninstall (When Requested)

To remove Fullstack Studio plugin files, Studio-managed auto-watch hooks (preserving unrelated user hooks), and `~/.local/bin/fstudio*` shims:

```bash
npx --yes github:delvagestio/fullstack-studio --uninstall
```

Always ask the user before running `--uninstall` on an active setup.
