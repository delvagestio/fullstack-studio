import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { normalizeFilePath } from "./agents.mjs";
import {
  failExit,
  nowIso,
  printVisualCard,
  readOptionalJson,
  withFileLock,
  writeFileAtomic,
} from "./common.mjs";

const BROWNFIELD_PROTECTED_CANDIDATES = [
  "docs/design",
  "design-system",
  "brand",
  ".stitch/designs",
  "prisma",
  "drizzle",
  "migrations",
  "infra",
];

function parseCsvList(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split(/[|,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeScopeEntry(p) {
  return normalizeFilePath(p).replace(/\/+$/, "");
}

function pathMatchesRule(targetFile, ruleEntry) {
  const f = normalizeScopeEntry(targetFile);
  const r = normalizeScopeEntry(ruleEntry);
  if (!f || !r) return false;
  if (f === r) return true;
  return f.startsWith(`${r}/`);
}

function appendUnique(arr, items, normalize = false) {
  const target = Array.isArray(arr) ? arr : [];
  const seen = new Set(target.map((x) => (normalize ? normalizeScopeEntry(x) : String(x))));
  let added = 0;
  for (const raw of items) {
    const val = normalize ? normalizeScopeEntry(raw) : String(raw || "").trim();
    if (!val || seen.has(val)) continue;
    seen.add(val);
    target.push(val);
    added++;
  }
  return added;
}

/**
 * Returns the initial Scope Contract structure for a project.
 */
export function defaultScopeData(projectName = "App") {
  return {
    version: 2,
    updatedAt: nowIso(),
    project: projectName,
    inScope: [],
    outOfScope: [],
    nonGoals: [],
    allowedPaths: [],
    readOnlyPaths: [],
    forbiddenActions: [
      "Direct production DB destructive commands",
      "Committing .env or raw secrets to Git",
      "Modifying live auth/account schemas without explicit user approval",
    ],
    approvedDependencies: [],
    dataBoundaries: [],
    changeRequests: [],
  };
}

/**
 * Loads .studio/scope.json safely, returning null if it does not exist yet.
 */
export function loadScope(paths) {
  if (!paths?.scopeJson || !existsSync(paths.scopeJson)) return null;
  const loaded = readOptionalJson(paths.scopeJson, null);
  if (!loaded || typeof loaded !== "object") return null;
  return {
    ...defaultScopeData(loaded.project || basename(paths.root)),
    ...loaded,
    version: typeof loaded.version === "number" ? loaded.version : 1,
    inScope: Array.isArray(loaded.inScope) ? loaded.inScope : [],
    outOfScope: Array.isArray(loaded.outOfScope) ? loaded.outOfScope : [],
    nonGoals: Array.isArray(loaded.nonGoals) ? loaded.nonGoals : [],
    allowedPaths: Array.isArray(loaded.allowedPaths) ? loaded.allowedPaths : [],
    readOnlyPaths: Array.isArray(loaded.readOnlyPaths) ? loaded.readOnlyPaths : [],
    forbiddenActions: Array.isArray(loaded.forbiddenActions) ? loaded.forbiddenActions : [],
    approvedDependencies: Array.isArray(loaded.approvedDependencies) ? loaded.approvedDependencies : [],
    dataBoundaries: Array.isArray(loaded.dataBoundaries) ? loaded.dataBoundaries : [],
    changeRequests: Array.isArray(loaded.changeRequests) ? loaded.changeRequests : [],
  };
}

/**
 * Renders .studio/SCOPE.md from scope.json so humans and board.html can inspect boundaries cleanly.
 */
export function renderScopeMarkdown(paths, scopeData) {
  const s = scopeData || defaultScopeData(basename(paths.root));
  const lines = [];
  lines.push(`# Scope Contract & Change Requests — ${s.project || basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/scope.json\` | Updated: ${s.updatedAt || nowIso()}`);
  lines.push("");
  lines.push("## 1. Scope Boundaries");
  lines.push("");
  lines.push("| Boundary | Defined Items |");
  lines.push("| --- | --- |");
  lines.push(`| In Scope (v1) | ${s.inScope.length ? s.inScope.join("; ") : "_Not defined yet_"} |`);
  lines.push(`| Out of Scope (v1) | ${s.outOfScope.length ? s.outOfScope.join("; ") : "_None recorded_"} |`);
  lines.push(`| Non-Goals | ${s.nonGoals.length ? s.nonGoals.join("; ") : "_None recorded_"} |`);
  lines.push(`| Allowed Edit Paths | ${s.allowedPaths.length ? s.allowedPaths.map((p) => `\`${p}\``).join(", ") : "_Any non-protected path_"} |`);
  lines.push(`| Read-Only Paths | ${s.readOnlyPaths.length ? s.readOnlyPaths.map((p) => `\`${p}\``).join(", ") : "_None_"} |`);
  const activeCrUnlocks = [...new Set(
    (s.changeRequests || [])
      .filter((cr) => cr.status === "approved")
      .flatMap((cr) => (Array.isArray(cr.paths) ? cr.paths : []))
      .map(normalizeScopeEntry)
      .filter(Boolean),
  )];
  lines.push(`| Active CR Unlocks | ${activeCrUnlocks.length ? activeCrUnlocks.map((p) => `\`${p}\``).join(", ") : "_None_"} |`);
  lines.push(`| Forbidden Actions | ${s.forbiddenActions.length ? s.forbiddenActions.join("; ") : "_None_"} |`);
  lines.push(`| Approved Dependencies | ${s.approvedDependencies.length ? s.approvedDependencies.map((d) => `\`${d}\``).join(", ") : "_None recorded_"} |`);
  lines.push(`| Data Boundaries | ${s.dataBoundaries.length ? s.dataBoundaries.join("; ") : "_Zero PII in logs/memory_"} |`);
  lines.push("");
  lines.push("## 2. Change Requests (CR-xx)");
  lines.push("");
  if (s.changeRequests.length === 0) {
    lines.push("_No Change Requests recorded yet. Any out-of-scope or read-only path modification requires `node studio.mjs cr add ... --approve`._");
  } else {
    lines.push("| ID | Title | Status | Paths | Reason | Approved By |");
    lines.push("| --- | --- | --- | --- | --- | --- |");
    for (const cr of s.changeRequests) {
      const pList = (cr.paths || []).length ? cr.paths.map((p) => `\`${p}\``).join(", ") : "-";
      lines.push(`| \`${cr.id}\` | ${cr.title} | **${String(cr.status || "pending").toUpperCase()}** | ${pList} | ${cr.reason || "-"} | ${cr.approvedBy || "-"} |`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * Persists scope.json atomically and renders SCOPE.md.
 */
export function saveScope(paths, scopeData) {
  const next = {
    ...defaultScopeData(scopeData?.project || basename(paths.root)),
    ...scopeData,
    updatedAt: nowIso(),
  };
  writeFileAtomic(paths.scopeJson, JSON.stringify(next, null, 2) + "\n");
  writeFileAtomic(paths.scopeMd, renderScopeMarkdown(paths, next));
  return next;
}

/**
 * Scans the repository root for existing design, schema, or infra assets to protect on brownfield projects.
 */
export function detectBrownfieldReadOnlyPaths(paths) {
  const found = [];
  for (const rel of BROWNFIELD_PROTECTED_CANDIDATES) {
    if (existsSync(join(paths.root, rel))) {
      found.push(rel);
    }
  }
  return found;
}

/**
 * Enforces Scope Contract path rules against a task's declared target files.
 */
export function checkScopeAccess(scopeData, targetFiles = []) {
  if (!scopeData || !Array.isArray(targetFiles) || targetFiles.length === 0) {
    return { allowed: true, violations: [] };
  }
  const approvedCrPaths = (scopeData.changeRequests || [])
    .filter((cr) => cr.status === "approved")
    .flatMap((cr) => (Array.isArray(cr.paths) ? cr.paths : []));

  const violations = [];
  for (const rawFile of targetFiles) {
    const file = normalizeScopeEntry(rawFile);
    if (!file) continue;
    const unlockedByCr = approvedCrPaths.some((rule) => pathMatchesRule(file, rule));
    if (unlockedByCr) continue;

    const roMatch = (scopeData.readOnlyPaths || []).find((rule) => pathMatchesRule(file, rule));
    if (roMatch) {
      violations.push({ file, rule: "read-only", matched: roMatch });
      continue;
    }

    if (Array.isArray(scopeData.allowedPaths) && scopeData.allowedPaths.length > 0) {
      const inAllowed = scopeData.allowedPaths.some((rule) => pathMatchesRule(file, rule));
      if (!inAllowed) {
        violations.push({ file, rule: "outside-allowed", matched: null });
      }
    }
  }

  return {
    allowed: violations.length === 0,
    violations,
  };
}

function mutateScopeLocked(paths, fn) {
  return withFileLock(join(paths.dir, ".scope.lock"), fn);
}

/**
 * CLI handler for `studio.mjs scope [--init [--protect-existing] [--force]] [--show] [--add-* ...] [--remove-readonly|--remove-allowed ...] [--json]`.
 */
export function cmdScope(paths, subcmd, flags, helpers = {}) {
  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const projectName = tasksData?.project || basename(paths.root);
  const hasMutationFlag = [
    "init", "protect-existing", "add-in-scope", "add-out-of-scope", "add-non-goal",
    "add-allowed", "remove-allowed", "add-readonly", "remove-readonly", "add-forbidden", "add-dep", "add-data-boundary",
  ].some((k) => Boolean(flags[k]));

  const runMutation = () => {
    let scopeData = loadScope(paths);
    if (!scopeData || (flags.init && flags.force)) {
      if (!hasMutationFlag && subcmd !== "init") {
        return { exists: false, mutated: false, scopeData: null };
      }
      scopeData = defaultScopeData(projectName);
    }

    let mutated = Boolean(flags.init || subcmd === "init" || !existsSync(paths.scopeJson));

    if (flags["protect-existing"]) {
      const detected = detectBrownfieldReadOnlyPaths(paths);
      if (appendUnique(scopeData.readOnlyPaths, detected, true) > 0) mutated = true;
    }
    if (typeof flags["add-in-scope"] === "string") {
      if (appendUnique(scopeData.inScope, parseCsvList(flags["add-in-scope"])) > 0) mutated = true;
    }
    if (typeof flags["add-out-of-scope"] === "string") {
      if (appendUnique(scopeData.outOfScope, parseCsvList(flags["add-out-of-scope"])) > 0) mutated = true;
    }
    if (typeof flags["add-non-goal"] === "string") {
      if (appendUnique(scopeData.nonGoals, parseCsvList(flags["add-non-goal"])) > 0) mutated = true;
    }
    if (typeof flags["add-allowed"] === "string") {
      if (appendUnique(scopeData.allowedPaths, parseCsvList(flags["add-allowed"]), true) > 0) mutated = true;
    }
    if (typeof flags["remove-allowed"] === "string") {
      const toRemove = new Set(parseCsvList(flags["remove-allowed"]).map(normalizeScopeEntry));
      const before = scopeData.allowedPaths.length;
      scopeData.allowedPaths = scopeData.allowedPaths.filter((p) => !toRemove.has(normalizeScopeEntry(p)));
      if (scopeData.allowedPaths.length !== before) mutated = true;
    }
    if (typeof flags["add-readonly"] === "string") {
      if (appendUnique(scopeData.readOnlyPaths, parseCsvList(flags["add-readonly"]), true) > 0) mutated = true;
    }
    if (typeof flags["remove-readonly"] === "string") {
      const toRemove = new Set(parseCsvList(flags["remove-readonly"]).map(normalizeScopeEntry));
      const before = scopeData.readOnlyPaths.length;
      scopeData.readOnlyPaths = scopeData.readOnlyPaths.filter((p) => !toRemove.has(normalizeScopeEntry(p)));
      if (scopeData.readOnlyPaths.length !== before) mutated = true;
    }
    if (typeof flags["add-forbidden"] === "string") {
      if (appendUnique(scopeData.forbiddenActions, parseCsvList(flags["add-forbidden"])) > 0) mutated = true;
    }
    if (typeof flags["add-dep"] === "string") {
      if (appendUnique(scopeData.approvedDependencies, parseCsvList(flags["add-dep"])) > 0) mutated = true;
    }
    if (typeof flags["add-data-boundary"] === "string") {
      if (appendUnique(scopeData.dataBoundaries, parseCsvList(flags["add-data-boundary"])) > 0) mutated = true;
    }

    if (mutated) {
      scopeData = saveScope(paths, scopeData);
    }
    return { exists: true, mutated, scopeData };
  };

  const result = (hasMutationFlag || subcmd === "init")
    ? mutateScopeLocked(paths, runMutation)
    : runMutation();

  if (!result.exists) {
    if (flags.json) {
      console.log(JSON.stringify({ exists: false, scope: null }, null, 2));
      return;
    }
    printVisualCard("SCOPE CONTRACT NOT INITIALIZED", `${paths.dirName}/scope.json`, [
      "Run: node studio.mjs scope --init [--protect-existing]",
    ]);
    return;
  }

  if (result.mutated && typeof helpers.onChanged === "function") helpers.onChanged();
  const scopeData = result.scopeData;

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, exists: true, scope: scopeData }, null, 2));
    return;
  }
  printVisualCard(result.mutated ? "SCOPE CONTRACT UPDATED" : "SCOPE CONTRACT", `${paths.dirName}/scope.json`, [
    `In Scope     : ${scopeData.inScope.length} item(s)`,
    `Read-Only    : ${scopeData.readOnlyPaths.length ? scopeData.readOnlyPaths.join(", ") : "(none)"}`,
    `Allowed      : ${scopeData.allowedPaths.length ? scopeData.allowedPaths.join(", ") : "(any non-protected)"}`,
    `Forbidden    : ${scopeData.forbiddenActions.length} rule(s)`,
    `Change Reqs  : ${scopeData.changeRequests.length} (${scopeData.changeRequests.filter((c) => c.status === "approved").length} approved)`,
    `Markdown     : ${paths.dirName}/SCOPE.md`,
  ]);
}

