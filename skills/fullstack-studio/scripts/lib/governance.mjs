import { existsSync } from "node:fs";
import { basename } from "node:path";
import { failExit, nowIso, printVisualCard, readOptionalJson, writeFileAtomic } from "./common.mjs";

export const SECURITY_DESIGN_ITEMS = [
  { id: "SD-01", title: "Data classified (public / internal / confidential / restricted)" },
  { id: "SD-02", title: "STRIDE threat model documented for core trust boundaries" },
  { id: "SD-03", title: "Authn/Authz, RBAC, MFA, and session strategy defined" },
  { id: "SD-04", title: "Service accounts (non-human, least-privilege) separated from user accounts" },
  { id: "SD-05", title: "Secrets strategy defined (secret manager, rotation, CI scanning)" },
  { id: "SD-06", title: "3-2-1-1-0 backup architecture mapped (3 copies, 2 media, 1 offsite, 1 immutable)" },
  { id: "SD-07", title: "RTO and RPO recovery targets defined" },
];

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
        updatedAt: prev.updatedAt || null,
      };
    }
    return {
      id: d.id,
      title: d.title,
      status: naAllReason ? "na" : "pending",
      evidence: naAllReason || "",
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
 * Summarizes all four governance checklist groups.
 */
export function summarizeGovernance(govData) {
  if (!govData) return null;
  return {
    securityDesign: summarizeChecklistGroup(govData.securityDesign),
    webLaunch: summarizeChecklistGroup(govData.webLaunch),
    preDeploy: summarizeChecklistGroup(govData.preDeploy),
    postDeploy: summarizeChecklistGroup(govData.postDeploy),
    waiversCount: Array.isArray(govData.waivers) ? govData.waivers.length : 0,
  };
}

function renderChecklistTable(title, items) {
  const s = summarizeChecklistGroup(items);
  const lines = [];
  lines.push(`## ${title} (${s.passed + s.na}/${s.total} cleared · ${s.ready ? "READY" : "INCOMPLETE"})`);
  lines.push("");
  lines.push("| ID | Check | Status | Evidence / Reason |");
  lines.push("| --- | --- | --- | --- |");
  for (const item of items) {
    const badge = item.status === "pass" ? "PASS" : item.status === "na" ? "N/A" : item.status === "fail" ? "FAIL" : "PENDING";
    lines.push(`| \`${item.id}\` | ${item.title} | **${badge}** | ${item.evidence || "-"} |`);
  }
  lines.push("");
  return lines;
}

/**
 * Renders .studio/GOVERNANCE.md from governance.json for visual inspection in board.html.
 */
export function renderGovernanceMarkdown(paths, govData) {
  const lines = [];
  lines.push(`# Governance, Security & Web Launch Checklists — ${basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/governance.json\` | Updated: ${govData.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(...renderChecklistTable("1. Security Design Baseline (Gate 2A)", govData.securityDesign));
  lines.push(...renderChecklistTable("2. Web Launch Readiness (WL-01..WL-20)", govData.webLaunch));
  lines.push(...renderChecklistTable("3. Pre-Deploy Security Gate (Gate 6)", govData.preDeploy));
  lines.push(...renderChecklistTable("4. Post-Deploy & Restore Drill Gate (Gate 6B)", govData.postDeploy));
  lines.push("## 5. Formal Clarification Waivers");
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
 * Persists governance.json atomically and renders GOVERNANCE.md.
 */
export function saveGovernance(paths, govData) {
  const next = {
    ...govData,
    updatedAt: nowIso(),
  };
  writeFileAtomic(paths.governanceJson, JSON.stringify(next, null, 2) + "\n");
  writeFileAtomic(paths.governanceMd, renderGovernanceMarkdown(paths, next));
  return next;
}

function resolveGroupByFlag(kindRaw) {
  const k = String(kindRaw || "").trim().toLowerCase();
  if (k === "security-design" || k === "security" || k === "sd") return "securityDesign";
  if (k === "web-launch" || k === "web" || k === "wl") return "webLaunch";
  if (k === "pre-deploy" || k === "pre" || k === "sec") return "preDeploy";
  if (k === "post-deploy" || k === "post" || k === "pd") return "postDeploy";
  return null;
}

function applyChecklistStatus(govData, rawTarget, status, evidence) {
  const tokens = String(rawTarget || "")
    .split(/[|,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length === 0) return [];

  const groups = ["securityDesign", "webLaunch", "preDeploy", "postDeploy"];
  const updated = [];
  const ts = nowIso();

  for (const token of tokens) {
    if (/^all-/i.test(token)) {
      const grpKey = resolveGroupByFlag(token.slice(4));
      if (!grpKey) failExit(`Unknown checklist group '${token}'. Use all-security-design, all-web-launch, all-pre-deploy, or all-post-deploy.`);
      for (const item of govData[grpKey]) {
        item.status = status;
        item.evidence = evidence;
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
        found.status = status;
        found.evidence = evidence;
        found.updatedAt = ts;
        updated.push(found.id);
        matched = true;
        break;
      }
    }
    if (!matched) {
      failExit(`Checklist item '${token}' was not found (expected IDs like SD-01, WL-01, SEC-01, PD-01).`);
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
        console.log(JSON.stringify({ ok: true, initialized: true, summary, governance: created }, null, 2));
        return;
      }
      printVisualCard("GOVERNANCE CHECKLISTS INITIALIZED", `${paths.dirName}/governance.json`, [
        `UI Mode         : ${hasUi ? "Web UI enabled (WL-01..WL-20 active)" : "No Web UI (WL-01..WL-20 & PD-05 auto-N/A)"}`,
        `Security Design : ${summary.securityDesign.passed}/${summary.securityDesign.total}`,
        `Web Launch      : ${summary.webLaunch.passed + summary.webLaunch.na}/${summary.webLaunch.total}`,
        `Pre-Deploy      : ${summary.preDeploy.passed}/${summary.preDeploy.total}`,
        `Post-Deploy     : ${summary.postDeploy.passed + summary.postDeploy.na}/${summary.postDeploy.total}`,
      ]);
      return;
    }
  }

  let govData = loadGovernance(paths);
  const hasMutation = Boolean(flags.pass || flags.na || flags.fail || flags.waive);
  if (!govData && !hasMutation) {
    if (flags.json) {
      console.log(JSON.stringify({ exists: false, summary: null, governance: null }, null, 2));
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

  let changedIds = [];
  if (typeof flags.pass === "string" && flags.pass.trim()) {
    const evidence = typeof flags.evidence === "string" && flags.evidence.trim() ? flags.evidence.trim() : "";
    if (!evidence) failExit('Passing a checklist item requires --evidence "<proof>".');
    changedIds.push(...applyChecklistStatus(govData, flags.pass, "pass", evidence));
  }
  if (typeof flags.na === "string" && flags.na.trim()) {
    const reason = typeof flags.reason === "string" && flags.reason.trim() ? flags.reason.trim() : "";
    if (!reason) failExit('Marking a checklist item N/A requires --reason "<why>".');
    changedIds.push(...applyChecklistStatus(govData, flags.na, "na", reason));
  }
  if (typeof flags.fail === "string" && flags.fail.trim()) {
    const reason = typeof flags.reason === "string" && flags.reason.trim() ? flags.reason.trim() : "";
    if (!reason) failExit('Marking a checklist item failed requires --reason "<why>".');
    changedIds.push(...applyChecklistStatus(govData, flags.fail, "fail", reason));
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

  if (changedIds.length > 0 || addedWaiver) {
    govData = saveGovernance(paths, govData);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
  }

  const summary = summarizeGovernance(govData);
  const kindKey = resolveGroupByFlag(flags.kind);

  if (flags.json) {
    const subset = kindKey ? { [kindKey]: govData[kindKey] } : govData;
    console.log(JSON.stringify({ ok: true, exists: true, changedIds, addedWaiver, summary, governance: subset }, null, 2));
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
    ...(changedIds.length > 0 ? [`Updated         : ${changedIds.join(", ")}`] : []),
    `Security Design : ${summary.securityDesign.passed + summary.securityDesign.na}/${summary.securityDesign.total} (${summary.securityDesign.ready ? "READY" : "WAIT"})`,
    `Web Launch      : ${summary.webLaunch.passed + summary.webLaunch.na}/${summary.webLaunch.total} (${summary.webLaunch.ready ? "READY" : "WAIT"})`,
    `Pre-Deploy      : ${summary.preDeploy.passed + summary.preDeploy.na}/${summary.preDeploy.total} (${summary.preDeploy.ready ? "READY" : "WAIT"})`,
    `Post-Deploy     : ${summary.postDeploy.passed + summary.postDeploy.na}/${summary.postDeploy.total} (${summary.postDeploy.ready ? "READY" : "WAIT"})`,
    `Waivers         : ${summary.waiversCount}`,
    `Markdown        : ${paths.dirName}/GOVERNANCE.md`,
  ];
  printVisualCard(changedIds.length > 0 ? "CHECKLIST UPDATED" : "GOVERNANCE CHECKLISTS", paths.dirName, lines);
}
