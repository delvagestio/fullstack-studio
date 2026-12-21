import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { failExit, formatJsonOutput, nowIso, printVisualCard, readOptionalJson, writeFileAtomic } from "./common.mjs";

export const REQUIREMENTS_QUALITY_ITEMS = [
  { id: "RQ-01", title: "Every functional requirement or User Story maps to a clear business objective" },
  { id: "RQ-02", title: "Acceptance criteria are concrete and measurable without vague unmeasured adjectives" },
  { id: "RQ-03", title: "Explicit Non-Goals and out-of-scope boundaries are documented" },
  { id: "RQ-04", title: "Data retention, privacy, compliance, and deletion rules are defined (or marked N/A)" },
  { id: "RQ-05", title: "Zero unresolved [NEEDS CLARIFICATION] or [Fill:] markers remain without a formal waiver" },
  { id: "RQ-06", title: "Existing repository baseline, test health, and read-only paths are recorded (or Greenfield)" },
];

export const AI_SELF_APPROVAL_NAMES = new Set([
  "ai", "agent", "assistant", "bot", "llm", "auto", "system",
  "claude", "gemini", "codex", "cursor", "copilot", "antigravity", "gpt",
]);

export const DEFAULT_GROUP_OWNERS = {
  requirementsQuality: "human-reviewer",
  securityDesign: "agent-with-user-confirm",
  webLaunch: "agent-with-user-confirm",
  preDeploy: "agent-with-user-confirm",
  postDeploy: "agent-with-user-confirm",
};

export const SECURITY_DESIGN_ITEMS = [
  { id: "SD-01", title: "Data classified (public / internal / confidential / restricted)" },
  { id: "SD-02", title: "STRIDE threat model documented for core trust boundaries" },
  { id: "SD-03", title: "Authn/Authz, RBAC, MFA, and session strategy defined" },
  { id: "SD-04", title: "Service accounts (non-human, least-privilege) separated from user accounts" },
  { id: "SD-05", title: "Secrets strategy defined (secret manager, rotation, CI scanning)" },
  { id: "SD-06", title: "3-2-1-1-0 backup architecture mapped (3 copies, 2 media, 1 offsite, 1 immutable)" },
  { id: "SD-07", title: "RTO and RPO recovery targets defined" },
];

export const SECURITY_DESIGN_SPEC_RULES = [
  { id: "SD-01", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/\b(?:public|internal|confidential|restricted)\b/i, /classif/i] },
  { id: "SD-02", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/\bSTRIDE\b/i] },
  { id: "SD-03", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/\b(?:MFA|multi-factor|multi factor|2FA)\b/i, /\b(?:RBAC|auth|session)\b/i] },
  { id: "SD-04", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/service\s+account|non-human|least[- ]privilege/i] },
  { id: "SD-05", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/secret\s*(?:manager|management|rotation|scanning|strategy|store)/i] },
  { id: "SD-06", fileNames: ["02-architecture-api.md", "03-sad.md"], patterns: [/\b3-2-1-1-0\b/i] },
  { id: "SD-07", fileNames: ["03-ops-release.md", "08-drp.md"], patterns: [/\bRTO\b/i, /\bRPO\b/i] },
];

/**
 * Deterministically syncs SD-01..SD-07 from finalized docs/specs/02-architecture-api.md & 03-ops-release.md
 * (with automatic fallback to legacy 03-sad.md & 08-drp.md). Never touches human-reviewer-owned RQ-01..RQ-06.
 */