function nextCrId(changeRequests = []) {
  let maxNum = 0;
  for (const cr of changeRequests) {
    const m = /^CR-(\d+)$/i.exec(String(cr?.id || ""));
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `CR-${String(maxNum + 1).padStart(2, "0")}`;
}

function recoverLegacyScopeOnReject(paths, scopeData, cr, wasApproved) {
  const restoredRules = [];
  const legacyDiagnostics = [];
  const isLegacyApproval = wasApproved && !cr.preservedBaseRules && (scopeData.version || 1) < 2;
  if (!isLegacyApproval) {
    return { restoredRules, legacyDiagnostics };
  }

  const crPaths = (Array.isArray(cr.paths) ? cr.paths : []).map(normalizeScopeEntry).filter(Boolean);
  if (crPaths.length === 0) {
    return { restoredRules, legacyDiagnostics };
  }

  const otherApprovedPaths = (scopeData.changeRequests || [])
    .filter((other) => other !== cr && other.status === "approved")
    .flatMap((other) => (Array.isArray(other.paths) ? other.paths : []))
    .map(normalizeScopeEntry)
    .filter(Boolean);
  const brownfieldOnDisk = new Set(detectBrownfieldReadOnlyPaths(paths).map(normalizeScopeEntry));

  for (const p of crPaths) {
    const matchedBrownfield = [...brownfieldOnDisk].find((b) => pathMatchesRule(p, b));
    const alreadyInReadOnly = (scopeData.readOnlyPaths || []).some((r) => pathMatchesRule(p, r));

    if (matchedBrownfield && !alreadyInReadOnly) {
      const restoreTarget = normalizeScopeEntry(p) === matchedBrownfield ? matchedBrownfield : p;
      appendUnique(scopeData.readOnlyPaths, [restoreTarget], true);
      if (Array.isArray(scopeData.allowedPaths) && scopeData.allowedPaths.length > 0) {
        scopeData.allowedPaths = scopeData.allowedPaths.filter((a) => normalizeScopeEntry(a) !== restoreTarget);
      }
      restoredRules.push({
        path: restoreTarget,
        action: "restored-readonly",
        reason: `Matched existing brownfield protected directory '${matchedBrownfield}' on disk.`,
      });
      continue;
    }

    const stillCoveredByOtherCr = otherApprovedPaths.some((r) => pathMatchesRule(p, r));
    if (!stillCoveredByOtherCr && checkScopeAccess(scopeData, [p]).allowed) {
      const remediation = [
        `node studio.mjs scope --add-readonly "${p}"`,
        ...(Array.isArray(scopeData.allowedPaths) && scopeData.allowedPaths.some((a) => normalizeScopeEntry(a) === p)
          ? [`node studio.mjs scope --remove-allowed "${p}"`]
          : []),
      ];
      legacyDiagnostics.push({
        path: p,
        reason: `Legacy approval in scope.json v1 may have removed the original protection rule for '${p}', so the exact base rule cannot be inferred safely.`,
        remediation,
      });
    }
  }

  return { restoredRules, legacyDiagnostics };
}

/**
 * CLI handler for `studio.mjs cr [add|approve|reject|list] ...`.
 */
export function cmdCr(paths, subcmd, flags, helpers = {}) {
  const action = (subcmd || (flags.list ? "list" : "list")).toLowerCase();
  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const defaultProject = tasksData?.project || basename(paths.root);

  if (action === "add") {
    const title = typeof flags.title === "string" ? flags.title.trim() : "";
    const reason = typeof flags.reason === "string" ? flags.reason.trim() : "";
    if (!title || !reason) {
      failExit('Usage: studio.mjs cr add --title "<Title>" --reason "<Reason>" [--paths "a,b"] [--approve [--by "<name>"]] [--json]');
    }
    const crPaths = parseCsvList(flags.paths).map(normalizeScopeEntry).filter(Boolean);
    const approved = Boolean(flags.approve);
    const approvedBy = typeof flags.by === "string" && flags.by.trim() ? flags.by.trim() : "user";

    const { entry, scopeData } = mutateScopeLocked(paths, () => {
      const cur = loadScope(paths) || defaultScopeData(defaultProject);
      const id = nextCrId(cur.changeRequests);
      const nextEntry = {
        id,
        title,
        reason,
        paths: crPaths,
        status: approved ? "approved" : "pending",
        preservedBaseRules: true,
        createdAt: nowIso(),
        ...(approved ? { approvedAt: nowIso(), approvedBy } : {}),
      };
      cur.changeRequests.push(nextEntry);
      const saved = saveScope(paths, cur);
      return { entry: nextEntry, scopeData: saved };
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, changeRequest: entry, scope: scopeData }, null, 2));
      return;
    }
    printVisualCard(approved ? "CHANGE REQUEST APPROVED" : "CHANGE REQUEST LOGGED", `${entry.id}: ${entry.title}`, [
      `Status : ${entry.status.toUpperCase()}`,
      `Paths  : ${crPaths.length ? crPaths.join(", ") : "(none)"}`,
      `Reason : ${entry.reason}`,
    ]);
    return;
  }

  if (action === "approve") {
    const id = typeof flags.id === "string" ? flags.id.trim().toUpperCase() : "";
    if (!id) failExit('Usage: studio.mjs cr approve --id <CR-01> [--by "<name>"] [--json]');
    const approvedBy = typeof flags.by === "string" && flags.by.trim() ? flags.by.trim() : "user";

    const { cr, scopeData } = mutateScopeLocked(paths, () => {
      const cur = loadScope(paths) || defaultScopeData(defaultProject);
      const target = cur.changeRequests.find((c) => String(c.id).toUpperCase() === id);
      if (!target) failExit(`Change Request '${id}' was not found in ${paths.dirName}/scope.json.`);
      target.status = "approved";
      target.preservedBaseRules = true;
      target.approvedAt = nowIso();
      target.approvedBy = approvedBy;
      const saved = saveScope(paths, cur);
      return { cr: target, scopeData: saved };
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, changeRequest: cr, scope: scopeData }, null, 2));
      return;
    }
    printVisualCard("CHANGE REQUEST APPROVED", `${cr.id}: ${cr.title}`, [
      `Approved By : ${cr.approvedBy}`,
      `Unlocked    : ${(cr.paths || []).length ? cr.paths.join(", ") : "(none)"}`,
    ]);
    return;
  }

  if (action === "reject") {
    const id = typeof flags.id === "string" ? flags.id.trim().toUpperCase() : "";
    if (!id) failExit('Usage: studio.mjs cr reject --id <CR-01> [--reason "<why>"] [--json]');
    const rejectReason = typeof flags.reason === "string" && flags.reason.trim() ? flags.reason.trim() : "";

    const { cr, scopeData, restoredRules, legacyDiagnostics } = mutateScopeLocked(paths, () => {
      const cur = loadScope(paths) || defaultScopeData(defaultProject);
      const target = cur.changeRequests.find((c) => String(c.id).toUpperCase() === id);
      if (!target) failExit(`Change Request '${id}' was not found in ${paths.dirName}/scope.json.`);
      const wasApproved = target.status === "approved" || Boolean(target.approvedAt);
      const recovery = recoverLegacyScopeOnReject(paths, cur, target, wasApproved);
      target.status = "rejected";
      target.rejectedAt = nowIso();
      if (rejectReason) {
        target.rejectedReason = rejectReason;
      }
      const saved = saveScope(paths, cur);
      return { cr: target, scopeData: saved, ...recovery };
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, changeRequest: cr, restoredRules, legacyDiagnostics, scope: scopeData }, null, 2));
      return;
    }
    printVisualCard("CHANGE REQUEST REJECTED", `${cr.id}: ${cr.title}`, [
      `Reason   : ${cr.rejectedReason || "Rejected by user"}`,
      ...restoredRules.map((r) => `Restored : ${r.path} -> readOnlyPaths (${r.reason})`),
      ...legacyDiagnostics.flatMap((d) => [
        `Warning  : ${d.reason}`,
        `Fix      : ${d.remediation.join(" && ")}`,
      ]),
    ]);
    return;
  }

  const scopeData = loadScope(paths) || defaultScopeData(defaultProject);
  if (flags.json) {
    console.log(JSON.stringify({ total: scopeData.changeRequests.length, changeRequests: scopeData.changeRequests }, null, 2));
    return;
  }
  printVisualCard("CHANGE REQUESTS", `${scopeData.changeRequests.length} recorded in ${paths.dirName}/scope.json`, [
    ...(scopeData.changeRequests.length === 0
      ? ["No Change Requests recorded yet."]
      : scopeData.changeRequests.map((c) => `[${c.status.toUpperCase()}] ${c.id} — ${c.title} (${(c.paths || []).join(", ") || "no paths"})`)),
  ]);
}
