import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { formatJsonOutput, printVisualCard, writeFileAtomic } from "./common.mjs";

export const ENTERPRISE_SPEC_CATALOG = [
  {
    id: "requirements",
    fileName: "01-requirements.md",
    title: "Requirements & Business Specification (BRD + SRS)",
    template: (name) => `# Requirements & Business Specification — ${name}

> Single source for business objectives (\`BR-xx\`), traceable requirements (\`FR-xx\`, \`NFR-xx\`, \`[CRITICAL]\`), and compliance criteria. Keep product narrative and user flows in \`.studio/PRD.md\` (link by ID; do not duplicate).

## 1. Business Objectives & KPIs (\`BR-xx\`)
- **Problem & Opportunity:** [Fill: Business cost, friction, and target outcome]
- \`BR-01\`: [Fill: Primary measurable objective and KPI]
- **Owners & Constraints:** [Fill: Sponsor, tech lead, ops owner, budget/regulatory limits]

## 2. Functional Requirements (\`FR-xx\`)
- \`FR-01\`: [Fill: Verifiable capability mapped to PRD F1-AC1]

## 3. Non-Functional & Compliance Requirements (\`NFR-xx\`)
- \`NFR-01\` (Performance): [Fill: p95 latency and throughput target]
- \`NFR-02\` (Availability): [Fill: Uptime SLA and recovery expectation]
- \`NFR-03\` (Accessibility): [Fill: WCAG 2.1 AA contrast and keyboard navigation]
- **Auth, RBAC & Data Protection:** [Fill: Auth method, MFA policy, PII encryption, retention]
`,
  },
  {
    id: "architecture",
    fileName: "02-architecture-api.md",
    title: "Architecture, Security & API Specification (SAD + API)",
    template: (name) => `# Architecture, Security & API Specification — ${name}

> Canonical source for Security Design \`SD-01..SD-06\` (\`node studio.mjs checklist --sync-from-specs\`). Stack topology lives in \`.studio/techstack.json\` and decisions live in \`.studio/adr/*.md\`.

## 1. As-Is Baseline, Trust Zones & Data Classification
- **Baseline:** [Fill: Current runtime/repo state or "Greenfield — no prior runtime"]
- **Boundaries & Trust Zones:** [Fill: Client, edge/ingress, API, internal services, DB, external APIs]
- **Data Classification:** [Fill: Public / Internal / Confidential / Restricted entities and PII]

## 2. STRIDE Threat Model
| Threat | Surface / Flow | Mitigation |
| --- | --- | --- |
| Spoofing / Elevation | Auth & session layer | [Fill: MFA, Argon2id/secure tokens, RBAC] |
| Tampering / Injection | API & DB queries | [Fill: Schema validation, parameterized queries] |
| Information Disclosure | Logs, backups, responses | [Fill: Redacted logs, TLS, encrypted backups] |

## 3. Service Accounts, Secrets & 3-2-1-1-0 Backups
- **Account Separation:** [Fill: Least-privilege non-human service accounts separate from human admin]
- **Secrets Management:** [Fill: Secret store, rotation cadence, CI secret scanning]
- **Backup 3-2-1-1-0:** [Fill: 3 copies, 2 media types, 1 offsite, 1 immutable/offline, 0 restore drill errors]

## 4. API Contract, RBAC Matrix & Error Envelope
- **Transport & Auth:** [Fill: REST/JSON, GraphQL, or tRPC + auth scheme]

| Method & Path | Allowed Roles | Summary | Rate Limit |
| --- | --- | --- | --- |
| \`GET /api/health\` | Public | \`{ ok: true }\` | [Fill: 60/min] |
| [Fill: Endpoint] | [Fill: Roles] | [Fill: Contract] | [Fill: Limit] |

- **Error Envelope:** [Fill: Uniform error JSON structure without stack traces or PII]
`,
  },
  {
    id: "ops",
    fileName: "03-ops-release.md",
    title: "Operations, Testing & Disaster Recovery (Test + Deploy + Runbook + DRP)",
    template: (name) => `# Operations, Testing & Disaster Recovery — ${name}

> Canonical source for \`SD-07\` (\`RTO\`/\`RPO\`), verification strategy, deployment pipeline, day-2 runbook, and restore drill.

## 1. Test Pyramid & Compatibility Matrix
- **Baseline:** [Fill: Current test runner status or "Greenfield — baseline suite to be created"]
- **Unit, Integration & E2E:** [Fill: Runners, coverage invariants, real-browser QA, security/load checks]
- **Devices / Browsers:** [Fill: Supported browsers/viewports or "N/A — no web UI"]

## 2. Environments, CI/CD & Rollback
- **Hosting Topology:** [Fill: Local, staging, and production targets]
- **CI Gates:** [Fill: Typecheck, lint, test, build, and secret scan before deploy]
- **Rollout & Rollback:** [Fill: Migration order, deploy steps, rollback trigger]

## 3. Monitoring, Alerts & Incident Playbooks
- **Health & Alerts:** [Fill: Health endpoint, latency/error/disk alerts, owner]
- **Incident Playbooks:** [Fill: API/DB degradation triage and auth/token compromise response]
- **Maintenance:** [Fill: Dependency updates, TLS renewal, backup check cadence]

## 4. Disaster Recovery Plan (\`RTO\` / \`RPO\`)
- **RTO (Recovery Time Objective):** [Fill: e.g., <= 1 hour]
- **RPO (Recovery Point Objective):** [Fill: e.g., <= 15 minutes]
- **Backup Locations & Credential Separation:** [Fill: Primary, offsite, immutable; confirm prod keys cannot delete backups]
- **Restore Drill:** [Fill: Restore snapshot, verify row counts/migrations, smoke test, log 0-error drill in PD-01]
`,
  },
];

