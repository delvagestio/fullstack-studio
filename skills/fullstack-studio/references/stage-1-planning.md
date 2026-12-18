# Stage 1 — Comprehensive Planning Hub (Phases 1A–1D)

**MANDATORY GUARDRAIL:** Never write application or feature code during Stage 1. Complete Phases **1A through 1D** in strict order, obtain explicit user confirmation on the **Discovery Brief** (1A), **Architecture & Data Summary** (1B), **Design Direction Summary** (1C), and **Final Stage 1 Plan** (1D), and pass `node $STUDIO check --stage 1 --strict --compact` + `node $STUDIO gate --stage 2a --strict --compact` before entering Stage 2A or 2B.

> **Token-Saving Rule:** Load **only** the reference file for the active phase below instead of reading all four phases at once.

## Phase Index (Load On Demand)

| Phase | Goal & Deliverables | Reference |
| --- | --- | --- |
| **Phase 1A** | Mode detection (`new`/`existing`), code scan, rebuild boundaries, 5-cluster Discovery Interview, PRD Ch. 1–4 & 7 | [stage-1a-discovery.md](./stage-1a-discovery.md) |
| **Phase 1B** | Interactive 7-layer Tech Stack & Hosting consultation, DB fit, Architecture Summary, ADRs, commented ERD, PRD Ch. 6, Per-Stack Architecture Map | [stage-1b-architecture.md](./stage-1b-architecture.md) |
| **Phase 1C** | 4-cluster Intensive Design Interview, anti-slop `DESIGN.md`, WCAG contrast check, PRD Ch. 5 (skip on `--no-ui`) | [stage-1c-design.md](./stage-1c-design.md) |
| **Phase 1D** | Atomic Backlog (`backlog import`), optional Vibe Pack (`enterprise` required), `check --stage 1 --strict`, User Sign-Off (`signoff --stage 1`), `gate --stage 2a --strict`, Context Packs | [stage-1d-backlog.md](./stage-1d-backlog.md) |

## Interactive Question & Quick-Default Protocol

- **Portable Multi-Harness Question Fallback:** Use your host's structured choice tool when available (`ask_question` in Antigravity, `AskUserQuestion` in Claude Code, `request_user_input` in OpenAI Codex), or present concise numbered choices (`1..3`, plus 1 primary recommendation with its reason) in Cursor or plain chat.
- **Low-Risk Quick-Default Shortcut:** If the user replies `"default"`, `"default untuk sisanya"`, or `"use defaults for the rest"`, fill the remaining **low-risk** choices using your primary recommendations and mark them explicitly as `[ASSUMPTION: ...]`. **Never** auto-default high-risk decisions—always confirm authentication/RBAC, PII/billing, regulatory compliance, data retention/deletion rules, and backup/DR targets (`RTO`/`RPO`) directly with the user.
