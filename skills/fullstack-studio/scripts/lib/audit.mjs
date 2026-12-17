import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { detectSecretLeaks, failExit, printVisualCard } from "./common.mjs";
import { findDesignMdPath } from "./design.mjs";
import { resolvePrdPath } from "./prd.mjs";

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
 * Scans project planning & spec Markdown documents for unresolved markers, broken links, and leaked secrets.
 */
export function scanDocMarkers(paths) {
  const files = collectMarkdownFiles(paths);
  const clarifications = [];
  const fillPlaceholders = [];
  const assumptions = [];
  const waived = [];
  const brokenLinks = [];
  const secretLeaks = [];

  for (const f of files) {
    let raw = "";
    try {
      raw = readFileSync(f.fullPath, "utf8").replace(/^\uFEFF/, "");
    } catch {
      continue;
    }

    secretLeaks.push(...detectSecretLeaks(raw, f.relPath));

    const lines = raw.split(/\r?\n/);
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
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
  }

  return {
    scannedFiles: files.map((f) => f.relPath),
    clarifications,
    fillPlaceholders,
    assumptions,
    waived,
    brokenLinks,
    secretLeaks,
  };
}

function extractRequirementIds(paths, extras) {
  const ids = new Set();
  const sources = [];
  if (extras?.prdMarkdown) sources.push(extras.prdMarkdown);
  else {
    const prdPath = resolvePrdPath(paths);
    if (prdPath && existsSync(prdPath)) sources.push(readFileSync(prdPath, "utf8"));
  }
  const srsPath = paths?.specsDir ? join(paths.specsDir, "02-srs.md") : "";
  if (srsPath && existsSync(srsPath)) sources.push(readFileSync(srsPath, "utf8"));

  const idRe = /\b(F\d+-AC\d+|FR-\d+|BR-\d+)\b/g;
  for (const src of sources) {
    const lines = String(src || "").split(/\r?\n/);
    let inFence = false;
    for (const line of lines) {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      if (/\[Fill:|e\.g\./i.test(line)) continue;
      for (const m of line.matchAll(idRe)) {
        ids.add(m[1].toUpperCase());
      }
    }
  }
  return [...ids];
}

function isClarificationWaived(item, waivers = []) {
  const targetHay = `${item.file}:${item.line} ${item.detail} ${item.raw}`.toLowerCase();
  return (waivers || []).some((w) => {
    const marker = String(w?.marker || "").trim().toLowerCase();
    return marker && (targetHay.includes(marker) || marker.includes(item.detail.toLowerCase()));
  });
}

/**
 * Audits cross-document consistency, unresolved clarification/fill markers, broken links, secrets, and ID traceability.
 */
export function auditConsistency(paths, data = null, extras = {}) {
  const markers = scanDocMarkers(paths);
  const waivers = Array.isArray(extras?.governanceData?.waivers) ? extras.governanceData.waivers : [];
  const openClarifications = markers.clarifications.filter((c) => !isClarificationWaived(c, waivers));

  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const features = Array.isArray(data?.features) ? data.features : [];
  const taskCorpus = [
    ...tasks.flatMap((t) => [t.title, t.description, t.story, ...(t.acceptanceCriteria || [])]),
    ...features.flatMap((f) => (f.stories || []).flatMap((s) => [s.title, s.userStory, ...(s.acceptanceCriteria || [])])),
  ]
    .filter(Boolean)
    .join("\n")
    .toUpperCase();

  const requirementIds = extractRequirementIds(paths, extras);
  const unmappedRequirements = tasks.length > 0
    ? requirementIds.filter((id) => !taskCorpus.includes(id))
    : [];

  const scopeData = extras?.scopeData || null;
  const scopeWarnings = [];
  if (scopeData && scopeData.inScope.length === 0) {
    scopeWarnings.push("Scope Contract (.studio/scope.json) has empty inScope[].");
  }

  const criticalBlockers = [
    ...openClarifications.map((c) => `Unresolved [NEEDS CLARIFICATION] in ${c.file}:${c.line} — ${c.detail}`),
    ...markers.fillPlaceholders.map((p) => `Unfilled [Fill:] placeholder in ${p.file}:${p.line} — ${p.detail}`),
    ...markers.brokenLinks.map((l) => `Broken relative link in ${l.file}:${l.line} -> ${l.target}`),
    ...markers.secretLeaks.map((s) => `Potential secret leak (${s.rule}) in ${s.file}:${s.line}`),
  ];

  const warnings = [
    ...markers.assumptions.map((a) => `Unconfirmed [ASSUMPTION] in ${a.file}:${a.line} — ${a.detail}`),
    ...unmappedRequirements.map((id) => `Requirement ID '${id}' is not mapped to any Story or Sub-task acceptanceCriteria`),
    ...scopeWarnings,
  ];

  return {
    ok: criticalBlockers.length === 0,
    scannedCount: markers.scannedFiles.length,
    openClarifications,
    waivedCount: markers.waived.length + (markers.clarifications.length - openClarifications.length),
    fillPlaceholders: markers.fillPlaceholders,
    assumptions: markers.assumptions,
    brokenLinks: markers.brokenLinks,
    secretLeaks: markers.secretLeaks,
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

  return {
    ok: gaps.length === 0,
    checkedDoneTasks,
    checkedFiles,
    gaps,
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
  for (const t of data.tasks) {
    const m = /\/ct-(\d+)$/i.exec(String(t.ref || "")) || /^CT-(\d+)$/i.exec(String(t.ref || ""));
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }

  const created = [];
  for (const gap of gaps) {
    const title = `Fix ${gap.code}: ${gap.detail}`.slice(0, 140);
    if (openTitles.has(title)) continue;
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
      position: data.tasks.filter((t) => (t.phase ?? 1) === (targetEpic.phase || 1) && t.layer === "testing").length + 1,
      status: "todo",
      files: gap.file ? [gap.file] : [],
      acceptanceCriteria: [`${ctCode}: Resolve ${gap.code} and re-run audit --converge`],
      log: [],
    };
    data.tasks.push(task);
    openTitles.add(title);
    created.push(task);
  }

  if (created.length > 0) {
    helpers.saveTasks(paths, data);
  }
  return created;
}

/**
 * CLI handler for `studio.mjs audit [--consistency | --converge | --security | --all] [--create-tasks] [--strict] [--json]`.
 */
export function cmdAudit(paths, flags, helpers = {}) {
  const data = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
  const extras = typeof helpers.loadWorkspaceExtras === "function" ? helpers.loadWorkspaceExtras(paths, data) : {};

  const wantAll = Boolean(flags.all);
  const wantConsistency = Boolean(flags.consistency) || wantAll || (!flags.converge && !flags.security);
  const wantConverge = Boolean(flags.converge) || wantAll;
  const wantSecurity = Boolean(flags.security) || wantAll;

  const consistency = wantConsistency ? auditConsistency(paths, data, extras) : null;
  const converge = wantConverge ? auditConverge(paths, data, extras) : null;

  let createdTasks = [];
  if (converge && flags["create-tasks"] && converge.gaps.length > 0) {
    const writableData = data || helpers.readTasks(paths);
    createdTasks = appendConvergeTasks(paths, writableData, converge.gaps, helpers);
  }

  const securityFindings = wantSecurity
    ? {
        ok: (consistency?.secretLeaks?.length || 0) === 0,
        secretLeaks: consistency ? consistency.secretLeaks : scanDocMarkers(paths).secretLeaks,
      }
    : null;

  const overallOk =
    (consistency ? consistency.ok : true)
    && (converge ? converge.ok : true)
    && (securityFindings ? securityFindings.ok : true);

  if (flags.json) {
    console.log(JSON.stringify({ ok: overallOk, consistency, converge, security: securityFindings, createdTasks }, null, 2));
  } else {
    const details = [];
    if (consistency) {
      details.push(`Consistency : ${consistency.ok ? "PASS" : "BLOCKED"} (${consistency.scannedCount} files, ${consistency.criticalBlockers.length} blocker(s), ${consistency.warnings.length} warning(s))`);
      for (const b of consistency.criticalBlockers.slice(0, 6)) details.push(`  [!] ${b}`);
      for (const w of consistency.warnings.slice(0, 4)) details.push(`  [~] ${w}`);
    }
    if (converge) {
      details.push(`Convergence : ${converge.ok ? "PASS" : "GAPS FOUND"} (${converge.checkedDoneTasks} done task(s), ${converge.gaps.length} gap(s))`);
      for (const g of converge.gaps.slice(0, 6)) details.push(`  [!] ${g.code}: ${g.detail}`);
      if (createdTasks.length > 0) {
        details.push(`Created CT  : ${createdTasks.map((t) => t.ref).join(", ")}`);
      }
    }
    if (securityFindings) {
      details.push(`Security    : ${securityFindings.ok ? "PASS" : "SECRET LEAKS DETECTED"} (${securityFindings.secretLeaks.length} finding(s))`);
    }
    printVisualCard(overallOk ? "AUDIT PASSED" : "AUDIT FINDINGS", paths.dirName, details);
  }

  if (flags.strict && !overallOk) {
    process.exit(1);
  }
}
