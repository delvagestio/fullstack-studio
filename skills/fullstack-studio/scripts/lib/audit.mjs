import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { detectSecretLeaks, failExit, formatJsonOutput, printVisualCard, withTasksLock } from "./common.mjs";
import { findDesignMdPath } from "./design.mjs";
import { resolvePrdPath } from "./prd.mjs";
import { isExceptionActive, loadReviews, summarizeBehavioralReviews } from "./reviews.mjs";
import { checkScopeAccess, loadScope } from "./scope.mjs";
import { evaluateTraceability, extractRequirementsCatalog } from "./traceability.mjs";

const NEEDS_CLARIFICATION_RE = /\[NEEDS\s+CLARIFICATION(?:\s*:\s*([^\]]*))?\]/gi;
const FILL_PLACEHOLDER_RE = /\[Fill\s*:\s*([^\]]*)\]/gi;
const ASSUMPTION_MARKER_RE = /\[ASSUMPTION(?:\s*:\s*([^\]]*))?\]/gi;
const WAIVED_MARKER_RE = /\[WAIVED(?:\s*:\s*([^\]]*))?\]/gi;
const MD_LINK_RE = /(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

function collectMarkdownFiles(paths) {
  const candidates = [];
  const prdPath = resolvePrdPath(paths);
  if (prdPath && existsSync(prdPath)) candidates.push(prdPath);

  const designPath = findDesignMdPath(paths);
  if (designPath && existsSync(designPath)) candidates.push(designPath);

  for (const rel of [
    join("docs", "feature-map.md"),
    join("docs", "prompt-guide.md"),
    "GEMINI.md",
    "AGENTS.md",
  ]) {
    const full = join(paths.root, rel);
    if (existsSync(full)) candidates.push(full);
  }

  if (paths.specsDir && existsSync(paths.specsDir)) {
    for (const f of readdirSync(paths.specsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (f.isFile() && f.name.toLowerCase().endsWith(".md")) {
        candidates.push(join(paths.specsDir, f.name));
      }
    }
  }

  const seen = new Set();
  const files = [];
  for (const full of candidates) {
    const resolved = resolve(full);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    const rel = relative(paths.root, resolved).replace(/\\/g, "/");
    files.push({ fullPath: resolved, relPath: rel });
  }
  return files;
}

function resolveRelativeMdLink(rootDir, sourceFilePath, rawTarget) {
  const clean = String(rawTarget || "").split("#")[0].split("?")[0].trim();
  if (!clean) return { skip: true };
  if (/^(?:https?:|mailto:|tel:|data:|#|javascript:)/i.test(clean)) return { skip: true };
  if (/[<>]/.test(clean) || /\$\w+/.test(clean)) return { skip: true };
  const fromSource = resolve(dirname(sourceFilePath), clean);
  if (existsSync(fromSource)) return { skip: false, exists: true };
  const fromRoot = resolve(rootDir, clean);
  if (existsSync(fromRoot)) return { skip: false, exists: true };
  return { skip: false, exists: false, target: clean };
}

/**
 * Scans project planning & spec Markdown documents for unresolved markers, unclosed fences, broken links, and leaked secrets.
 */
export function scanDocMarkers(paths) {
  const files = collectMarkdownFiles(paths);
  const clarifications = [];
  const fillPlaceholders = [];
  const assumptions = [];
  const waived = [];
  const brokenLinks = [];
  const secretLeaks = [];
  const unclosedFences = [];

  for (const f of files) {
    let raw = "";
    try {
      raw = readFileSync(f.fullPath, "utf8").replace(/^\uFEFF/, "");
    } catch {
      continue;
    }

    secretLeaks.push(...detectSecretLeaks(raw, f.relPath));

    const lines = raw.split(/\r?\n/);
    let fenceChar = "";
    let fenceLen = 0;
    let fenceStartLine = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fenceMatch = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
      if (fenceMatch) {
        const marker = fenceMatch[1];
        const rest = fenceMatch[2] || "";
        if (!fenceChar) {
          fenceChar = marker[0];
          fenceLen = marker.length;
          fenceStartLine = i + 1;
          continue;
        }
        if (marker[0] === fenceChar && marker.length >= fenceLen && rest.trim() === "") {
          fenceChar = "";
          fenceLen = 0;
          fenceStartLine = 0;
          continue;
        }
      }
      if (fenceChar) continue;
      const lineNum = i + 1;

      for (const match of line.matchAll(NEEDS_CLARIFICATION_RE)) {
        clarifications.push({
          file: f.relPath,
          line: lineNum,
          detail: (match[1] || "Unresolved clarification").trim(),
          raw: match[0],
        });
      }
      for (const match of line.matchAll(FILL_PLACEHOLDER_RE)) {
        fillPlaceholders.push({
          file: f.relPath,
          line: lineNum,
          detail: (match[1] || "Unfilled placeholder").trim(),
          raw: match[0],
        });
      }
      for (const match of line.matchAll(ASSUMPTION_MARKER_RE)) {
        assumptions.push({
          file: f.relPath,
          line: lineNum,
          detail: (match[1] || "Unconfirmed assumption").trim(),
        });
      }
      for (const match of line.matchAll(WAIVED_MARKER_RE)) {
        waived.push({
          file: f.relPath,
          line: lineNum,
          detail: (match[1] || "Waived item").trim(),
        });
      }
      for (const match of line.matchAll(MD_LINK_RE)) {
        const checked = resolveRelativeMdLink(paths.root, f.fullPath, match[2]);
        if (!checked.skip && !checked.exists) {
          brokenLinks.push({
            file: f.relPath,
            line: lineNum,
            target: checked.target,
          });
        }
      }
    }

    if (fenceChar) {
      unclosedFences.push({
        file: f.relPath,
        line: fenceStartLine,
        detail: "Unclosed Markdown code fence",
      });
    }
  }

  return {
    scannedFiles: files.map((f) => f.relPath),
    clarifications,
    fillPlaceholders,
    assumptions,
    waived,
    brokenLinks,
    secretLeaks,
    unclosedFences,
  };
}

function isClarificationWaived(item, waivers = []) {
  const targetHay = `${item.file}:${item.line} ${item.detail} ${item.raw}`.toLowerCase();
  return (waivers || []).some((w) => {
    const marker = String(w?.marker || "").trim().toLowerCase();
    return marker && (targetHay.includes(marker) || marker.includes(item.detail.toLowerCase()));
  });
}

const TRACKED_ENV_BASENAME_RE = /^\.env(?:\..+)?$/i;
const SAFE_ENV_TEMPLATE_RE = /^\.env\.(?:example|sample|template|dist)$/i;
const GITIGNORE_ENV_RULE_RE = /^(?:\/|\*\*\/)?\.env(?:[*._-].*)?$/i;

/**
 * Checks whether Git tracks any real .env files or misses a .env ignore rule when .env exists on disk.
 */
export function auditGitEnvHygiene(paths) {
  const hasGit = existsSync(join(paths.root, ".git"));
  const envExistsOnDisk = existsSync(join(paths.root, ".env"));
  const trackedEnvFiles = [];

  if (hasGit) {
    try {
      const stdout = execFileSync("git", ["ls-files"], {
        cwd: paths.root,
        encoding: "utf8",
        timeout: 5000,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
      for (const rawLine of String(stdout || "").split(/\r?\n/)) {
        const rel = rawLine.trim();
        if (!rel) continue;
        const base = rel.split(/[\\/]/).pop() || rel;
        if (TRACKED_ENV_BASENAME_RE.test(base) && !SAFE_ENV_TEMPLATE_RE.test(base)) {
          trackedEnvFiles.push(rel.replace(/\\/g, "/"));
        }
      }
    } catch {
      // Non-fatal if git binary is unavailable or repository has no commits yet
    }
  }

  const gitignorePath = join(paths.root, ".gitignore");
  const gitignoreExists = existsSync(gitignorePath);
  let gitignoreIgnoresEnv = false;
  if (gitignoreExists) {
    try {
      const raw = readFileSync(gitignorePath, "utf8").replace(/^\uFEFF/, "");
      for (const rawLine of raw.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        if (line.startsWith("!")) {
          if (GITIGNORE_ENV_RULE_RE.test(line.slice(1).trim())) {
            gitignoreIgnoresEnv = false;
          }
          continue;
        }
        if (GITIGNORE_ENV_RULE_RE.test(line)) {
          gitignoreIgnoresEnv = true;
        }
      }
    } catch {
      gitignoreIgnoresEnv = false;
    }
  }

  return {
    hasGit,
    envExistsOnDisk,
    trackedEnvFiles,
    gitignoreExists,
    gitignoreIgnoresEnv,
    missingEnvGitignore: hasGit && envExistsOnDisk && !gitignoreIgnoresEnv,
    advisoryMissingGitignore: hasGit && gitignoreExists && !envExistsOnDisk && !gitignoreIgnoresEnv,
  };
}

/**
 * Audits cross-document consistency, unresolved clarification/fill markers, broken links, fences, secrets, git .env hygiene, and ID traceability.
 */
export function auditConsistency(paths, data = null, extras = {}) {
  const markers = scanDocMarkers(paths);
  const gitEnvHygiene = auditGitEnvHygiene(paths);
  const waivers = Array.isArray(extras?.governanceData?.waivers) ? extras.governanceData.waivers : [];
  const openClarifications = markers.clarifications.filter((c) => !isClarificationWaived(c, waivers));

  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const trace = evaluateTraceability(paths, data, extras);
  const requirementIds = trace.requirements.map((r) => r.id);
  const unmappedRequirements = tasks.length > 0 ? trace.requirementsWithoutTasks : [];

  const scopeData = extras?.scopeData || null;
  const scopeWarnings = [];
  if (scopeData && scopeData.inScope.length === 0) {
    scopeWarnings.push("Scope Contract (.studio/scope.json) has empty inScope[].");
  }

  const criticalBlockers = [
    ...openClarifications.map((c) => `Unresolved [NEEDS CLARIFICATION] in ${c.file}:${c.line} — ${c.detail}`),
    ...markers.fillPlaceholders.map((p) => `Unfilled [Fill:] placeholder in ${p.file}:${p.line} — ${p.detail}`),
    ...markers.unclosedFences.map((f) => `Unclosed Markdown code fence in ${f.file}:${f.line}`),
    ...markers.brokenLinks.map((l) => `Broken relative link in ${l.file}:${l.line} -> ${l.target}`),
    ...markers.secretLeaks.map((s) => `Potential secret leak (${s.rule}) in ${s.file}:${s.line}`),
    ...gitEnvHygiene.trackedEnvFiles.map((f) => `Secret environment file '${f}' is tracked by Git (run: git rm --cached ${f})`),
    ...(gitEnvHygiene.missingEnvGitignore ? [".env exists on disk without a matching .env rule in .gitignore"] : []),
  ];

  const warnings = [
    ...markers.assumptions.map((a) => `Unconfirmed [ASSUMPTION] in ${a.file}:${a.line} — ${a.detail}`),
    ...unmappedRequirements.map((id) => `Requirement ID '${id}' is not mapped to any Story or Sub-task acceptanceCriteria`),
    ...(gitEnvHygiene.advisoryMissingGitignore ? [".gitignore does not include a .env ignore rule yet"] : []),
    ...scopeWarnings,
  ];

  return {
    ok: criticalBlockers.length === 0,
    scannedCount: markers.scannedFiles.length,
    openClarifications,
    waivedCount: markers.waived.length + (markers.clarifications.length - openClarifications.length),
    fillPlaceholders: markers.fillPlaceholders,
    unclosedFences: markers.unclosedFences,
    assumptions: markers.assumptions,
    brokenLinks: markers.brokenLinks,
    secretLeaks: markers.secretLeaks,
    trackedEnvFiles: gitEnvHygiene.trackedEnvFiles,
    gitEnvHygiene,
    requirementIds,
    unmappedRequirements,
    criticalBlockers,
    warnings,
  };
}

const CODE_DOD_LAYERS = new Set(["frontend", "backend", "integration", "testing"]);

/**
 * Checks docs-to-code convergence: declared files on done tasks exist on disk, test proof is recorded, and .env.example/README are clean.
 */
export function auditConverge(paths, data = null, extras = {}) {
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const gaps = [];
  let checkedDoneTasks = 0;
  let checkedFiles = 0;

  for (const t of tasks) {
    if (t.status !== "done") continue;
    checkedDoneTasks++;
    for (const rel of t.files || []) {
      checkedFiles++;
      const cleanRel = String(rel || "").trim();
      if (!cleanRel) continue;
      if (!existsSync(join(paths.root, cleanRel))) {
        gaps.push({
          code: "MISSING_FILE",
          ref: t.ref,
          file: cleanRel,
          detail: `Done sub-task '${t.ref}' declares '${cleanRel}' which does not exist on disk.`,
        });
      }
    }
    if (CODE_DOD_LAYERS.has(t.layer) && !t.testProof && !t.testsSkippedReason) {
      gaps.push({
        code: "MISSING_TEST_PROOF",
        ref: t.ref,
        file: (t.files || [])[0] || "",
        detail: `Done ${t.layer} sub-task '${t.ref}' lacks --test-proof verification.`,
      });
    }
  }

  const gitEnvHygiene = auditGitEnvHygiene(paths);
  for (const trackedEnv of gitEnvHygiene.trackedEnvFiles) {
    gaps.push({
      code: "TRACKED_ENV_FILE",
      ref: "repo",
      file: trackedEnv,
      detail: `Environment file '${trackedEnv}' is tracked by Git; run git rm --cached ${trackedEnv} and rotate exposed secrets.`,
    });
  }
  if (gitEnvHygiene.missingEnvGitignore) {
    gaps.push({
      code: "GITIGNORE_MISSING_ENV",
      ref: "repo",
      file: ".gitignore",
      detail: ".env exists on disk without a matching .env rule in .gitignore.",
    });
  }

  if (existsSync(join(paths.root, ".env")) && !existsSync(join(paths.root, ".env.example"))) {
    gaps.push({
      code: "MISSING_ENV_EXAMPLE",
      ref: "repo",
      file: ".env.example",
      detail: ".env exists without a sanitized .env.example template.",
    });
  }

  const readmePath = join(paths.root, "README.md");
  if (!existsSync(readmePath)) {
    gaps.push({
      code: "MISSING_README",
      ref: "repo",
      file: "README.md",
      detail: "Project root README.md is missing.",
    });
  } else {
    const readmeRaw = readFileSync(readmePath, "utf8").replace(/^\uFEFF/, "");
    if (FILL_PLACEHOLDER_RE.test(readmeRaw) || NEEDS_CLARIFICATION_RE.test(readmeRaw)) {
      gaps.push({
        code: "UNFINISHED_README",
        ref: "repo",
        file: "README.md",
        detail: "README.md still contains [Fill:] or [NEEDS CLARIFICATION] markers.",
      });
    }
    for (const leak of detectSecretLeaks(readmeRaw, "README.md")) {
      gaps.push({
        code: "README_SECRET_LEAK",
        ref: "repo",
        file: "README.md",
        detail: `Potential secret leak (${leak.rule}) in README.md:${leak.line}`,
      });
    }
  }

  const catalog = extractRequirementsCatalog(paths, extras);
  const reviewsData = extras?.reviewsData !== undefined ? extras.reviewsData : loadReviews(paths);
  const behavioralReview = summarizeBehavioralReviews(reviewsData, catalog.ids, catalog.criticalIds);
  const trace = evaluateTraceability(paths, data, { ...extras, reviewsData });

  const skippedTestExceptions = [];
  for (const t of tasks) {
    if (t.testsSkippedReason || t.testException) {
      skippedTestExceptions.push({
        ref: t.ref,
        reason: t.testException?.reason || t.testsSkippedReason,
        owner: t.testException?.owner || t.assignedTo || "unassigned",
        expiresAt: t.testException?.expiresAt || null,
        status: t.testException?.status || "active",
      });
    }
  }

  const openBehavioralGaps = [
    ...(reviewsData?.items || [])
      .filter((it) => it.status !== "satisfied" && !isExceptionActive(it.exception))
      .map((it) => ({
        code: "BEHAVIORAL_GAP",
        ref: it.id,
        requirementId: it.requirementId,
        status: it.status,
        detail: `Behavioral review '${it.id}' for ${it.requirementId} is '${it.status}' without a valid active exception.`,
      })),
    ...(behavioralReview.unreviewedCritical || []).map((reqId) => ({
      code: "UNREVIEWED_CRITICAL",
      ref: "unreviewed",
      requirementId: reqId,
      status: "not-reviewed",
      detail: `Critical requirement '${reqId}' has no behavioral convergence review yet.`,
    })),
  ];

  const openGapsAndExceptions = [
    ...gaps,
    ...skippedTestExceptions.map((s) => ({
      code: "SKIPPED_TEST_EXCEPTION",
      ref: s.ref,
      detail: `Tests skipped for '${s.ref}' (${s.reason}; owner: ${s.owner})`,
    })),
    ...openBehavioralGaps,
  ];

  return {
    ok: gaps.length === 0,
    auditKind: "artifact-metadata",
    disclaimer: "Automated artifact/metadata check only; does not prove behavioral satisfaction of acceptance criteria.",
    checkedDoneTasks,
    checkedFiles,
    gaps,
    testExecutionSummary: trace.testEvidenceBreakdown,
    skippedTestExceptions,
    behavioralReview,
    openGapsAndExceptions,
  };
}

/**
 * Appends CT-xx remediation sub-tasks for open convergence gaps when --create-tasks is passed.
 */
export function appendConvergeTasks(paths, data, gaps, helpers) {
  if (!Array.isArray(gaps) || gaps.length === 0) return [];
  if (!Array.isArray(data.features)) data.features = [];
  if (!Array.isArray(data.tasks)) data.tasks = [];

  let targetEpic = data.features[0];
  if (!targetEpic) {
    targetEpic = {
      id: "governance-convergence",
      name: "Governance & Convergence Fixes",
      phase: 1,
      subFeatures: ["Resolve docs-to-code convergence gaps"],
      stories: [
        {
          id: "convergence-fixes",
          title: "Resolve docs-to-code convergence gaps",
          userStory: "As an engineer, I want every convergence gap fixed before release so docs and code match.",
          acceptanceCriteria: ["All CT-xx convergence tasks verified with tests"],
        },
      ],
    };
    data.features.push(targetEpic);
  }

  let maxNum = 0;
  const openTitles = new Set(
    data.tasks.filter((t) => t.status !== "done").map((t) => String(t.title || "")),
  );
  const openGapKeys = new Set(
    data.tasks.filter((t) => t.status !== "done" && t.gapKey).map((t) => String(t.gapKey)),
  );
  for (const t of data.tasks) {
    const m = /\/ct-(\d+)$/i.exec(String(t.ref || "")) || /^CT-(\d+)$/i.exec(String(t.ref || ""));
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }

  const created = [];
  for (const gap of gaps) {
    const gapKey = `${gap.code}:${gap.ref || ""}:${gap.file || ""}`;
    const title = `Fix ${gap.code}: ${gap.detail}`.slice(0, 140);
    if (openGapKeys.has(gapKey) || openTitles.has(title)) continue;
    maxNum++;
    const ctCode = `CT-${String(maxNum).padStart(2, "0")}`;
    const ref = `${targetEpic.id}/${ctCode.toLowerCase()}`;
    const task = {
      ref,
      title,
      description: gap.detail,
      feature: targetEpic.id,
      phase: targetEpic.phase || 1,
      layer: "testing",
      kind: "revision",
      technicalOnly: true,
      gapKey,
      position: data.tasks.filter((t) => (t.phase ?? 1) === (targetEpic.phase || 1) && t.layer === "testing").length + 1,
      status: "todo",
      files: gap.file ? [gap.file] : [],
      acceptanceCriteria: [`${ctCode}: Resolve ${gap.code} and re-run audit --converge`],
      log: [],
    };
    data.tasks.push(task);
    openTitles.add(title);
    openGapKeys.add(gapKey);
    created.push(task);
  }

  if (created.length > 0) {
    helpers.saveTasks(paths, data);
  }
  return created;
}

const STAGED_SECRET_RE = /(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,}|glpat-[A-Za-z0-9_-]{20}|xox[abprs]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9_-]{20,}|sk_live_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35}|[A-Z0-9_]*(?:PASSWORD|PASSWD|SECRET|API_KEY|ACCESS_KEY|TOKEN)[A-Z0-9_]*\s*[:=]\s*["']?[^"'\s$<{]{8,}["']?)/i;
const STAGED_PLACEHOLDER_RE = /(change-me|local_dev_only|local_root_only|replace_with_|your[-_](?:api[-_])?key|example|dummy|placeholder|sample|fixture|test[-_]token|fake[-_]|\$\{|<[^>]+>)/i;
const FORBIDDEN_STAGED_RE = /(?:^|\/)(?:\.agents\/|id_rsa|id_ed25519|credentials\.[^/]+$)|\.(?:pem|key|p12|pfx)$/i;
const AI_ATTRIBUTION_RE = /(?:co-authored-by:.*(?:claude|cursor|codex|copilot|antigravity|gemini|chatgpt)|generated\s+with\s+(?:claude|ai|copilot|codex|cursor))/i;

function runGitSafe(cwd, args) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
  } catch {
    return null;
  }
}

function scanAddedDiffLines(diffText, sourceLabel, secretHits) {
  if (!diffText) return;
  let currentFile = sourceLabel;
  for (const line of String(diffText).split(/\r?\n/)) {
    if (line.startsWith("+++ b/")) {
      currentFile = line.slice(6).trim();
      continue;
    }
    if (!line.startsWith("+") || line.startsWith("+++")) continue;
    const added = line.slice(1);
    if (!STAGED_SECRET_RE.test(added)) continue;
    if (STAGED_PLACEHOLDER_RE.test(added)) continue;
    secretHits.push({ file: currentFile, preview: added.trim().slice(0, 80) });
  }
}

/**
 * Pre-commit guard: checks staged files for forbidden paths, .env leaks, secrets, Scope Contract violations, and AI commit attribution.
 */
export function auditStaged(paths, options = {}) {
  const hasGit = existsSync(join(paths.root, ".git"));
  if (!hasGit) {
    return {
      ok: true,
      hasGit: false,
      stagedFiles: [],
      forbiddenFiles: [],
      scopeViolations: [],
      secretHits: [],
      attributionHits: [],
      warnings: ["Not a git repository; skipped staged check."],
    };
  }

  const stagedOut = runGitSafe(paths.root, ["diff", "--cached", "--name-only", "--diff-filter=ACMR"]);
  const stagedFiles = stagedOut
    ? stagedOut.split(/\r?\n/).map((s) => s.trim().replace(/\\/g, "/")).filter(Boolean)
    : [];

  const forbiddenFiles = [];
  for (const rel of stagedFiles) {
    const base = rel.split("/").pop() || rel;
    if (TRACKED_ENV_BASENAME_RE.test(base) && !SAFE_ENV_TEMPLATE_RE.test(base)) {
      forbiddenFiles.push({ file: rel, reason: "Sensitive .env file" });
      continue;
    }
    if (FORBIDDEN_STAGED_RE.test(rel)) {
      forbiddenFiles.push({ file: rel, reason: "Forbidden sensitive or agent path" });
    }
  }

  let scopeViolations = [];
  if (stagedFiles.length > 0 && existsSync(paths.scopeJson)) {
    const scopeData = loadScope(paths);
    const access = checkScopeAccess(scopeData, stagedFiles);
    if (!access.allowed) scopeViolations = access.violations;
  }

  const secretHits = [];
  const stagedDiff = runGitSafe(paths.root, ["diff", "--cached", "--no-color", "-U0"]);
  scanAddedDiffLines(stagedDiff, "staged", secretHits);

  const hasHead = runGitSafe(paths.root, ["rev-parse", "--verify", "--quiet", "HEAD"]) !== null;
  const hasUpstream = hasHead && runGitSafe(paths.root, ["rev-parse", "--verify", "--quiet", "@{u}"]) !== null;
  if (hasUpstream) {
    const unpushedDiff = runGitSafe(paths.root, ["log", "-p", "--no-color", "--format=", "@{u}..HEAD"]);
    scanAddedDiffLines(unpushedDiff, "unpushed", secretHits);
  }

  const attributionHits = [];
  if (hasHead) {
    const rangeArgs = hasUpstream ? ["log", "--format=%h%x09%B%x1e", "@{u}..HEAD"] : ["log", "-n", "5", "--format=%h%x09%B%x1e"];
    const logRaw = runGitSafe(paths.root, rangeArgs);
    if (logRaw) {
      for (const entry of logRaw.split("\x1e")) {
        const trimmed = entry.trim();
        if (!trimmed) continue;
        const tabIdx = trimmed.indexOf("\t");
        const hash = tabIdx === -1 ? "HEAD" : trimmed.slice(0, tabIdx);
        const msg = tabIdx === -1 ? trimmed : trimmed.slice(tabIdx + 1);
        if (AI_ATTRIBUTION_RE.test(msg)) {
          attributionHits.push({ commit: hash, match: msg.split(/\r?\n/).find((l) => AI_ATTRIBUTION_RE.test(l))?.trim() || "AI attribution" });
        }
      }
    }
  }

  const failAttribution = Boolean(options.noAiAttribution) && attributionHits.length > 0;
  const ok = forbiddenFiles.length === 0 && scopeViolations.length === 0 && secretHits.length === 0 && !failAttribution;
  const warnings = [];
  if (!options.noAiAttribution && attributionHits.length > 0) {
    warnings.push(`${attributionHits.length} recent commit(s) contain AI attribution (pass --no-ai-attribution to enforce).`);
  }

  return {
    ok,
    hasGit: true,
    stagedFiles,
    forbiddenFiles,
    scopeViolations,
    secretHits,
    attributionHits,
    warnings,
  };
}

/**
 * Checks whether .studio/ planning/board state lags behind the latest Git commit touching non-.studio/ source files.
 */
export function auditFreshness(paths) {
  const hasGit = existsSync(join(paths.root, ".git"));
  if (!hasGit) {
    return {
      ok: true,
      hasGit: false,
      latestCommit: null,
      newestStudioAt: null,
      lagSeconds: 0,
      stale: false,
      recommendation: "",
    };
  }

  const logLine = runGitSafe(paths.root, ["log", "-1", "--format=%ct|%h|%s"]);
  if (!logLine || !logLine.trim()) {
    return {
      ok: true,
      hasGit: true,
      latestCommit: null,
      newestStudioAt: null,
      lagSeconds: 0,
      stale: false,
      recommendation: "",
    };
  }
  const [ctStr, hash, ...subjectParts] = logLine.trim().split("|");
  const commitEpochSec = Number(ctStr) || 0;
  const latestCommit = { hash, subject: subjectParts.join("|"), committedAt: new Date(commitEpochSec * 1000).toISOString() };

  const changedRaw = runGitSafe(paths.root, ["diff-tree", "--root", "--no-commit-id", "--name-only", "-r", "HEAD"]);
  const changedFiles = changedRaw ? changedRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
  const touchedSource = changedFiles.some((f) => !f.startsWith(`${paths.dirName}/`) && !f.startsWith(".studio/"));

  let newestStudioMs = 0;
  for (const candidate of [paths.tasks, paths.prd, paths.workflowJson, paths.boardHtml]) {
    if (candidate && existsSync(candidate)) {
      try {
        newestStudioMs = Math.max(newestStudioMs, statSync(candidate).mtimeMs);
      } catch {}
    }
  }
  const newestStudioAt = newestStudioMs > 0 ? new Date(newestStudioMs).toISOString() : null;
  const lagSeconds = newestStudioMs > 0 ? Math.max(0, Math.round(commitEpochSec - newestStudioMs / 1000)) : commitEpochSec;
  const stale = (!existsSync(paths.tasks)) || (touchedSource && lagSeconds > 300);

  return {
    ok: !stale,
    hasGit: true,
    latestCommit,
    touchedSource,
    newestStudioAt,
    lagSeconds,
    stale,
    recommendation: stale
      ? "Run: fstudio workflow scan --compact && fstudio board --compact (and update tasks/PRD if needed)."
      : "",
  };
}

/**
 * CLI handler for `studio.mjs audit [--consistency | --converge | --traceability | --security | --staged | --freshness | --all] [--no-ai-attribution] [--create-tasks] [--strict] [--json]`.
 */
export function cmdAudit(paths, flags, helpers = {}) {
  const data = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const extras = typeof helpers.loadWorkspaceExtras === "function" ? helpers.loadWorkspaceExtras(paths, data) : {};

  const wantAll = Boolean(flags.all);
  const wantStaged = Boolean(flags.staged) || wantAll;
  const wantFreshness = Boolean(flags.freshness) || wantAll;
  const wantTraceability = Boolean(flags.traceability) || wantAll;
  const wantConsistency = Boolean(flags.consistency) || wantAll || (!flags.converge && !flags.security && !flags.traceability && !flags.staged && !flags.freshness);
  const wantConverge = Boolean(flags.converge) || wantAll;
  const wantSecurity = Boolean(flags.security) || wantAll;

  const consistency = wantConsistency ? auditConsistency(paths, data, extras) : null;
  const converge = wantConverge ? auditConverge(paths, data, extras) : null;
  const traceability = wantTraceability ? evaluateTraceability(paths, data, extras) : null;
  const staged = wantStaged ? auditStaged(paths, { noAiAttribution: Boolean(flags["no-ai-attribution"]) }) : null;
  const freshness = wantFreshness ? auditFreshness(paths) : null;

  let createdTasks = [];
  if (converge && flags["create-tasks"] && converge.gaps.length > 0) {
    const lock = helpers.withTasksLock || withTasksLock;
    createdTasks = lock(paths, () => {
      const writableData = typeof helpers.readTasks === "function" ? helpers.readTasks(paths) : data;
      const latestConverge = auditConverge(paths, writableData, extras);
      return appendConvergeTasks(paths, writableData, latestConverge.gaps, helpers);
    });
  }

  let securityFindings = null;
  if (wantSecurity) {
    const leaks = consistency ? consistency.secretLeaks : scanDocMarkers(paths).secretLeaks;
    const gitEnv = consistency ? consistency.gitEnvHygiene : auditGitEnvHygiene(paths);
    securityFindings = {
      ok: leaks.length === 0 && gitEnv.trackedEnvFiles.length === 0 && !gitEnv.missingEnvGitignore,
      secretLeaks: leaks,
      trackedEnvFiles: gitEnv.trackedEnvFiles,
      missingEnvGitignore: gitEnv.missingEnvGitignore,
    };
  }

  const brokenTraceCount = traceability
    ? traceability.brokenOrUnknownRefs.unknownRequirementRefs.length + traceability.brokenOrUnknownRefs.missingTestRefFiles.length
    : 0;

  const overallOk =
    (consistency ? consistency.ok : true)
    && (converge ? converge.ok : true)
    && (securityFindings ? securityFindings.ok : true)
    && (traceability ? brokenTraceCount === 0 : true)
    && (staged ? staged.ok : true)
    && (freshness && flags.freshness ? freshness.ok : true);

  if (flags.json) {
    console.log(formatJsonOutput({ ok: overallOk, consistency, converge, traceability, security: securityFindings, staged, freshness, createdTasks }));
  } else {
    const details = [];
    if (consistency) {
      details.push(`Consistency : ${consistency.ok ? "PASS" : "BLOCKED"} (${consistency.scannedCount} files, ${consistency.criticalBlockers.length} blocker(s), ${consistency.warnings.length} warning(s))`);
      for (const b of consistency.criticalBlockers.slice(0, 6)) details.push(`  [!] ${b}`);
      for (const w of consistency.warnings.slice(0, 4)) details.push(`  [~] ${w}`);
    }
    if (converge) {
      const br = converge.behavioralReview;
      const te = converge.testExecutionSummary;
      const brLabel = !br?.hasReviews
        ? "NOT REVIEWED"
        : (br.criticalOpen.length > 0 ? `GAPS OPEN (${br.criticalOpen.length} critical)` : `ATTESTED (${br.total} review(s))`);
      details.push(`ArtifactChk : ${converge.ok ? "PASS (artifact/metadata only)" : "GAPS FOUND"} (${converge.checkedDoneTasks} done task(s), ${converge.gaps.length} gap(s))`);
      details.push(`TestProofs  : executed=${te.executed}, reported=${te.reported}, skipped=${te.skipped} (exception/risk), legacy=${te.legacy}`);
      details.push(`Behavioral  : ${brLabel} | Open exceptions/gaps: ${converge.openGapsAndExceptions.length}`);
      for (const g of converge.gaps.slice(0, 6)) details.push(`  [!] ${g.code}: ${g.detail}`);
      if (createdTasks.length > 0) {
        details.push(`Created CT  : ${createdTasks.map((t) => t.ref).join(", ")}`);
      }
    }
    if (traceability) {
      details.push(
        `Traceability: ${traceability.requirementsTotal} req(s) | no-task=${traceability.requirementsWithoutTasks.length}, `
        + `no-evidence=${traceability.requirementsWithoutEvidence.length}, inferred-only=${traceability.requirementsInferredOnly.length}, `
        + `broken-refs=${brokenTraceCount}`,
      );
      if (traceability.tasksWithoutRequirements.length > 0) {
        details.push(`  [~] Tasks without reqs (non-exempt): ${traceability.tasksWithoutRequirements.slice(0, 5).join(", ")}`);
      }
    }
    if (securityFindings) {
      const trackedCount = securityFindings.trackedEnvFiles?.length || 0;
      const gitignoreGap = securityFindings.missingEnvGitignore ? 1 : 0;
      details.push(`Security    : ${securityFindings.ok ? "PASS" : "SECRET LEAKS DETECTED"} (${securityFindings.secretLeaks.length} leak(s), ${trackedCount} tracked env, ${gitignoreGap} gitignore gap)`);
    }
    if (staged) {
      details.push(`StagedGuard : ${staged.ok ? "PASS" : "BLOCKED"} (${staged.stagedFiles.length} staged, ${staged.forbiddenFiles.length} forbidden, ${staged.secretHits.length} secret(s), ${staged.scopeViolations.length} scope violation(s), ${staged.attributionHits.length} AI attribution)`);
      for (const f of staged.forbiddenFiles.slice(0, 5)) details.push(`  [!] forbidden: ${f.file} (${f.reason})`);
      for (const s of staged.secretHits.slice(0, 5)) details.push(`  [!] secret: ${s.file}`);
      for (const v of staged.scopeViolations.slice(0, 5)) details.push(`  [!] scope(${v.rule}): ${v.file}`);
      for (const w of staged.warnings) details.push(`  [~] ${w}`);
    }
    if (freshness) {
      const commitTxt = freshness.latestCommit ? `${freshness.latestCommit.hash} (${freshness.lagSeconds}s lag)` : "no commits";
      details.push(`Freshness   : ${freshness.ok ? "FRESH" : "STALE"} (HEAD ${commitTxt})`);
      if (freshness.recommendation) details.push(`  [~] ${freshness.recommendation}`);
    }
    printVisualCard(overallOk ? "AUDIT CHECKS PASSED" : "AUDIT FINDINGS", paths.dirName, details);
  }

  if (flags.strict && !overallOk) {
    process.exit(1);
  }
}
