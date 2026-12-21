# Fullstack Studio — Enterprise Governance Guide (`--profile enterprise`)

Load this guide only when the project uses `--profile enterprise` or explicitly enables Scope Contracts, Governance Checklists, Enterprise Specs, or Behavioral Convergence Reviews. On `--profile standard` (default), these controls stay optional/advisory so everyday fullstack builds stay lean.

## 1. Enterprise Specification Suite (`docs/specs/`)

Initialize with `node $STUDIO init --profile enterprise` or `node $STUDIO specs --init`:
- 8 canonical documents: `00-index.md` (includes Single-Source Ownership Matrix), `01-brd.md`, `02-srs.md`, `03-sad.md`, `04-api-spec.md`, `05-test-plan.md`, `06-deployment-plan.md`, `07-operations-runbook.md`, `08-drp.md`.
- Single-source boundary: keep product narrative and user flows in `.studio/PRD.md`; keep `01-brd.md` for ROI KPIs (`BR-xx`), sponsors, and budget; keep `02-srs.md` for the traceable requirement catalog (`FR-xx`, `NFR-xx`, `[CRITICAL]`) and RBAC criteria.
- Mandatory anchors: `STRIDE`, `3-2-1-1-0`, and `MFA` in `03-sad.md`; measurable `RTO` and `RPO` in `08-drp.md`.
- Verify with `node $STUDIO specs --check --strict --compact`.

## 2. Scope Contract & Change Requests (`.studio/scope.json`)

- Lock brownfield or sensitive paths using `node $STUDIO scope --init --protect-existing` (or `--add-readonly`, `--add-allowed`, `--add-forbidden`).
- Never modify `readOnlyPaths` or expand boundaries without an approved Change Request (`node $STUDIO cr add ... --approve`).
- `complete --test-cmd` automatically runs post-test Scope Diff evaluation (`scope-check <ref>`) with TOCTOU concurrency detection and bidirectional dirty baseline diffing. Unaddressed Scope Contract violations block Enterprise Gate 6.

## 3. Reviewer-Owned Governance Checklists (`.studio/governance.json`)

- **Requirements Quality (`RQ-01..RQ-06`):** Strictly human-reviewer owned. AI agents must never self-approve `RQ-*`. Record explicit human approval via `node $STUDIO checklist --pass all-rq --reviewer "<human-name>" --evidence "..."`.
- **3-Moment Security & Release Lifecycle (No Double Entry):**
  - **Security Design (`SD-01..SD-07` — Stage 1B/2A Blueprint):** Canonical source is `docs/specs/03-sad.md` (`SD-01..SD-06`) and `08-drp.md` (`SD-07`). Run `node $STUDIO checklist --sync-from-specs --compact` after finalizing those specs to auto-populate `SD-01..SD-07` without duplicating text (`RQ-*` is never auto-approved).
  - **Pre-Deploy Security (`SEC-01..SEC-05` — Stage 5/6 Staging & Release Readiness):** Verified before cutover alongside Web Launch (`WL-01..WL-20`, skipped on `--no-ui`).
  - **Post-Deploy Verification (`PD-01..PD-05` — Stage 6B Live Production):** Required for `node $STUDIO check --stage post-deploy --strict` (0-error restore drill + live web check after cutover).
- **Clarifications & Waivers:** Never guess critical unknowns. Mark `[NEEDS CLARIFICATION: <question>]` and resolve or formally waive (`checklist --waive --marker "..." --reason "..."`) before Gate 2A.

## 4. Vibe Pack, Traceability & Behavioral Convergence (Gate 2A & Gate 6)

- **Vibe Pack:** Required for Enterprise Gate 2A (`vibepack --init && vibepack --check --strict`, respecting existing `GEMINI.md`).
- **Consistency & Convergence Audits:** Pass `audit --consistency --strict` (unclosed Markdown fences, tracked `.env`, unmapped requirements) before Gate 2A, and `audit --converge --create-tasks` before Gate 6.
- **Requirement Traceability (`FR-*`, `NFR-*`, `AC-*`):** Link tasks to requirements and verified local test files via `node $STUDIO link <ref> --reqs "..." --test-refs "..."`. Broken local test refs do not count as valid evidence.
- **Behavioral Reviews & Exceptions (`.studio/reviews.json`):** Enterprise Gate 6 requires explicit behavioral review attestations (`review add --req <ID> --status satisfied ...`) for cataloged requirements with zero unreviewed/open critical items. Exceptions require `--owner`, named human `--by`, and explicit `--expires` or `--no-expiry`.