export const LEGACY_ENTERPRISE_SPEC_CATALOG = [
  { id: "brd", fileName: "01-brd.md", title: "Business Requirements Document (BRD)" },
  { id: "srs", fileName: "02-srs.md", title: "Software Requirements Specification (SRS)" },
  { id: "sad", fileName: "03-sad.md", title: "Software Architecture Document (SAD)" },
  { id: "api", fileName: "04-api-spec.md", title: "API Contract Specification" },
  { id: "test", fileName: "05-test-plan.md", title: "Test Plan & Compatibility Matrix" },
  { id: "deploy", fileName: "06-deployment-plan.md", title: "Deployment & Release Plan" },
  { id: "runbook", fileName: "07-operations-runbook.md", title: "Operations Runbook" },
  { id: "drp", fileName: "08-drp.md", title: "Disaster Recovery Plan (DRP)" },
];

const LEGACY_SUBSET_MAP = {
  brd: "requirements",
  srs: "requirements",
  sad: "architecture",
  api: "architecture",
  test: "ops",
  deploy: "ops",
  runbook: "ops",
  drp: "ops",
};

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
  "02-architecture-api.md": [
    { label: "STRIDE", re: /\bSTRIDE\b/i },
    { label: "3-2-1-1-0", re: /\b3-2-1-1-0\b/i },
    { label: "MFA", re: /\b(?:MFA|multi-factor|multi factor|2FA)\b/i },
  ],
  "03-ops-release.md": [
    { label: "RTO", re: /\bRTO\b/i },
    { label: "RPO", re: /\bRPO\b/i },
  ],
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

function isLegacySpecsLayout(docs) {
  const names = new Set((docs || []).map((d) => d.fileName));
  const hasNew = ENTERPRISE_SPEC_CATALOG.some((s) => names.has(s.fileName));
  if (hasNew) return false;
  return ["01-brd.md", "02-srs.md", "03-sad.md"].some((n) => names.has(n));
}

/**
 * Audits docs/specs/ completeness, required domain anchors, and placeholder hygiene.
 * Automatically supports both the 3-document v2.0.9 suite and legacy 8-document workspaces.
 */