export function syncSecurityDesignFromSpecs(paths, govData, options = {}) {
  const force = Boolean(options.force);
  const syncedIds = [];
  const skipped = [];
  const fileCache = new Map();

  const inspectSpec = (fileNames) => {
    const candidates = Array.isArray(fileNames) ? fileNames : [fileNames];
    const cacheKey = candidates.join("|");
    if (fileCache.has(cacheKey)) return fileCache.get(cacheKey);
    const chosen = candidates.find((name) => paths?.specsDir && existsSync(join(paths.specsDir, name)));
    if (!chosen) {
      const info = { ok: false, fileName: candidates[0], reason: `docs/specs/${candidates[0]} missing` };
      fileCache.set(cacheKey, info);
      return info;
    }
    const fullPath = join(paths.specsDir, chosen);
    const content = readFileSync(fullPath, "utf8").replace(/^\uFEFF/, "");
    if (/\[Fill\s*:/i.test(content) || /\[NEEDS\s+CLARIFICATION/i.test(content)) {
      const info = { ok: false, fileName: chosen, reason: `docs/specs/${chosen} still contains unfilled placeholders` };
      fileCache.set(cacheKey, info);
      return info;
    }
    const isNa = /^\s*(?:status\s*:\s*)?N\/A\b/im.test(content);
    if (!isNa && content.trim().length < 80) {
      const info = { ok: false, fileName: chosen, reason: `docs/specs/${chosen} is too short (< 80 chars)` };
      fileCache.set(cacheKey, info);
      return info;
    }
    const info = { ok: true, fileName: chosen, content, isNa };
    fileCache.set(cacheKey, info);
    return info;
  };

  const ts = nowIso();
  for (const rule of SECURITY_DESIGN_SPEC_RULES) {
    const item = (govData.securityDesign || []).find((i) => i.id === rule.id);
    if (!item) continue;
    const primaryFile = rule.fileNames[0];
    if (item.status === "pass" || item.status === "na" || (item.status === "fail" && !force)) {
      skipped.push({ id: rule.id, file: primaryFile, reason: `already ${item.status}` });
      continue;
    }
    const spec = inspectSpec(rule.fileNames);
    if (!spec.ok) {
      skipped.push({ id: rule.id, file: spec.fileName, reason: spec.reason });
      continue;
    }
    const matched = spec.isNa || rule.patterns.every((re) => re.test(spec.content));
    if (!matched) {
      skipped.push({ id: rule.id, file: spec.fileName, reason: `missing required anchor in docs/specs/${spec.fileName}` });
      continue;
    }
    item.status = "pass";
    item.evidence = `Synced from docs/specs/${spec.fileName} (checklist --sync-from-specs)`;
    item.updatedAt = ts;
    syncedIds.push(rule.id);
  }

  return { syncedIds, skipped };
}

export const WEB_LAUNCH_ITEMS = [
  { id: "WL-01", title: "Responsive mobile viewport & zero horizontal overflow at 375px" },
  { id: "WL-02", title: "Touch tap targets >= 44x44px and readable mobile typography" },
  { id: "WL-03", title: "Keyboard navigation, focus rings, and WCAG AA contrast (>= 4.5:1)" },
  { id: "WL-04", title: "Clear page goal and single primary CTA above the fold" },
  { id: "WL-05", title: "Authentic contact channel and trust proof / legal footer verified" },
  { id: "WL-06", title: "Zero placeholder copy, Lorem Ipsum, or broken media assets" },
  { id: "WL-07", title: "Client + server form validation and double-submit protection" },
  { id: "WL-08", title: "Explicit loading, empty, error, and confirmation states on forms" },
  { id: "WL-09", title: "Privacy policy and terms links accessible where data is collected" },
  { id: "WL-10", title: "Consent / cookie notice aligned with analytics and regional rules" },
  { id: "WL-11", title: "Unique page titles and meta descriptions across public routes" },
  { id: "WL-12", title: "Open Graph / social share tags and canonical URLs configured" },
  { id: "WL-13", title: "Favicon, app icons, and web manifest configured" },
  { id: "WL-14", title: "robots.txt reviewed (allows public pages, blocks private/admin paths)" },
  { id: "WL-15", title: "sitemap.xml generated and reachable for public indexable routes" },
  { id: "WL-16", title: "Privacy-safe analytics script configured without leaking PII" },
  { id: "WL-17", title: "Primary conversion events wired and testable" },
  { id: "WL-18", title: "Cross-browser and real-device smoke check passed" },
  { id: "WL-19", title: "Core Web Vitals / performance budget and image optimization verified" },
  { id: "WL-20", title: "Custom 404 / error fallback pages and security headers verified" },
];

export const PRE_DEPLOY_ITEMS = [
  { id: "SEC-01", title: "Attack surface reduced (unused ports, debug routes, and mock seeds removed)" },
  { id: "SEC-02", title: "Access hardened (MFA active, least privilege, separate prod & backup credentials)" },
  { id: "SEC-03", title: "Secrets hygiene verified (.env excluded from Git, secret scan clean)" },
  { id: "SEC-04", title: "Monitoring, structured logging, and automated backup jobs configured" },
  { id: "SEC-05", title: "Docs-to-code convergence verified (audit --converge clean)" },
];

export const POST_DEPLOY_ITEMS = [
  { id: "PD-01", title: "Backup restore drill executed and verified with 0 errors" },
  { id: "PD-02", title: "Production vs backup credentials confirmed separate in live environment" },
  { id: "PD-03", title: "Production monitoring, error tracking, and alerts verified live" },
  { id: "PD-04", title: "Operations Runbook & DRP updated with real production endpoints and contacts" },
  { id: "PD-05", title: "Live web re-check passed (meta/OG, robots/sitemap, analytics, mobile smoke)" },
];

function hydrateGroup(defs, existing = [], naAllReason = "") {
  const existingMap = new Map((existing || []).map((item) => [String(item.id).toUpperCase(), item]));
  return defs.map((d) => {
    const prev = existingMap.get(d.id);
    if (prev) {
      return {
        id: d.id,
        title: d.title,
        status: prev.status || "pending",
        evidence: prev.evidence || "",
        reviewedBy: prev.reviewedBy || null,
        updatedAt: prev.updatedAt || null,
      };
    }
    return {
      id: d.id,
      title: d.title,
      status: naAllReason ? "na" : "pending",
      evidence: naAllReason || "",
      reviewedBy: null,
      updatedAt: naAllReason ? nowIso() : null,
    };
  });
}

/**
 * Creates a fresh governance checklist structure aligned with Project Blueprint security & launch gates.
 */
export function createDefaultGovernance(hasUi = true) {
  const noUiReason = hasUi ? "" : "N/A — no web UI";
  return {
    version: 1,
    updatedAt: nowIso(),
    hasUi: Boolean(hasUi),
    groupOwners: { ...DEFAULT_GROUP_OWNERS },
    requirementsQuality: hydrateGroup(REQUIREMENTS_QUALITY_ITEMS),
    securityDesign: hydrateGroup(SECURITY_DESIGN_ITEMS),
    webLaunch: hydrateGroup(WEB_LAUNCH_ITEMS, [], noUiReason),
    preDeploy: hydrateGroup(PRE_DEPLOY_ITEMS),
    postDeploy: hydrateGroup(POST_DEPLOY_ITEMS).map((item) =>
      item.id === "PD-05" && !hasUi ? { ...item, status: "na", evidence: noUiReason, updatedAt: nowIso() } : item,
    ),
    waivers: [],
  };
}

/**
 * Loads .studio/governance.json safely, returning null if not initialized.
 */
export function loadGovernance(paths) {
  if (!paths?.governanceJson || !existsSync(paths.governanceJson)) return null;
  const raw = readOptionalJson(paths.governanceJson, null);
  if (!raw || typeof raw !== "object") return null;
  const hasUi = raw.hasUi !== false;
  return {
    version: 1,
    updatedAt: raw.updatedAt || nowIso(),
    hasUi,
    groupOwners: { ...DEFAULT_GROUP_OWNERS, ...(raw.groupOwners || {}) },
    requirementsQuality: hydrateGroup(REQUIREMENTS_QUALITY_ITEMS, raw.requirementsQuality),
    securityDesign: hydrateGroup(SECURITY_DESIGN_ITEMS, raw.securityDesign),
    webLaunch: hydrateGroup(WEB_LAUNCH_ITEMS, raw.webLaunch, hasUi ? "" : "N/A — no web UI"),
    preDeploy: hydrateGroup(PRE_DEPLOY_ITEMS, raw.preDeploy),
    postDeploy: hydrateGroup(POST_DEPLOY_ITEMS, raw.postDeploy),
    waivers: Array.isArray(raw.waivers) ? raw.waivers : [],
  };
}

/**
 * Summarizes pass/na/fail/pending counts for a checklist array.
 */
export function summarizeChecklistGroup(items = []) {
  const list = Array.isArray(items) ? items : [];
  const passed = list.filter((i) => i.status === "pass").length;
  const na = list.filter((i) => i.status === "na").length;
  const failed = list.filter((i) => i.status === "fail").length;
  const pending = list.filter((i) => i.status !== "pass" && i.status !== "na" && i.status !== "fail").length;
  return {
    total: list.length,
    passed,
    na,
    failed,
    pending,
    ready: list.length > 0 && failed === 0 && pending === 0,
  };
}

/**
 * Summarizes all five governance checklist groups.
 */
export function summarizeGovernance(govData) {
  if (!govData) return null;
  return {
    requirementsQuality: summarizeChecklistGroup(govData.requirementsQuality),
    securityDesign: summarizeChecklistGroup(govData.securityDesign),
    webLaunch: summarizeChecklistGroup(govData.webLaunch),
    preDeploy: summarizeChecklistGroup(govData.preDeploy),
    postDeploy: summarizeChecklistGroup(govData.postDeploy),
    waiversCount: Array.isArray(govData.waivers) ? govData.waivers.length : 0,
  };
}

function renderChecklistTable(title, items, ownerLabel = "") {
  const s = summarizeChecklistGroup(items);
  const lines = [];
  const ownerTag = ownerLabel ? ` · Owner: ${ownerLabel}` : "";
  lines.push(`## ${title} (${s.passed + s.na}/${s.total} cleared · ${s.ready ? "READY" : "INCOMPLETE"}${ownerTag})`);
  lines.push("");
  lines.push("| ID | Check | Status | Evidence / Reason |");
  lines.push("| --- | --- | --- | --- |");
  for (const item of items) {
    const badge = item.status === "pass" ? "PASS" : item.status === "na" ? "N/A" : item.status === "fail" ? "FAIL" : "PENDING";
    const evBase = item.evidence || "-";
    const evText = item.reviewedBy ? `${evBase} (Reviewer: ${item.reviewedBy})` : evBase;
    lines.push(`| \`${item.id}\` | ${item.title} | **${badge}** | ${evText} |`);
  }
  lines.push("");
  return lines;
}

/**
 * Renders .studio/GOVERNANCE.md from governance.json for visual inspection in board.html.
 */
export function renderGovernanceMarkdown(paths, govData) {
  const owners = govData.groupOwners || DEFAULT_GROUP_OWNERS;
  const lines = [];
  lines.push(`# Governance, Security & Web Launch Checklists — ${basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/governance.json\` | Updated: ${govData.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(...renderChecklistTable("1. Requirements Quality Review (Gate 2A — Reviewer-Owned)", govData.requirementsQuality || [], owners.requirementsQuality || "human-reviewer"));
  lines.push(...renderChecklistTable("2. Security Design (SD-01..SD-07) — Stage 1B/2A Blueprint", govData.securityDesign, `${owners.securityDesign} · Canonical source: docs/specs/02-architecture-api.md & 03-ops-release.md (supports checklist --sync-from-specs)`));
  lines.push(...renderChecklistTable("3. Web Launch Readiness (WL-01..WL-20)", govData.webLaunch, owners.webLaunch));
  lines.push(...renderChecklistTable("4. Pre-Deploy Security (SEC-01..SEC-05) — Stage 5/6 Staging & Release Readiness", govData.preDeploy, `${owners.preDeploy} · Before cutover`));
  lines.push(...renderChecklistTable("5. Post-Deploy Verification (PD-01..PD-05) — Stage 6B Live Production & 0-Error Restore Drill", govData.postDeploy, `${owners.postDeploy} · After cutover`));
  lines.push("## 6. Formal Clarification Waivers");
  lines.push("");
  if (!govData.waivers || govData.waivers.length === 0) {
    lines.push("_No formal waivers recorded._");
  } else {
    lines.push("| ID | Marker / Target | Reason | Approved By | Date |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const w of govData.waivers) {
      lines.push(`| \`${w.id}\` | ${w.marker} | ${w.reason} | ${w.approvedBy || "user"} | ${w.approvedAt || "-"} |`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * Persists governance.json atomically (GOVERNANCE.md exported on demand via board --export-md).
 */
export function saveGovernance(paths, govData) {
  const next = {
    ...govData,
    updatedAt: nowIso(),
  };
  writeFileAtomic(paths.governanceJson, JSON.stringify(next, null, 2) + "\n");
  return next;
}

function resolveGroupByFlag(kindRaw) {
  const k = String(kindRaw || "").trim().toLowerCase();
  if (k === "requirements-quality" || k === "requirements" || k === "req" || k === "rq") return "requirementsQuality";
  if (k === "security-design" || k === "security" || k === "sd") return "securityDesign";
  if (k === "web-launch" || k === "web" || k === "wl") return "webLaunch";
  if (k === "pre-deploy" || k === "pre" || k === "sec") return "preDeploy";
  if (k === "post-deploy" || k === "post" || k === "pd") return "postDeploy";
  return null;
}

function assertHumanReviewer(reviewer) {
  const clean = String(reviewer || "").trim();
  const lower = clean.toLowerCase();
  if (!clean || AI_SELF_APPROVAL_NAMES.has(lower) || /^(?:ai|agent|bot|llm)[-_ ]/i.test(clean)) {
    failExit('RQ-* items are reviewer-owned and cannot be self-approved by AI. Ask the user or human reviewer to verify, then re-run with --reviewer "<human-name>".');
  }
  return clean;
}

function applyChecklistStatus(govData, rawTarget, status, evidence, reviewer = "") {
  const tokens = String(rawTarget || "")
    .split(/[|,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length === 0) return [];

  const groups = ["requirementsQuality", "securityDesign", "webLaunch", "preDeploy", "postDeploy"];
  const updated = [];
  const ts = nowIso();

  for (const token of tokens) {
    if (/^all-/i.test(token)) {
      const grpKey = resolveGroupByFlag(token.slice(4));
      if (!grpKey) failExit(`Unknown checklist group '${token}'. Use all-requirements-quality, all-security-design, all-web-launch, all-pre-deploy, or all-post-deploy.`);
      let verifiedReviewer = null;
      if (grpKey === "requirementsQuality" && (status === "pass" || status === "na")) {
        verifiedReviewer = assertHumanReviewer(reviewer);
      }
      for (const item of govData[grpKey]) {
        item.status = status;
        item.evidence = evidence;
        if (verifiedReviewer) item.reviewedBy = verifiedReviewer;
        item.updatedAt = ts;
        updated.push(item.id);
      }
      continue;
    }

    const upper = token.toUpperCase();
    let matched = false;
    for (const g of groups) {
      const found = govData[g].find((i) => i.id === upper);
      if (found) {
        if (g === "requirementsQuality" && (status === "pass" || status === "na")) {
          found.reviewedBy = assertHumanReviewer(reviewer);
        } else if (reviewer && String(reviewer).trim()) {
          found.reviewedBy = String(reviewer).trim();
        }
        found.status = status;
        found.evidence = evidence;
        found.updatedAt = ts;
        updated.push(found.id);
        matched = true;
        break;
      }
    }
    if (!matched) {
      failExit(`Checklist item '${token}' was not found (expected IDs like RQ-01, SD-01, WL-01, SEC-01, PD-01).`);
    }
  }
  return updated;
}

/**
 * CLI handler for `studio.mjs checklist [--init] [--kind <group>] [--pass|--na|--fail <IDs>] [--waive] [--json]`.
 */
export function cmdChecklist(paths, flags, helpers = {}) {
  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const hasUi = tasksData?.hasUi !== false;

  if (flags.init) {
    const existing = loadGovernance(paths);
    if (!existing || flags.force) {
      const created = saveGovernance(paths, createDefaultGovernance(hasUi));
      if (typeof helpers.onChanged === "function") helpers.onChanged();
      const summary = summarizeGovernance(created);
      if (flags.json) {
        console.log(formatJsonOutput({ ok: true, initialized: true, summary, governance: created }));
        return;
      }
      printVisualCard("GOVERNANCE CHECKLISTS INITIALIZED", `${paths.dirName}/governance.json`, [
        `UI Mode         : ${hasUi ? "Web UI enabled (WL-01..WL-20 active)" : "No Web UI (WL-01..WL-20 & PD-05 auto-N/A)"}`,
        `Requirements Q. : ${summary.requirementsQuality.passed}/${summary.requirementsQuality.total} (human reviewer-owned)`,
        `Security Design : ${summary.securityDesign.passed}/${summary.securityDesign.total}`,
        `Web Launch      : ${summary.webLaunch.passed + summary.webLaunch.na}/${summary.webLaunch.total}`,
        `Pre-Deploy      : ${summary.preDeploy.passed}/${summary.preDeploy.total}`,
        `Post-Deploy     : ${summary.postDeploy.passed + summary.postDeploy.na}/${summary.postDeploy.total}`,
      ]);
      return;
    }
  }

  let govData = loadGovernance(paths);
  const govExisted = Boolean(govData);
  const syncFromSpecs = Boolean(flags["sync-from-specs"]);
  const hasMutation = Boolean(flags.pass || flags.na || flags.fail || flags.waive || syncFromSpecs);
  if (!govData && !hasMutation) {
    if (flags.json) {
      console.log(formatJsonOutput({ exists: false, summary: null, governance: null }));
      return;
    }
    printVisualCard("CHECKLISTS NOT INITIALIZED", `${paths.dirName}/governance.json`, [
      "Run: node studio.mjs checklist --init",
    ]);
    return;
  }
  if (!govData) {
    govData = createDefaultGovernance(hasUi);
  }

  const reviewer = typeof flags.reviewer === "string" ? flags.reviewer.trim() : "";
  let changedIds = [];
  let syncReport = null;
  if (syncFromSpecs) {
    syncReport = syncSecurityDesignFromSpecs(paths, govData, { force: Boolean(flags.force) });
    changedIds.push(...syncReport.syncedIds);
  }
  if (typeof flags.pass === "string" && flags.pass.trim()) {
    const evidence = typeof flags.evidence === "string" && flags.evidence.trim() ? flags.evidence.trim() : "";
    if (!evidence) failExit('Passing a checklist item requires --evidence "<proof>".');
    changedIds.push(...applyChecklistStatus(govData, flags.pass, "pass", evidence, reviewer));
  }
  if (typeof flags.na === "string" && flags.na.trim()) {
    const reason = typeof flags.reason === "string" && flags.reason.trim() ? flags.reason.trim() : "";
    if (!reason) failExit('Marking a checklist item N/A requires --reason "<why>".');
    changedIds.push(...applyChecklistStatus(govData, flags.na, "na", reason, reviewer));
  }
  if (typeof flags.fail === "string" && flags.fail.trim()) {
    const reason = typeof flags.reason === "string" && flags.reason.trim() ? flags.reason.trim() : "";
    if (!reason) failExit('Marking a checklist item failed requires --reason "<why>".');
    changedIds.push(...applyChecklistStatus(govData, flags.fail, "fail", reason, reviewer));
  }

  let addedWaiver = null;
  if (flags.waive) {
    const marker = typeof flags.marker === "string" ? flags.marker.trim() : "";
    const reason = typeof flags.reason === "string" ? flags.reason.trim() : "";
    if (!marker || !reason) {
      failExit('Usage: studio.mjs checklist --waive --marker "<target>" --reason "<why>" [--by "<name>"]');
    }
    const id = `W-${String(govData.waivers.length + 1).padStart(2, "0")}`;
    addedWaiver = {
      id,
      marker,
      reason,
      approvedBy: typeof flags.by === "string" && flags.by.trim() ? flags.by.trim() : "user",
      approvedAt: nowIso(),
    };
    govData.waivers.push(addedWaiver);
  }

  if (changedIds.length > 0 || addedWaiver || (syncFromSpecs && !govExisted)) {
    govData = saveGovernance(paths, govData);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
  }

  const summary = summarizeGovernance(govData);
  const kindKey = resolveGroupByFlag(flags.kind);

  if (flags.json) {
    const subset = kindKey ? { [kindKey]: govData[kindKey] } : govData;
    console.log(formatJsonOutput({ ok: true, exists: true, changedIds, syncReport, addedWaiver, summary, governance: subset }));
    return;
  }

  if (addedWaiver) {
    printVisualCard("CLARIFICATION WAIVER RECORDED", `${addedWaiver.id}: ${addedWaiver.marker}`, [
      `Reason      : ${addedWaiver.reason}`,
      `Approved By : ${addedWaiver.approvedBy}`,
    ]);
    return;
  }

  const lines = [
    ...(syncReport ? [`Synced (Specs)  : ${syncReport.syncedIds.length > 0 ? syncReport.syncedIds.join(", ") : "none"} (${syncReport.skipped.length} skipped)`] : []),
    ...(changedIds.length > 0 ? [`Updated         : ${changedIds.join(", ")}`] : []),
    `Requirements Q. : ${summary.requirementsQuality.passed + summary.requirementsQuality.na}/${summary.requirementsQuality.total} (${summary.requirementsQuality.ready ? "READY" : "WAIT"}) [reviewer-owned]`,
    `Security Design : ${summary.securityDesign.passed + summary.securityDesign.na}/${summary.securityDesign.total} (${summary.securityDesign.ready ? "READY" : "WAIT"})`,
    `Web Launch      : ${summary.webLaunch.passed + summary.webLaunch.na}/${summary.webLaunch.total} (${summary.webLaunch.ready ? "READY" : "WAIT"})`,
    `Pre-Deploy      : ${summary.preDeploy.passed + summary.preDeploy.na}/${summary.preDeploy.total} (${summary.preDeploy.ready ? "READY" : "WAIT"})`,
    `Post-Deploy     : ${summary.postDeploy.passed + summary.postDeploy.na}/${summary.postDeploy.total} (${summary.postDeploy.ready ? "READY" : "WAIT"})`,
    `Waivers         : ${summary.waiversCount}`,
    `Store           : ${paths.dirName}/governance.json`,
  ];
  printVisualCard(changedIds.length > 0 ? "CHECKLIST UPDATED" : "GOVERNANCE CHECKLISTS", paths.dirName, lines);
}
