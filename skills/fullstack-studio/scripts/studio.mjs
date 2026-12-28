#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import {
  BOARD_FILE,
  BOARD_HTML_FILE,
  ERD_JSON_FILE,
  ERD_MD_FILE,
  failExit,
  formatJsonOutput,
  getPaths,
  isCompactMode,
  LAYER_ORDER,
  LESSONS_JSON_FILE,
  LESSONS_MD_FILE,
  NOTES_FILE,
  nowIso,
  parseFlags,
  PENDING_FILE,
  PRD_FILE,
  printVisualCard,
  readOptionalJson,
  readTasks,
  readTasksSafe,
  redactSecretText,
  renderProgressBar,
  RESOURCES_DIR,
  ROADMAP_FILE,
  setCompactMode,
  SKIP_DIRS,
  SKIP_EXACT_NAMES,
  SKIP_EXTS,
  SUMMARIES_FILE,
  TASKS_FILE,
  TECHSTACK_JSON_FILE,
  VALID_STATUSES,
  WIKI_DIR,
  withTasksLock,
  writeFileAtomic,
} from "./lib/common.mjs";
import { cmdAdr, loadAdrDocs, renderAdrIndexMarkdown } from "./lib/adr.mjs";
import { auditConsistency, auditConverge, cmdAudit } from "./lib/audit.mjs";
import { cmdContext } from "./lib/context-pack.mjs";
import { cmdBacklog, cmdEpic, cmdFeature, cmdLink, cmdStory, cmdSubtask, cmdTask, cmdErdMutate } from "./lib/crud.mjs";
import { cmdDesign, auditDesignMd, extractStructuredDesignTokens, findDesignMdPath, readPrototypesManifest } from "./lib/design.mjs";
import { cmdDoctor, cmdSetup } from "./lib/doctor-setup.mjs";
import { auditErd, cmdErd, exportErdSql } from "./lib/erd.mjs";
import { upgrade } from "./lib/upgrade.mjs";
import { standards } from "./lib/standards.mjs";
import { premerge } from "./lib/engineering.mjs";
import { cmdGate, evaluateStageGates } from "./lib/gate.mjs";
import {
  AI_SELF_APPROVAL_NAMES,
  cmdChecklist,
  createDefaultGovernance,
  loadGovernance,
  renderGovernanceMarkdown,
  saveGovernance,
} from "./lib/governance.mjs";
import { appendHandoff, cmdHandoff, loadHandoff, renderHandoffMarkdown } from "./lib/handoff.mjs";
import { auditPrd, cmdPlan, cmdPrd, listPlans, resolvePrdPath, syncPrdVersions } from "./lib/prd.mjs";
import {
  checkScopeAccess,
  cmdCr,
  cmdScope,
  defaultScopeData,
  detectBrownfieldReadOnlyPaths,
  loadScope,
  renderScopeMarkdown,
  saveScope,
} from "./lib/scope.mjs";
import { auditEnterpriseSpecs, cmdSpecs, initEnterpriseSpecs, loadEnterpriseSpecs } from "./lib/specs.mjs";
import { cmdReview, loadReviews, renderReviewsMarkdown, summarizeBehavioralReviews } from "./lib/reviews.mjs";
import { captureScopeBaseline, evaluateTaskScopeDiff, getGitState } from "./lib/scope-diff.mjs";
import { evaluateReadiness, evaluateTraceability, extractRequirementsCatalog } from "./lib/traceability.mjs";
import { cmdTechStack, detectTechStack } from "./lib/techstack.mjs";
import { auditVibePack, cmdVibePack } from "./lib/vibepack.mjs";
import { cmdWorkflow, loadBlueprintWorkflow } from "./lib/workflow.mjs";
import { cmdStop, cmdWatch, cmdWatchStatus } from "./lib/watch.mjs";
import {
  buildWorkersSummary,
  checkFileCollision,
  COORDINATOR_ROLE,
  getSpecialistMeta,
  inferSpecialistRole,
  normalizeFilePath,
  normalizeRoleId,
  SPECIALIST_ROLES,
} from "./lib/agents.mjs";
import { readRevisionPages } from "./revisions.mjs";
import { prototypeReadiness } from "./lib/prototype-review.mjs";
import { renderStudioHtml } from "./render-studio-ui.mjs";

function syncBoardIfTasksExist(paths) {
  if (!existsSync(paths.tasks)) return;
  withTasksLock(paths, () => {
    const existing = readTasksSafe(paths);
    if (existing) writeAllOutputs(paths, existing);
  });
}

const VALID_DESIGN_PROVIDERS = new Set(["auto", "canvas", "foldline", "stitch", "figcraft", "manual"]);

function normalizeDesignScreens(meta) {
  const raw = meta?.screens;
  if (Array.isArray(raw)) {
    return raw.filter((s) => s && typeof s === "object");
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([key, val]) => (
      val && typeof val === "object" ? { id: val.id || val.screenId || key, ...val } : { id: key }
    ));
  }
  return [];
}

function collectDesignFiles(dir, prefix = "", depth = 0, out = []) {
  if (!existsSync(dir) || depth > 2) return out;
  for (const f of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relName = prefix ? `${prefix}/${f.name}` : f.name;
    const fullPath = join(dir, f.name);
    if (f.isDirectory()) {
      collectDesignFiles(fullPath, relName, depth + 1, out);
    } else if (f.isFile()) {
      out.push({ relName, fullPath, fileName: f.name });
    }
  }
  return out;
}

