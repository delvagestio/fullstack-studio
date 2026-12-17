import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { AI_SELF_APPROVAL_NAMES } from "./governance.mjs";
import {
  detectSecretLeaks,
  failExit,
  nowIso,
  printVisualCard,
  readOptionalJson,
  withFileLock,
  writeFileAtomic,
} from "./common.mjs";

export const VALID_REVIEW_STATUSES = new Set([
  "satisfied",
  "partial",
  "missing",
  "contradicts",
  "unverifiable",
]);

export const VALID_REVIEW_SOURCES = new Set([
  "manual-review",
  "agent-reported",
]);

function parseList(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split(/[|,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function nextReviewId(items = []) {
  let maxNum = 0;
  for (const item of items) {
    const m = /^BRV-(\d+)$/i.exec(String(item?.id || ""));
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `BRV-${String(maxNum + 1).padStart(2, "0")}`;
}

function isHumanNamedPerson(name) {
  const clean = String(name || "").trim();
  const lower = clean.toLowerCase();
  if (!clean || lower === "user" || AI_SELF_APPROVAL_NAMES.has(lower) || /^(?:ai|agent|bot|llm)[-_ ]/i.test(clean)) {
    return false;
  }
  return true;
}

function assertHumanApprover(name, usageHint) {
  if (!isHumanNamedPerson(name)) {
    failExit(`Explicit named human approver required (cannot default to 'user' or AI/agent self-approval). ${usageHint}`);
  }
  return String(name).trim();
}

function parseExpiryMs(expiresAt) {
  const raw = String(expiresAt || "").trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const endOfDayMs = Date.parse(`${raw}T23:59:59.999Z`);
    return Number.isFinite(endOfDayMs) ? endOfDayMs : NaN;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

/**
 * Evaluates exception validity and detects expired or legacy-incomplete exceptions without silent defaults.
 */
export function evaluateExceptionState(exception, nowMs = Date.now()) {
  if (!exception || exception.status !== "approved") {
    return { valid: false, status: exception?.status || "none", legacyIncomplete: false, expired: false, reason: "" };
  }
  const hasReason = Boolean(String(exception.reason || "").trim());
  const hasOwner = Boolean(String(exception.owner || "").trim());
  const hasApprover = isHumanNamedPerson(exception.approvedBy);
  const hasTimestamp = Boolean(exception.approvedAt || exception.reviewedAt);
  const hasExpiryPolicy = Boolean(exception.expiresAt) || exception.noExpiry === true;

  if (!hasReason || !hasOwner || !hasApprover || !hasTimestamp || !hasExpiryPolicy) {
    return {
      valid: false,
      status: "legacy-incomplete",
      legacyIncomplete: true,
      expired: false,
      reason: "Legacy/incomplete exception lacks explicit owner, named human approver, review date, or expiry/no-expiry policy.",
    };
  }

  if (exception.expiresAt) {
    const expiryMs = parseExpiryMs(exception.expiresAt);
    if (!Number.isFinite(expiryMs)) {
      return { valid: false, status: "legacy-incomplete", legacyIncomplete: true, expired: false, reason: "Invalid exception expiry timestamp." };
    }
    if (expiryMs < nowMs) {
      return { valid: false, status: "expired", legacyIncomplete: false, expired: true, reason: `Exception expired at ${exception.expiresAt}.` };
    }
  }

  return { valid: true, status: "approved", legacyIncomplete: false, expired: false, reason: "" };
}

/**
 * Checks whether an approved behavioral exception is valid, complete, and active (not expired).
 */
export function isExceptionActive(exception, nowMs = Date.now()) {
  return evaluateExceptionState(exception, nowMs).valid;
}

/**
 * Loads .studio/reviews.json safely, returning null if not initialized.
 */
export function loadReviews(paths) {
  if (!paths?.reviewsJson || !existsSync(paths.reviewsJson)) return null;
  const raw = readOptionalJson(paths.reviewsJson, null);
  if (!raw || typeof raw !== "object") return null;
  return {
    version: typeof raw.version === "number" ? raw.version : 1,
    updatedAt: raw.updatedAt || nowIso(),
    items: Array.isArray(raw.items) ? raw.items : [],
  };
}

/**
 * Summarizes behavioral convergence reviews across every cataloged requirement without claiming semantic proof.
 */
export function summarizeBehavioralReviews(reviewsData, requirementIds = [], criticalReqSet = new Set()) {
  const exists = Boolean(reviewsData);
  const items = Array.isArray(reviewsData?.items) ? reviewsData.items : [];
  const countsByStatus = {
    satisfied: 0,
    partial: 0,
    missing: 0,
    contradicts: 0,
    unverifiable: 0,
  };

  const normalizedReqs = [...new Set((requirementIds || []).map((r) => String(r).trim().toUpperCase()).filter(Boolean))];
  const catalogSet = new Set(normalizedReqs);
  const catalogCriticalSet = new Set(
    [...(criticalReqSet || [])].map((r) => String(r).trim().toUpperCase()).filter(Boolean),
  );

  const reviewByReq = new Map();
  const orphanedReviews = [];
  const activeExceptions = [];
  const expiredExceptions = [];
  const legacyIncompleteExceptions = [];
  const nowMs = Date.now();

  for (const item of items) {
    const reqId = String(item?.requirementId || "").trim().toUpperCase();
    const st = VALID_REVIEW_STATUSES.has(item?.status) ? item.status : "unverifiable";
    countsByStatus[st]++;

    const inCatalog = catalogSet.size === 0 || catalogSet.has(reqId);
    if (reqId) {
      if (inCatalog) {
        reviewByReq.set(reqId, item);
        if (item?.critical) catalogCriticalSet.add(reqId);
      } else {
        orphanedReviews.push({ id: item.id, requirementId: reqId, status: st, critical: Boolean(item?.critical) });
      }
    }

    const ex = item?.exception || null;
    if (ex && ex.status === "approved") {
      const exState = evaluateExceptionState(ex, nowMs);
      if (exState.valid) {
        activeExceptions.push({ id: item.id, requirementId: reqId, status: st, ...ex });
      } else if (exState.legacyIncomplete) {
        legacyIncompleteExceptions.push({ id: item.id, requirementId: reqId, status: st, reason: exState.reason, ...ex });
      } else if (exState.expired) {
        expiredExceptions.push({ id: item.id, requirementId: reqId, status: st, reason: exState.reason, ...ex });
      }
    }
  }

  const criticalOpen = [];
  const unreviewedCritical = [];

  for (const reqId of catalogCriticalSet) {
    const item = reviewByReq.get(reqId);
    if (!item) {
      unreviewedCritical.push(reqId);
      criticalOpen.push({
        id: null,
        requirementId: reqId,
        status: "not-reviewed",
        notes: "Critical requirement has no recorded behavioral review attestation.",
        reviewer: "unreviewed",
        source: "none",
      });
      continue;
    }

    const st = VALID_REVIEW_STATUSES.has(item.status) ? item.status : "unverifiable";
    const exState = evaluateExceptionState(item.exception, nowMs);
    if (st !== "satisfied" && !exState.valid) {
      criticalOpen.push({
        id: item.id,
        requirementId: reqId,
        status: st,
        notes: exState.reason ? `${item.notes || ""} (${exState.reason})`.trim() : (item.notes || ""),
        reviewer: item.reviewer || "unrecorded",
        source: item.source || "manual-review",
        ...(exState.status !== "none" ? { exceptionStatus: exState.status } : {}),
      });
    }
  }

  const reviewedRequirementsCount = normalizedReqs.length > 0
    ? normalizedReqs.filter((id) => reviewByReq.has(id)).length
    : reviewByReq.size;
  const catalogReviewCount = reviewByReq.size;
  const unreviewedRequirements = normalizedReqs.filter((id) => !reviewByReq.has(id));
  const coveragePct = normalizedReqs.length > 0
    ? Math.round((reviewedRequirementsCount / normalizedReqs.length) * 100)
    : 0;

  return {
    exists,
    hasReviews: items.length > 0,
    catalogReviewCount,
    orphanedReviews,
    total: items.length,
    countsByStatus,
    criticalIds: [...catalogCriticalSet],
    unreviewedCritical,
    criticalOpen,
    activeExceptions,
    expiredExceptions,
    legacyIncompleteExceptions,
    reviewedRequirementsCount,
    unreviewedRequirements,
    coveragePct,
    criticalityRule: "A requirement is critical if its line in PRD/02-srs.md marks [CRITICAL], critical, or P0, or if review add sets --critical.",
    attestationDisclaimer: "Behavioral review statuses are recorded attestations, not verified reviewer identities or automated semantic proof.",
  };
}

/**
 * Renders .studio/REVIEWS.md from reviews.json for human & board inspection.
 */
export function renderReviewsMarkdown(paths, reviewsData) {
  const items = Array.isArray(reviewsData?.items) ? reviewsData.items : [];
  const lines = [];
  lines.push(`# Behavioral Convergence Reviews & Exceptions — ${basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/reviews.json\` | Updated: ${reviewsData?.updatedAt || nowIso()}`);
  lines.push("> Note: Entries below are human/agent attestations (not verified identities or automated semantic proof).");
  lines.push("");
  if (items.length === 0) {
    lines.push("_No behavioral convergence reviews recorded yet. Record one with `node studio.mjs review add --req FR-1 --status satisfied --impl \"src/...\" --test-refs \"tests/...\" --notes \"...\" --reviewer \"<name>\"`._");
    lines.push("");
    return lines.join("\n");
  }

  lines.push("| ID | Requirement | Critical | Status | Implementation Refs | Test / Evidence Refs | Source | Reviewer (Attestor) | Reviewed At |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const it of items) {
    const impl = (it.implementationRefs || []).length ? it.implementationRefs.map((p) => `\`${p}\``).join(", ") : "-";
    const tests = (it.testRefs || []).length ? it.testRefs.map((p) => `\`${p}\``).join(", ") : "-";
    lines.push(`| \`${it.id}\` | \`${it.requirementId}\` | ${it.critical ? "YES" : "no"} | **${String(it.status || "unverifiable").toUpperCase()}** | ${impl} | ${tests} | ${it.source || "manual-review"} | ${it.reviewer || "-"} | ${it.reviewedAt || "-"} |`);
  }
  lines.push("");

  const withExceptions = items.filter((it) => it.exception && it.exception.status);
  if (withExceptions.length > 0) {
    lines.push("## Recorded Exceptions");
    lines.push("");
    lines.push("| Review ID | Requirement | Exception Status | Owner | Expires | Reason |");
    lines.push("| --- | --- | --- | --- | --- | --- |");
    for (const it of withExceptions) {
      const ex = it.exception;
      const exState = evaluateExceptionState(ex);
      const label = exState.legacyIncomplete
        ? "LEGACY-INCOMPLETE"
        : (exState.expired ? "EXPIRED" : String(exState.status).toUpperCase());
      const expText = ex.noExpiry ? "no-expiry (explicit)" : (ex.expiresAt || "missing");
      lines.push(`| \`${it.id}\` | \`${it.requirementId}\` | **${label}** | ${ex.owner || "-"} | ${expText} | ${ex.reason || "-"} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function saveReviews(paths, reviewsData) {
  const next = {
    version: 1,
    updatedAt: nowIso(),
    items: Array.isArray(reviewsData?.items) ? reviewsData.items : [],
  };
  writeFileAtomic(paths.reviewsJson, JSON.stringify(next, null, 2) + "\n");
  writeFileAtomic(paths.reviewsMd, renderReviewsMarkdown(paths, next));
  return next;
}

function mutateReviewsLocked(paths, fn) {
  return withFileLock(join(paths.dir, ".reviews.lock"), fn);
}

/**
 * CLI handler for `studio.mjs review [add|exception|list] ...`.
 */
export function cmdReview(paths, subcmd, flags, helpers = {}) {
  const action = String(subcmd || (flags.list ? "list" : "list")).toLowerCase();

  if (action === "add") {
    const reqId = String(flags.req || flags.id || "").trim().toUpperCase();
    const status = String(flags.status || "").trim().toLowerCase();
    const notes = typeof flags.notes === "string" ? flags.notes.trim() : (typeof flags.note === "string" ? flags.note.trim() : "");
    const reviewer = typeof flags.reviewer === "string" ? flags.reviewer.trim() : "";
    const rawSource = typeof flags.source === "string" ? flags.source.trim().toLowerCase() : "manual-review";
    const source = VALID_REVIEW_SOURCES.has(rawSource) ? rawSource : null;

    if (!reqId || !VALID_REVIEW_STATUSES.has(status) || !notes || !reviewer) {
      failExit(
        'Usage: studio.mjs review add --req <REQ-ID> --status <satisfied|partial|missing|contradicts|unverifiable> '
        + '--notes "<summary>" --reviewer "<name>" [--impl "a,b"] [--test-refs "t1,t2"] [--source manual-review|agent-reported] [--critical] [--json]',
      );
    }
    if (!source) {
      failExit(`Invalid --source '${rawSource}'. Allowed: manual-review, agent-reported.`);
    }

    const implRefs = parseList(flags.impl || flags["impl-refs"]);
    const testRefs = parseList(flags["test-refs"] || flags.tests);
    const exReason = typeof flags["exception-reason"] === "string" ? flags["exception-reason"].trim() : "";
    const exOwner = typeof flags["exception-owner"] === "string" ? flags["exception-owner"].trim() : "";
    const exExpires = typeof flags["exception-expires"] === "string" ? flags["exception-expires"].trim() : "";
    const exNoExpiry = Boolean(flags["no-expiry"]);
    const exBy = typeof flags.by === "string" ? flags.by.trim() : "";
    if (exReason) {
      if (!exOwner) failExit('Inline behavioral exception requires --exception-owner "<name>".');
      assertHumanApprover(exBy, 'Pass --by "<human-approver>".');
      if (!exExpires && !exNoExpiry) {
        failExit('Inline behavioral exception requires --exception-expires "YYYY-MM-DD" or explicit --no-expiry.');
      }
      if (exExpires && !Number.isFinite(parseExpiryMs(exExpires))) {
        failExit(`Invalid --exception-expires date '${exExpires}'. Expected ISO format like YYYY-MM-DD.`);
      }
    }

    const secretCheckText = [reqId, notes, reviewer, exReason, exOwner, ...implRefs, ...testRefs].join("\n");
    const leaks = detectSecretLeaks(secretCheckText, "review add");
    if (leaks.length > 0) {
      failExit(`Refused to save behavioral review: potential secret (${leaks[0].rule}) detected.`);
    }

    const { entry, saved } = mutateReviewsLocked(paths, () => {
      const cur = loadReviews(paths) || { version: 1, updatedAt: nowIso(), items: [] };
      const existingIdx = cur.items.findIndex((it) => String(it.requirementId || "").toUpperCase() === reqId);
      const id = existingIdx >= 0 ? cur.items[existingIdx].id : nextReviewId(cur.items);
      const prevException = existingIdx >= 0 ? cur.items[existingIdx].exception : undefined;
      const exception = exReason
        ? {
            status: "approved",
            reason: exReason,
            owner: exOwner,
            approvedBy: exBy,
            approvedAt: nowIso(),
            reviewedAt: nowIso(),
            ...(exExpires ? { expiresAt: exExpires } : { noExpiry: true }),
          }
        : prevException;

      const nextEntry = {
        id,
        requirementId: reqId,
        critical: Boolean(flags.critical) || (existingIdx >= 0 && Boolean(cur.items[existingIdx].critical)),
        status,
        implementationRefs: implRefs,
        testRefs,
        notes,
        reviewer,
        reviewedAt: nowIso(),
        source,
        ...(exception ? { exception } : {}),
      };
      if (existingIdx >= 0) cur.items[existingIdx] = nextEntry;
      else cur.items.push(nextEntry);
      const persisted = saveReviews(paths, cur);
      return { entry: nextEntry, saved: persisted };
    });

    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, review: entry, reviews: saved }, null, 2));
      return;
    }
    printVisualCard("BEHAVIORAL REVIEW RECORDED", `${entry.id}: ${entry.requirementId}`, [
      `Status   : ${entry.status.toUpperCase()}${entry.critical ? " [CRITICAL]" : ""}`,
      `Source   : ${entry.source} (attestor: ${entry.reviewer})`,
      `Impl     : ${entry.implementationRefs.length ? entry.implementationRefs.join(", ") : "(none)"}`,
      `Tests    : ${entry.testRefs.length ? entry.testRefs.join(", ") : "(none)"}`,
      ...(entry.exception ? [`Exception: ${entry.exception.status.toUpperCase()} (${entry.exception.reason})`] : []),
    ]);
    return;
  }

  if (action === "exception") {
    const reqId = String(flags.req || flags.id || "").trim().toUpperCase();
    const reason = typeof flags.reason === "string" ? flags.reason.trim() : "";
    const owner = typeof flags.owner === "string" ? flags.owner.trim() : "";
    const expires = typeof flags.expires === "string" ? flags.expires.trim() : "";
    const noExpiry = Boolean(flags["no-expiry"]);
    const rawBy = typeof flags.by === "string" ? flags.by.trim() : "";
    if (!reqId || !reason || !owner || !rawBy || (!expires && !noExpiry)) {
      failExit(
        'Usage: studio.mjs review exception --req <REQ-ID> --reason "<why>" --owner "<name>" --by "<approver>" (--expires "YYYY-MM-DD" | --no-expiry) [--json]',
      );
    }
    const approvedBy = assertHumanApprover(rawBy, 'Pass --by "<human-approver>".');
    if (expires && !Number.isFinite(parseExpiryMs(expires))) {
      failExit(`Invalid --expires date '${expires}'. Expected ISO format like YYYY-MM-DD.`);
    }
    const leaks = detectSecretLeaks(`${reason}\n${owner}\n${approvedBy}`, "review exception");
    if (leaks.length > 0) {
      failExit(`Refused to save exception: potential secret (${leaks[0].rule}) detected.`);
    }

    const { entry, saved } = mutateReviewsLocked(paths, () => {
      const cur = loadReviews(paths) || { version: 1, updatedAt: nowIso(), items: [] };
      const existing = cur.items.find((it) => String(it.requirementId || "").toUpperCase() === reqId);
      if (!existing) {
        failExit(`No behavioral review found for '${reqId}'. Record a review first with: studio.mjs review add --req ${reqId} ...`);
      }
      const ts = nowIso();
      existing.exception = {
        status: "approved",
        reason,
        owner,
        approvedBy,
        approvedAt: ts,
        reviewedAt: ts,
        ...(expires ? { expiresAt: expires } : { noExpiry: true }),
      };
      const persisted = saveReviews(paths, cur);
      return { entry: existing, saved: persisted };
    });

    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, review: entry, reviews: saved }, null, 2));
      return;
    }
    printVisualCard("BEHAVIORAL EXCEPTION APPROVED", `${entry.id}: ${entry.requirementId}`, [
      `Owner   : ${entry.exception.owner} | Approved By: ${entry.exception.approvedBy}`,
      `Expires : ${entry.exception.noExpiry ? "no-expiry (explicit)" : entry.exception.expiresAt}`,
      `Reason  : ${entry.exception.reason}`,
    ]);
    return;
  }

  const loaded = loadReviews(paths);
  const summary = summarizeBehavioralReviews(loaded);
  if (flags.json) {
    console.log(JSON.stringify({ exists: Boolean(loaded), summary, reviews: loaded || { version: 1, items: [] } }, null, 2));
    return;
  }
  if (!loaded) {
    printVisualCard("BEHAVIORAL REVIEWS NOT INITIALIZED", `${paths.dirName}/reviews.json`, [
      "Status : Not reviewed yet (attestation file does not exist)",
      'Add    : node studio.mjs review add --req FR-1 --status satisfied --notes "..." --reviewer "<name>"',
    ]);
    return;
  }
  printVisualCard("BEHAVIORAL CONVERGENCE REVIEWS", `${summary.total} review(s) in ${paths.dirName}/reviews.json`, [
    `Counts       : satisfied=${summary.countsByStatus.satisfied}, partial=${summary.countsByStatus.partial}, missing=${summary.countsByStatus.missing}, contradicts=${summary.countsByStatus.contradicts}, unverifiable=${summary.countsByStatus.unverifiable}`,
    `Critical Open: ${summary.criticalOpen.length} | Active Exceptions: ${summary.activeExceptions.length}`,
    `Disclaimer   : ${summary.attestationDisclaimer}`,
  ]);
}