export function auditEnterpriseSpecs(paths) {
  const loaded = loadEnterpriseSpecs(paths);
  if (!loaded.dirExists) {
    return {
      exists: false,
      ready: false,
      legacyLayout: false,
      totalDocs: ENTERPRISE_SPEC_CATALOG.length,
      completedDocs: 0,
      missingDocs: ENTERPRISE_SPEC_CATALOG.map((s) => s.fileName),
      placeholderDocs: [],
      missingAnchors: [],
      errors: ["docs/specs/ directory does not exist yet (run: node studio.mjs specs --init)"],
      warnings: [],
    };
  }

  const legacyLayout = isLegacySpecsLayout(loaded.docs);
  const activeCatalog = legacyLayout ? LEGACY_ENTERPRISE_SPEC_CATALOG : ENTERPRISE_SPEC_CATALOG;

  const missingDocs = [];
  const placeholderDocs = [];
  const missingAnchors = [];
  const errors = [];
  const warnings = [];
  let completedDocs = 0;

  for (const spec of activeCatalog) {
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
    legacyLayout,
    totalDocs: activeCatalog.length,
    completedDocs,
    missingDocs,
    placeholderDocs,
    missingAnchors,
    errors,
    warnings,
  };
}

/**
 * Scaffolds the 3 canonical enterprise spec files in docs/specs/ (without a redundant 00-index.md).
 */
export function initEnterpriseSpecs(paths, options = {}) {
  const projectName = options.projectName || basename(paths.root);
  const force = Boolean(options.force);
  const subsetRaw = typeof options.subset === "string" && options.subset.trim()
    ? options.subset.split(/[|,]/).map((s) => s.trim().toLowerCase()).filter(Boolean)
    : null;

  if (!existsSync(paths.specsDir)) mkdirSync(paths.specsDir, { recursive: true });

  const mappedIds = subsetRaw
    ? new Set(subsetRaw.map((id) => LEGACY_SUBSET_MAP[id] || id))
    : null;
  const selected = mappedIds
    ? ENTERPRISE_SPEC_CATALOG.filter((s) => mappedIds.has(s.id))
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

  return { created, skipped, audit: auditEnterpriseSpecs(paths) };
}

/**
 * CLI handler for `studio.mjs specs [--init [--force] [--subset requirements,architecture,ops]] [--list] [--check [--strict]] [--compact] [--json]`.
 */
export function cmdSpecs(paths, flags, helpers = {}) {
  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const projectName = tasksData?.project || basename(paths.root);

  if (flags.list) {
    const loaded = loadEnterpriseSpecs(paths);
    if (flags.json) {
      console.log(formatJsonOutput({ catalog: ENTERPRISE_SPEC_CATALOG.map(({ id, fileName, title }) => ({ id, fileName, title })), existing: loaded.docs.map((d) => d.fileName) }));
      return;
    }
    printVisualCard("ENTERPRISE SPECS CATALOG", `${loaded.docs.length} file(s) in docs/specs/`, [
      ...ENTERPRISE_SPEC_CATALOG.map((s) => `- ${s.id.padEnd(12)} -> docs/specs/${s.fileName} (${s.title})`),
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
      console.log(formatJsonOutput({ ok: true, ...res }));
      return;
    }
    printVisualCard("ENTERPRISE SPECS INITIALIZED", `${res.created.length} created · ${res.skipped.length} skipped`, [
      `Location : docs/specs/`,
      `Status   : ${res.audit.completedDocs}/${res.audit.totalDocs} ready`,
      `Next     : Customize placeholders, then run: node studio.mjs specs --check --strict`,
    ]);
    return;
  }

  const audit = auditEnterpriseSpecs(paths);
  if (flags.json) {
    console.log(formatJsonOutput(audit));
  } else {
    printVisualCard(
      audit.ready ? "ENTERPRISE SPECS READY" : "ENTERPRISE SPECS INCOMPLETE",
      `docs/specs/ (${audit.completedDocs}/${audit.totalDocs} complete${audit.legacyLayout ? ", legacy layout" : ""})`,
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
