import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolvePrdPath } from "./prd.mjs";
import { checkScopeAccess } from "./scope.mjs";

const CODE_DOD_LAYERS = new Set(["frontend", "backend", "integration", "testing"]);
const DEFAULT_GENERIC_AC = "Verify implemented behavior and automated tests";
const FILE_LIKE_TEST_REF_RE = /^(?!https?:\/\/)(?:[^#\s]+\.(?:m?js|cjs|tsx?|jsx?|py|go|rs|java|rb|php|sh|ps1|spec\.\w+|test\.\w+)|(?:tests?|src|spec|e2e)\/[^#\s]+)/i;

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Boundary-safe requirement ID matcher so FR-1 never matches FR-10 or AFR-1.
 */
export function textContainsReqId(text, reqId) {
  const hay = String(text || "");
  const id = String(reqId || "").trim();
  if (!hay || !id) return false;
  const re = new RegExp(`(?:^|[^A-Z0-9_-])${escapeRegExp(id)}(?=$|[^A-Z0-9_-])`, "i");
  return re.test(hay);
}

/**
 * Extracts requirement IDs (F#-AC#, FR-#, BR-#) and criticality markers from PRD and 02-srs.md.
 */
export function extractRequirementsCatalog(paths, extras = {}) {
  const ids = [];
  const seen = new Set();
  const criticalIds = new Set();
  const sources = [];

  if (extras?.prdMarkdown) {
    sources.push(extras.prdMarkdown);
  } else {
    const prdPath = resolvePrdPath(paths);
    if (prdPath && existsSync(prdPath)) sources.push(readFileSync(prdPath, "utf8"));
  }
  const srsPath = paths?.specsDir ? join(paths.specsDir, "02-srs.md") : "";
  if (srsPath && existsSync(srsPath)) sources.push(readFileSync(srsPath, "utf8"));

  const idRe = /\b(F\d+-AC\d+|FR-\d+|BR-\d+)\b/gi;
  const criticalLineRe = /\[CRITICAL\]|\bcritical\b|\bP0\b/i;

  for (const src of sources) {
    const lines = String(src || "").split(/\r?\n/);
    let inFence = false;
    for (const line of lines) {
      if (/^\s*(?:```|~~~)/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      if (/\[Fill:|e\.g\./i.test(line)) continue;
      const lineCritical = criticalLineRe.test(line);
      idRe.lastIndex = 0;
      for (const m of line.matchAll(idRe)) {
        const id = m[1].toUpperCase();
        if (!seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
        if (lineCritical) {
          criticalIds.add(id);
        }
      }
    }
  }

  return { ids, criticalIds };
}

/**
 * Returns true when a task is legitimate technical/foundation/maintenance work without a business requirement ID.
 */
export function isTechnicalExemptTask(task) {
  if (!task || typeof task !== "object") return false;
  if (task.technicalOnly === true) return true;
  if (task.kind === "foundation") return true;
  if (task.layer === "infra" || task.layer === "deploy") return true;
  if (task.kind === "revision") {
    const hay = `${task.ref || ""} ${task.title || ""} ${task.description || ""}`;
    if (/\b(?:fix|bug|hotfix|refactor|chore|lint|ci|cleanup|ct-\d+|docs?)\b/i.test(hay)) {
      return true;
    }
  }
  return false;
}

/**
 * Classifies task test/evidence record honestly without conflating reported or skipped with CLI-executed.
 */
export function classifyTaskEvidence(task) {
  if (!task || typeof task !== "object") {
    return { kind: "none", hasEvidence: false, executed: false, reportedOnly: false, skipped: false, legacy: false };
  }
  const refs = [
    ...(Array.isArray(task.testRefs) ? task.testRefs : []),
    ...(Array.isArray(task.evidenceRefs) ? task.evidenceRefs : []),
  ].filter(Boolean);

  if (task.testProof && typeof task.testProof === "object") {
    if (task.testProof.source === "cli-executed") {
      return { kind: "cli-executed", hasEvidence: true, executed: true, reportedOnly: false, skipped: false, legacy: false, refs };
    }
    if (task.testProof.source === "reported") {
      return { kind: "reported", hasEvidence: true, executed: false, reportedOnly: true, skipped: false, legacy: false, refs };
    }
    return { kind: "legacy", hasEvidence: true, executed: false, reportedOnly: true, skipped: false, legacy: true, refs };
  }
  if (task.testsSkippedReason || task.testException) {
    return { kind: "skipped", hasEvidence: false, executed: false, reportedOnly: false, skipped: true, legacy: false, refs };
  }
  if (refs.length > 0) {
    return { kind: "declared-refs", hasEvidence: true, executed: false, reportedOnly: true, skipped: false, legacy: false, refs };
  }
  return { kind: "none", hasEvidence: false, executed: false, reportedOnly: false, skipped: false, legacy: false, refs };
}

/**
 * Computes requirement -> task -> test/evidence traceability and test evidence breakdown.
 */
export function evaluateTraceability(paths, data = null, extras = {}) {
  const features = Array.isArray(data?.features) ? data.features : [];
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const reviews = Array.isArray(extras?.reviewsData?.items) ? extras.reviewsData.items : [];
  const catalog = extractRequirementsCatalog(paths, extras);
  const catalogSet = new Set(catalog.ids);

  const storyMap = new Map();
  for (const f of features) {
    for (const s of f.stories || []) {
      if (s?.id) storyMap.set(`${f.id}:${s.id}`, s);
      if (s?.title) storyMap.set(`${f.id}:${s.title}`, s);
    }
  }

  const reviewByReq = new Map();
  for (const r of reviews) {
    const rid = String(r?.requirementId || "").trim().toUpperCase();
    if (rid) reviewByReq.set(rid, r);
  }

  const taskLinks = new Map();
  const tasksWithoutRequirements = [];
  const exemptTechnicalTasks = [];
  const unknownRequirementRefs = [];
  const missingTestRefFiles = [];

  const testEvidenceBreakdown = {
    executed: 0,
    reported: 0,
    skipped: 0,
    legacy: 0,
    missing: 0,
    totalCodeDone: 0,
  };

  for (const t of tasks) {
    const explicitIds = new Set();
    for (const rid of Array.isArray(t.requirementIds) ? t.requirementIds : []) {
      const norm = String(rid || "").trim().toUpperCase();
      if (norm) explicitIds.add(norm);
    }
    if (t.story) {
      const linkedStory = storyMap.get(`${t.feature}:${t.story}`);
      for (const rid of Array.isArray(linkedStory?.requirementIds) ? linkedStory.requirementIds : []) {
        const norm = String(rid || "").trim().toUpperCase();
        if (norm) explicitIds.add(norm);
      }
    }

    const inferredIds = new Set();
    const taskText = [t.title, t.description, t.story, ...(t.acceptanceCriteria || [])].filter(Boolean).join("\n");
    for (const reqId of catalog.ids) {
      if (!explicitIds.has(reqId) && textContainsReqId(taskText, reqId)) {
        inferredIds.add(reqId);
      }
    }

    const ev = classifyTaskEvidence(t);
    taskLinks.set(t.ref, { explicitIds, inferredIds, ev });

    if (t.status === "done" && CODE_DOD_LAYERS.has(t.layer)) {
      testEvidenceBreakdown.totalCodeDone++;
      if (ev.kind === "cli-executed") testEvidenceBreakdown.executed++;
      else if (ev.kind === "reported") testEvidenceBreakdown.reported++;
      else if (ev.kind === "legacy") testEvidenceBreakdown.legacy++;
      else if (ev.kind === "skipped") testEvidenceBreakdown.skipped++;
      else testEvidenceBreakdown.missing++;
    } else if (ev.kind === "skipped") {
      testEvidenceBreakdown.skipped++;
    }

    if (explicitIds.size === 0 && inferredIds.size === 0) {
      if (isTechnicalExemptTask(t)) exemptTechnicalTasks.push(t.ref);
      else tasksWithoutRequirements.push(t.ref);
    }

    if (catalogSet.size > 0) {
      for (const rid of explicitIds) {
        if (!catalogSet.has(rid)) {
          unknownRequirementRefs.push({ source: "task", ref: t.ref, requirementId: rid });
        }
      }
    }

    for (const tref of Array.isArray(t.testRefs) ? t.testRefs : []) {
      const clean = String(tref || "").split("#")[0].trim();
      if (clean && FILE_LIKE_TEST_REF_RE.test(clean) && !existsSync(join(paths.root, clean))) {
        missingTestRefFiles.push({ source: "task", ref: t.ref, testRef: tref });
      }
    }
  }

  if (catalogSet.size > 0) {
    for (const r of reviews) {
      const rid = String(r?.requirementId || "").trim().toUpperCase();
      if (rid && !catalogSet.has(rid)) {
        unknownRequirementRefs.push({ source: "review", ref: r.id, requirementId: rid });
      }
    }
  }

  const requirements = catalog.ids.map((reqId) => {
    const explicitTaskRefs = [];
    const inferredTaskRefs = [];
    const testRefs = new Set();
    const evidenceKinds = new Set();
    let executedCount = 0;
    let reportedCount = 0;
    let skippedCount = 0;
    let legacyCount = 0;

    for (const t of tasks) {
      const link = taskLinks.get(t.ref);
      if (!link) continue;
      const isExp = link.explicitIds.has(reqId);
      const isInf = link.inferredIds.has(reqId);
      if (!isExp && !isInf) continue;
      if (isExp) explicitTaskRefs.push(t.ref);
      else inferredTaskRefs.push(t.ref);

      for (const tr of link.ev.refs) testRefs.add(tr);
      if (link.ev.kind !== "none") evidenceKinds.add(link.ev.kind);
      if (link.ev.kind === "cli-executed") executedCount++;
      else if (link.ev.kind === "reported" || link.ev.kind === "declared-refs") reportedCount++;
      else if (link.ev.kind === "legacy") legacyCount++;
      else if (link.ev.kind === "skipped") skippedCount++;
    }

    const rev = reviewByReq.get(reqId);
    if (rev && Array.isArray(rev.testRefs)) {
      for (const tr of rev.testRefs) {
        if (tr) testRefs.add(tr);
      }
    }

    const allTaskRefs = [...explicitTaskRefs, ...inferredTaskRefs];
    const hasTask = allTaskRefs.length > 0;
    const hasEvidence = executedCount > 0 || reportedCount > 0 || legacyCount > 0 || testRefs.size > 0;
    const reportedOnly = !executedCount && hasEvidence;

    return {
      id: reqId,
      critical: catalog.criticalIds.has(reqId) || Boolean(rev?.critical),
      explicitTaskRefs,
      inferredTaskRefs,
      mappingMode: explicitTaskRefs.length > 0 ? "explicit" : (inferredTaskRefs.length > 0 ? "inferred/legacy" : "unmapped"),
      testRefs: [...testRefs],
      evidenceKinds: [...evidenceKinds],
      hasTask,
      hasEvidence,
      executedCount,
      reportedCount,
      skippedCount,
      legacyCount,
      reportedOnly,
      reviewStatus: rev?.status || "not-reviewed",
    };
  });

  const requirementsWithoutTasks = requirements.filter((r) => !r.hasTask).map((r) => r.id);
  const requirementsInferredOnly = requirements.filter((r) => r.mappingMode === "inferred/legacy").map((r) => r.id);
  const requirementsWithoutEvidence = requirements.filter((r) => !r.hasEvidence).map((r) => r.id);
  const requirementsReportedOrSkippedOnly = requirements
    .filter((r) => (r.reportedOnly || (r.skippedCount > 0 && r.executedCount === 0)))
    .map((r) => r.id);

  return {
    requirementsTotal: catalog.ids.length,
    tasksTotal: tasks.length,
    requirements,
    requirementsWithoutTasks,
    requirementsInferredOnly,
    requirementsWithoutEvidence,
    requirementsReportedOrSkippedOnly,
    tasksWithoutRequirements,
    exemptTechnicalTasks,
    brokenOrUnknownRefs: {
      unknownRequirementRefs,
      missingTestRefFiles,
    },
    testEvidenceBreakdown,
  };
}

/**
 * Lightweight Definition of Ready evaluation across non-done tasks without duplicating stage gates.
 */
export function evaluateReadiness(paths, data = null, scopeData = null) {
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const taskStatusMap = new Map(tasks.map((t) => [t.ref, t.status]));
  const items = [];
  const counts = { ready: 0, "needs-clarification": 0, blocked: 0, unverifiable: 0 };

  for (const t of tasks) {
    if (t.status === "done") continue;
    const issues = [];
    const unmetDeps = (t.dependsOn || []).filter((d) => taskStatusMap.get(d) !== "done");
    if (unmetDeps.length > 0) issues.push(`Unmet dependencies: ${unmetDeps.join(", ")}`);

    const scopeAccess = checkScopeAccess(scopeData, t.files || []);
    if (!scopeAccess.allowed) {
      issues.push(`Scope Guard blocks: ${scopeAccess.violations.map((v) => v.file).join(", ")}`);
    }

    const filesDeclared = Array.isArray(t.files) && t.files.length > 0;
    const filesExplicitUnknown = Boolean(t.filesUnknownReason);
    const ac = Array.isArray(t.acceptanceCriteria) ? t.acceptanceCriteria.filter(Boolean) : [];
    const hasSpecificAc = ac.length > 0 && !(ac.length === 1 && ac[0] === DEFAULT_GENERIC_AC);
    const isExempt = isTechnicalExemptTask(t);
    const isCode = CODE_DOD_LAYERS.has(t.layer);
    const hasVerificationPlan = Boolean(t.readinessPlan) || (Array.isArray(t.testRefs) && t.testRefs.length > 0) || !isCode;

    let status = "ready";
    if (unmetDeps.length > 0 || !scopeAccess.allowed) {
      status = "blocked";
    } else if (!filesDeclared && !filesExplicitUnknown && isCode) {
      status = "unverifiable";
      issues.push("Target files[] not declared (and filesUnknownReason not set)");
    } else if (!hasSpecificAc && !isExempt) {
      status = "needs-clarification";
      issues.push("Concrete acceptance criteria missing (or mark technical/foundation)");
    } else if (!hasVerificationPlan) {
      status = "needs-clarification";
      issues.push("Verification plan missing for code task (pass --verification-plan or --test-refs)");
    }

    counts[status]++;
    items.push({
      ref: t.ref,
      title: t.title,
      layer: t.layer,
      status,
      issues,
    });
  }

  return {
    totalEvaluated: items.length,
    counts,
    items,
  };
}
