import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { failExit, nowIso, printVisualCard, writeFileAtomic } from "./common.mjs";

export const ENTERPRISE_SPEC_CATALOG = [
  {
    id: "brd",
    fileName: "01-brd.md",
    title: "Business Requirements Document (BRD)",
    template: (name) => `# Business Requirements Document (BRD) — ${name}

> Executive business justification, ROI KPIs (\`BR-xx\`), sponsor ownership, and budget/contractual constraints only. Product narrative and problem overview live in \`.studio/PRD.md\` Ch. 1 (do not duplicate).

## 1. Business Problem & Opportunity
- [Fill: Describe the business problem, current cost/friction, and target opportunity]

## 2. Business Objectives & KPIs (\`BR-xx\`)
- \`BR-01\`: [Fill: Measurable business objective and target metric]
- \`BR-02\`: [Fill: Secondary business objective or efficiency target]

## 3. Stakeholders & Ownership
- **Business Owner:** [Fill: Sponsor / Product Owner]
- **Technical Lead:** [Fill: Engineering Owner]
- **Operations / Compliance:** [Fill: Security / Ops Owner]

## 4. Constraints, Budget & Timeline
- [Fill: Regulatory, budget, and delivery milestone constraints]
`,
  },
  {
    id: "srs",
    fileName: "02-srs.md",
    title: "Software Requirements Specification (SRS)",
    template: (name) => `# Software Requirements Specification (SRS) — ${name}

> Formal traceable requirement catalog (\`FR-xx\`, \`NFR-xx\`, \`[CRITICAL]\`) and RBAC/compliance verification criteria only. User flows live in \`.studio/PRD.md\` Ch. 4 (link by ID instead of rewriting).

## 1. Functional Requirements (\`FR-xx\`)
- \`FR-01\`: [Fill: Core verifiable system capability mapped to PRD F1-AC1]

## 2. Non-Functional Requirements (\`NFR-xx\`)
- \`NFR-01\` (Performance): [Fill: p95 latency and throughput target]
- \`NFR-02\` (Availability): [Fill: Uptime SLA and recovery expectation]
- \`NFR-03\` (Accessibility): [Fill: WCAG 2.1 AA contrast and keyboard navigation]

## 3. Security & Compliance Requirements
- **Authentication & RBAC:** [Fill: Auth method, MFA policy, least-privilege roles]
- **Data Protection:** [Fill: Encryption at rest/transit, PII handling, audit logs]
`,
  },
  {
    id: "sad",
    fileName: "03-sad.md",
    title: "Software Architecture Document (SAD)",
    template: (name) => `# Software Architecture Document (SAD) — ${name}

> Canonical source for Security Design \`SD-01..SD-06\` (syncable into \`.studio/governance.json\` via \`node studio.mjs checklist --sync-from-specs\`); \`08-drp.md\` owns \`SD-07\` (\`RTO\`/\`RPO\`). Stack topology and decisions live in \`.studio/techstack.json\` and \`.studio/ADR.md\`.

## 1. As-Is Baseline (Brownfield / Context)
- [Fill: Current runtime/repo state or "Greenfield — no prior runtime"]

## 2. System Boundaries & Trust Zones
- [Fill: Client, API gateway, internal services, database, and external integrations]

## 3. Data Classification
- **Public / Internal / Confidential / Restricted:** [Fill: Classify stored entities and PII]

## 4. STRIDE Threat Model Summary
| Threat | Surface / Flow | Mitigation |
| --- | --- | --- |
| Spoofing / Elevation | Auth & session layer | [Fill: MFA, Argon2id/secure tokens, RBAC] |
| Tampering / Injection | API & DB queries | [Fill: Schema validation, parameterized queries] |
| Information Disclosure | Logs, backups, responses | [Fill: Redacted logs, TLS, encrypted backups] |

## 5. Service vs. User Accounts & Secrets Strategy
- **Account Separation:** [Fill: Non-human least-privilege service accounts separate from human admin accounts]
- **Secrets Management:** [Fill: Secret manager, rotation cadence, CI secret scanning]

## 6. Backup 3-2-1-1-0 Architecture
- [Fill: 3 copies, 2 media types, 1 offsite, 1 immutable/offline, 0 restore drill errors]
`,
  },
  {
    id: "api",
    fileName: "04-api-spec.md",
    title: "API Contract Specification",
    template: (name) => `# API Contract Specification — ${name}

> Endpoints, schemas, error envelope, rate limits, and RBAC matrix.

## 1. Transport, Versioning & Auth
- **Protocol / Base Path:** [Fill: REST/JSON /api/v1, tRPC, or GraphQL]
- **Auth Scheme:** [Fill: HttpOnly session cookie / Bearer token]

## 2. Endpoint & RBAC Matrix
| Method & Path | Allowed Roles | Request / Response Summary | Rate Limit |
| --- | --- | --- | --- |
| \`GET /api/health\` | Public | \`{ ok: true }\` | [Fill: 60/min] |
| [Fill: Endpoint] | [Fill: Roles] | [Fill: Contract] | [Fill: Limit] |

## 3. Standard Error Envelope
- [Fill: Define uniform error payload structure without stack traces or PII]
`,
  },
  {
    id: "test",
    fileName: "05-test-plan.md",
    title: "Test Plan & Compatibility Matrix",
    template: (name) => `# Test Plan & Compatibility Matrix — ${name}

> Verification strategy linked to Definition of Done (\`--test-proof\`) and Web Launch readiness.

## 1. Existing Test Baseline (As-Is)
- [Fill: Current test runner status or "Greenfield — baseline suite to be created"]

## 2. Test Pyramid & Scope
- **Unit & Integration:** [Fill: Runner, coverage focus, critical business invariants]
- **E2E & Real-Browser QA:** [Fill: Key user journeys and permission boundaries]
- **Security & Load:** [Fill: IDOR/XSS/secret checks and concurrency targets]

## 3. Browser, Device & Web Launch Matrix
- [Fill: Supported browsers/viewports or "N/A — no web UI"]
`,
  },
  {
    id: "deploy",
    fileName: "06-deployment-plan.md",
    title: "Deployment & Release Plan",
    template: (name) => `# Deployment & Release Plan — ${name}

> Environment topology, CI/CD release pipeline, rollback, and launch verification.

## 1. Environments & Hosting Target
- [Fill: Local, staging, and production hosting topology]

## 2. CI/CD Pipeline & Secret Scanning
- [Fill: Build, typecheck, test, and automated secret scan gates before deploy]

## 3. Rollout & Rollback Procedure
- [Fill: Zero-downtime deploy steps, DB migration order, and rollback trigger]

## 4. Web Launch & Post-Deploy Evidence
- [Fill: Link to \`.studio/GOVERNANCE.md\` WL-01..WL-20 and PD-01..PD-05 evidence]
`,
  },
  {
    id: "runbook",
    fileName: "07-operations-runbook.md",
    title: "Operations Runbook",
    template: (name) => `# Operations Runbook — ${name}

> Day-2 monitoring, alerting, log triage, and incident playbooks.

## 1. Health Checks, Logs & Alerts
- **Health Endpoint:** [Fill: URL and expected payload]
- **Telemetry & Alerts:** [Fill: Latency, error rate, disk/DB alerts and owner]

## 2. Common Incident Playbooks
- **API / DB Degradation:** [Fill: Triage steps, safe mitigation, escalation]
- **Auth / Token Compromise:** [Fill: Key rotation, session revocation, user notice]

## 3. Routine Maintenance
- [Fill: Dependency updates, certificate renewal, backup verification schedule]
`,
  },
  {
    id: "drp",
    fileName: "08-drp.md",
    title: "Disaster Recovery Plan (DRP)",
    template: (name) => `# Disaster Recovery Plan (DRP) — ${name}

> Business continuity targets, separated backup credentials, and verified restore procedure.

## 1. Recovery Objectives
- **RTO (Recovery Time Objective):** [Fill: e.g., <= 1 hour]
- **RPO (Recovery Point Objective):** [Fill: e.g., <= 15 minutes]

## 2. 3-2-1-1-0 Backup Inventory & Credential Separation
- **Backup Locations:** [Fill: Primary, offsite, and immutable/offline storage]
- **Credential Separation:** [Fill: Confirm production keys cannot delete/modify immutable backups]

## 3. Step-by-Step Restore Procedure & Drill Log
1. [Fill: Provision clean target instance and verify checksums]
2. [Fill: Restore database snapshot and verify row counts / migrations]
3. [Fill: Smoke test critical flows and record 0-error restore drill in Gate 6B PD-01]
`,
  },
];

