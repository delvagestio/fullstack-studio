import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { normalizeFilePath } from "./agents.mjs";
import { nowIso } from "./common.mjs";
import { checkScopeAccess } from "./scope.mjs";

function isStudioInternalPath(relPath) {
  const norm = normalizeFilePath(relPath);
  return norm === ".studio" || norm.startsWith(".studio/") || norm === ".kanban" || norm.startsWith(".kanban/");
}

function statFingerprint(rootDir, relPath) {
  try {
    const st = statSync(join(rootDir, relPath));
    return { exists: true, size: st.size, mtimeMs: Math.round(st.mtimeMs) };
  } catch {
    return { exists: false, size: -1, mtimeMs: -1 };
  }
}

/**
 * Parses `git status --porcelain=v1 -z -uall` output safely without reading any file contents.
 */
export function parseGitPorcelainZ(raw, rootDir) {
  const str = String(raw || "");
  if (!str) return [];
  const tokens = str.split("\0");
  const entries = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok || tok.length < 4) continue;
    const status = tok.slice(0, 2);
    const filePath = normalizeFilePath(tok.slice(3));
    let oldPath = null;
    if ((status[0] === "R" || status[0] === "C" || status[1] === "R" || status[1] === "C") && i + 1 < tokens.length) {
      oldPath = normalizeFilePath(tokens[i + 1]);
      i++;
    }
    if (!filePath || isStudioInternalPath(filePath)) continue;
    const fp = statFingerprint(rootDir, filePath);
    entries.push({
      path: filePath,
      ...(oldPath && !isStudioInternalPath(oldPath) ? { oldPath } : {}),
      status,
      exists: fp.exists,
      size: fp.size,
      mtimeMs: fp.mtimeMs,
    });
  }
  return entries;
}

