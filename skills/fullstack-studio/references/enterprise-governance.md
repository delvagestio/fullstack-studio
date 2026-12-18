# Fullstack Studio — Enterprise Governance Guide (`--profile enterprise`)

Load this guide only when the project uses `--profile enterprise` or explicitly enables Scope Contracts, Governance Checklists, Enterprise Specs, or Behavioral Convergence Reviews. On `--profile standard` (default), these controls stay optional/advisory so everyday fullstack builds stay lean.

## 1. Enterprise Specification Suite (`docs/specs/`)

Initialize with `node $STUDIO init --profile enterprise` or `node $STUDIO specs --init`:
- 8 canonical documents: `00-index.md`, `01-brd.md`, `02-srs.md`, `03-sad.md`, `04-api.md`, `05-test.md`, `06-deploy.md`, `07-runbook.md`, `08-drp.md`.
- Mandatory anchors: `STRIDE` threat modeling, `3-2-1-1-0` backup policy, `MFA` authentication controls, and measurable `RTO` / `RPO` recovery targets.
- Verify with `node $STUDIO specs --check --strict --compact`.

## 2. Scope Contract & Change Requests (`.studio/scope.json`)

- Lock brownfield or sensitive paths using `node $STUDIO scope --init --protect-existing` (or `--add-readonly`, `--add-allowed`, `--add-forbidden`).
- Never modify `readOnlyPaths` or expand boundaries without an approved Change Request (`node $STUDIO cr add ... --approve`).
- `complete --test-cmd` automatically runs post-test Scope Diff evaluation (`scope-check <ref>`) with TOCTOU concurrency detection and bidirectional dirty baseline diffing. Unaddressed Scope Contract violations block Enterprise Gate 6.

## 3. Reviewer-Owned Governance Checklists (`.studio/governance.json`)

- **Requirements Quality (`RQ-01..RQ-06`):** Strictly human-reviewer owned. AI agents must never self-approve `RQ-*`. Record explicit human approval via `node $STUDIO checklist --pass all-rq --reviewer "<human-name>" --evidence "..."`.
- **Security Design (`SD-01..SD-07`):** Required before Enterprise Gate 2A.
- **Web Launch (`WL-01..WL-20`) & Pre-Deploy (`SEC-01..SEC-05`):** Required before Enterprise Gate 6 (skip `WL-*` on `--no-ui`).
- **Post-Deploy (`PD-01..PD-05`):** Required for `node $STUDIO gate --stage post-deploy --strict` (0-error restore drill + live web check).
- **Clarifications & Waivers:** Never guess critical unknowns. Mark `[NEEDS CLARIFICATION: <question>]` and resolve or formally waive (`checklist --waive --marker "..." --reason "..."`) before Gate 2A.

## 4. Vibe Pack, Traceability & Behavioral Convergence (Gate 2A & Gate 6)

- **Vibe Pack:** Required for Enterprise Gate 2A (`vibepack --init && vibepack --check --strict`, respecting existing `GEMINI.md`).
- **Consistency & Convergence Audits:** Pass `audit --consistency --strict` (unclosed Markdown fences, tracked `.env`, unmapped requirements) before Gate 2A, and `audit --converge --create-tasks` before Gate 6.
- **Requirement Traceability (`FR-*`, `NFR-*`, `AC-*`):** Link tasks to requirements and verified local test files via `node $STUDIO link <ref> --reqs "..." --test-refs "..."`. Broken local test refs do not count as valid evidence.
- **Behavioral Reviews & Exceptions (`.studio/reviews.json`):** Enterprise Gate 6 requires explicit behavioral review attestations (`review add --req <ID> --status satisfied ...`) for cataloged requirements with zero unreviewed/open critical items. Exceptions require `--owner`, named human `--by`, and explicit `--expires` or `--no-expiry`.
