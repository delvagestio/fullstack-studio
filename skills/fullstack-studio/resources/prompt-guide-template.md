# Project Prompt & Verification Guide — <Project Name>

> Project-specific commands and guardrails only. Standard 6-stage workflow instructions live in `SKILL.md`.

## Verification Commands
- **Lint / Typecheck:** `npm run lint && npm run typecheck` (adjust to project stack)
- **Tests:** `npm test` (adjust to project stack)
- **Build:** `npm run build` (adjust to project stack)

## Scope & Safety Boundaries
- Respect `.studio/scope.json` read-only paths and never commit `.env*` secrets.
- Record every non-trivial change in `.studio/tasks.json` and pass `--test-cmd` on completion.

## Quick Stage Prompts
- **Stage 2A (after Planning):** "Stage 1 planning and DESIGN.md are approved. Enter Stage 2A to generate or approve UI prototypes and sync `.stitch/designs/`."
- **Stage 2B-4 (Build & Wire):** "Export `context <ref>` before starting each layer and follow `.studio/PRD.md` + `DESIGN.md`."
- **Stage 5-6 (Verify & Ship):** "Run `check --stage 6 --strict`, resolve any gaps, save a `handoff add` summary, and ask before `git push`."