function runGit(rootDir, args) {
  return execFileSync("git", args, {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 5000,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
}

/**
 * Reads current Git commit and dirty state without inspecting file contents.
 */
export function getGitState(paths) {
  if (!paths?.root || !existsSync(join(paths.root, ".git"))) {
    return { gitAvailable: false, headSha: null, dirty: null, reason: "No .git directory found." };
  }
  try {
    runGit(paths.root, ["rev-parse", "--is-inside-work-tree"]);
    let headSha = null;
    try {
      headSha = runGit(paths.root, ["rev-parse", "--short", "HEAD"]).trim() || null;
    } catch {
      headSha = null; // unborn repository
    }
    const porcelain = runGit(paths.root, ["status", "--porcelain=v1", "-z", "-uall"]);
    const entries = parseGitPorcelainZ(porcelain, paths.root);
    return {
      gitAvailable: true,
      headSha,
      dirty: entries.length > 0,
      entries,
    };
  } catch {
    return { gitAvailable: false, headSha: null, dirty: null, reason: "Git CLI unavailable or repository unreadable." };
  }
}

/**
 * Captures a non-secret file baseline when a task starts or retries.
 */
export function captureScopeBaseline(paths) {
  const state = getGitState(paths);
  if (!state.gitAvailable) {
    return {
      capturedAt: nowIso(),
      gitAvailable: false,
      reason: state.reason || "No Git repository detected.",
    };
  }
  return {
    capturedAt: nowIso(),
    gitAvailable: true,
    headSha: state.headSha,
    dirtyEntries: state.entries,
  };
}

function entryMatchesBaseline(cur, base) {
  if (!base) return false;
  return cur.status === base.status && cur.exists === base.exists && cur.size === base.size && Math.abs(cur.mtimeMs - base.mtimeMs) <= 2;
}

function pathMatchesDeclared(relPath, declaredSet) {
  const norm = normalizeFilePath(relPath);
  if (declaredSet.has(norm)) return true;
  for (const decl of declaredSet) {
    if (decl.endsWith("/") && norm.startsWith(decl)) return true;
    if (norm.startsWith(`${decl}/`)) return true;
  }
  return false;
}

function tasksOverlappedInTime(task, other) {
  if (!other || other.ref === task.ref) return false;
  if (other.status === "doing") return true;
  const tStart = Date.parse(task.startedAt || task.scopeBaseline?.capturedAt || "");
  if (!Number.isFinite(tStart)) return false;
  const oDone = Date.parse(other.completedAt || "");
  const oStart = Date.parse(other.startedAt || "");
  if (Number.isFinite(oDone) && oDone >= tStart && Number.isFinite(oStart)) {
    return true;
  }
  return false;
}

/**
 * Evaluates actual working-tree changes since task baseline against declared task.files[] and Scope Contract.
 * Note: This is change detection and guard, not a filesystem sandbox or cryptographic attribution proof.
 */
export function evaluateTaskScopeDiff(paths, task, allTasks = [], scopeData = null) {
  const baseline = task?.scopeBaseline;
  if (!baseline) {
    return {
      status: "unverifiable",
      reason: "Task has no start baseline (legacy pre-v2.0.3 task or started before baseline capture).",
      declaredChanged: [],
      undeclaredChanged: [],
      scopeViolations: [],
      ambiguousFiles: [],
      concurrentPeerFiles: [],
      limitations: ["Scope diff requires a task baseline captured at start/retry."],
    };
  }
  if (!baseline.gitAvailable) {
    return {
      status: "unverifiable",
      reason: baseline.reason || "No Git repository detected; file change attribution is unverifiable.",
      declaredChanged: [],
      undeclaredChanged: [],
      scopeViolations: [],
      ambiguousFiles: [],
      concurrentPeerFiles: [],
      limitations: ["Project has no Git working tree; initialize Git or verify changed files manually."],
    };
  }

  const current = getGitState(paths);
  if (!current.gitAvailable) {
    return {
      status: "unverifiable",
      reason: current.reason || "Git became unavailable during task execution.",
      declaredChanged: [],
      undeclaredChanged: [],
      scopeViolations: [],
      ambiguousFiles: [],
      concurrentPeerFiles: [],
      limitations: ["Git CLI failed while inspecting working tree."],
    };
  }

  const committedFilesSet = new Set();
  if (baseline.headSha && current.headSha && baseline.headSha !== current.headSha) {
    try {
      const committed = runGit(paths.root, ["diff", "--name-only", `${baseline.headSha}..${current.headSha}`]);
      for (const line of String(committed || "").split(/\r?\n/)) {
        const rel = normalizeFilePath(line.trim());
        if (!rel || isStudioInternalPath(rel)) continue;
        committedFilesSet.add(rel);
      }
    } catch {
      // Non-fatal if history was rebased or squashed
    }
  }

  const baseMap = new Map((baseline.dirtyEntries || []).map((e) => [e.path, e]));
  const currentMap = new Map(current.entries.map((e) => [e.path, e]));
  const currentOldSet = new Set(current.entries.map((e) => e.oldPath).filter(Boolean));
  const changedRecords = new Map();
  const baselineChangesUncertain = [];

  for (const cur of current.entries) {
    const prev = baseMap.get(cur.path) || (cur.oldPath ? baseMap.get(cur.oldPath) : null);
    if (prev && entryMatchesBaseline(cur, prev)) {
      continue; // Pre-existing user dirty file untouched since baseline
    }
    if (prev && !cur.oldPath && cur.exists === prev.exists && cur.size === prev.size && Math.abs(cur.mtimeMs - prev.mtimeMs) <= 2 && cur.status !== prev.status) {
      baselineChangesUncertain.push({
        path: cur.path,
        kind: "staging-changed",
        baselineStatus: prev.status,
        currentStatus: cur.status,
        reason: `Pre-existing dirty file '${cur.path}' changed Git index/staging status (${prev.status} -> ${cur.status}); exact attribution cannot be guaranteed.`,
      });
      continue;
    }
    changedRecords.set(cur.path, {
      path: cur.path,
      ...(cur.oldPath ? { oldPath: cur.oldPath } : {}),
      changeType: cur.status.includes("R") ? "renamed" : (cur.status.includes("D") ? "deleted" : (cur.status.includes("?") || cur.status.includes("A") ? "added" : "modified")),
    });
  }

  for (const rel of committedFilesSet) {
    if (!changedRecords.has(rel)) {
      changedRecords.set(rel, { path: rel, changeType: "committed" });
    }
  }

  // Bidirectional check: detect pre-existing dirty files that disappeared from current status
  const baselineDisappeared = [];
  for (const base of baseline.dirtyEntries || []) {
    if (currentMap.has(base.path) || currentOldSet.has(base.path) || committedFilesSet.has(base.path)) {
      continue;
    }
    const fp = statFingerprint(paths.root, base.path);
    let isIgnored = false;
    try {
      runGit(paths.root, ["check-ignore", "-q", base.path]);
      isIgnored = true;
    } catch {
      isIgnored = false;
    }
    const kind = isIgnored ? "became-ignored" : (!fp.exists ? "deleted-or-cleaned" : "returned-to-head");
    const reason = isIgnored
      ? `Pre-existing dirty file '${base.path}' is now ignored by Git.`
      : (!fp.exists
          ? `Pre-existing dirty/untracked file '${base.path}' disappeared from disk and status.`
          : `Pre-existing dirty file '${base.path}' returned to clean HEAD state since baseline.`);
    const rec = {
      path: base.path,
      kind,
      baselineStatus: base.status,
      existsNow: fp.exists,
      ignored: isIgnored,
      reason,
    };
    baselineDisappeared.push(rec);
    baselineChangesUncertain.push(rec);
  }

  const declaredSet = new Set((task.files || []).map(normalizeFilePath).filter(Boolean));
  const concurrentPeers = (allTasks || []).filter((other) => tasksOverlappedInTime(task, other));
  const peerDeclaredSet = new Set(
    concurrentPeers.flatMap((o) => (o.files || []).map(normalizeFilePath).filter(Boolean)),
  );
  const hasConcurrentPeers = concurrentPeers.length > 0;

  const declaredChanged = [];
  const undeclaredChanged = [];
  const ambiguousFiles = [];
  const concurrentPeerFiles = [];
  const filesToCheckScope = [];

  for (const rec of changedRecords.values()) {
    const inDeclared = pathMatchesDeclared(rec.path, declaredSet)
      || (rec.oldPath ? pathMatchesDeclared(rec.oldPath, declaredSet) : false);
    const inPeerDeclared = pathMatchesDeclared(rec.path, peerDeclaredSet);

    if (inDeclared) {
      declaredChanged.push(rec.path);
      filesToCheckScope.push(rec.path);
      if (rec.oldPath) filesToCheckScope.push(rec.oldPath);
    } else if (inPeerDeclared) {
      concurrentPeerFiles.push(rec.path);
    } else if (hasConcurrentPeers) {
      ambiguousFiles.push(rec.path);
      filesToCheckScope.push(rec.path);
    } else {
      undeclaredChanged.push(rec.path);
      filesToCheckScope.push(rec.path);
      if (rec.oldPath) filesToCheckScope.push(rec.oldPath);
    }
  }

  for (const u of baselineChangesUncertain) {
    if (!ambiguousFiles.includes(u.path)) {
      ambiguousFiles.push(u.path);
    }
  }

  const scopeAccess = checkScopeAccess(scopeData, [...new Set(filesToCheckScope)]);
  const scopeViolations = scopeAccess.violations || [];

  let status = "clean";
  if (scopeViolations.length > 0) status = "violation";
  else if (ambiguousFiles.length > 0) status = "unverifiable/ambiguous";
  else if (undeclaredChanged.length > 0) status = "undeclared";

  return {
    status,
    checkedAt: nowIso(),
    baselineHead: baseline.headSha,
    currentHead: current.headSha,
    declaredChanged,
    undeclaredChanged,
    ambiguousFiles,
    concurrentPeerFiles,
    baselineDisappeared,
    baselineChangesUncertain,
    scopeViolations,
    limitations: [
      "Change detection compares Git working-tree state against task start baseline; it is a guard/detection check, not a filesystem sandbox or perfect TOCTOU attribution.",
      ...(hasConcurrentPeers ? [`${concurrentPeers.length} concurrent peer task(s) overlapped during execution; unowned changes are marked ambiguous.`] : []),
      ...(baselineChangesUncertain.length > 0 ? [`${baselineChangesUncertain.length} baseline dirty entry(s) vanished or changed staging state; cannot claim clean without ambiguity.`] : []),
    ],
  };
}