function encodePosixPath(relPath) {
  return String(relPath || "")
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function findFigcraftDocument(paths, figcraftMeta) {
  const declared = String(figcraftMeta?.documentPath || figcraftMeta?.file || "").trim();
  if (declared) return declared.replace(/\\/g, "/");
  if (!existsSync(paths.figcraftDir)) return "";
  try {
    const files = readdirSync(paths.figcraftDir, { withFileTypes: true })
      .filter((f) => f.isFile() && /\.(?:figcraft|fig)$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    return files.length > 0 ? `.figcraft/${files[0].name}` : "";
  } catch {
    return "";
  }
}

function loadProviderPages(designsDir, urlPrefix, meta, provider, extraMeta = {}) {
  const filesOnDisk = new Map();
  const baseLookup = new Map();
  const orderedEntries = [];
  for (const item of collectDesignFiles(designsDir)) {
    const ext = extname(item.fileName).toLowerCase();
    const relNoExt = item.relName.slice(0, item.relName.length - ext.length);
    const baseNoExt = basename(item.fileName, ext);
    let entry = filesOnDisk.get(relNoExt);
    if (!entry) {
      entry = { canonicalId: relNoExt, baseKey: baseNoExt };
      filesOnDisk.set(relNoExt, entry);
      if (!baseLookup.has(baseNoExt)) baseLookup.set(baseNoExt, entry);
      orderedEntries.push(entry);
    }
    const posixRel = encodePosixPath(item.relName);
    if (ext === ".html" || ext === ".htm") {
      entry.htmlFile = `${urlPrefix}/${posixRel}`;
      entry.sourceFile = `${urlPrefix}/${posixRel}`;
      try {
        entry.html = readFileSync(item.fullPath, "utf8").replace(/^\uFEFF/, "");
      } catch {}
    } else if ([".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
      entry.imagePath = `../${urlPrefix}/${posixRel}`;
      if (!entry.sourceFile) entry.sourceFile = `${urlPrefix}/${posixRel}`;
    }
  }

  const pages = [];
  const usedEntries = new Set();
  const projectUrl = provider === "stitch" ? (meta?.projectUrl || meta?.url || "") : "";
  const docPath = provider === "figcraft" ? (extraMeta.figcraftFile || "") : "";

  for (const s of normalizeDesignScreens(meta)) {
    const rawId = String(s.id || s.screenId || s.frameId || s.name || "");
    const fileStem = s.file ? basename(String(s.file), extname(String(s.file))) : "";
    const fileRelNoExt = s.file ? String(s.file).replace(/\\/g, "/").replace(/\.[^/.]+$/, "") : "";
    const baseId = rawId ? basename(rawId) : "";
    const disk =
      filesOnDisk.get(rawId) ||
      (fileRelNoExt ? filesOnDisk.get(fileRelNoExt) : null) ||
      filesOnDisk.get(baseId) ||
      baseLookup.get(rawId) ||
      (fileStem ? baseLookup.get(fileStem) : null) ||
      baseLookup.get(baseId) ||
      null;
    if (disk) usedEntries.add(disk);
    const resolvedId = rawId || fileStem || disk?.canonicalId || `screen-${pages.length + 1}`;
    const nodeLink = provider === "figcraft"
      ? (s.nodeLink || (s.frameId ? `figcraft://node/${s.frameId}` : ""))
      : "";
    pages.push({
      id: resolvedId,
      title: s.title || s.name || resolvedId || "Design Screen",
      deviceType: s.deviceType || "MOBILE",
      width: Number(s.width) || (provider === "figcraft" ? 1280 : 390),
      height: Number(s.height) || (provider === "figcraft" ? 800 : 844),
      htmlFile: disk?.htmlFile || "",
      html: disk?.html || "",
      imagePath: disk?.imagePath || "",
      sourceFile: disk?.sourceFile || "",
      provider,
      nodeLink,
      documentPath: docPath,
      projectUrl,
    });
  }

  for (const disk of orderedEntries) {
    if (usedEntries.has(disk)) continue;
    pages.push({
      id: disk.canonicalId,
      title: disk.baseKey.replace(/[-_]+/g, " "),
      deviceType: "DESKTOP",
      width: 1280,
      height: 900,
      htmlFile: disk.htmlFile || "",
      html: disk.html || "",
      imagePath: disk.imagePath || "",
      sourceFile: disk.sourceFile || "",
      provider,
      nodeLink: "",
      documentPath: docPath,
      projectUrl,
    });
  }

  return pages;
}

function loadDesignPages(paths, preferredProvider = "auto") {
  const stitchMeta = readOptionalJson(paths.stitchMeta, null);
  const figcraftMeta = readOptionalJson(paths.figcraftMeta, null);
  const protoMeta = existsSync(paths.prototypesManifest) ? readPrototypesManifest(paths) : null;
  const figcraftFile = findFigcraftDocument(paths, figcraftMeta);
  const projectUrl = stitchMeta?.projectUrl || stitchMeta?.url || "";

  const protoTokensCss = [paths.prototypesTokens, join(paths.prototypesDir,"shell.css")].map(file => {
    try { return readFileSync(file, "utf8").replace(/^\uFEFF/, ""); } catch { return ""; }
  }).join("\n").trim();
  const injectProtoTokens = (html) => {
    if (!html || !protoTokensCss) return html;
    if (/data-studio-tokens/i.test(html)) return html;
    const styleTag = `<style data-studio-tokens="1">\n${protoTokensCss}\n</style>`;
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${styleTag}\n</head>`);
    return `${styleTag}\n${html}`;
  };

  const protoRawPages = existsSync(paths.prototypesDir)
    ? loadProviderPages(paths.prototypesDir, "prototypes", protoMeta, protoMeta?.provider === "foldline" ? "foldline" : "canvas")
    : [];
  const protoMetaScreens = prototypeReadiness(paths).screens;
  const history = readRevisionPages(paths);
  const protoPages = protoRawPages
    .filter((p) => Boolean(p.html || p.imagePath))
    .map((p) => {
      const m = protoMetaScreens.find(s => s.id === p.id);
      return {
        ...p,
        html: p.html ? injectProtoTokens(p.html) : "",
        file: m?.file, module: m?.module, status: m?.status, version: m?.version,
        contentHash: m?.contentHash, optional: m?.optional,
        history: history.filter(row => row.file === m?.file).map(row => ({...row,html:injectProtoTokens(row.html)})),
        approved: m?.status === "approved",
        approvedAt: m?.approvedAt || null,
      };
    });

  const stitchPages = loadProviderPages(paths.stitchDesigns, ".stitch/designs", stitchMeta, "stitch");
  const figcraftPages = loadProviderPages(paths.figcraftDesigns, ".figcraft/designs", figcraftMeta, "figcraft", { figcraftFile });

  const hasCanvas = protoPages.length > 0 || Boolean(protoMeta);
  const hasStitch = stitchPages.length > 0 || Boolean(stitchMeta);
  const hasFigcraft = figcraftPages.length > 0 || Boolean(figcraftMeta) || Boolean(figcraftFile);
  let provider = "";
  if (preferredProvider === "foldline") provider = "foldline";
  else if (preferredProvider === "canvas") provider = "canvas";
  else if (hasCanvas) provider = protoMeta?.provider === "foldline" ? "foldline" : "canvas";
  else if (hasStitch && hasFigcraft) provider = "hybrid";
  else if (hasFigcraft) provider = "figcraft";
  else if (hasStitch) provider = "stitch";
  else if (preferredProvider && preferredProvider !== "auto") provider = preferredProvider;
  else provider = "canvas";

  let designPages;
  if ((preferredProvider === "canvas" || preferredProvider === "foldline") && protoPages.length > 0) {
    designPages = protoPages;
  } else {
    const protoIds = new Set(protoPages.map((p) => String(p.id || "").toLowerCase()).filter(Boolean));
    const protoTitles = new Set(protoPages.map((p) => String(p.title || "").trim().toLowerCase()).filter(Boolean));
    const notDup = (p) => {
      const pid = String(p.id || "").toLowerCase();
      const ptitle = String(p.title || "").trim().toLowerCase();
      return !(pid && protoIds.has(pid)) && !(ptitle && protoTitles.has(ptitle));
    };
    designPages = [...protoPages, ...figcraftPages.filter(notDup), ...stitchPages.filter(notDup)];
  }

  return {
    designMeta: {
      provider,
      preferredProvider: preferredProvider || "auto",
      projectId: stitchMeta?.projectId || "",
      projectUrl,
      designSystemName: stitchMeta?.designSystemName || figcraftMeta?.designSystemName || "",
      status: stitchMeta?.status || figcraftMeta?.status || "",
      figcraftFile,
      figcraftAuditScore: figcraftMeta?.auditScore ?? null,
    },
    designPages,
  };
}

function computeDesignSync(paths, designPath, designPages, preferredProvider = "auto") {
  const stitchMeta = readOptionalJson(paths.stitchMeta, null);
  const figcraftMeta = readOptionalJson(paths.figcraftMeta, null);
  const figcraftFile = findFigcraftDocument(paths, figcraftMeta);
  const stitchScreens = normalizeDesignScreens(stitchMeta);
  const figcraftScreens = normalizeDesignScreens(figcraftMeta);

  const pageByProviderKey = new Map();
  for (const p of designPages || []) {
    const prov = p.provider || "stitch";
    const keys = [
      String(p.id || ""),
      p.id ? basename(String(p.id)) : "",
      p.sourceFile ? basename(String(p.sourceFile), extname(String(p.sourceFile))) : "",
    ].filter(Boolean);
    for (const k of keys) {
      pageByProviderKey.set(`${prov}:${k}`, p);
    }
  }

  const missingScreens = [];
  const checkMetaScreens = (screens, prov) => {
    for (const s of screens) {
      const id = String(s?.id || s?.screenId || s?.frameId || s?.name || "");
      const fileStem = s?.file ? basename(String(s.file), extname(String(s.file))) : "";
      const found =
        pageByProviderKey.get(`${prov}:${id}`) ||
        (id ? pageByProviderKey.get(`${prov}:${basename(id)}`) : null) ||
        (fileStem ? pageByProviderKey.get(`${prov}:${fileStem}`) : null);
      if (!found || (!found.html && !found.imagePath)) {
        missingScreens.push({
          id: id || fileStem || "unknown",
          title: s?.title || s?.name || id || fileStem || "Screen",
          deviceType: s?.deviceType || "MOBILE",
          provider: prov,
        });
      }
    }
  };
  checkMetaScreens(figcraftScreens, "figcraft");
  checkMetaScreens(stitchScreens, "stitch");

  const canvasCount = (designPages || []).filter((p) => (p.provider === "canvas" || p.provider === "foldline") && Boolean(p.html || p.imagePath)).length;
  const stitchCount = (designPages || []).filter((p) => p.provider === "stitch" && Boolean(p.html || p.imagePath)).length;
  const figcraftCount = (designPages || []).filter((p) => p.provider === "figcraft" && Boolean(p.html || p.imagePath)).length;
  const downloadedCount = canvasCount + stitchCount + figcraftCount;
  const totalMetaScreens = stitchScreens.length + figcraftScreens.length;

  let designMdNewerThanStitch = false;
  let designMdNewerThanFigcraft = false;
  if (designPath && existsSync(designPath)) {
    let designMtime = 0;
    try { designMtime = statSync(designPath).mtimeMs; } catch {}
    if (designMtime > 0 && existsSync(paths.stitchMeta)) {
      try {
        designMdNewerThanStitch = designMtime > statSync(paths.stitchMeta).mtimeMs + 2000;
      } catch {}
    }
    if (designMtime > 0 && (existsSync(paths.figcraftMeta) || (figcraftFile && existsSync(join(paths.root, figcraftFile))))) {
      let fcMtime = 0;
      if (existsSync(paths.figcraftMeta)) {
        try { fcMtime = Math.max(fcMtime, statSync(paths.figcraftMeta).mtimeMs); } catch {}
      }
      if (figcraftFile && existsSync(join(paths.root, figcraftFile))) {
        try { fcMtime = Math.max(fcMtime, statSync(join(paths.root, figcraftFile)).mtimeMs); } catch {}
      }
      if (fcMtime > 0) designMdNewerThanFigcraft = designMtime > fcMtime + 2000;
    }
  }
  const designMdNewerThanExport = designMdNewerThanStitch || designMdNewerThanFigcraft;

  let provider = "";
  const hasCanvas = canvasCount > 0 || existsSync(paths.prototypesManifest);
  const hasStitch = stitchCount > 0 || Boolean(stitchMeta);
  const hasFigcraft = figcraftCount > 0 || Boolean(figcraftMeta) || Boolean(figcraftFile);
  if (preferredProvider === "foldline") provider = "foldline";
  else if (preferredProvider === "canvas") provider = "canvas";
  else if (hasCanvas) provider = "canvas";
  else if (hasStitch && hasFigcraft) provider = "hybrid";
  else if (hasFigcraft) provider = "figcraft";
  else if (hasStitch) provider = "stitch";
  else if (preferredProvider && preferredProvider !== "auto") provider = preferredProvider;
  else provider = "canvas";

  let status = "synced";
  if ((provider === "canvas" || provider === "foldline") && canvasCount > 0) {
    status = "synced";
    missingScreens.length = 0;
  } else if (totalMetaScreens === 0 && downloadedCount === 0) status = "no_stitch_yet";
  else if (missingScreens.length > 0) status = "missing_downloads";
  else if (designMdNewerThanExport) status = "design_stale";

  return {
    status,
    provider,
    preferredProvider: preferredProvider || "auto",
    totalMetaScreens,
    downloadedCount,
    canvasCount,
    stitchCount,
    figcraftCount,
    missingScreens,
    designMdNewerThanStitch,
    designMdNewerThanFigcraft,
    designMdNewerThanExport,
  };
}

function computeIndexProgress(paths) {
  const pendingRaw = existsSync(paths.pending) ? readOptionalJson(paths.pending, null) : null;
  const summariesRaw = existsSync(paths.summaries) ? readOptionalJson(paths.summaries, {}) : {};
  const summarizedFiles = summariesRaw && typeof summariesRaw === "object" && !Array.isArray(summariesRaw)
    ? Object.keys(summariesRaw).length
    : 0;
  let pendingFiles = 0;
  if (Array.isArray(pendingRaw)) {
    pendingFiles = pendingRaw.length;
  } else if (pendingRaw && typeof pendingRaw === "object") {
    pendingFiles = Number(pendingRaw.totalScanned) || (Array.isArray(pendingRaw.files) ? pendingRaw.files.length : 0);
  }
  const coveragePct = pendingFiles > 0
    ? Math.min(100, Math.round((summarizedFiles / pendingFiles) * 100))
    : (summarizedFiles > 0 ? 100 : 0);
  return { pendingFiles, summarizedFiles, coveragePct };
}

function loadWorkspaceExtras(paths, tasksData = null) {
  const prdPath = resolvePrdPath(paths);
  const prdMarkdown = prdPath ? readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "") : "";

  const wikiPages = [];
  if (existsSync(paths.wiki)) {
    for (const f of readdirSync(paths.wiki, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (f.isFile() && f.name.toLowerCase().endsWith(".md")) {
        wikiPages.push({
          name: f.name,
          content: readFileSync(join(paths.wiki, f.name), "utf8").replace(/^\uFEFF/, ""),
        });
      }
    }
  }

  const resolvedTasks = tasksData || readTasksSafe(paths);
  const preferredDesignProvider = resolvedTasks?.designProvider || "auto";
  const designPath = findDesignMdPath(paths);
  const designMd = designPath ? readFileSync(designPath, "utf8").replace(/^\uFEFF/, "") : "";
  const { designMeta, designPages } = loadDesignPages(paths, preferredDesignProvider);

  const erdData = readOptionalJson(paths.erdJson, { engine: "", engineReason: "", tables: [], relations: [] });
  const lessonsData = readOptionalJson(paths.lessonsJson, { version: 1, entries: [] });
  const notesRaw = readOptionalJson(paths.notes, { schemaVersion: 1, entries: {} });
  const workspaceNotes = notesRaw?.entries && typeof notesRaw.entries === "object" && !Array.isArray(notesRaw.entries)
    ? notesRaw.entries
    : {};
  const indexProgress = computeIndexProgress(paths);
  const techStack = detectTechStack(paths, erdData, prdMarkdown);
  const prdCheck = auditPrd(prdMarkdown, resolvedTasks);
  const erdCheck = auditErd(erdData);
  const erdSql = exportErdSql(erdData);
  const designCheck = auditDesignMd(designMd, prdMarkdown);
  const designTokens = extractStructuredDesignTokens(designMd);
  const plansInfo = listPlans(paths, resolvedTasks);
  const designSync = computeDesignSync(paths, designPath, designPages, preferredDesignProvider);
  const prdRevisionsRaw = readOptionalJson(paths.prdRevisions, { entries: [] });
  const prdRevisions = Array.isArray(prdRevisionsRaw?.entries) ? prdRevisionsRaw.entries : [];
  const prdVersionSync = syncPrdVersions(paths, prdMarkdown, { tasksData: resolvedTasks, source: "sync" });
  const designRevisionsRaw = readOptionalJson(paths.designRevisions, { entries: [] });
  const designRevisions = Array.isArray(designRevisionsRaw?.entries) ? designRevisionsRaw.entries : [];
  const adrDocs = loadAdrDocs(paths);
  const vibePackCheck = auditVibePack(paths);
  const workflowData = loadBlueprintWorkflow(paths, prdMarkdown, erdData);
  const scopeData = loadScope(paths);
  const scopeMd = scopeData ? renderScopeMarkdown(paths, scopeData) : "";
  const governanceData = loadGovernance(paths);
  const governanceMd = governanceData ? renderGovernanceMarkdown(paths, governanceData) : "";
  const handoffData = loadHandoff(paths);
  const handoffMd = handoffData.entries.length > 0 ? renderHandoffMarkdown(paths, handoffData) : "";
  const enterpriseSpecs = loadEnterpriseSpecs(paths);
  const specsAudit = auditEnterpriseSpecs(paths);
  const reviewsData = loadReviews(paths);
  const reviewsMd = reviewsData ? renderReviewsMarkdown(paths, reviewsData) : "";
  const reqCatalog = extractRequirementsCatalog(paths, { prdMarkdown });
  const behavioralReviewSummary = summarizeBehavioralReviews(reviewsData, reqCatalog.ids, reqCatalog.criticalIds);
  const traceabilityReport = evaluateTraceability(paths, resolvedTasks, { prdMarkdown, reviewsData });
  const readinessSummary = evaluateReadiness(paths, resolvedTasks, scopeData);
  const scopeAuditSummary = (() => {
    const tasks = Array.isArray(resolvedTasks?.tasks) ? resolvedTasks.tasks : [];
    const checked = tasks.filter((t) => t.scopeCheck);
    return {
      checkedTasks: checked.length,
      violations: checked.filter((t) => t.scopeCheck?.status === "violation").map((t) => ({ ref: t.ref, violations: t.scopeCheck.scopeViolations || [], overridden: Boolean(t.scopeCheck.override) })),
      undeclared: checked.filter((t) => t.scopeCheck?.status === "undeclared").map((t) => ({ ref: t.ref, files: t.scopeCheck.undeclaredChanged || [] })),
      unverifiable: checked.filter((t) => t.scopeCheck?.status === "unverifiable" || t.scopeCheck?.status === "unverifiable/ambiguous").map((t) => ({ ref: t.ref, status: t.scopeCheck.status, reason: t.scopeCheck.reason || (t.scopeCheck.limitations || [])[0] || "" })),
      overridden: checked.filter((t) => Boolean(t.scopeCheck?.override)).map((t) => ({ ref: t.ref, override: t.scopeCheck.override })),
    };
  })();
  const consistencyAudit = auditConsistency(paths, resolvedTasks, { prdMarkdown, scopeData, governanceData, reviewsData });
  const convergeAudit = auditConverge(paths, resolvedTasks, { prdMarkdown, reviewsData });

  return {
    appVersion: prdVersionSync.appVersion,
    docProfile: resolvedTasks?.docProfile === "enterprise" ? "enterprise" : "standard",
    prdMarkdown,
    prdCheck,
    prdRevisions,
    prdVersions: prdVersionSync.versions,
    adrDocs,
    vibePackCheck,
    workflowData,
    wikiPages,
    indexProgress,
    workspaceNotes,
    designMd,
    designCheck,
    designTokens,
    plansInfo,
    designSync,
    designRevisions,
    designMeta,
    designPages,
    erdData,
    erdCheck,
    erdSql,
    lessonsData,
    techStack,
    scopeData,
    scopeMd,
    governanceData,
    governanceMd,
    handoffData,
    handoffMd,
    reviewsData,
    reviewsMd,
    behavioralReviewSummary,
    traceabilityReport,
    readinessSummary,
    scopeAuditSummary,
    enterpriseSpecs,
    specsAudit,
    consistencyAudit,
    convergeAudit,
  };
}

function writeErdMd(paths, erdData) {
  const tables = Array.isArray(erdData?.tables) ? erdData.tables : [];
  const relations = Array.isArray(erdData?.relations) ? erdData.relations : [];
  if (tables.length === 0 && !existsSync(paths.erdJson)) return;
  const lines = [];
  lines.push(`# ERD Design & RDBMS Choice`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${ERD_JSON_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\``);
  lines.push("");
  lines.push(`- **Chosen RDBMS:** ${erdData.engine || "Not chosen yet"}`);
  if (erdData.engineReason) lines.push(`- **Selection Reason:** ${erdData.engineReason}`);
  lines.push("");
  lines.push("```mermaid");
  lines.push("erDiagram");
  const cardSymbol = (c) => {
    if (c === "1:1") return "||--||";
    if (c === "M:N") return "}o--o{";
    return "||--o{";
  };
  for (const r of relations) {
    const labelSuffix = r.onDelete ? ` [ON DELETE ${String(r.onDelete).toUpperCase()}]` : "";
    lines.push(`    ${r.from} ${cardSymbol(r.cardinality)} ${r.to} : "${String((r.label || r.cardinality || "relation") + labelSuffix).replace(/"/g, "'")}"`);
  }
  for (const t of tables) {
    lines.push(`    ${t.name} {`);
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? "FK" : c.unique ? "UK" : "";
      const cleanType = String(c.type || "text").replace(/\s+/g, "_");
      lines.push(`        ${cleanType} ${c.name}${key ? ` ${key}` : ""}`);
    }
    lines.push("    }");
  }
  lines.push("```");
  lines.push("");
  for (const t of tables) {
    lines.push(`### Table \`${t.name}\`${t.label ? ` — ${t.label}` : ""}`);
    if (t.comment) lines.push(t.comment);
    lines.push("");
    lines.push("| Column | Type | Key | Description |");
    lines.push("| --- | --- | --- | --- |");
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? `FK -> ${c.fk}` : c.unique ? "Unique" : "-";
      lines.push(`| \`${c.name}\` | \`${c.type}\` | ${key} | ${c.comment || "-"} |`);
    }
    if (Array.isArray(t.indexes) && t.indexes.length > 0) {
      lines.push("");
      lines.push("**Indexes:**");
      for (const idx of t.indexes) {
        const idxName = idx.name || `idx_${t.name}_${(idx.columns || []).join("_")}`;
        lines.push(`- \`${idxName}\` (${(idx.columns || []).join(", ")})${idx.unique ? " [UNIQUE]" : ""}`);
      }
    }
    lines.push("");
  }
  writeFileAtomic(paths.erdMd, lines.join("\n"));
}

function writeLessonsMd(paths, lessonsData) {
  const entries = Array.isArray(lessonsData?.entries) ? lessonsData.entries : [];
  if (entries.length === 0 && !existsSync(paths.lessonsJson)) return;
  const lines = [];
  lines.push(`# AI Review Notes & Self-Learning`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${LESSONS_JSON_FILE}\` | Total lessons: ${entries.length}`);
  lines.push("");
  if (entries.length === 0) {
    lines.push("No lessons recorded yet. Every user correction or phase review is logged here automatically and synced to Supermemory.");
  } else {
    for (const e of entries) {
      lines.push(`### [Phase ${e.phase || 1}] ${e.summary}`);
      lines.push(`- **Category:** ${e.category || "preference"} | **Scope:** ${e.scope || "project"} | **Supermemory:** ${e.supermemorySynced ? "Synced" : "Local"}`);
      if (e.trigger) lines.push(`- **Trigger:** ${e.trigger}`);
      lines.push(`- **AI Behavior Change:** ${e.action}`);
      lines.push(`- **Recorded:** ${e.createdAt || "-"}`);
      lines.push("");
    }
  }
  writeFileAtomic(paths.lessonsMd, lines.join("\n"));
}

function buildLivePayload(paths, data, extras) {
  return {
    project: data.project || basename(paths.root),
    projectType: data.projectType === "existing" ? "existing" : "new",
    docProfile: data.docProfile === "enterprise" ? "enterprise" : "standard",
    hasUi: data.hasUi !== false,
    dirName: paths.dirName,
    appVersion: extras.appVersion || "1.0.0",
    updatedAt: data.updatedAt || nowIso(),
    executionMode: data.executionMode || "checkpoint",
    signoffs: data.signoffs || {},
    vibePackCheck: extras.vibePackCheck || null,
    features: Array.isArray(data.features) ? data.features : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    prdMarkdown: extras.prdMarkdown || "",
    prdCheck: extras.prdCheck || null,
    prdRevisions: Array.isArray(extras.prdRevisions) ? extras.prdRevisions : [],
    prdVersions: Array.isArray(extras.prdVersions) ? extras.prdVersions : [],
    adrDocs: extras.adrDocs || { indexMarkdown: "", records: [] },
    workflowData: extras.workflowData || { sourceFile: "", sourceLabel: "", flows: [], totalNodes: 0, totalEdges: 0 },
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    indexProgress: extras.indexProgress || { pendingFiles: 0, summarizedFiles: 0, coveragePct: 0 },
    workspaceNotes: extras.workspaceNotes || {},
    designMd: extras.designMd || "",
    designCheck: extras.designCheck || null,
    designTokens: extras.designTokens || { colors: [], typography: [], spacing: [], radius: [] },
    plansInfo: extras.plansInfo || { active: { planNumber: 1, planName: "Plan 1", taskCount: 0, doneCount: 0 }, archived: [] },
    designSync: extras.designSync || null,
    designRevisions: Array.isArray(extras.designRevisions) ? extras.designRevisions : [],
    designMeta: extras.designMeta || {},
    designPages: Array.isArray(extras.designPages) ? extras.designPages : [],
    erdData: extras.erdData && Array.isArray(extras.erdData.tables) ? extras.erdData : { engine: "", engineReason: "", tables: [], relations: [] },
    erdCheck: extras.erdCheck || { ready: true, errors: [], warnings: [], stats: { tables: 0, columns: 0, relations: 0, indexes: 0, isolatedTables: 0 } },
    erdSql: extras.erdSql || { dialect: "postgres", sql: "" },
    specialistCatalog: { coordinator: COORDINATOR_ROLE, roles: SPECIALIST_ROLES },
    techStack: extras.techStack && Array.isArray(extras.techStack.layers) ? extras.techStack : { summary: "", layers: [], connections: [] },
    scopeMd: extras.scopeMd || "",
    governanceMd: extras.governanceMd || "",
    handoffMd: extras.handoffMd || "",
    reviewsMd: extras.reviewsMd || "",
    behavioralReviewSummary: extras.behavioralReviewSummary || null,
    traceabilityReport: extras.traceabilityReport || null,
    readinessSummary: extras.readinessSummary || null,
    scopeAuditSummary: extras.scopeAuditSummary || null,
    convergeAudit: extras.convergeAudit || null,
    enterpriseSpecs: extras.enterpriseSpecs || { dirExists: false, indexMarkdown: "", docs: [] },
  };
}

function writeAllOutputs(paths, data, options = {}) {
  const preloaded = options.extras || null;
  const extras = preloaded || loadWorkspaceExtras(paths, data);
  if (options.exportMd) {
    writeBoard(paths, data);
    writeRoadmap(paths, data);
    writeErdMd(paths, extras.erdData);
    writeLessonsMd(paths, extras.lessonsData);
    if (extras.scopeMd) writeFileAtomic(paths.scopeMd, extras.scopeMd);
    if (extras.governanceMd) writeFileAtomic(paths.governanceMd, extras.governanceMd);
    if (extras.handoffMd) writeFileAtomic(paths.handoffMd, extras.handoffMd);
    if (extras.reviewsMd) writeFileAtomic(paths.reviewsMd, extras.reviewsMd);
    const adrRecords = extras.adrDocs?.records || [];
    if (adrRecords.length > 0) writeFileAtomic(paths.adrMd, renderAdrIndexMarkdown(paths, adrRecords));
  }
  writeFileAtomic(paths.boardHtml, renderStudioHtml(paths, data, extras));
  return extras;
}

function saveTasks(paths, data) {
  data.updatedAt = nowIso();
  writeFileAtomic(paths.tasks, JSON.stringify(data, null, 2) + "\n");
  writeAllOutputs(paths, data);
}

function layerRank(layer) {
  const idx = LAYER_ORDER.indexOf(layer);
  return idx === -1 ? 99 : idx;
}

function featureRank(data, featureId) {
  const list = Array.isArray(data.features) ? data.features : [];
  const idx = list.findIndex((f) => f.id === featureId);
  return idx === -1 ? 999 : idx;
}

function sortTasks(data, tasks) {
  return [...tasks].sort((a, b) => {
    const phaseDiff = (a.phase ?? 1) - (b.phase ?? 1);
    if (phaseDiff !== 0) return phaseDiff;
    const layerDiff = layerRank(a.layer) - layerRank(b.layer);
    if (layerDiff !== 0) return layerDiff;
    const featDiff = featureRank(data, a.feature) - featureRank(data, b.feature);
    if (featDiff !== 0) return featDiff;
    const posDiff = (a.position ?? 0) - (b.position ?? 0);
    if (posDiff !== 0) return posDiff;
    return String(a.ref).localeCompare(String(b.ref));
  });
}

function validateData(data) {
  const errors = [];
  if (!data || typeof data !== "object") {
    return ["Root JSON must be an object."];
  }
  if (data.designProvider !== undefined && !VALID_DESIGN_PROVIDERS.has(data.designProvider)) {
    errors.push(`Invalid designProvider '${data.designProvider}' (use: auto, canvas, foldline, stitch, figcraft, manual).`);
  }
  if (!Array.isArray(data.features)) {
    errors.push("Field 'features' must be an array.");
  }
  if (!Array.isArray(data.tasks)) {
    errors.push("Field 'tasks' must be an array.");
    return errors;
  }

  const featureMap = new Map();
  const featureIds = new Set();
  for (const f of data.features ?? []) {
    if (!f?.id || !f?.name) {
      errors.push(`Feature must have 'id' and 'name': ${JSON.stringify(f)}`);
    } else if (featureIds.has(f.id)) {
      errors.push(`Duplicate feature id: ${f.id}`);
    } else {
      featureIds.add(f.id);
      featureMap.set(f.id, f);
    }
    if (f?.subFeatures !== undefined) {
      if (!Array.isArray(f.subFeatures) || f.subFeatures.some((s) => typeof s !== "string")) {
        errors.push(`Feature '${f?.id || "?"}' has invalid 'subFeatures' (must be an array of strings).`);
      }
    }
  }

  const refs = new Set();
  for (const t of data.tasks) {
    if (!t?.ref || typeof t.ref !== "string") {
      errors.push(`Task must have a string 'ref': ${JSON.stringify(t)}`);
      continue;
    }
    if (refs.has(t.ref)) {
      errors.push(`Duplicate task ref: ${t.ref}`);
    }
    refs.add(t.ref);

    if (!t.title || typeof t.title !== "string") {
      errors.push(`Task ${t.ref} must have a 'title'.`);
    }
    if (!t.feature || (featureIds.size > 0 && !featureIds.has(t.feature))) {
      errors.push(`Task ${t.ref} references feature '${t.feature}' which is not listed in 'features'.`);
    }
    if (typeof t.phase !== "number" || t.phase < 1) {
      errors.push(`Task ${t.ref} must have 'phase' >= 1.`);
    }
    if (!LAYER_ORDER.includes(t.layer)) {
      errors.push(`Task ${t.ref} has invalid layer '${t.layer}' (use: ${LAYER_ORDER.join(", ")}).`);
    }
    if (!VALID_STATUSES.has(t.status)) {
      errors.push(`Task ${t.ref} has invalid status '${t.status}'.`);
    }
    if (data.hasUi === false && (t.layer === "prototype" || t.layer === "frontend")) {
      errors.push(`Task ${t.ref} uses UI layer '${t.layer}' on a --no-ui project.`);
    }
    if (typeof t.story === "string" && t.story.trim() && featureMap.has(t.feature)) {
      const parentEpic = featureMap.get(t.feature);
      const storyCandidates = new Set([
        ...(Array.isArray(parentEpic.subFeatures) ? parentEpic.subFeatures : []),
        ...(Array.isArray(parentEpic.stories)
          ? parentEpic.stories.flatMap((s) => [s?.id, s?.title, s?.userStory].filter(Boolean))
          : []),
      ]);
      if (storyCandidates.size > 0 && !storyCandidates.has(t.story.trim())) {
        errors.push(`Task ${t.ref} references unknown story '${t.story}' not found in Epic '${t.feature}'.`);
      }
    }
  }

  const taskMap = new Map(data.tasks.map((t) => [t.ref, t]));
  for (const t of data.tasks) {
    for (const dep of t.dependsOn ?? []) {
      if (!taskMap.has(dep)) {
        errors.push(`Task ${t.ref} depends on '${dep}' which was not found.`);
      }
      if (dep === t.ref) {
        errors.push(`Task ${t.ref} cannot depend on itself.`);
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  function dfs(ref) {
    if (visiting.has(ref)) {
      errors.push(`Circular dependency detected at task '${ref}'.`);
      return;
    }
    if (visited.has(ref)) return;
    visiting.add(ref);
    const t = taskMap.get(ref);
    for (const dep of t?.dependsOn ?? []) {
      if (taskMap.has(dep)) dfs(dep);
    }
    visiting.delete(ref);
    visited.add(ref);
  }
  for (const t of data.tasks) dfs(t.ref);

  return errors;
}

function unmetDependencies(data, task) {
  const doneRefs = new Set(data.tasks.filter((t) => t.status === "done").map((t) => t.ref));
  return (task.dependsOn ?? []).filter((dep) => !doneRefs.has(dep));
}

function computeFeatureStatus(ft) {
  if (ft.length === 0) return "CREATED";
  if (ft.some((t) => t.status === "failed")) return "FAILED";
  if (ft.every((t) => t.status === "done")) return "DONE";
  if (ft.some((t) => t.status === "doing" || t.status === "done")) return "IN PROGRESS";
  return "CREATED";
}

function writeBoard(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const doingCount = tasks.filter((t) => t.status === "doing").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;
  const todoCount = tasks.filter((t) => t.status === "todo").length;

  const featureMap = new Map((data.features ?? []).map((f) => [f.id, f.name]));
  const lines = [];
  lines.push(`# Kanban Board — ${data.project || basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${TASKS_FILE}\` | Roadmap: \`${paths.dirName}/${ROADMAP_FILE}\` | Visual UI: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, total)}\``);
  lines.push(`- **Created (To Do):** ${todoCount} | **In Progress:** ${doingCount} | **Done:** ${doneCount} | **Failed:** ${failedCount}`);
  lines.push("");

  if ((data.features ?? []).length > 0) {
    lines.push("## Epic Summary");
    lines.push("");
    lines.push("| Epic | Status | Progress |");
    lines.push("| --- | --- | --- |");
    for (const f of data.features) {
      const ft = tasks.filter((t) => t.feature === f.id);
      const fd = ft.filter((t) => t.status === "done").length;
      lines.push(`| ${f.name} (\`${f.id}\`) | ${computeFeatureStatus(ft)} | ${fd}/${ft.length} |`);
    }
    lines.push("");
  }

  const phases = [...new Set(tasks.map((t) => t.phase ?? 1))].sort((a, b) => a - b);
  for (const phase of phases) {
    const pt = tasks.filter((t) => (t.phase ?? 1) === phase);
    const pd = pt.filter((t) => t.status === "done").length;
    lines.push(`## Milestone ${phase} (${pd}/${pt.length})`);
    lines.push("");
    for (const layer of LAYER_ORDER) {
      const lt = pt.filter((t) => t.layer === layer);
      if (lt.length === 0) continue;
      lines.push(`### Layer: ${layer}`);
      lines.push("");
      for (const t of lt) {
        const icon =
          t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        const fname = featureMap.get(t.feature) || t.feature;
        const deps = (t.dependsOn ?? []).length > 0 ? ` *(deps: ${t.dependsOn.join(", ")})*` : "";
        const statusTag =
          t.status === "doing" ? " `[IN PROGRESS]`" : t.status === "failed" ? " `[FAILED]`" : t.status === "done" ? " `[DONE]`" : "";
        lines.push(`- ${icon} \`${t.ref}\` — **${t.title}** (${fname})${deps}${statusTag}`);
      }
      lines.push("");
    }
  }

  writeFileAtomic(paths.board, lines.join("\n"));
}

function writeRoadmap(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const project = data.project || basename(paths.root);
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const lines = [];
  lines.push(`# Project Roadmap — ${project}`);
  lines.push("");
  lines.push(`> Auto-synced with \`${paths.dirName}/${TASKS_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, tasks.length)}\``);
  lines.push("");
  lines.push("## Roadmap Flow Map");
  lines.push("");
  lines.push("```mermaid");
  lines.push("flowchart LR");
  const safeNode = (id) => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const safeLabel = (txt) => String(txt || "").replace(/"/g, "'");
  lines.push(`    ROOT["${safeLabel(project)}"]`);
  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fId = `F_${safeNode(f.id)}`;
    lines.push(`    ${fId}["${safeLabel(f.name)} (Milestone ${f.phase ?? 1} · ${fd}/${ft.length})"]`);
    lines.push(`    ROOT --> ${fId}`);
    for (const t of ft) {
      const tId = `T_${safeNode(t.ref)}`;
      lines.push(`    ${tId}["${safeLabel(t.title)} [${t.status.toUpperCase()}]"]`);
      lines.push(`    ${fId} --> ${tId}`);
    }
  }
  lines.push("```");
  lines.push("");

  const allPhases = [...new Set([
    ...(data.features ?? []).map((f) => Number(f.phase) || 1),
    ...tasks.map((t) => Number(t.phase) || 1),
  ])].sort((a, b) => a - b);

  if (allPhases.length > 0 && (data.features ?? []).length > 0) {
    lines.push("## Epic x Milestone Matrix");
    lines.push("");
    lines.push(`| Epic | ${allPhases.map((p) => `Milestone ${p}`).join(" | ")} |`);
    lines.push(`| --- | ${allPhases.map(() => "---").join(" | ")} |`);
    for (const f of data.features ?? []) {
      const fTasks = tasks.filter((t) => t.feature === f.id);
      const cells = allPhases.map((p) => {
        const pt = fTasks.filter((t) => (Number(t.phase) || 1) === p);
        if (pt.length === 0) return "-";
        const pd = pt.filter((t) => t.status === "done").length;
        const hasRev = pt.some((t) => t.kind === "revision");
        return `${pd}/${pt.length}${hasRev ? " [Rev]" : ""}`;
      });
      lines.push(`| ${f.name} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }

  lines.push("## Epic Details, User Stories, and Sub-tasks");
  lines.push("");

  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fStatus = computeFeatureStatus(ft);
    lines.push(`### ${f.name}: Milestone ${f.phase ?? 1} (${fStatus}, ${fd}/${ft.length} sub-tasks)`);
    if (f.description) lines.push(`- **Description:** ${f.description}`);
    if ((f.subFeatures ?? []).length > 0) {
      lines.push("- **User Stories:**");
      for (const sf of f.subFeatures) lines.push(`  - ${sf}`);
    }
    lines.push("- **Sub-tasks:**");
    if (ft.length === 0) {
      lines.push("  - *(No tasks yet)*");
    } else {
      for (const t of ft) {
        const icon = t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        lines.push(`  - ${icon} \`${t.ref}\` — ${t.title} *(${t.layer})*`);
      }
    }
    lines.push("");
  }

  writeFileAtomic(paths.roadmap, lines.join("\n"));
}

const EXISTING_CODE_MARKERS = [
  "package.json", "Cargo.toml", "pyproject.toml", "go.mod", "pubspec.yaml", "composer.json", "pom.xml",
  "src", "app", "apps", "packages", "lib", "server", "backend", "frontend", "cmd", "internal", "prisma", "drizzle",
];

function detectProjectProfile(paths, flags) {
  const rawMode = typeof flags.mode === "string" ? flags.mode.trim().toLowerCase() : "";
  const detectedExisting = EXISTING_CODE_MARKERS.some((entry) => existsSync(join(paths.root, entry)));
  const projectType = rawMode === "existing" || rawMode === "new" ? rawMode : (detectedExisting ? "existing" : "new");
  const hasUi = !(Boolean(flags["no-ui"]) || Boolean(flags["api-only"]));
  const rawProfile = typeof flags.profile === "string" ? flags.profile.trim().toLowerCase() : "standard";
  if (rawProfile && rawProfile !== "standard" && rawProfile !== "enterprise") {
    failExit(`Invalid --profile '${rawProfile}'. Allowed: standard, enterprise`);
  }
  const docProfile = rawProfile === "enterprise" ? "enterprise" : "standard";
  return { projectType, hasUi, docProfile };
}

function cmdInit(paths, flags) {
  const projectName = typeof flags.name === "string" ? flags.name : basename(paths.root);
  const profile = detectProjectProfile(paths, flags);
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  if (!existsSync(paths.wiki)) mkdirSync(paths.wiki, { recursive: true });

  if (!existsSync(paths.prd) || flags.force) {
    const prdTplPath = join(RESOURCES_DIR, "prd-template.md");
    const fallbackPrd = `# Comprehensive PRD — ${projectName}

> 7-chapter product & software requirements specification (mapped to common requirements engineering practices). Read it token-efficiently with \`node $STUDIO prd --outline\` or \`node $STUDIO prd --section <number|slug>\`. Verify completeness with \`node $STUDIO prd --check\` and apply revisions with \`node $STUDIO prd --revise <id> --content "..."\`.

## 1. Executive Summary & Business Goals
- **Background & Business Opportunity:** ...
- **Problem Statement:** ...
- **Proposed Solution:** ...
- **Target Impact & Measurable KPIs:** ...
- **Glossary (Key Terms):** ...

## 2. Target Users, Personas & Roles
- **Primary User Segments:** ...
- **Admin & Operations Roles:** ...
- **Roles & Permissions Matrix:** ...

## 3. Scope, Business Rules & Non-Goals
- **In-Scope MVP Deliverables:** ...
- **Core Business Rules & Compliance:** ...
- **Explicit Non-Goals (Out of Scope for This Cycle):** ...
- **Assumptions, Constraints & Dependencies:** ...
- **Open Questions:**
  - [ ] \`[OQ-1]\` ... (Owner: ..., Target: ...)

## 4. Functional Requirements & User Flows

### Feature 1: <Feature Name> (\`<feature-slug>\`) — Phase 1
- **Goal:** ...
- **User Flow (Step-by-Step Scenario):**
  1. ...
  2. ...
- **Edge Cases & Error Handling:**
  - ...
- **Data / API Contract:** ...
- **Acceptance Criteria:**
  - [ ] \`F1-AC1\` ...
  - [ ] \`F1-AC2\` ...

## 5. UX Direction & Visual Design (DESIGN.md -> Studio Prototype Canvas)
- **Brand Atmosphere & Visual Direction:** ...
- **Anti-Slop Design Guardrails (\`DESIGN.md\`):** ...
- **Core Screens to Prototype:** ...

## 6. Technical Architecture, Data Model & Security
- **Frontend:** ...
- **Backend:** ...
- **Database & ORM:** ...
- **Backend API Layer:** ...
- **Frontend & Backend Integration:** ...
- **Testing & QA Strategy:** ...
- **Deploy & Hosting:** ...
- **Main Data Entities & Relations:** ...
- **Authentication, Privacy & External Integrations:** ...
- **Non-Functional Requirements (Measurable):**
  - Performance: ... (e.g., p95 API response < 300ms for 1,000 rows)
  - Security & Privacy: ... (e.g., Argon2id hashing, TLS 1.3, zero PII in logs)
  - Availability & Reliability: ... (e.g., 99.5% monthly uptime, daily backups)
  - Accessibility: ... (e.g., WCAG 2.1 AA contrast >= 4.5:1, keyboard navigation)

## 7. Release Milestones, Testing & Risks
- **Phase Rollout Plan:** ...
- **Verification & Launch Readiness Criteria:** ...
- **Key Risks & Mitigations:** ...
`;
    const prdTemplate = existsSync(prdTplPath)
      ? readFileSync(prdTplPath, "utf8").replace(/^\uFEFF/, "").replace(/<Project Name>/g, projectName)
      : fallbackPrd;
    writeFileSync(paths.prd, prdTemplate, "utf8");
  }

  if (!existsSync(paths.techstackJson) || flags.force) {
    const cleanTs = flags["with-samples"]
      ? readOptionalJson(join(RESOURCES_DIR, "techstack-schema.json"), { updatedAt: nowIso(), summary: "", layers: [], connections: [] })
      : { updatedAt: nowIso(), summary: "", layers: [], connections: [] };
    cleanTs.updatedAt = nowIso();
    writeFileAtomic(paths.techstackJson, JSON.stringify(cleanTs, null, 2) + "\n");
  }

  if (!existsSync(paths.erdJson) || flags.force) {
    const cleanErd = flags["with-samples"]
      ? readOptionalJson(join(RESOURCES_DIR, "erd-schema.json"), {
          updatedAt: nowIso(),
          engine: "Not chosen yet",
          engineReason: "Discuss the database choice in Stage 1 (Phase 1B) before creating tables.",
          tables: [],
          relations: [],
        })
      : {
          updatedAt: nowIso(),
          engine: "Not chosen yet",
          engineReason: "Discuss the database choice in Stage 1 (Phase 1B) before creating tables.",
          tables: [],
          relations: [],
        };
    cleanErd.updatedAt = nowIso();
    writeFileAtomic(paths.erdJson, JSON.stringify(cleanErd, null, 2) + "\n");
  }

  if (!existsSync(paths.lessonsJson) || flags.force) {
    writeFileAtomic(paths.lessonsJson, JSON.stringify({ version: 1, updatedAt: nowIso(), entries: [] }, null, 2) + "\n");
  }

  if (profile.docProfile === "enterprise") {
    if (!existsSync(paths.scopeJson) || flags.force) {
      const scopeInit = defaultScopeData(projectName);
      if (profile.projectType === "existing" || flags["protect-existing"]) {
        scopeInit.readOnlyPaths = detectBrownfieldReadOnlyPaths(paths);
      }
      saveScope(paths, scopeInit);
    }
    if (!existsSync(paths.governanceJson) || flags.force) {
      saveGovernance(paths, createDefaultGovernance(profile.hasUi));
    }
    initEnterpriseSpecs(paths, { projectName, force: Boolean(flags.force) });
    if (!existsSync(paths.handoffJson) || flags.force) {
      appendHandoff(paths, {
        stage: "Stage 1 Initialization",
        summary: `Initialized enterprise Fullstack Studio workspace for ${projectName} (${profile.projectType} mode).`,
        next: "Complete Stage 1A-1D Discovery, Scope Contract (.studio/scope.json), and Enterprise Specs (docs/specs/).",
      });
    }
  } else if (flags["protect-existing"]) {
    const existingScope = loadScope(paths) || defaultScopeData(projectName);
    const detectedRo = detectBrownfieldReadOnlyPaths(paths);
    for (const ro of detectedRo) {
      if (!existingScope.readOnlyPaths.includes(ro)) existingScope.readOnlyPaths.push(ro);
    }
    saveScope(paths, existingScope);
  }

  let requestedProvider = null;
  if (typeof flags["design-provider"] === "string" && flags["design-provider"].trim()) {
    const prov = flags["design-provider"].trim().toLowerCase();
    if (!VALID_DESIGN_PROVIDERS.has(prov)) {
      failExit(`Invalid --design-provider '${flags["design-provider"]}'. Use: auto, canvas, foldline, stitch, figcraft, or manual.`);
    }
    requestedProvider = prov;
  }

  withTasksLock(paths, () => {
    if (!existsSync(paths.tasks) || flags.force) {
      const initial = {
        version: 2,
        project: projectName,
        projectType: profile.projectType,
        docProfile: profile.docProfile,
        hasUi: profile.hasUi,
        ...(requestedProvider ? { designProvider: requestedProvider } : {}),
        executionMode: "checkpoint",
        createdAt: nowIso(),
        updatedAt: nowIso(),
        lastCompleted: null,
        features: [],
        tasks: [],
      };
      saveTasks(paths, initial);
    } else {
      const existing = readTasks(paths);
      if (!existing.projectType) existing.projectType = profile.projectType;
      if (!existing.docProfile) existing.docProfile = profile.docProfile;
      if (existing.hasUi === undefined) existing.hasUi = profile.hasUi;
      if (requestedProvider) {
        existing.designProvider = requestedProvider;
        saveTasks(paths, existing);
      } else {
        writeAllOutputs(paths, existing);
      }
    }
  });

  printVisualCard("INIT", `Fullstack Studio ready in ${paths.dirName}/`, [
    `Mode      : ${profile.projectType} (${profile.projectType === "existing" ? "reverse-planning" : "greenfield"}) | Profile: ${profile.docProfile} | UI: ${profile.hasUi ? "enabled" : "disabled (API/CLI)"}`,
    `PRD       : ${paths.dirName}/${PRD_FILE}`,
    `TechStack : ${paths.dirName}/${TECHSTACK_JSON_FILE}`,
    `ERD       : ${paths.dirName}/${ERD_JSON_FILE}`,
    `Tasks     : ${paths.dirName}/${TASKS_FILE}`,
    `Board UI  : ${paths.dirName}/${BOARD_HTML_FILE}`,
    `Wiki      : ${paths.dirName}/${WIKI_DIR}/`,
  ]);
}

const SECRET_EXACT_NAMES = new Set([".npmrc", ".pypirc", ".netrc", "id_rsa", "id_ed25519", "id_ecdsa", "id_dsa"]);

function shouldSkipFile(relPosix, name) {
  if (SKIP_EXACT_NAMES.has(name)) return true;
  const lowerName = String(name || "").toLowerCase();
  const lowerRel = `/${String(relPosix || "").replace(/\\/g, "/").toLowerCase()}`;
  if (SECRET_EXACT_NAMES.has(lowerName)) return true;
  if (lowerName === ".env" || lowerName.startsWith(".env.")) {
    if (![".env.example", ".env.sample", ".env.template"].includes(lowerName)) return true;
  }
  if (lowerName.endsWith(".tfstate") || lowerName.endsWith(".tfstate.backup") || lowerName.endsWith(".tfvars")) {
    return true;
  }
  if (/(?:credentials|service[-_]?account|secrets?)\.(?:json|ya?ml|toml)$/i.test(lowerName)) {
    return true;
  }
  const ext = extname(lowerName);
  if (SKIP_EXTS.has(ext)) return true;
  if (
    lowerRel.includes("/.git/")
    || lowerRel.includes("/node_modules/")
    || lowerRel.includes("/.aws/")
    || lowerRel.includes("/.ssh/")
  ) {
    return true;
  }
  return false;
}

function collectFiles(rootDir, currentDir = rootDir, out = []) {
  const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      collectFiles(rootDir, join(currentDir, entry.name), out);
      continue;
    }
    if (!entry.isFile()) continue;
    const full = join(currentDir, entry.name);
    const rel = relative(rootDir, full).replace(/\\/g, "/");
    if (shouldSkipFile(rel, entry.name)) continue;
    const st = statSync(full);
    if (st.size > 1024 * 1024) continue;
    const buf = readFileSync(full);
    if (buf.includes(0)) continue;
    const sha256 = createHash("sha256").update(buf).digest("hex");
    const lines = buf.toString("utf8").split(/\r?\n/).length;
    out.push({ path: rel, size: st.size, lines, sha256 });
  }
  return out;
}

function getChangedGitPaths(root) {
  try {
    const changed = new Set();
    const sRes = spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" });
    if (sRes.status === 0 && typeof sRes.stdout === "string") {
      for (const line of sRes.stdout.split(/\r?\n/)) {
        if (line.length >= 4) {
          const raw = line.slice(3).trim();
          const target = raw.includes(" -> ") ? raw.split(" -> ").pop() : raw;
          if (target) changed.add(target.replace(/\\/g, "/").replace(/^"|"$/g, ""));
        }
      }
    }
    const dRes = spawnSync("git", ["diff", "--name-only", "HEAD"], { cwd: root, encoding: "utf8" });
    if (dRes.status === 0 && typeof dRes.stdout === "string") {
      for (const line of dRes.stdout.split(/\r?\n/)) {
        const clean = line.trim().replace(/\\/g, "/");
        if (clean) changed.add(clean);
      }
    }
    return { isGit: sRes.status === 0, paths: changed };
  } catch {
    return { isGit: false, paths: new Set() };
  }
}

function cmdIndex(paths, flags) {
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  const files = collectFiles(paths.root);
  let prevSummaries = {};
  if (existsSync(paths.summaries)) {
    try {
      prevSummaries = JSON.parse(readFileSync(paths.summaries, "utf8").replace(/^\uFEFF/, ""));
    } catch {
      prevSummaries = {};
    }
  }

  const useGitChanged = Boolean(flags.changed);
  const gitChanged = useGitChanged ? getChangedGitPaths(paths.root) : { isGit: false, paths: new Set() };
  const hasPrevSummaries = Object.keys(prevSummaries).length > 0;
  const activeChangedFilter = useGitChanged && gitChanged.isGit && hasPrevSummaries;

  const isMonorepo = ["apps", "packages"].some((d) => existsSync(join(paths.root, d)))
    || (existsSync(join(paths.root, "frontend")) && existsSync(join(paths.root, "backend")));
  const recommendedWikiPages = isMonorepo
    ? ["01-repository-overview.md", "02-app-overview.md", "03-package-overview.md", "04-api-reference.md", "05-user-flows.md"]
    : ["01-repository-overview.md", "02-app-overview.md", "03-user-flows.md"];

  const pending = [];
  let unchanged = 0;
  for (const f of files) {
    const prev = prevSummaries[f.path];
    const hasSummary = Boolean(prev && typeof prev.summary === "string" && prev.summary.length >= 10);
    const sameHash = Boolean(hasSummary && prev.sha256 === f.sha256);
    if (activeChangedFilter && !gitChanged.paths.has(f.path.replace(/\\/g, "/")) && hasSummary) {
      unchanged++;
      continue;
    }
    if (flags["if-changed"] && sameHash) {
      unchanged++;
      continue;
    }
    pending.push({
      ...f,
      status: hasSummary ? (sameHash ? "indexed" : "changed") : "new",
    });
  }

  const payload = {
    generatedAt: nowIso(),
    root: paths.root,
    mode: activeChangedFilter ? "git-changed" : (flags["if-changed"] ? "if-changed" : "full"),
    isMonorepo,
    recommendedWikiPages,
    totalScanned: files.length,
    unchangedSkipped: unchanged,
    pendingCount: pending.length,
    files: pending,
  };
  writeFileSync(paths.pending, JSON.stringify(payload, null, 2) + "\n", "utf8");

  if (flags.json) {
    console.log(formatJsonOutput(payload));
    return;
  }

  printVisualCard("INDEX PASS 1", `Local code scan complete (${files.length} files, ${payload.mode})`, [
    `Pending written to : ${paths.dirName}/${PENDING_FILE}`,
    `Needs summary      : ${pending.length} (skipped unchanged: ${unchanged})`,
    `Wiki Pages         : ${recommendedWikiPages.join(", ")}`,
    `Next step          : Write English summaries to ${paths.dirName}/${SUMMARIES_FILE}`,
  ]);
}

function cmdValidate(paths, flags = {}) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) {
    console.error(`✗ Validation of ${paths.dirName}/${TASKS_FILE} failed:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const extras = writeAllOutputs(paths, data);
  const prdCheck = extras.prdCheck;
  const todoCount = data.tasks.filter((t) => t.status === "todo").length;
  const doingCount = data.tasks.filter((t) => t.status === "doing").length;
  const doneCount = data.tasks.filter((t) => t.status === "done").length;
  const failedCount = data.tasks.filter((t) => t.status === "failed").length;
  const prdSummary = prdCheck.ready
    ? `${prdCheck.score}/100 Ready (${prdCheck.sectionCount}/${prdCheck.expectedSectionCount} chapters)`
    : `${prdCheck.score}/100 (${prdCheck.errors.length} error(s), ${prdCheck.warnings.length} warning(s))`;
  const phaseTasks = new Map();
  for (const t of data.tasks) {
    const p = Number(t.phase) || 1;
    if (!phaseTasks.has(p)) phaseTasks.set(p, []);
    phaseTasks.get(p).push(t);
  }
  const revisionOnlyPhases = [...phaseTasks.entries()]
    .filter(([p, list]) => p > 1 && list.length > 0 && list.every((t) => t.kind === "revision"))
    .map(([p]) => p);

  const cardLines = [
    `Created: ${todoCount} | In Progress: ${doingCount} | Done: ${doneCount} | Failed: ${failedCount}`,
    `PRD Check: ${prdSummary}`,
    `State    : ${paths.dirName}/${TASKS_FILE}`,
    `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ];
  if (revisionOnlyPhases.length > 0) {
    cardLines.push(`Advisory : Phase(s) ${revisionOnlyPhases.join(", ")} contain only revision tasks; keep revisions in their existing feature phase.`);
  }
  printVisualCard("TASKS VALIDATED", `${data.features.length} features, ${data.tasks.length} tasks`, cardLines);
  if (flags.strict && (!prdCheck.ok || !prdCheck.ready)) {
    process.exit(1);
  }
}

function computeNext(data, flags) {
  const sorted = sortTasks(data, data.tasks ?? []);
  const total = sorted.length;
  const completed = sorted.filter((t) => t.status === "done").length;
  const maxPhase = sorted.reduce((m, t) => Math.max(m, t.phase ?? 1), 1);

  const active = sorted.find((t) => t.status === "doing") || null;
  if (active) {
    return {
      done: false,
      active: true,
      task: active,
      checkpoint: { crossed: false, reason: null },
      progress: {
        feature: active.feature,
        phase: { current: active.phase, total: maxPhase },
        layer: active.layer,
        completed,
        total,
        remainingInLayer: sorted.filter(
          (t) => t.phase === active.phase && t.layer === active.layer && t.status !== "done",
        ).length,
        remainingInPhase: sorted.filter((t) => t.phase === active.phase && t.status !== "done").length,
      },
    };
  }

  const featureFilter = typeof flags.feature === "string" ? flags.feature : null;
  const todoTasks = sorted.filter((t) => t.status === "todo" && (!featureFilter || t.feature === featureFilter));
  const runnable = todoTasks.find((t) => unmetDependencies(data, t).length === 0) || null;

  if (!runnable) {
    const failed = sorted.filter((t) => t.status === "failed");
    const blocked = todoTasks.filter((t) => unmetDependencies(data, t).length > 0);
    return {
      done: failed.length === 0 && blocked.length === 0 && (featureFilter ? todoTasks.length === 0 : completed === total),
      active: false,
      task: null,
      blockedBy: [
        ...failed.map((t) => ({ ref: t.ref, reason: "failed" })),
        ...blocked.map((t) => ({ ref: t.ref, reason: `waiting deps: ${unmetDependencies(data, t).join(", ")}` })),
      ],
      checkpoint: { crossed: false, reason: null },
      progress: { completed, total, phase: { current: maxPhase, total: maxPhase } },
    };
  }

  const prev = data.lastCompleted;
  let crossed = false;
  let reason = null;
  let fromPhaseLabel = null;
  let toPhaseLabel = null;
  if (prev) {
    if (runnable.phase > prev.phase) {
      crossed = true;
      fromPhaseLabel = `Phase ${prev.phase}`;
      toPhaseLabel = `Phase ${runnable.phase}`;
      reason = `Phase ${prev.phase} complete -> entering Phase ${runnable.phase}`;
    } else if (runnable.phase === prev.phase && runnable.layer !== prev.layer) {
      crossed = true;
      fromPhaseLabel = prev.layer;
      toPhaseLabel = runnable.layer;
      reason = `Layer ${prev.layer} (Phase ${prev.phase}) complete -> entering Layer ${runnable.layer}`;
    }
  }
  const majorStageBoundaries = new Set(["prototype->frontend", "frontend->backend", "backend->integration", "integration->testing", "testing->deploy"]);
  const boundaryKey = prev ? `${prev.layer}->${runnable.layer}` : "";
  const requiresReview = crossed && (prev && runnable.phase > prev.phase || majorStageBoundaries.has(boundaryKey));
  const phaseCheckpoint = {
    crossed,
    fromPhase: fromPhaseLabel,
    toPhase: toPhaseLabel,
    requiresReview,
    message: crossed ? `${reason}${requiresReview ? " — pause for human review before continuing." : ""}` : null,
  };

  return {
    done: false,
    active: false,
    task: runnable,
    phaseCheckpoint,
    checkpoint: {
      crossed,
      reason,
      previousPhase: prev?.phase ?? null,
      previousLayer: prev?.layer ?? null,
    },
    progress: {
      feature: runnable.feature,
      phase: { current: runnable.phase, total: maxPhase },
      layer: runnable.layer,
      completed,
      total,
      remainingInLayer: sorted.filter(
        (t) => t.phase === runnable.phase && t.layer === runnable.layer && t.status !== "done",
      ).length,
      remainingInPhase: sorted.filter((t) => t.phase === runnable.phase && t.status !== "done").length,
    },
  };
}

function computeNextParallel(data, flags) {
  const maxWorkers = Math.max(1, Math.min(8, Number(flags.max) || 4));
  const sorted = sortTasks(data, data.tasks ?? []);
  const total = sorted.length;
  const completed = sorted.filter((t) => t.status === "done").length;
  const maxPhase = sorted.reduce((m, t) => Math.max(m, t.phase ?? 1), 1);
  const featureFilter = typeof flags.feature === "string" ? flags.feature : null;

  const activeTasks = sorted.filter((t) => t.status === "doing");
  const todoTasks = sorted.filter((t) => t.status === "todo" && (!featureFilter || t.feature === featureFilter));
  const runnableAll = todoTasks.filter((t) => unmetDependencies(data, t).length === 0);

  if (activeTasks.length === 0 && runnableAll.length === 0) {
    const failed = sorted.filter((t) => t.status === "failed");
    const blocked = todoTasks.filter((t) => unmetDependencies(data, t).length > 0);
    return {
      done: failed.length === 0 && blocked.length === 0 && (featureFilter ? todoTasks.length === 0 : completed === total),
      parallel: true,
      maxWorkers,
      activeTasks: [],
      batch: [],
      remainingSlots: maxWorkers,
      blockedBy: [
        ...failed.map((t) => ({ ref: t.ref, reason: "failed" })),
        ...blocked.map((t) => ({ ref: t.ref, reason: `waiting deps: ${unmetDependencies(data, t).join(", ")}` })),
      ],
      checkpoint: { crossed: false, reason: null },
      progress: { completed, total, phase: { current: maxPhase, total: maxPhase } },
    };
  }

  const targetPhase = activeTasks.length > 0 ? (activeTasks[0].phase ?? 1) : (runnableAll[0].phase ?? 1);
  const targetLayer = activeTasks.length > 0 ? activeTasks[0].layer : runnableAll[0].layer;

  const usedFiles = new Set();
  let exclusiveActive = false;
  let unspecifiedCount = 0;
  for (const a of activeTasks) {
    if (a.exclusive) exclusiveActive = true;
    const aFiles = Array.isArray(a.files) ? a.files.map(normalizeFilePath).filter(Boolean) : [];
    if (aFiles.length === 0) unspecifiedCount++;
    for (const f of aFiles) usedFiles.add(f);
  }

  const allowUnspecified = Boolean(flags["allow-unspecified-files"]);
  const remainingSlots = Math.max(0, maxWorkers - activeTasks.length);
  const batch = [];
  const skipped = [];
  const warnings = [];

  if (exclusiveActive) {
    warnings.push("An exclusive task is currently running; new parallel dispatches are paused until it completes.");
  }

  for (const t of runnableAll) {
    if (batch.length >= remainingSlots) break;
    if ((t.phase ?? 1) !== targetPhase || t.layer !== targetLayer) continue;
    if (exclusiveActive) {
      skipped.push({ ref: t.ref, reason: "exclusive worker active" });
      continue;
    }
    if (t.exclusive && (activeTasks.length > 0 || batch.length > 0)) {
      skipped.push({ ref: t.ref, reason: "requires exclusive lock (run alone)" });
      continue;
    }
    const tFiles = Array.isArray(t.files) ? t.files.map(normalizeFilePath).filter(Boolean) : [];
    if (tFiles.length === 0 && !allowUnspecified && unspecifiedCount >= 1) {
      skipped.push({ ref: t.ref, reason: "missing files[] declaration (declare files[] or pass --allow-unspecified-files)" });
      continue;
    }
    const overlaps = tFiles.filter((f) => usedFiles.has(f));
    if (overlaps.length > 0) {
      skipped.push({ ref: t.ref, reason: `file collision on ${overlaps.join(", ")}` });
      continue;
    }
    if (tFiles.length === 0) {
      unspecifiedCount++;
      warnings.push(`Task '${t.ref}' has no files[] declared — holding additional unspecified tasks until files[] is set.`);
    }
    batch.push(t);
    for (const f of tFiles) usedFiles.add(f);
    if (t.exclusive) exclusiveActive = true;
  }

  const dispatchPlan = batch.map((t, idx) => {
    const role = inferSpecialistRole(t);
    const meta = getSpecialistMeta(role);
    const slotNum = activeTasks.length + idx + 1;
    const suggestedAgent = `${role}-${slotNum}`;
    return {
      ref: t.ref,
      title: t.title,
      role,
      roleLabel: meta.label,
      suggestedAgent,
      files: Array.isArray(t.files) ? t.files : [],
      command: `node studio.mjs start "${t.ref}" --parallel --agent "${suggestedAgent}" --role "${role}"`,
    };
  });

  const prev = data.lastCompleted;
  let crossed = false;
  let reason = null;
  if (activeTasks.length === 0 && batch.length > 0 && prev) {
    if (targetPhase > prev.phase) {
      crossed = true;
      reason = `Phase ${prev.phase} complete -> entering Phase ${targetPhase}`;
    } else if (targetPhase === prev.phase && targetLayer !== prev.layer) {
      crossed = true;
      reason = `Layer ${prev.layer} (Phase ${prev.phase}) complete -> entering Layer ${targetLayer}`;
    }
  }

  return {
    done: false,
    parallel: true,
    maxWorkers,
    activeTasks,
    batch,
    dispatchPlan,
    skipped,
    warnings,
    remainingSlots,
    checkpoint: {
      crossed,
      reason,
      previousPhase: prev?.phase ?? null,
      previousLayer: prev?.layer ?? null,
    },
    progress: {
      phase: { current: targetPhase, total: maxPhase },
      layer: targetLayer,
      completed,
      total,
      remainingInLayer: sorted.filter((t) => (t.phase ?? 1) === targetPhase && t.layer === targetLayer && t.status !== "done").length,
      remainingInPhase: sorted.filter((t) => (t.phase ?? 1) === targetPhase && t.status !== "done").length,
    },
  };
}

function cmdNext(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json is invalid:\n- ${errors.join("\n- ")}`);

  if (flags.parallel) {
    const result = computeNextParallel(data, flags);
    if (flags.json) {
      console.log(formatJsonOutput(result));
      return;
    }
    if (result.done) {
      printVisualCard("ALL DONE", `All tasks complete (${result.progress.completed}/${result.progress.total})`);
      return;
    }
    if (result.activeTasks.length === 0 && result.batch.length === 0) {
      printVisualCard("BLOCKED", "No parallel batch is ready", (result.blockedBy ?? []).map((b) => `${b.ref}: ${b.reason}`));
      return;
    }
    if (isCompactMode()) {
      const ck = result.checkpoint.crossed ? ` | CHECKPOINT: ${result.checkpoint.reason}` : "";
      printVisualCard("PARALLEL BATCH", `${result.batch.length} ready, ${result.activeTasks.length} active`, [
        `P${result.progress.phase.current}/${result.progress.layer} ${result.progress.completed}/${result.progress.total}${ck}`,
      ]);
      for (const a of result.activeTasks) {
        const rMeta = getSpecialistMeta(inferSpecialistRole(a));
        console.log(`Active: ${a.ref} [${a.assignedTo || "worker"}:${rMeta.shortLabel}]`);
      }
      for (const w of result.warnings ?? []) console.log(`Warn: ${w}`);
      for (const s of result.skipped ?? []) console.log(`Held: ${s.ref} (${s.reason})`);
      for (const plan of result.dispatchPlan || []) {
        console.log(`Dispatch: ${plan.ref} [${plan.roleLabel}] -> ${plan.command}`);
      }
      return;
    }
    const lines = [
      `Target   : Phase ${result.progress.phase.current} | Layer: ${result.progress.layer} | Max Workers: ${result.maxWorkers}`,
      `Progress : ${renderProgressBar(result.progress.completed, result.progress.total)}`,
      `Active   : ${result.activeTasks.length} running | Dispatchable now: ${result.batch.length}`,
    ];
    if (result.checkpoint.crossed) lines.unshift(`CHECKPOINT: ${result.checkpoint.reason}`);
    printVisualCard("PARALLEL BATCH", `${result.batch.length} ready, ${result.activeTasks.length} active`, lines);
    if (result.activeTasks.length > 0) {
      console.log("Currently Active Workers:");
      for (const a of result.activeTasks) {
        const rMeta = getSpecialistMeta(inferSpecialistRole(a));
        console.log(`  [~] ${a.ref} [${a.assignedTo || "worker"} · ${rMeta.shortLabel}] — ${a.title}`);
      }
    }
    if ((result.warnings ?? []).length > 0) {
      console.log("Parallel Safety Warnings:");
      for (const w of result.warnings) console.log(`  [!] ${w}`);
    }
    if ((result.skipped ?? []).length > 0) {
      console.log("Held Back (Lock Guard):");
      for (const s of result.skipped) console.log(`  [-] ${s.ref}: ${s.reason}`);
    }
    if (result.batch.length > 0) {
      console.log("Coordinator Dispatch Commands (specialist subagents):");
      (result.dispatchPlan || []).forEach((plan) => {
        console.log(`  - ${plan.ref} [${plan.roleLabel}] — ${plan.title}`);
        console.log(`    ${plan.command}`);
      });
    }
    return;
  }

  const result = computeNext(data, flags);
  if (flags.json) {
    console.log(formatJsonOutput(result));
    return;
  }

  if (result.done) {
    printVisualCard("ALL DONE", `All tasks complete (${result.progress.completed}/${result.progress.total})`);
    return;
  }
  if (!result.task) {
    printVisualCard("BLOCKED", "No task is ready to run", (result.blockedBy ?? []).map((b) => `${b.ref}: ${b.reason}`));
    return;
  }
  const t = result.task;
  if (isCompactMode()) {
    const ck = result.checkpoint.crossed ? ` | CHECKPOINT: ${result.checkpoint.reason}` : "";
    const ac = (t.acceptanceCriteria ?? []).length > 0 ? ` | AC: ${t.acceptanceCriteria.join(" ; ")}` : "";
    printVisualCard(result.active ? "IN PROGRESS" : "NEXT TASK", t.ref, [
      `${t.title} | ${t.feature} P${t.phase}/${t.layer} (${result.progress.completed}/${result.progress.total})${ck}${ac}`,
    ]);
    return;
  }
  const lines = [
    `Title   : ${t.title}`,
    `Feature : ${t.feature} | Phase ${t.phase} | Layer: ${t.layer}`,
    `Progress: ${renderProgressBar(result.progress.completed, result.progress.total)}`,
  ];
  if (result.checkpoint.crossed) lines.unshift(`CHECKPOINT: ${result.checkpoint.reason}`);
  printVisualCard(result.active ? "IN PROGRESS" : "NEXT TASK", t.ref, lines);
  if ((t.acceptanceCriteria ?? []).length > 0) {
    console.log("Acceptance Criteria:");
    for (const ac of t.acceptanceCriteria) console.log(`  - ${ac}`);
  }
}

function findTask(paths, data, ref) {
  const task = (data.tasks ?? []).find((t) => t.ref === ref);
  if (!task) failExit(`Task '${ref}' not found in ${paths.dirName}/${TASKS_FILE}.`);
  return task;
}

function appendLog(task, action, note) {
  if (!Array.isArray(task.log)) task.log = [];
  task.log.push({ at: nowIso(), action, note: note || "" });
}

function cmdGet(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs get <ref>");
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  if (flags.json) {
    console.log(formatJsonOutput(task));
    return;
  }
  if (isCompactMode()) {
    const details = [`${task.feature} P${task.phase}/${task.layer}`];
    if (task.description) details.push(task.description);
    if ((task.dependsOn ?? []).length > 0) details.push(`deps:${task.dependsOn.join(",")}`);
    if ((task.acceptanceCriteria ?? []).length > 0) details.push(`AC:${task.acceptanceCriteria.join(" | ")}`);
    const tailLog = (task.log ?? []).slice(-2).map((e) => `${e.action}:${e.note}`).join(" ; ");
    if (tailLog) details.push(`log:${tailLog}`);
    printVisualCard(task.status.toUpperCase(), `${task.ref} — ${task.title}`, [details.join(" | ")]);
    return;
  }
  printVisualCard(task.status.toUpperCase(), `${task.ref} — ${task.title}`, [
    `Feature : ${task.feature} | Phase ${task.phase} | Layer: ${task.layer}`,
    ...(task.description ? [`Desc    : ${task.description}`] : []),
    ...((task.dependsOn ?? []).length > 0 ? [`Deps    : ${task.dependsOn.join(", ")}`] : []),
  ]);
  if ((task.acceptanceCriteria ?? []).length > 0) {
    console.log("Acceptance Criteria:");
    for (const ac of task.acceptanceCriteria) console.log(`  - ${ac}`);
  }
  if ((task.log ?? []).length > 0) {
    console.log("Log:");
    for (const entry of task.log) console.log(`  [${entry.at}] ${entry.action}: ${entry.note}`);
  }
}

function formatCommandTail(stdout = "", stderr = "", maxChars = 1200) {
  const combined = [stderr, stdout]
    .map((s) => String(s || "").trim())
    .filter(Boolean)
    .join("\n");
  if (!combined) return "";
  if (combined.length <= maxChars) return combined;
  return `...${combined.slice(-maxChars)}`;
}

function runDoDTestCommand(cwd, cmd) {
  const startedAt = Date.now();
  const res = spawnSync(cmd, {
    cwd,
    shell: true,
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  });
  const durationMs = Date.now() - startedAt;
  const ok = !res.error && !res.signal && res.status === 0;
  return {
    ok,
    exitCode: typeof res.status === "number" ? res.status : null,
    signal: res.signal || null,
    errorCode: res.error?.code || null,
    errorMessage: res.error?.message || "",
    durationMs,
    outputTail: formatCommandTail(res.stdout, res.stderr),
  };
}

function cmdStart(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs start <ref> [--parallel] [--agent \"<name>\"] [--role \"<specialist>\"] [--force --override-reason \"<why>\"]");
  const result = withTasksLock(paths, () => {
    const data = readTasks(paths);
    const activeTasks = (data.tasks ?? []).filter((t) => t.status === "doing" && t.ref !== ref);
    if (activeTasks.length > 0 && !flags.force && !flags.parallel) {
      failExit(`Task '${activeTasks[0].ref}' is still 'doing'. Complete it, fail it, or pass --parallel / --force.`);
    }
    const task = findTask(paths, data, ref);
    if (task.status === "done") {
      failExit(`Task '${ref}' is already 'done'. Use 'reset' first to repeat it.`);
    }
    const overrideReason = typeof flags["override-reason"] === "string" ? flags["override-reason"].trim() : "";
    let forceRestartNote = "";
    if (task.status === "doing") {
      if (!flags.force || !overrideReason) {
        failExit(
          `Task '${ref}' is already 'doing' (worker: ${task.assignedTo || "unassigned"}). `
          + `Repeating 'start' without 'reset' is blocked to protect its scope baseline. Use 'reset "${ref}"' first, or pass --force --override-reason "<why>".`,
        );
      }
      forceRestartNote = `Forced restart from 'doing': ${overrideReason}`;
    }
    const missingDeps = unmetDependencies(data, task);
    if (missingDeps.length > 0 && !flags.force) {
      failExit(`Task '${ref}' is locked — dependencies not done yet: ${missingDeps.join(", ")}`);
    }

    if (!flags.force) {
      const scopeAccess = checkScopeAccess(loadScope(paths), task.files || []);
      if (!scopeAccess.allowed) {
        const detail = scopeAccess.violations.map((v) => `${v.file} (${v.rule}${v.matched ? `: ${v.matched}` : ""})`).join(", ");
        const pathArgs = scopeAccess.violations.map((v) => v.file).join(",");
        failExit(
          `Scope Guard blocked task '${ref}' for protected path(s): ${detail}. `
          + `Create & approve a Change Request first: node studio.mjs cr add --title "Allow edit for ${ref}" --reason "..." --paths "${pathArgs}" --approve (or pass --force).`,
        );
      }
    }

    let collisionWarning = "";
    if (flags.parallel && !flags.force && activeTasks.length > 0) {
      const collision = checkFileCollision(activeTasks, task, {
        allowUnspecifiedFiles: Boolean(flags["allow-unspecified-files"]),
      });
      if (collision.blocked) {
        const filesDetail = collision.overlappingFiles?.length ? ` (${collision.overlappingFiles.join(", ")})` : "";
        failExit(`Parallel file-lock conflict for '${ref}': ${collision.reason} with active task '${collision.conflictingRef}'${filesDetail}. Pass --force to override.`);
      }
      if (collision.unspecifiedFiles) {
        collisionWarning = collision.warning;
      }
    }

    const roleId = typeof flags.role === "string" && flags.role.trim()
      ? normalizeRoleId(flags.role.trim())
      : (task.role ? normalizeRoleId(task.role) : inferSpecialistRole(task));
    const roleMeta = getSpecialistMeta(roleId);

    const agentName = typeof flags.agent === "string" && flags.agent.trim()
      ? flags.agent.trim()
      : (flags.parallel ? `${roleId}-${activeTasks.length + 1}` : "main-agent");
    const scopeBaseline = captureScopeBaseline(paths);
    task.status = "doing";
    task.assignedTo = agentName;
    task.role = roleId;
    task.startedAt = nowIso();
    task.scopeBaseline = scopeBaseline;
    if (!Array.isArray(task.log)) task.log = [];
    if (forceRestartNote) {
      task.log.push({ at: nowIso(), action: "lifecycle-override", note: forceRestartNote, agent: agentName, role: roleId });
    }
    task.log.push({ at: nowIso(), action: "start", note: `Task started by ${agentName} (${roleMeta.label})`, agent: agentName, role: roleId });
    saveTasks(paths, data);
    return { task, agentName, roleMeta, collisionWarning };
  });

  printVisualCard("IN PROGRESS", `${result.task.ref} — ${result.task.title}`, [
    `Worker : ${result.agentName} · ${result.roleMeta.label} | Phase ${result.task.phase} | Layer: ${result.task.layer}`,
    ...(result.collisionWarning ? [`Warning: ${result.collisionWarning}`] : []),
    `Visual : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

const CODE_DOD_LAYERS = new Set(["frontend", "backend", "integration", "testing"]);

function cmdComplete(paths, ref, flags) {
  if (!ref) failExit('Usage: studio.mjs complete <ref> [--test-proof "<summary>"] [--test-cmd "<cmd>"] [--skip-tests --skip-reason "<why>"] [--override-scope --override-reason "<why>"] [--force --override-reason "<why>"] [--note "..."]');

  const testProof = typeof flags["test-proof"] === "string" ? flags["test-proof"].trim() : "";
  const testCmd = typeof flags["test-cmd"] === "string" ? flags["test-cmd"].trim() : "";
  const explicitSkip = Boolean(flags["skip-tests"]);
  const forceBypass = Boolean(flags.force);
  const skipReason = typeof flags["skip-reason"] === "string" ? flags["skip-reason"].trim() : "";
  const skipOwner = typeof flags["skip-owner"] === "string" ? flags["skip-owner"].trim() : "";
  const skipExpires = typeof flags["skip-expires"] === "string" ? flags["skip-expires"].trim() : "";
  const overrideScope = Boolean(flags["override-scope"]);
  const overrideReason = typeof flags["override-reason"] === "string" ? flags["override-reason"].trim() : "";
  const strictScope = Boolean(flags["strict-scope"]);

  if (explicitSkip && !skipReason) {
    failExit('--skip-tests requires a non-empty --skip-reason "<why>" explaining why tests were skipped.');
  }
  if (overrideScope && !overrideReason) {
    failExit('--override-scope requires a non-empty --override-reason "<why>" so the override audit trail is preserved.');
  }

  // Validate task existence, lifecycle transition, Scope Diff, and DoD prerequisites before running external command
  const snapshotData = readTasks(paths);
  const snapshotTask = findTask(paths, snapshotData, ref);
  if (snapshotTask.status === "done") {
    failExit(`Task '${ref}' is already 'done'. Use 'reset "${ref}" --yes' first to repeat it.`);
  }
  let lifecycleOverrideNote = "";
  if (snapshotTask.status !== "doing") {
    if (!forceBypass || !overrideReason) {
      failExit(
        `Task '${ref}' is currently '${snapshotTask.status}', not 'doing'. `
        + `Start it with 'start "${ref}"' (or 'retry "${ref}"' if failed), or pass --force --override-reason "<why>" for an explicit admin override.`,
      );
    }
    lifecycleOverrideNote = `Forced completion from '${snapshotTask.status}': ${overrideReason}`;
  }

  const docProfile = snapshotData?.docProfile === "enterprise" ? "enterprise" : "standard";
  if (CODE_DOD_LAYERS.has(snapshotTask.layer) && !testProof && !testCmd && !explicitSkip && !forceBypass) {
    failExit(
      `Definition of Done requires unit/integration test verification for '${snapshotTask.layer}' sub-task '${ref}'. `
      + `Pass --test-proof "<summary>" (or --test-cmd "<command>"), or pass --skip-tests --skip-reason "<why>".`,
    );
  }
  if (CODE_DOD_LAYERS.has(snapshotTask.layer) && forceBypass && !testProof && !testCmd && !explicitSkip && !overrideReason && !skipReason) {
    failExit('--force DoD bypass requires --override-reason "<why>" or --skip-reason "<why>".');
  }

  const evaluateBlockingScope = (diff) => {
    const hasViol = diff.scopeViolations.length > 0;
    const hasStrictUndecl = strictScope && diff.undeclaredChanged.length > 0;
    return {
      hasViol,
      blocked: ((docProfile === "enterprise" || strictScope) && hasViol) || hasStrictUndecl,
    };
  };

  const preTestScopeData = loadScope(paths);
  const preTestScopeDiff = evaluateTaskScopeDiff(paths, snapshotTask, snapshotData.tasks || [], preTestScopeData);
  const preTestBlock = evaluateBlockingScope(preTestScopeDiff);
  if (preTestBlock.blocked && !overrideScope) {
    const violText = preTestScopeDiff.scopeViolations.map((v) => `${v.file} (${v.rule})`).join(", ");
    const undeclText = preTestScopeDiff.undeclaredChanged.join(", ");
    failExit(
      `Actual file changes for '${ref}' failed Scope Check (${docProfile} profile): `
      + (violText ? `violations=[${violText}] ` : "")
      + (undeclText ? `undeclared=[${undeclText}] ` : "")
      + `Pass --override-scope --override-reason "<why>" to record an explicit exception, or approve a CR first.`,
    );
  }

  const snapshotVersion = {
    status: snapshotTask.status,
    startedAt: snapshotTask.startedAt || null,
    assignedTo: snapshotTask.assignedTo || null,
    baselineAt: snapshotTask.scopeBaseline?.capturedAt || null,
  };

  let runResult = null;
  let testGitState = null;
  if (testCmd) {
    runResult = runDoDTestCommand(paths.root, testCmd);
    if (!runResult.ok) {
      const reasonPart = runResult.errorMessage
        ? `spawn error (${runResult.errorCode || "ERR"}): ${runResult.errorMessage}`
        : runResult.signal
          ? `terminated by signal ${runResult.signal}`
          : `exited with code ${runResult.exitCode}`;
      if (runResult.outputTail) {
        console.error(`Test command output:\n${redactSecretText(runResult.outputTail)}`);
      }
      failExit(
        `Definition of Done test command failed for '${ref}' (${reasonPart}): ${redactSecretText(testCmd)}. `
        + `Task status was left unchanged ('${snapshotTask.status}'). Fix the test failure and retry complete.`,
      );
    }
    testGitState = getGitState(paths);
  }

  const extraTestRefs = typeof flags["test-refs"] === "string"
    ? flags["test-refs"].split(/[|,]/).map((s) => s.trim()).filter(Boolean)
    : [];
  const extraEvidenceRefs = typeof flags["evidence-refs"] === "string"
    ? flags["evidence-refs"].split(/[|,]/).map((s) => s.trim()).filter(Boolean)
    : [];

  const saved = withTasksLock(paths, () => {
    const data = readTasks(paths);
    const task = findTask(paths, data, ref);

    // Detect concurrent state/ownership/baseline modifications that happened while testCmd ran outside the lock
    if (
      task.status !== snapshotVersion.status
      || (task.startedAt || null) !== snapshotVersion.startedAt
      || (task.assignedTo || null) !== snapshotVersion.assignedTo
      || (task.scopeBaseline?.capturedAt || null) !== snapshotVersion.baselineAt
    ) {
      failExit(
        `Concurrent modification detected for '${ref}' while finalizing completion `
        + `(status ${snapshotVersion.status} -> ${task.status}, worker ${snapshotVersion.assignedTo || "-"} -> ${task.assignedTo || "-"}). `
        + `Inspect current task state before completing again.`,
      );
    }

    // Re-evaluate scope after test execution and immediately before committing completion
    const freshScopeData = loadScope(paths);
    const scopeDiff = evaluateTaskScopeDiff(paths, task, data.tasks || [], freshScopeData);
    const postBlock = evaluateBlockingScope(scopeDiff);
    if (postBlock.blocked && !overrideScope) {
      const violText = scopeDiff.scopeViolations.map((v) => `${v.file} (${v.rule})`).join(", ");
      const undeclText = scopeDiff.undeclaredChanged.join(", ");
      failExit(
        `Post-test Scope Check blocked completion for '${ref}' (${docProfile} profile): `
        + (violText ? `violations=[${violText}] ` : "")
        + (undeclText ? `undeclared=[${undeclText}] ` : "")
        + `Task status was left unchanged ('${task.status}'). Pass --override-scope --override-reason "<why>" or inspect modified files.`,
      );
    }

    task.status = "done";
    task.completedAt = nowIso();

    if (extraTestRefs.length > 0) {
      task.testRefs = [...new Set([...(Array.isArray(task.testRefs) ? task.testRefs : []), ...extraTestRefs])];
    }
    if (extraEvidenceRefs.length > 0) {
      task.evidenceRefs = [...new Set([...(Array.isArray(task.evidenceRefs) ? task.evidenceRefs : []), ...extraEvidenceRefs])];
    }

    const overrideRecord = overrideScope
      ? {
          at: task.completedAt,
          by: typeof flags.by === "string" && flags.by.trim() ? flags.by.trim() : (task.assignedTo || "user"),
          reason: overrideReason,
          violations: scopeDiff.scopeViolations,
          undeclaredChanged: scopeDiff.undeclaredChanged,
        }
      : null;

    task.scopeCheck = {
      ...scopeDiff,
      ...(overrideRecord ? { override: overrideRecord } : {}),
      ...(lifecycleOverrideNote ? { lifecycleOverride: { at: task.completedAt, reason: overrideReason } } : {}),
    };

    if (runResult) {
      const safeCmd = redactSecretText(testCmd);
      const safeTail = runResult.outputTail ? redactSecretText(runResult.outputTail.slice(-400)) : "";
      task.testProof = {
        source: "cli-executed",
        verified: true,
        sandboxed: false,
        cmd: safeCmd,
        exitCode: 0,
        durationMs: runResult.durationMs,
        gitCommit: testGitState?.headSha || null,
        workingTreeDirty: typeof testGitState?.dirty === "boolean" ? testGitState.dirty : null,
        ...(safeTail ? { outputSummary: safeTail } : {}),
        proof: testProof || `Executed via CLI (exit 0): ${safeCmd}`,
        verifiedAt: task.completedAt,
      };
      delete task.testsSkippedReason;
      delete task.testException;
    } else if (testProof) {
      task.testProof = {
        source: "reported",
        proof: redactSecretText(testProof),
        verifiedAt: task.completedAt,
      };
      delete task.testsSkippedReason;
      delete task.testException;
    } else if ((explicitSkip || forceBypass) && CODE_DOD_LAYERS.has(task.layer)) {
      const resolvedSkipReason = skipReason || overrideReason || "Bypassed via --force";
      task.testsSkippedReason = resolvedSkipReason;
      task.testException = {
        status: "active",
        reason: resolvedSkipReason,
        owner: skipOwner || task.assignedTo || "unassigned",
        ...(skipExpires ? { expiresAt: skipExpires } : {}),
        recordedAt: task.completedAt,
      };
      delete task.testProof;
    }

    const proofSummary = task.testProof
      ? (task.testProof.source === "cli-executed"
        ? `CLI tests passed (exit 0): ${task.testProof.proof}`
        : `Reported proof: ${task.testProof.proof}`)
      : task.testsSkippedReason
        ? `Tests skipped (exception): ${task.testsSkippedReason}`
        : "No code test required for this layer";
    const note = typeof flags.note === "string" ? flags.note : "Sub-task completed and verified";
    if (lifecycleOverrideNote) {
      appendLog(task, "lifecycle-override", lifecycleOverrideNote);
    }
    appendLog(task, "complete", `${note} (${proofSummary})`);
    if (overrideRecord) {
      appendLog(task, "scope-override", `Scope override by ${overrideRecord.by}: ${overrideRecord.reason}`);
    }
    data.lastCompleted = {
      ref: task.ref,
      phase: task.phase,
      layer: task.layer,
      feature: task.feature,
      at: task.completedAt,
    };
    saveTasks(paths, data);
    const doneCount = data.tasks.filter((t) => t.status === "done").length;
    return { task, doneCount, totalTasks: data.tasks.length, proofSummary, note, scopeDiff, overrideRecord };
  });

  const scopeLine = saved.scopeDiff.status === "clean"
    ? `clean (${saved.scopeDiff.declaredChanged.length} declared file(s))`
    : `${saved.scopeDiff.status} (undeclared=${saved.scopeDiff.undeclaredChanged.length}, violations=${saved.scopeDiff.scopeViolations.length}, ambiguous=${saved.scopeDiff.ambiguousFiles.length})${saved.overrideRecord ? " [OVERRIDDEN]" : ""}`;

  printVisualCard("SUB-TASK DONE", `${saved.task.ref}: ${saved.task.title}`, [
    `Progress: ${renderProgressBar(saved.doneCount, saved.totalTasks)}`,
    `DoD     : ${saved.proofSummary}`,
    `ScopeChk: ${scopeLine}`,
    `Note    : ${saved.note}`,
  ]);
}

function cmdFail(paths, ref, reason) {
  if (!ref || !reason) failExit('Usage: studio.mjs fail <ref> "<reason>"');
  const task = withTasksLock(paths, () => {
    const data = readTasks(paths);
    const target = findTask(paths, data, ref);
    target.status = "failed";
    appendLog(target, "fail", reason);
    saveTasks(paths, data);
    return target;
  });
  printVisualCard("TASK FAILED", `${task.ref} — ${task.title}`, [
    `Reason: ${reason}`,
    `Retry : node studio.mjs retry "${task.ref}" --note "Fix applied..."`,
  ]);
}

function cmdRetry(paths, ref, flags) {
  if (!ref) failExit('Usage: studio.mjs retry <ref> [--note "<fix>"] [--parallel] [--agent "<name>"] [--role "<specialist>"] [--force --override-reason "<why>"]');
  const result = withTasksLock(paths, () => {
    const data = readTasks(paths);
    const activeTasks = (data.tasks ?? []).filter((t) => t.status === "doing" && t.ref !== ref);
    if (activeTasks.length > 0 && !flags.force && !flags.parallel) {
      failExit(`Task '${activeTasks[0].ref}' is still 'doing'. Complete or fail it before retrying, or pass --parallel.`);
    }
    const task = findTask(paths, data, ref);
    const overrideReason = typeof flags["override-reason"] === "string" ? flags["override-reason"].trim() : "";
    if (task.status === "done") {
      failExit(`Task '${ref}' is already 'done'. Use 'reset "${ref}" --yes' first before retrying.`);
    }
    if (task.status === "doing") {
      if (!flags.force || !overrideReason) {
        failExit(`Task '${ref}' is already 'doing'. Do not overwrite active baseline via retry; fail/reset it first or pass --force --override-reason "<why>".`);
      }
    } else if (task.status !== "failed") {
      failExit(`Task '${ref}' is '${task.status}', not 'failed'. Use 'start "${ref}"' instead.`);
    }
    if (!flags.force) {
      const scopeAccess = checkScopeAccess(loadScope(paths), task.files || []);
      if (!scopeAccess.allowed) {
        const detail = scopeAccess.violations.map((v) => `${v.file} (${v.rule}${v.matched ? `: ${v.matched}` : ""})`).join(", ");
        const pathArgs = scopeAccess.violations.map((v) => v.file).join(",");
        failExit(
          `Scope Guard blocked retry for '${ref}' on protected path(s): ${detail}. `
          + `Create & approve a Change Request first: node studio.mjs cr add --title "Allow edit for ${ref}" --reason "..." --paths "${pathArgs}" --approve (or pass --force).`,
        );
      }
    }
    if (flags.parallel && !flags.force && activeTasks.length > 0) {
      const collision = checkFileCollision(activeTasks, task, {
        allowUnspecifiedFiles: Boolean(flags["allow-unspecified-files"]),
      });
      if (collision.blocked) {
        const filesDetail = collision.overlappingFiles?.length ? ` (${collision.overlappingFiles.join(", ")})` : "";
        failExit(`Parallel file-lock conflict for '${ref}': ${collision.reason} with active task '${collision.conflictingRef}'${filesDetail}. Pass --force to override.`);
      }
    }
    if (typeof flags.agent === "string" && flags.agent.trim()) {
      task.assignedTo = flags.agent.trim();
    }
    const roleId = typeof flags.role === "string" && flags.role.trim()
      ? normalizeRoleId(flags.role.trim())
      : (task.role ? normalizeRoleId(task.role) : inferSpecialistRole(task));
    task.role = roleId;
    const roleMeta = getSpecialistMeta(roleId);
    const note = typeof flags.note === "string" ? flags.note : "Retrying task after fixing the blocker";
    const scopeBaseline = captureScopeBaseline(paths);
    const retryAttempt = (Array.isArray(task.log) ? task.log.filter((l) => l.action === "retry").length : 0) + 1;
    task.status = "doing";
    task.startedAt = nowIso();
    task.scopeBaseline = scopeBaseline;
    if (!Array.isArray(task.log)) task.log = [];
    task.log.push({ at: nowIso(), action: "retry", note, attempt: retryAttempt, ...(task.assignedTo ? { agent: task.assignedTo } : {}), role: roleId });
    saveTasks(paths, data);
    return { task, roleMeta, note, retryAttempt };
  });

  printVisualCard("RETRY IN PROGRESS", `${result.task.ref} — ${result.task.title}`, [
    `Worker : ${result.task.assignedTo || "main-agent"} · ${result.roleMeta.label} | Attempt #${result.retryAttempt}`,
    `Fix    : ${result.note}`,
    ...(result.retryAttempt >= 3 ? ["Notice : Repeated retry attempt; if this fails again, pause and summarize root cause + options for the user."] : []),
    `Visual : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdReset(paths, ref, reason, flags) {
  if (!ref) failExit('Usage: studio.mjs reset <ref> ["<reason>"] [--yes]');
  const task = withTasksLock(paths, () => {
    const data = readTasks(paths);
    const target = findTask(paths, data, ref);
    if (target.status === "done" && !flags.yes) {
      failExit(`Task '${ref}' is already 'done'. Add --yes after the user confirms the reset.`);
    }
    target.status = "todo";
    delete target.assignedTo;
    delete target.startedAt;
    appendLog(target, "reset", reason || "Returned to todo");
    saveTasks(paths, data);
    return target;
  });
  printVisualCard("RESET TO CREATED", `${task.ref} — ${task.title}`);
}

function cmdStatus(paths, flags) {
  const data = readTasks(paths);
  const tasks = sortTasks(data, data.tasks ?? []);
  const counts = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === "done").length,
    doing: tasks.filter((t) => t.status === "doing").length,
    todo: tasks.filter((t) => t.status === "todo").length,
    failed: tasks.filter((t) => t.status === "failed").length,
  };
  const next = computeNext(data, {});
  const indexProgress = computeIndexProgress(paths);
  const notesRaw = readOptionalJson(paths.notes, { entries: {} });
  const notesCount = notesRaw?.entries && typeof notesRaw.entries === "object" && !Array.isArray(notesRaw.entries)
    ? Object.keys(notesRaw.entries).length
    : 0;

  const projectType = data.projectType === "existing" ? "existing" : "new";
  const hasUi = data.hasUi !== false;

  if (flags.json) {
    console.log(formatJsonOutput({ project: data.project, projectType, hasUi, counts, next, indexProgress, notesCount, roadmap: paths.roadmap, boardHtml: paths.boardHtml }));
    return;
  }

  const lines = [
    `Mode    : ${projectType} | UI: ${hasUi ? "enabled" : "disabled"}`,
    `Progress: ${renderProgressBar(counts.done, counts.total)}`,
    `Created: ${counts.todo} | In Progress: ${counts.doing} | Done: ${counts.done} | Failed: ${counts.failed}`,
  ];
  if (indexProgress.pendingFiles > 0 || indexProgress.summarizedFiles > 0) {
    lines.push(`Indexing: ${indexProgress.summarizedFiles}/${indexProgress.pendingFiles} file summaries (${indexProgress.coveragePct}%)`);
  }
  if (notesCount > 0) {
    lines.push(`Notes   : ${notesCount} synced feedback note(s) in ${paths.dirName}/${NOTES_FILE}`);
  }
  if (next.done) {
    lines.push("State   : ALL DONE");
  } else if (next.active && next.task) {
    lines.push(`Active  : ${next.task.ref} (${next.task.title})`);
  } else if (next.task) {
    lines.push(`Next Up : ${next.task.ref} [Phase ${next.task.phase}/${next.task.layer}]`);
    if (next.checkpoint.crossed) lines.push(`Pause   : ${next.checkpoint.reason}`);
  } else {
    lines.push("State   : BLOCKED (check failed tasks or dependencies)");
  }
  lines.push(`Roadmap : ${paths.dirName}/${ROADMAP_FILE}`);
  lines.push(`Boards  : ${paths.dirName}/${BOARD_FILE} & ${paths.dirName}/${BOARD_HTML_FILE}`);
  printVisualCard("STUDIO STATUS", data.project || basename(paths.root), lines);
}

function cmdRoadmap(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json is invalid:\n- ${errors.join("\n- ")}`);
  writeAllOutputs(paths, data);

  const tasks = sortTasks(data, data.tasks ?? []);
  const summary = (data.features ?? []).map((f) => {
    const ft = tasks.filter((t) => t.feature === f.id);
    const done = ft.filter((t) => t.status === "done").length;
    return {
      id: f.id,
      name: f.name,
      phase: f.phase ?? 1,
      status: computeFeatureStatus(ft),
      subFeatures: f.subFeatures ?? [],
      tasksDone: done,
      tasksTotal: ft.length,
    };
  });

  if (flags.json) {
    console.log(formatJsonOutput({ project: data.project, roadmapMd: paths.roadmap, boardHtml: paths.boardHtml, features: summary }));
    return;
  }

  if (isCompactMode()) {
    const items = summary.map((s) => `[P${s.phase}] ${s.name} (${s.status}) ${s.tasksDone}/${s.tasksTotal}`);
    printVisualCard("ROADMAP SYNCED", `${data.project || basename(paths.root)} (${summary.length} features)`, items.length > 0 ? items : ["(empty)"]);
    return;
  }
  printVisualCard("ROADMAP SYNCED", `${data.project || basename(paths.root)} (${summary.length} features)`, [
    `Markdown : ${paths.dirName}/${ROADMAP_FILE}`,
    `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
  for (const s of summary) {
    console.log(`- [PHASE ${s.phase}] ${s.name} (${s.status}) -> ${s.subFeatures.length} sub-features | ${s.tasksDone}/${s.tasksTotal} tasks`);
  }
}

function cmdWorkers(paths, flags) {
  if (flags.roles) {
    if (flags.json) {
      console.log(formatJsonOutput({ coordinator: COORDINATOR_ROLE, roles: SPECIALIST_ROLES }));
      return;
    }
    if (isCompactMode()) {
      printVisualCard("ROLES", `${SPECIALIST_ROLES.length} specialists`, [SPECIALIST_ROLES.map((r) => `${r.id}:${r.label}`).join(", ")]);
      return;
    }
    printVisualCard("STUDIO CREW SPECIALISTS", `Coordinator + ${SPECIALIST_ROLES.length} engineering roles`, [
      `Hub : ${COORDINATOR_ROLE.label} — ${COORDINATOR_ROLE.description}`,
    ]);
    for (const r of SPECIALIST_ROLES) {
      console.log(`- [${r.id}] ${r.label}: ${r.description}`);
    }
    return;
  }

  const data = readTasks(paths);
  const staleMinutes = Number(flags["stale-minutes"]) || 20;
  const summary = buildWorkersSummary(data.tasks ?? [], staleMinutes);
  if (flags.json) {
    console.log(formatJsonOutput(summary));
    return;
  }
  if (isCompactMode()) {
    const lines = [
      ...summary.active.map((w) => `[~] ${w.assignedTo}(${w.roleMeta.shortLabel || w.roleMeta.label})${w.isStale ? "[STALE]" : ""} -> ${w.ref} ${w.elapsedMinutes}m`),
      ...summary.failed.map((f) => `[!] ${f.ref} FAILED: ${f.reason}`),
    ];
    printVisualCard("WORKERS", `${summary.active.length} active, ${summary.staleCount} stale, ${summary.failed.length} failed`, lines);
    return;
  }
  printVisualCard("LIVE SUBAGENT CREW", `${summary.active.length} active · ${summary.staleCount} stale · ${summary.failed.length} failed`, [
    `Coordinator : ${summary.coordinator.label}`,
    `Stale Rule  : >= ${staleMinutes} min without completion`,
    `Board UI    : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
  for (const w of summary.active) {
    const staleTag = w.isStale ? " [STALE]" : "";
    const lockTag = w.files.length ? `locks: ${w.files.join(", ")}` : "no files[] lock";
    console.log(`  [~] ${w.assignedTo} (${w.roleMeta.label})${staleTag} -> ${w.ref} (${w.elapsedMinutes}m | ${lockTag})`);
  }
  for (const f of summary.failed) {
    console.log(`  [!] ${f.ref} (${f.roleMeta.label}) FAILED: ${f.reason}`);
  }
}

function cmdScopeCheck(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs scope-check <ref> [--json]");
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  const scopeData = loadScope(paths);
  const diff = evaluateTaskScopeDiff(paths, task, data.tasks || [], scopeData);
  if (flags.json) {
    console.log(formatJsonOutput({ ref: task.ref, ...diff }));
    return;
  }
  printVisualCard(`SCOPE CHECK: ${diff.status.toUpperCase()}`, `${task.ref}: ${task.title}`, [
    `Declared Changed  : ${diff.declaredChanged.length ? diff.declaredChanged.join(", ") : "(none)"}`,
    `Undeclared Changed: ${diff.undeclaredChanged.length ? diff.undeclaredChanged.join(", ") : "(none)"}`,
    `Scope Violations  : ${diff.scopeViolations.length ? diff.scopeViolations.map((v) => `${v.file} (${v.rule})`).join(", ") : "(none)"}`,
    `Ambiguous / Peer  : ${diff.ambiguousFiles.length} ambiguous, ${diff.concurrentPeerFiles.length} peer-owned`,
    ...(diff.reason ? [`Reason            : ${diff.reason}`] : []),
  ]);
}

function cmdReadiness(paths, flags) {
  const data = readTasks(paths);
  const scopeData = loadScope(paths);
  const readiness = evaluateReadiness(paths, data, scopeData);
  if (flags.json) {
    console.log(formatJsonOutput(readiness));
    return;
  }
  printVisualCard("DEFINITION OF READY", `${readiness.totalEvaluated} active task(s)`, [
    `Ready: ${readiness.counts.ready} | Needs Clarification: ${readiness.counts["needs-clarification"]} | Blocked: ${readiness.counts.blocked} | Unverifiable: ${readiness.counts.unverifiable}`,
    ...readiness.items.slice(0, 8).map((it) => `[${it.status.toUpperCase()}] ${it.ref}${it.issues.length ? ` — ${it.issues[0]}` : ""}`),
  ]);
}

function cmdBoard(paths, flags = {}) {
  const exportMd = Boolean(flags["export-md"]);
  withTasksLock(paths, () => {
    const data = readTasks(paths);
    writeAllOutputs(paths, data, { exportMd });
  });
  if (exportMd) {
    printVisualCard("BOARD & MARKDOWN EXPORTED", `${paths.dirName}/${BOARD_HTML_FILE}`, [
      `Exported : BOARD.md, ROADMAP.md, ERD.md, LESSONS.md + active store mirrors`,
      `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
    ]);
    return;
  }
  printVisualCard("BOARD UPDATED", `${paths.dirName}/${BOARD_HTML_FILE}`, [
    `Sources  : ${paths.dirName}/tasks.json, erd.json, techstack.json, PRD.md`,
    `Export   : node studio.mjs board --export-md (optional static Markdown mirrors)`,
  ]);
}

function cmdLesson(paths, subcmd, flags) {
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  const current = readOptionalJson(paths.lessonsJson, { version: 1, updatedAt: nowIso(), entries: [] });
  if (!Array.isArray(current.entries)) current.entries = [];

  if (subcmd === "add") {
    const summary = typeof flags.summary === "string" ? flags.summary.trim() : "";
    const action = typeof flags.action === "string" ? flags.action.trim() : "";
    if (!summary || !action) {
      failExit('Usage: studio.mjs lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--trigger "..."] [--synced]');
    }
    const phaseNum = flags.phase ? Number(flags.phase) : 1;
    const entry = {
      id: `lesson-${Date.now()}`,
      phase: Number.isFinite(phaseNum) && phaseNum >= 1 ? phaseNum : 1,
      category: typeof flags.category === "string" ? flags.category : "preference",
      scope: flags.scope === "global" ? "global" : "project",
      trigger: typeof flags.trigger === "string" ? flags.trigger : "",
      summary,
      action,
      supermemorySynced: Boolean(flags.synced),
      createdAt: nowIso(),
    };
    current.entries.push(entry);
    current.updatedAt = nowIso();
    writeFileSync(paths.lessonsJson, JSON.stringify(current, null, 2) + "\n", "utf8");
    const taskData = existsSync(paths.tasks) ? readTasks(paths) : { project: basename(paths.root), features: [], tasks: [] };
    writeAllOutputs(paths, taskData);
    printVisualCard("LESSON LOGGED", entry.summary, [
      `Category    : ${entry.category} (${entry.scope})`,
      `AI Action   : ${entry.action}`,
      `Supermemory : ${entry.supermemorySynced ? "Synced" : "Local"}`,
      `Visual      : ${paths.dirName}/${BOARD_HTML_FILE}`,
    ]);
    return;
  }

  if (flags.json) {
    console.log(formatJsonOutput(current));
    return;
  }
  printVisualCard("LESSONS & AI SELF-IMPROVE", `${current.entries.length} notes saved`, [
    `File JSON : ${paths.dirName}/${LESSONS_JSON_FILE}`,
    `Board UI  : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
  for (const e of current.entries) {
    console.log(`- [Phase ${e.phase} · ${e.category}] ${e.summary} -> ${e.action}`);
  }
}

function cmdNotes(paths, flags) {
  const store = readOptionalJson(paths.notes, { schemaVersion: 1, updatedAt: null, entries: {} });
  if (!store.entries || typeof store.entries !== "object" || Array.isArray(store.entries)) {
    store.entries = {};
  }

  if (flags["clear-all"]) {
    store.entries = {};
    store.updatedAt = nowIso();
    writeFileAtomic(paths.notes, JSON.stringify(store, null, 2) + "\n");
    syncBoardIfTasksExist(paths);
  } else if (typeof flags.clear === "string" && flags.clear.trim()) {
    delete store.entries[flags.clear.trim()];
    store.updatedAt = nowIso();
    writeFileAtomic(paths.notes, JSON.stringify(store, null, 2) + "\n");
    syncBoardIfTasksExist(paths);
  }

  const entriesList = Object.entries(store.entries).map(([key, val]) => ({
    key,
    label: val?.label || key,
    text: val?.text || "",
    updatedAt: val?.updatedAt || null,
  }));

  if (flags.json) {
    console.log(formatJsonOutput({ updatedAt: store.updatedAt, total: entriesList.length, entries: store.entries }));
    return;
  }

  printVisualCard("BOARD REVISION NOTES", `${entriesList.length} note(s) in ${paths.dirName}/${NOTES_FILE}`, [
    ...(entriesList.length === 0
      ? ["No board feedback notes saved yet."]
      : entriesList.slice(0, 12).map((n) => `[${n.key}] ${n.label}: ${n.text}`)),
  ]);
}

function cmdSignoff(paths, flags) {
  const rawStage = String(flags.stage || "1").trim().toLowerCase();
  let stageKey = null;
  if (["1", "stage1", "stage-1"].includes(rawStage)) stageKey = "stage1";
  else if (["2a-manual", "2a-local", "stage2a-manual"].includes(rawStage)) stageKey = "stage2aManual";
  else {
    failExit(`Unknown --stage '${flags.stage}' for signoff. Supported: 1, 2a-manual`);
  }

  if (flags.status) {
    const data = readTasks(paths);
    const rec = data.signoffs?.[stageKey] || null;
    if (flags.json) {
      console.log(formatJsonOutput({ stage: stageKey, signedOff: Boolean(rec?.approvedAt), record: rec }));
      return;
    }
    printVisualCard("STAGE SIGN-OFF STATUS", `${data.project || basename(paths.root)} (${stageKey})`, [
      `Status   : ${rec?.approvedAt ? `APPROVED at ${rec.approvedAt}` : "PENDING USER APPROVAL"}`,
      `By       : ${rec?.approvedBy || "-"}`,
      `Note     : ${rec?.note || "-"}`,
    ]);
    return;
  }

  if (flags.reset) {
    withTasksLock(paths, () => {
      const data = readTasks(paths);
      if (data.signoffs && typeof data.signoffs === "object" && !Array.isArray(data.signoffs)) {
        delete data.signoffs[stageKey];
        saveTasks(paths, data);
      }
    });
    if (flags.json) {
      console.log(formatJsonOutput({ ok: true, stage: stageKey, signedOff: false }));
      return;
    }
    printVisualCard("STAGE SIGN-OFF RESET", stageKey, [`${stageKey} sign-off cleared.`]);
    return;
  }

  const rawBy = typeof flags.by === "string" ? flags.by.trim() : "";
  if (stageKey === "stage2aManual") {
    const lower = rawBy.toLowerCase();
    if (!rawBy || lower === "user" || AI_SELF_APPROVAL_NAMES.has(lower) || /^(?:ai|agent|bot|llm)[-_ ]/i.test(rawBy)) {
      failExit('Manual Stage 2A fallback sign-off requires a named human approver (--by "<human-name>") and --note "<approved local design/wireframe summary>".');
    }
    if (typeof flags.note !== "string" || !flags.note.trim()) {
      failExit('Manual Stage 2A fallback sign-off requires --note "<approved local wireframe/design summary>".');
    }
  }

  const saved = withTasksLock(paths, () => {
    const data = readTasks(paths);
    if (!data.signoffs || typeof data.signoffs !== "object" || Array.isArray(data.signoffs)) {
      data.signoffs = {};
    }
    const record = stageKey === "stage2aManual"
      ? {
          approvedAt: nowIso(),
          approvedBy: rawBy,
          note: flags.note.trim(),
          manualFallback: true,
        }
      : {
          approvedAt: nowIso(),
          approvedBy: rawBy || "user",
          note: typeof flags.note === "string" && flags.note.trim()
            ? flags.note.trim()
            : "User approved Stage 1 Discovery Brief, Architecture, Design Direction, and Backlog.",
          checkpoints: ["1A", "1B", "1C", "1D"],
        };
    data.signoffs[stageKey] = record;
    saveTasks(paths, data);
    return { project: data.project, record };
  });

  if (flags.json) {
    console.log(formatJsonOutput({ ok: true, stage: stageKey, signedOff: true, record: saved.record }));
    return;
  }
  printVisualCard(stageKey === "stage2aManual" ? "MANUAL STAGE 2A SIGNED OFF" : "STAGE 1 SIGNED OFF", saved.project || basename(paths.root), [
    `Approved At : ${saved.record.approvedAt}`,
    `Approved By : ${saved.record.approvedBy}`,
    `Note        : ${saved.record.note}`,
    `Next        : Run node studio.mjs gate --stage ${stageKey === "stage2aManual" ? "2b" : "2a"} --strict`,
  ]);
}

function printHelp() {
  console.log(`Fullstack Studio CLI (100% offline, zero-dependency)

Usage: node studio.mjs <command> [args] [options]

Setup & Planning:
  init [--name "App"] [--mode new|existing] [--profile standard|enterprise] [--design-provider auto|canvas|foldline|stitch|figcraft|manual] [--protect-existing] [--no-ui | --api-only] [--with-samples] [--force]
                                    Create .studio/ (PRD, Tasks, Roadmap, Board, Wiki; enterprise adds Scope, Checklists, Handoffs & docs/specs/)
  index [--if-changed | --changed] [--json]
                                    Stage 1 local code scan into .studio/pending.json (secret-free; --changed scopes to Git diffs)
  prd [--outline | --section <id> | --diff [--from <ref>] | --check [--strict] | --revise <id> [--app-version <ver>] | --add-section <title> | --history | --versions]
                                    Read, diff, audit, version, or revise the 7-chapter PRD
  plan [list | new --name "<Name>"] [--json]
                                    List or archive current plan and start Plan N+1 cleanly
  design [--detect | --init [--studio] | --provider auto|canvas|foldline|stitch|figcraft|manual | --sync-tokens | --approve-screen <id> [--hash HASH] | --unapprove-screen <id> | --skip-screen <id> --reason TEXT | --readiness | --handoff [--module ID] | --outline | --section <id> | --revise <id> | --check [--strict] | --history] [--json]
                                    Manage DESIGN.md, Studio Prototype Canvas tokens/approvals, Foldline/FigCraft/Stitch providers
  techstack [--detect | --sync | templates | apply-template --stack <id> --db <id>] [--json]
                                    Show, detect, sync, or apply modular 5x4 starter tech stack templates
  workflow [scan | set-existing (--steps "..." | --mermaid "..." | --file <path>) | clear-existing] [--title "..."] [--json]
                                    Manage Existing Flow (As-Is) and live code-scanned Application Flow (.studio/workflow.json)
  erd [--detect | --sync | --check [--strict] | --export-sql [--dialect postgres|mysql|sqlite] [--out <file>]]
  erd set-engine|add-table|add-relation ...
                                    Detect Prisma/Drizzle/SQL, validate/export DDL, or mutate erd.json safely
  adr [--init | add --title "<Title>" --decision "..." | supersede --id <ADR-id> [--by <new-id>] | list] [--json]
                                    Create, supersede, or list Architecture Decision Records (.studio/adr/)
  vibepack [--init [--force] | --check [--strict]] [--json]
                                    Scaffold or verify lean root AI contract (AGENTS.md or existing GEMINI.md)
  specs [--init [--force] [--subset req,arch,ops]] [--list] [--check [--strict]] [--sync-index] [--json]
                                    Scaffold, inspect, or audit 3 canonical Enterprise Specs in docs/specs/ (01-requirements, 02-architecture-api, 03-ops-release; legacy 8-doc compatible)

Backlog & Execution:
  backlog import (--file <path.json> | --stdin) [--skip-existing] [--compact] [--json]
                                    Atomically import multiple Epics, Stories, and Sub-tasks in 1 call
  epic add --id <id> --name "<Name>" [--milestone <n>] [--stories "a,b"]
  story add --epic <id> --title "<Title>" [--as "<role>"] [--want "<action>"] [--so "<benefit>"] [--ac "c1|c2"] [--reqs "FR-1"]
  subtask add --ref <epic/slug> --title "<Title>" [--layer <layer>] [--kind feature|revision|foundation] [--files "a,b"] [--reqs "FR-1"] [--test-refs "..."] [--verification-plan "..."] [--technical-only]
                                    Add Epics, User Stories, or Sub-tasks atomically
  link <ref> [--reqs "..."] [--test-refs "..."] [--evidence-refs "..."] [--files "..."] [--verification-plan "..."] [--technical-only] [--json]
                                    Link requirement IDs, testRefs, and evidenceRefs to an existing Sub-task
  context <subtask-ref|epic-id> [--out <file>] [--json]
                                    Generate a fresh-session Context Pack (.studio/context/<ref>.md)
  next [--parallel] [--max 4] [--allow-unspecified-files]
                                    Get next Sub-task or specialist parallel batch with file-lock checks
  workers [--roles] [--stale-minutes 20] [--json]
                                    Inspect active/stale/failed subagents or list all 7 specialist roles
  get <ref> [--json]                Show full details & log of one Sub-task
  start <ref> [--parallel] [--agent] [--role]
                                    Mark Sub-task 'doing' with specialist role & file-lock verification
  retry <ref> [--note "..."]        Turn a 'failed' Sub-task back to 'doing' & log the fix
  complete <ref> [--test-proof "..."] [--test-cmd "..."] [--skip-tests --skip-reason "..."] [--override-scope --override-reason "..."] [--strict-scope] [--note "..."]
                                    Execute --test-cmd (exit 0) or record proof/skipped exception, verify scope diff, then mark 'done'
  fail <ref> "<reason>"             Mark task 'failed' & update Roadmap + Board
  reset <ref> ["reason"] [--yes]    Return task to 'todo' (--yes required if done)

Verification & Governance:
  check [--stage 1|2a|2b|3|4|5|6|post-deploy|6b | --readiness] [--strict] [--no-sync] [--skip-ui] [--compact] [--json]
                                    Unified check entry: Stage 1 artifact checks+sync, stage gates, or --readiness
  standards [--stack "Rust,GraphQL"] [--json]
  upgrade --component NAME --from MAJOR --to MAJOR [--verify]
  premerge [--base REF] [--json]
  gate [--stage 2a|2b|3|4|5|6|post-deploy|6b] [--skip-ui] [--strict] [--json]
                                    Check readiness across workflow Quality Gates (including Post-Deploy 6B)
  validate [--strict]               Validate tasks.json + PRD check & render all MD + board.html
  readiness [--json]                Evaluate lightweight Definition of Ready across active tasks
  audit [--consistency | --converge | --traceability | --security | --all] [--create-tasks] [--strict] [--json]
                                    Audit doc markers/links/traceability, artifact convergence (appends CT-xx), and secret leaks
  review [add|exception|list] [--req <ID>] [--status satisfied|partial|missing|contradicts|unverifiable] [--impl "..."] [--test-refs "..."] [--notes "..."] [--reviewer "..."] [--critical] [--by "<approver>"] (--expires "YYYY-MM-DD" | --no-expiry) [--json]
                                    Record behavioral convergence attestations and policy-checked exceptions (.studio/reviews.json)
  scope [--init [--protect-existing] [--force]] [--show] [--add-in-scope|--add-readonly|--remove-readonly|--add-allowed|--remove-allowed|--add-forbidden ...] [--json]
                                    Manage Scope Contract boundaries and read-only path protection (.studio/scope.json)
  scope-check <ref> [--json]        Inspect actual Git file changes vs declared task.files and Scope Contract
  cr [add|approve|reject|list] [--title "..."] [--reason "..."] [--paths "a,b"] [--approve] [--id CR-01] [--json]
                                    Manage formal Change Requests (CR-xx) to unlock protected paths or expand scope
  checklist [--init] [--sync-from-specs [--force]] [--kind requirements-quality|security-design|web-launch|pre-deploy|post-deploy] [--pass|--na|--fail <IDs> --evidence|--reason "..."] [--reviewer "<human-name>"] [--waive --marker "..." --reason "..."] [--json]
                                    Manage RQ-01..RQ-06 (human-owned), SD-01..SD-07 (syncable from specs), WL-*, SEC-*, PD-* & waivers
  signoff [--stage 1|2a-manual] [--by "<name>"] [--note "..."] [--status | --reset] [--json]
                                    Record explicit Stage 1 sign-off or manual Stage 2A local prototype approval

Dashboard & Utilities:
  status [--json]                   Show visual progress status & the next Sub-task
  roadmap [--json]                  Sync & show the Roadmap tree (board.html)
  board [--export-md]               Re-render board.html (add --export-md for static Markdown mirrors)
  export-md                         Alias for: board --export-md
  watch [--port 4173] [--open] [--status] [--stop] [--idle-minutes 120]
                                    Start/inspect/stop live localhost SSE watch server
  handoff [add|list] [--summary "..."] [--next "..."] [--stage "..."] [--decisions "..."] [--risks "..."] [--latest] [--json]
                                    Record or inspect offline cross-session baton passes (.studio/handoff.json)
  notes [--clear <key> | --clear-all] [--json]
                                    Inspect or clear feedback notes synced from board.html (.studio/notes.json)
  lesson add|list [options]         Log reusable AI preferences/guardrails to .studio/lessons.json
  doctor [--json]                   Check Node.js, Stitch/FigCraft MCP, anti-slop skills, and duplicate skill installs
  setup [--hook-target antigravity|cursor|claude|codex] [--with-stitch]
        [--stitch-target antigravity|cursor|claude|codex] [--use-env-ref]
        [--with-antislop] [--remove] [--hooks-file <path>] [--json]
                                    Configure SessionStart hook, Stitch MCP, or anti-slop skills

Compatibility aliases: feature (epic), task (subtask), trace (audit --traceability), stop (watch --stop)

Global Options:
  --compact                         Print compact 1-line CLI output without ASCII borders (or FULLSTACK_STUDIO_COMPACT=1)
`);
}

function cmdCheck(paths, flags) {
  if (flags.readiness) {
    cmdReadiness(paths, flags);
    return;
  }
  const stage = String(flags.stage || "1").trim().toLowerCase();
  if (["2b", "3", "4", "5", "6", "post-deploy", "6b"].includes(stage)) {
    cmdGate(paths, { ...flags, stage }, { readTasks, validateData, loadWorkspaceExtras, failExit });
    return;
  }
  if (stage !== "1" && stage !== "2a") {
    failExit(`Unsupported --stage '${stage}' for check. Use --stage 1|2a|2b|3|4|5|6|post-deploy (6b) or --readiness.`);
  }
  const data = readTasks(paths);
  const validateErrors = validateData(data);
  const extras = loadWorkspaceExtras(paths, data);
  const gateSummary = evaluateStageGates(paths, data, extras, validateErrors, {
    skipUi: Boolean(flags["skip-ui"]),
  });
  if (!flags["no-sync"]) {
    writeAllOutputs(paths, data, { extras });
  }
  const gate2a = gateSummary.gates.find((g) => g.id === "2a") || { ready: false, passedCount: 0, totalCount: 0, blockers: [], advisory: [] };
  const checks = {
    prd: { ready: Boolean(extras.prdCheck?.ready), score: extras.prdCheck?.score ?? 0 },
    erd: { ready: (extras.erdCheck?.errors || []).length === 0, errors: (extras.erdCheck?.errors || []).length, warnings: (extras.erdCheck?.warnings || []).length },
    design: { skipped: !gateSummary.needsUiDesign, ready: !gateSummary.needsUiDesign || Boolean(extras.designCheck?.ready), score: extras.designCheck?.score ?? 0 },
    consistency: { ready: Boolean(extras.consistencyAudit?.ok), blockers: (extras.consistencyAudit?.criticalBlockers || []).length },
    validate: { ready: validateErrors.length === 0, errors: validateErrors.length },
    specs: { skipped: gateSummary.docProfile !== "enterprise", ready: gateSummary.docProfile !== "enterprise" || Boolean(extras.specsAudit?.ready) },
    vibepack: { skipped: gateSummary.docProfile !== "enterprise", ready: gateSummary.docProfile !== "enterprise" || Boolean(extras.vibePackCheck?.ready) },
  };
  const ok = Boolean(gate2a.ready);

  if (flags.json) {
    console.log(formatJsonOutput({ ok, stage: "1", profile: gateSummary.docProfile, synced: !flags["no-sync"], checks, gate2a }));
  } else {
    const summaryLine = [
      `PRD ${checks.prd.score}/100`,
      `ERD ${checks.erd.ready ? "OK" : `${checks.erd.errors} err`}`,
      checks.design.skipped ? "DESIGN skip" : `DESIGN ${checks.design.score}/100`,
      `Consistency ${checks.consistency.ready ? "OK" : `${checks.consistency.blockers} blk`}`,
      `Gate2A ${gate2a.passedCount}/${gate2a.totalCount}`,
    ].join(", ");
    printVisualCard(ok ? "STAGE 1 READY" : "STAGE 1 INCOMPLETE", summaryLine, [
      ...(gate2a.blockers.length > 0 ? gate2a.blockers.map((b) => `Blocker: ${b}`) : ["Status : All Stage 1 checks passed and board synced"]),
    ]);
  }

  if (flags.strict && !ok) {
    process.exit(1);
  }
}

async function main() {
  const [, , cmd, ...rest] = process.argv;
  const { positional, flags } = parseFlags(rest);
  setCompactMode(Boolean(flags.compact) || process.env.FULLSTACK_STUDIO_COMPACT === "1");
  const paths = getPaths(typeof flags.cwd === "string" ? flags.cwd : process.cwd(), cmd === "init");

  switch (cmd) {
    case "init":
      cmdInit(paths, flags);
      break;
    case "index":
      cmdIndex(paths, flags);
      break;
    case "prd":
      cmdPrd(paths, flags, {
        readTasksSafe,
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "plan":
      cmdPlan(paths, positional[0] || "list", flags, {
        readTasks,
        readTasksSafe,
        saveTasks,
        withTasksLock,
      });
      break;
    case "design":
      cmdDesign(paths, flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
        getDesignProvider: () => readTasksSafe(paths)?.designProvider || "auto",
        setDesignProvider: (provider) => {
          if (!existsSync(paths.tasks)) {
            failExit("No .studio/tasks.json found. Run: node studio.mjs init --design-provider " + provider);
          }
          withTasksLock(paths, () => {
            const data = readTasks(paths);
            data.designProvider = provider;
            saveTasks(paths, data);
          });
        },
      });
      break;
    case "techstack":
      cmdTechStack(paths, flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
      }, positional);
      break;
    case "workflow":
      cmdWorkflow(paths, positional, flags, {
        readPrd: () => {
          const p = resolvePrdPath(paths);
          return p ? readFileSync(p, "utf8").replace(/^\uFEFF/, "") : "";
        },
        readErd: () => readOptionalJson(paths.erdJson, null),
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "erd":
      if (positional[0] === "set-engine" || positional[0] === "add-table" || positional[0] === "add-relation") {
        cmdErdMutate(paths, positional[0], flags, {
          onChanged: () => syncBoardIfTasksExist(paths),
        });
      } else {
        cmdErd(paths, flags, {
          onChanged: () => syncBoardIfTasksExist(paths),
        });
      }
      break;
    case "backlog":
      cmdBacklog(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "check":
      cmdCheck(paths, flags);
      break;
    case "epic":
      cmdEpic(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "feature":
      cmdFeature(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "story":
      cmdStory(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "subtask":
      cmdSubtask(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "task":
      cmdTask(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "link":
      cmdLink(paths, positional[0] || "", flags, { readTasks, saveTasks, withTasksLock });
      break;
    case "review":
      cmdReview(paths, positional[0] || "", flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "scope-check":
      cmdScopeCheck(paths, positional[0] || "", flags);
      break;
    case "readiness":
      cmdReadiness(paths, flags);
      break;
    case "trace":
      cmdAudit(paths, { ...flags, traceability: true }, {
        readTasks,
        readTasksSafe,
        saveTasks,
        withTasksLock,
        loadWorkspaceExtras,
      });
      break;
    case "adr":
      cmdAdr(paths, positional[0] || "list", flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "context":
      cmdContext(paths, positional[0] || "", flags, {
        readTasks,
        loadWorkspaceExtras,
      });
      break;
    case "vibepack":
      cmdVibePack(paths, flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "specs":
      cmdSpecs(paths, flags, {
        readTasksSafe,
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "scope":
      cmdScope(paths, positional[0] || "", flags, {
        readTasksSafe,
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "cr":
      cmdCr(paths, positional[0] || "", flags, {
        readTasksSafe,
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "checklist":
      cmdChecklist(paths, flags, {
        readTasksSafe,
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "audit":
      cmdAudit(paths, flags, {
        readTasks,
        readTasksSafe,
        saveTasks,
        withTasksLock,
        loadWorkspaceExtras,
      });
      break;
    case "handoff":
      cmdHandoff(paths, positional[0] || "", flags, {
        onChanged: () => syncBoardIfTasksExist(paths),
      });
      break;
    case "signoff":
      cmdSignoff(paths, flags);
      break;
    case "upgrade":
      await upgrade(paths.root, flags);
      break;
    case "standards": {
      const rules = standards(paths, flags);
      console.log(flags.json ? JSON.stringify(rules) : rules.join("\n"));
      break;
    }
    case "premerge":
      premerge(paths.root, flags);
      break;
    case "gate":
      cmdGate(paths, flags, {
        readTasks,
        validateData,
        loadWorkspaceExtras,
        failExit,
      });
      break;
    case "notes":
      cmdNotes(paths, flags);
      break;
    case "roadmap":
      cmdRoadmap(paths, flags);
      break;
    case "validate":
      cmdValidate(paths, flags);
      break;
    case "status":
      cmdStatus(paths, flags);
      break;
    case "workers":
      cmdWorkers(paths, flags);
      break;
    case "next":
      cmdNext(paths, flags);
      break;
    case "get":
      cmdGet(paths, positional[0], flags);
      break;
    case "start":
      cmdStart(paths, positional[0], flags);
      break;
    case "complete":
      cmdComplete(paths, positional[0], flags);
      break;
    case "fail":
      cmdFail(paths, positional[0], positional.slice(1).join(" "));
      break;
    case "retry":
      cmdRetry(paths, positional[0], flags);
      break;
    case "reset":
      cmdReset(paths, positional[0], positional.slice(1).join(" "), flags);
      break;
    case "board":
      cmdBoard(paths, flags);
      break;
    case "export-md":
      cmdBoard(paths, { ...flags, "export-md": true });
      break;
    case "watch":
      if (flags.stop) {
        await cmdStop(paths, flags);
      } else if (flags.status) {
        await cmdWatchStatus(paths, flags);
      } else {
        await cmdWatch(paths, flags, {
          loadWorkspaceExtras,
          writeAllOutputs,
          buildLivePayload,
          renderStudioHtml,
        });
      }
      break;
    case "stop":
      await cmdStop(paths, flags);
      break;
    case "lesson":
      cmdLesson(paths, positional[0] || "list", flags);
      break;
    case "setup":
      cmdSetup(flags);
      break;
    case "doctor":
      cmdDoctor(flags);
      break;
    default:
      printHelp();
      if (cmd && cmd !== "--help" && cmd !== "-h") process.exit(1);
  }
}

main().catch((err) => failExit(err?.message || String(err)));