function renderSpecsIndexMarkdown(projectName, paths, docs) {
  const lines = [];
  lines.push(`# Enterprise Specs Index — ${projectName}`);
  lines.push("");
  lines.push(`> Updated: ${nowIso()} | Canonical Single Source of Truth files live in \`${paths.dirName}/\` (PRD, ERD, Tech Stack, ADRs, Scope, Governance, Roadmap).`);
  lines.push("");
  lines.push("## Canonical Studio Artifacts");
  lines.push(`- \`${paths.dirName}/PRD.md\` — Product Requirements & Flows`);
  lines.push(`- \`${paths.dirName}/ERD.md\` — Database Schema & Relations`);
  lines.push(`- \`${paths.dirName}/ADR.md\` — Architecture Decision Records`);
  lines.push(`- \`${paths.dirName}/SCOPE.md\` — Scope Contract & Change Requests (CR-xx)`);
  lines.push(`- \`${paths.dirName}/GOVERNANCE.md\` — Security Design, Web Launch & Deploy Checklists`);
  lines.push("");
  lines.push("## Single-Source Ownership Matrix");
  lines.push("");
  lines.push("| Artifact | Owns Exclusively (Do Not Duplicate Elsewhere) |");
  lines.push("| --- | --- |");
  lines.push(`| \`${paths.dirName}/PRD.md\` | Product narrative, problem statement, user flows, MVP scope & Non-Goals |`);
  lines.push(`| \`${paths.dirName}/erd.json\` / \`ERD.md\` | Tables, columns, PK/FK constraints, relations & SQL DDL |`);
  lines.push(`| \`${paths.dirName}/techstack.json\` | 7-layer stack topology & tooling versions |`);
  lines.push(`| \`${paths.dirName}/ADR.md\` | Architecture decisions & rationale (\`ADR-xxx\`) |`);
  lines.push("| `docs/feature-map.md` | High-level Mermaid flow graph & external integration env vars |");
  lines.push("| `docs/specs/01-brd.md` | Executive ROI KPIs (`BR-xx`), sponsors, budget & contractual limits |");
  lines.push("| `docs/specs/02-srs.md` | Formal requirement catalog (`FR-xx`, `NFR-xx`, `[CRITICAL]`) & RBAC rules |");
  lines.push("| `docs/specs/03-sad.md` | Security Design `SD-01..SD-06` (`STRIDE`, `MFA`, `3-2-1-1-0`, secrets) |");
  lines.push("| `docs/specs/04..07` | API contract, test matrix, release plan & day-2 runbook |");
  lines.push("| `docs/specs/08-drp.md` | Recovery targets `SD-07` (`RTO`/`RPO`), backup separation & restore drill |");
  lines.push("");
  lines.push("## Enterprise Specification Suite (\`docs/specs/\`)");
  lines.push("");
  lines.push("| Code | Document | File | Status |");
  lines.push("| --- | --- | --- | --- |");
  for (const spec of ENTERPRISE_SPEC_CATALOG) {
    const exists = existsSync(join(paths.specsDir, spec.fileName));
    const docEntry = (docs || []).find((d) => d.fileName === spec.fileName);
    let status = "MISSING";
    if (exists && docEntry) {
      if (/\[Fill\s*:/i.test(docEntry.content) || /\[NEEDS\s+CLARIFICATION/i.test(docEntry.content)) {
        status = "DRAFT (Needs Fill)";
      } else {
        status = "READY";
      }
    }
    lines.push(`| \`${spec.id.toUpperCase()}\` | ${spec.title} | \`docs/specs/${spec.fileName}\` | ${status} |`);
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * Loads all Markdown files inside docs/specs/ for board.html rendering and auditing.
 */
export function loadEnterpriseSpecs(paths) {
  const dirExists = Boolean(paths?.specsDir && existsSync(paths.specsDir));
  if (!dirExists) {
    return { dirExists: false, indexMarkdown: "", docs: [] };
  }

  const entries = readdirSync(paths.specsDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.toLowerCase().endsWith(".md"))
    .sort((a, b) => a.name.localeCompare(b.name));

  const docs = entries.map((f) => {
    const content = readFileSync(join(paths.specsDir, f.name), "utf8").replace(/^\uFEFF/, "");
    const heading = /^#\s+(.+)$/m.exec(content)?.[1]?.trim() || f.name.replace(/\.md$/i, "");
    return {
      id: f.name.replace(/\.md$/i, ""),
      fileName: f.name,
      title: heading,
      relPath: `docs/specs/${f.name}`,
      content,
    };
  });

  const indexDoc = docs.find((d) => d.fileName === "00-index.md");
  return {
    dirExists: true,
    indexMarkdown: indexDoc ? indexDoc.content : "",
    docs,
  };
}

export const REQUIRED_SPEC_ANCHORS = {
  "03-sad.md": [
    { label: "STRIDE", re: /\bSTRIDE\b/i },
    { label: "3-2-1-1-0", re: /\b3-2-1-1-0\b/i },
    { label: "MFA", re: /\b(?:MFA|multi-factor|multi factor|2FA)\b/i },
  ],
  "08-drp.md": [
    { label: "RTO", re: /\bRTO\b/i },
    { label: "RPO", re: /\bRPO\b/i },
  ],
};

/**
 * Audits docs/specs/ completeness, required domain anchors, and placeholder hygiene.
 */
export function auditEnterpriseSpecs(paths) {
  const loaded = loadEnterpriseSpecs(paths);
  if (!loaded.dirExists) {
    return {
      exists: false,
      ready: false,
      totalDocs: ENTERPRISE_SPEC_CATALOG.length,
      completedDocs: 0,
      missingDocs: ENTERPRISE_SPEC_CATALOG.map((s) => s.fileName),
      placeholderDocs: [],
      missingAnchors: [],
      errors: ["docs/specs/ directory does not exist yet (run: node studio.mjs specs --init)"],
      warnings: [],
    };
  }

  const missingDocs = [];
  const placeholderDocs = [];
  const missingAnchors = [];
  const errors = [];
  const warnings = [];
  let completedDocs = 0;

  for (const spec of ENTERPRISE_SPEC_CATALOG) {
    const doc = loaded.docs.find((d) => d.fileName === spec.fileName);
    if (!doc) {
      missingDocs.push(spec.fileName);
      continue;
    }
    const raw = doc.content;
    const isNa = /^\s*(?:status\s*:\s*)?N\/A\b/im.test(raw);
    const hasFill = /\[Fill\s*:/i.test(raw);
    const hasClarify = /\[NEEDS\s+CLARIFICATION/i.test(raw);
    const tooThin = !isNa && raw.trim().length < 80;
    if (hasFill || hasClarify || tooThin) {
      placeholderDocs.push(spec.fileName);
      warnings.push(`docs/specs/${spec.fileName} still contains unfilled placeholders or needs detail.`);
      continue;
    }

    const anchors = REQUIRED_SPEC_ANCHORS[spec.fileName] || [];
    const absent = !isNa ? anchors.filter((a) => !a.re.test(raw)).map((a) => a.label) : [];
    if (absent.length > 0) {
      missingAnchors.push({ file: spec.fileName, missing: absent });
      errors.push(`docs/specs/${spec.fileName} is missing required domain anchor(s): ${absent.join(", ")}`);
    } else {
      completedDocs++;
    }
  }

  if (missingDocs.length > 0) {
    errors.push(`Missing enterprise spec(s) in docs/specs/: ${missingDocs.join(", ")}`);
  }

  return {
    exists: true,
    ready: errors.length === 0 && placeholderDocs.length === 0,
    totalDocs: ENTERPRISE_SPEC_CATALOG.length,
    completedDocs,
    missingDocs,
    placeholderDocs,
    missingAnchors,
    errors,
    warnings,
  };
}

/**
 * Scaffolds docs/specs/00-index.md and selected (or all) enterprise spec templates.
 */
export function initEnterpriseSpecs(paths, options = {}) {
  const projectName = options.projectName || basename(paths.root);
  const force = Boolean(options.force);
  const subsetRaw = typeof options.subset === "string" && options.subset.trim()
    ? options.subset.split(/[|,]/).map((s) => s.trim().toLowerCase()).filter(Boolean)
    : null;

  if (!existsSync(paths.specsDir)) mkdirSync(paths.specsDir, { recursive: true });

  const selected = subsetRaw
    ? ENTERPRISE_SPEC_CATALOG.filter((s) => subsetRaw.includes(s.id))
    : ENTERPRISE_SPEC_CATALOG;

  const created = [];
  const skipped = [];

  for (const spec of selected) {
    const outPath = join(paths.specsDir, spec.fileName);
    if (existsSync(outPath) && !force) {
      skipped.push(`docs/specs/${spec.fileName}`);
      continue;
    }
    writeFileAtomic(outPath, spec.template(projectName));
    created.push(`docs/specs/${spec.fileName}`);
  }

  const loaded = loadEnterpriseSpecs(paths);
  const indexPath = join(paths.specsDir, "00-index.md");
  writeFileAtomic(indexPath, renderSpecsIndexMarkdown(projectName, paths, loaded.docs));
  if (!created.includes("docs/specs/00-index.md")) created.unshift("docs/specs/00-index.md");

  return { created, skipped, audit: auditEnterpriseSpecs(paths) };
}

/**
 * CLI handler for `studio.mjs specs [--init [--force] [--subset brd,srs,...]] [--list] [--check [--strict]] [--sync-index] [--json]`.
 */
export function cmdSpecs(paths, flags, helpers = {}) {
  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const projectName = tasksData?.project || basename(paths.root);

  if (flags.list) {
    const loaded = loadEnterpriseSpecs(paths);
    if (flags.json) {
      console.log(JSON.stringify({ catalog: ENTERPRISE_SPEC_CATALOG.map(({ id, fileName, title }) => ({ id, fileName, title })), existing: loaded.docs.map((d) => d.fileName) }, null, 2));
      return;
    }
    printVisualCard("ENTERPRISE SPECS CATALOG", `${loaded.docs.length} file(s) in docs/specs/`, [
      ...ENTERPRISE_SPEC_CATALOG.map((s) => `- ${s.id.padEnd(7)} -> docs/specs/${s.fileName} (${s.title})`),
    ]);
    return;
  }

  if (flags.init) {
    const res = initEnterpriseSpecs(paths, {
      projectName,
      force: Boolean(flags.force),
      subset: typeof flags.subset === "string" ? flags.subset : "",
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, ...res }, null, 2));
      return;
    }
    printVisualCard("ENTERPRISE SPECS INITIALIZED", `${res.created.length} created · ${res.skipped.length} skipped`, [
      `Location : docs/specs/`,
      `Status   : ${res.audit.completedDocs}/${res.audit.totalDocs} ready`,
      `Next     : Customize placeholders, then run: node studio.mjs specs --check --strict`,
    ]);
    return;
  }

  if (flags["sync-index"]) {
    if (!existsSync(paths.specsDir)) mkdirSync(paths.specsDir, { recursive: true });
    const loaded = loadEnterpriseSpecs(paths);
    writeFileAtomic(join(paths.specsDir, "00-index.md"), renderSpecsIndexMarkdown(projectName, paths, loaded.docs));
    if (typeof helpers.onChanged === "function") helpers.onChanged();
  }

  const audit = auditEnterpriseSpecs(paths);
  if (flags.json) {
    console.log(JSON.stringify(audit, null, 2));
  } else {
    printVisualCard(
      audit.ready ? "ENTERPRISE SPECS READY" : "ENTERPRISE SPECS INCOMPLETE",
      `docs/specs/ (${audit.completedDocs}/${audit.totalDocs} complete)`,
      [
        ...audit.errors.map((e) => `ERROR : ${e}`),
        ...audit.warnings.slice(0, 8).map((w) => `WARN  : ${w}`),
      ],
    );
  }
  if (flags.strict && !audit.ready) {
    process.exit(1);
  }
}
