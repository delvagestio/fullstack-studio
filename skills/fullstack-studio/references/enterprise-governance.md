# Fullstack Studio — Enterprise Governance Guide (`--profile enterprise`)

Load this guide only when the project uses `--profile enterprise` or explicitly enables Scope Contracts, Governance Checklists, Enterprise Specs, or Behavioral Convergence Reviews. On `--profile standard` (default), these controls stay optional/advisory so everyday fullstack builds stay lean.

## 1. Enterprise Specification Suite (`docs/specs/`)

Initialize with `node $STUDIO init --profile enterprise` or `node $STUDIO specs --init --compact`:
- **3 canonical documents** (legacy 8-file `01-brd.md`..`08-drp.md` workspaces remain readable and auditable automatically):
  - `01-requirements.md` — Business objectives/ROI (`BR-xx`), stakeholders, constraints, traceable functional/non-functional requirements (`FR-xx`, `NFR-xx`, `[CRITICAL]`), and RBAC/compliance criteria.
  - `02-architecture-api.md` — As-Is baseline, trust zones, data classification, `STRIDE`, `MFA`/RBAC, service accounts/secrets, `3-2-1-1-0` backups, API endpoint/RBAC matrix, and error envelope (`SD-01..SD-06`).
  - `03-ops-release.md` — Test pyramid, browser/device matrix, CI/CD rollout/rollback, health/alerts/incident playbooks, and DRP (`RTO`, `RPO`, credential separation, restore drill; `SD-07`).
- Single-source boundary: keep product narrative and user flows in `.studio/PRD.md`, schema in `.studio/erd.json`, stack topology in `.studio/techstack.json`, and decisions in `.studio/adr/*.md`.
- Verify with `node $STUDIO specs --check --strict --compact`.

## 2. Scope Contract & Change Requests (`.studio/scope.json`)

- Lock brownfield or sensitive paths using `node $STUDIO scope --init --protect-existing` (or `--add-readonly`, `--add-allowed`, `--add-forbidden`).
- Never modify `readOnlyPaths` or expand boundaries without an approved Change Request (`node $STUDIO cr add ... --approve`).
- `complete --test-cmd` runs post-test Scope Diff evaluation (`scope-check <ref>`) with TOCTOU detection and bidirectional dirty baseline diffing. Unaddressed Scope Contract violations block Enterprise Gate 6.

## 3. Reviewer-Owned Governance Checklists (`.studio/governance.json`)

- **Requirements Quality (`RQ-01..RQ-06`):** Strictly human-reviewer owned. AI agents must never self-approve `RQ-*`. Record approval via `node $STUDIO checklist --pass all-rq --reviewer "<human-name>" --evidence "..." --compact`.
- **3-Moment Security & Release Lifecycle (No Double Entry):**
  - **Security Design (`SD-01..SD-07` — Stage 1B/2A Blueprint):** Canonical source is `docs/specs/02-architecture-api.md` (`SD-01..SD-06`) and `03-ops-release.md` (`SD-07`) — or legacy `03-sad.md` / `08-drp.md`. Run `node $STUDIO checklist --sync-from-specs --compact` after finalizing those specs (`RQ-*` is never auto-approved).
  - **Pre-Deploy Security (`SEC-01..SEC-05` — Stage 5/6):** Verified before cutover alongside Web Launch (`WL-01..WL-20`, auto-`N/A` on `--no-ui`).
  - **Post-Deploy Verification (`PD-01..PD-05` — Stage 6B):** Required for `node $STUDIO check --stage post-deploy --strict --compact` (0-error restore drill + live web smoke after cutover).
- **Clarifications & Waivers:** Never guess critical unknowns. Mark `[NEEDS CLARIFICATION: <question>]` and resolve or formally waive (`checklist --waive --marker "..." --reason "..."`) before Gate 2A.

## 4. Vibe Pack, Traceability & Behavioral Convergence (Gate 2A & Gate 6)

- **Vibe Pack:** Required for Enterprise Gate 2A (`vibepack --init && vibepack --check --strict`), keeping a single lean root contract (`AGENTS.md` or existing `GEMINI.md` — never duplicate `docs/feature-map.md` or `docs/prompt-guide.md`).
- **Consistency & Convergence Audits:** Pass `audit --consistency --strict --compact` before Gate 2A and `audit --converge --create-tasks --compact` before Gate 6.
- **Requirement Traceability (`FR-*`, `NFR-*`, `AC-*`):** Link tasks to requirements and verified local test files via `node $STUDIO link <ref> --reqs "..." --test-refs "..." --compact`. Broken local test refs never count as valid evidence.
- **Behavioral Reviews & Exceptions (`.studio/reviews.json`):** Enterprise Gate 6 requires explicit behavioral review attestations (`review add --req <ID> --status satisfied ...`) for cataloged requirements with zero unreviewed/open critical items. Exceptions require `--owner`, named human `--by`, and explicit `--expires` or `--no-expiry`.
