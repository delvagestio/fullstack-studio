# Stage 1 — Comprehensive Planning Hub (Phases 1A–1D)

**MANDATORY GUARDRAIL:** Never write application or feature code during Stage 1. Complete Phases **1A through 1D** in strict order, obtain explicit user confirmation on the **Discovery Brief** (1A), **Architecture & Data Summary** (1B), **Design Direction Summary** (1C), and **Final Stage 1 Plan** (1D), and pass `node $STUDIO check --stage 1 --strict --compact` + `node $STUDIO gate --stage 2a --strict --compact` before entering Stage 2A or 2B.

> **Token-Saving Rule:** Load **only** the reference file for the active phase below instead of reading all four phases at once.

## Phase Index (Load On Demand)

| Phase | Reference |
| --- | --- |
| **Phase 1A** — Discovery & Code Scan | [stage-1a-discovery.md](./stage-1a-discovery.md) |
| **Phase 1B** — 7-Layer Stack, ERD & ADRs | [stage-1b-architecture.md](./stage-1b-architecture.md) |
| **Phase 1C** — Design Interview & `DESIGN.md` | [stage-1c-design.md](./stage-1c-design.md) |
| **Phase 1D** — Backlog Import & Sign-Off | [stage-1d-backlog.md](./stage-1d-backlog.md) |

## Interactive Question & Quick-Default Protocol

- **Choice Tools:** Use `ask_question` (Antigravity), `AskUserQuestion` (Claude Code), `request_user_input` (Codex), or concise numbered choices (`1..3`, 1 recommendation) in Cursor/plain chat.
- **Quick-Default Shortcut:** On `"default"` / `"default untuk sisanya"`, fill remaining **low-risk** choices as `[ASSUMPTION: ...]`. **Never** auto-default auth/RBAC, PII/billing, compliance, retention/deletion, or backup/DR (`RTO`/`RPO`).
