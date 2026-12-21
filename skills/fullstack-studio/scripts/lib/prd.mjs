import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import {
  failExit,
  formatJsonOutput,
  nowIso,
  PRD_FILE,
  printVisualCard,
  readOptionalJson,
  writeFileAtomic,
} from "./common.mjs";

export const DEFAULT_VAGUE_AC_TERMS = [
  "fast",
  "quick",
  "quickly",
  "easy",
  "easily",
  "intuitive",
  "user-friendly",
  "robust",
  "seamless",
  "seamlessly",
  "efficient",
  "efficiently",
  "reliable",
  "scalable",
  "flexible",
  "smooth",
  "smoothly",
  "cepat",
  "mudah",
  "intuitif",
  "andal",
  "lancar",
];

export const STANDARD_PRD_SECTIONS = [
  {
    number: 1,
    key: "executive-summary",
    title: "1. Executive Summary & Business Goals",
    pattern: /(executive\s+summary|product\s+summary|business\s+goals)/i,
  },
  {
    number: 2,
    key: "users-roles",
    title: "2. Target Users, Personas & Roles",
    pattern: /(target\s+users|personas|roles)/i,
  },
  {
    number: 3,
    key: "scope-non-goals",
    title: "3. Scope, Business Rules & Non-Goals",
    pattern: /(scope|business\s+rules|non-goals)/i,
  },
  {
    number: 4,
    key: "functional-requirements",
    title: "4. Functional Requirements & User Flows",
    pattern: /(functional\s+requirements|user\s+flows|feature\s+list)/i,
  },
  {
    number: 5,
    key: "ux-visual-design",
    title: "5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
    pattern: /(ux\s+direction|visual\s+design|design\.md|stitch)/i,
  },
  {
    number: 6,
    key: "architecture-security",
    title: "6. Technical Architecture, Data Model & Security",
    pattern: /(technical\s+architecture|data\s+model|security|tech\s+stack)/i,
  },
  {
    number: 7,
    key: "milestones-risks",
    title: "7. Release Milestones, Testing & Risks",
    pattern: /(release\s+milestones|testing|risks|deploy)/i,
  },
];

export function resolvePrdPath(paths) {
  if (existsSync(paths.prd)) return paths.prd;
  if (existsSync(paths.docsPrd)) return paths.docsPrd;
  return null;
}

function cleanSemver(raw) {
  const s = String(raw || "").trim().replace(/^v/i, "");
  return /^\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?$/.test(s) ? s : "";
}

function readVersionFromJsonManifest(filePath) {
  if (!existsSync(filePath)) return "";
  const parsed = readOptionalJson(filePath, null);
  return parsed && typeof parsed.version === "string" ? cleanSemver(parsed.version) : "";
}

function readVersionFromTextManifest(filePath, kind) {
  if (!existsSync(filePath)) return "";
  try {
    const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    if (kind === "cargo") {
      const pkgSec = /\[package\]([\s\S]*?)(?=\n\[|$)/i.exec(raw);
      const scope = pkgSec ? pkgSec[1] : raw;
      const m = /^\s*version\s*=\s*["']([^"']+)["']/m.exec(scope);
      return m ? cleanSemver(m[1]) : "";
    }
    if (kind === "pyproject") {
      const m = /^\s*version\s*=\s*["']([^"']+)["']/m.exec(raw);
      return m ? cleanSemver(m[1]) : "";
    }
    if (kind === "pubspec") {
      const m = /^\s*version\s*:\s*([^\s+#]+)/m.exec(raw);
      return m ? cleanSemver(m[1]) : "";
    }
  } catch {}
  return "";
}

/**
 * Detects the active application version from project metadata or manifests so PRD versions
 * stay synchronized with the app's real release version.
 */
export function detectAppVersion(paths, tasksData = null) {
  const explicit = cleanSemver(tasksData?.appVersion || tasksData?.releaseVersion);
  if (explicit) return explicit;

  const candidates = [];
  const pushCandidate = (v) => {
    const cleaned = cleanSemver(v);
    if (cleaned) candidates.push(cleaned);
  };

  for (const rel of [
    "package.json",
    "plugin.json",
    ".claude-plugin/plugin.json",
    ".codex-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    "composer.json",
    "manifest.json",
  ]) {
    pushCandidate(readVersionFromJsonManifest(join(paths.root, rel)));
  }

  pushCandidate(readVersionFromTextManifest(join(paths.root, "Cargo.toml"), "cargo"));
  pushCandidate(readVersionFromTextManifest(join(paths.root, "pyproject.toml"), "pyproject"));
  pushCandidate(readVersionFromTextManifest(join(paths.root, "pubspec.yaml"), "pubspec"));

  if (!candidates.some((v) => v !== "0.0.0" && v !== "0.0.1")) {
    for (const rel of [
      "apps/web/package.json",
      "apps/frontend/package.json",
      "apps/api/package.json",
      "apps/backend/package.json",
      "apps/mobile/package.json",
      "apps/browser-extension/manifest.json",
      "apps/browser-extension/package.json",
    ]) {
      pushCandidate(readVersionFromJsonManifest(join(paths.root, rel)));
    }
    pushCandidate(readVersionFromTextManifest(join(paths.root, "apps/api/Cargo.toml"), "cargo"));
    for (const container of ["apps", "packages"]) {
      const dirPath = join(paths.root, container);
      if (!existsSync(dirPath)) continue;
      try {
        for (const ent of readdirSync(dirPath, { withFileTypes: true })) {
          if (!ent.isDirectory()) continue;
          pushCandidate(readVersionFromJsonManifest(join(dirPath, ent.name, "package.json")));
          pushCandidate(readVersionFromJsonManifest(join(dirPath, ent.name, "manifest.json")));
          pushCandidate(readVersionFromTextManifest(join(dirPath, ent.name, "Cargo.toml"), "cargo"));
        }
      } catch {}
    }
  }

  const nonZero = candidates.find((v) => v !== "0.0.0");
  return nonZero || candidates[0] || "1.0.0";
}

function hashPrdMarkdown(raw) {
  return createHash("sha256").update(String(raw || "").replace(/\r\n/g, "\n").trim()).digest("hex").slice(0, 16);
}

export function readPrdVersions(paths) {
  const store = readOptionalJson(paths.prdVersions, { schemaVersion: 1, updatedAt: null, versions: [] });
  return {
    schemaVersion: 1,
    updatedAt: store?.updatedAt || null,
    versions: Array.isArray(store?.versions) ? store.versions : [],
  };
}

/**
 * Records metadata-only PRD revision entries in .studio/prd-versions.json whenever PRD content
 * changes or the application version advances (capped at 30 entries; full diffs live in Git).
 */
export function syncPrdVersions(paths, prdMarkdown, options = {}) {
  const normalized = String(prdMarkdown || "").replace(/^\uFEFF/, "");
  const appVersion = cleanSemver(options.appVersion) || detectAppVersion(paths, options.tasksData || null);
  const store = readPrdVersions(paths);
  let dirty = false;
  const versions = store.versions.map((entry) => {
    if (entry && Object.prototype.hasOwnProperty.call(entry, "markdown")) {
      dirty = true;
      const { markdown, ...meta } = entry;
      return { ...meta, chars: typeof meta.chars === "number" ? meta.chars : String(markdown || "").length };
    }
    return { ...entry };
  });
  if (!normalized.trim()) {
    return { appVersion, versions };
  }

  const hash = hashPrdMarkdown(normalized);
  const chars = normalized.length;

  if (versions.length === 0) {
    versions.push({
      versionNumber: 1,
      appVersion,
      label: `Version ${appVersion}`,
      createdAt: nowIso(),
      summary: options.note || "Initial PRD",
      source: options.source || "init",
      hash,
      chars,
    });
    dirty = true;
  } else {
    const latest = versions[versions.length - 1];
    if (latest.hash !== hash) {
      const nextNum = (Number(latest.versionNumber) || versions.length) + 1;
      versions.push({
        versionNumber: nextNum,
        appVersion,
        label: `Version ${appVersion}`,
        createdAt: nowIso(),
        summary: options.note || "PRD updated",
        source: options.source || "edit",
        hash,
        chars,
      });
      dirty = true;
    } else {
      if (latest.appVersion !== appVersion || latest.label !== `Version ${appVersion}`) {
        latest.appVersion = appVersion;
        latest.label = `Version ${appVersion}`;
        dirty = true;
      }
      if (typeof latest.chars !== "number") {
        latest.chars = chars;
        dirty = true;
      }
    }
  }

  const trimmed = versions.length > 30 ? versions.slice(-30) : versions;
  if (trimmed.length !== versions.length) dirty = true;

  if (dirty && existsSync(paths.dir)) {
    writeFileAtomic(
      paths.prdVersions,
      JSON.stringify({ schemaVersion: 1, updatedAt: nowIso(), versions: trimmed }, null, 2) + "\n",
    );
  }
  return { appVersion, versions: trimmed };
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parsePrdSections(raw) {
  const lines = String(raw || "").split(/\r?\n/);
  const sections = [];
  let current = null;
  let inFence = false;
  let fenceChar = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const markerChar = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = markerChar;
      } else if (markerChar === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }
    if (inFence) continue;
    const m = /^##\s+(.+)$/.exec(line);
    if (m) {
      if (current) {
        current.endLine = i;
        current.content = lines.slice(current.startLine - 1, current.endLine).join("\n");
        sections.push(current);
      }
      const rawTitle = m[1].trim();
      const numMatch = /^(\d+)\.\s*(.+)$/.exec(rawTitle);
      const title = numMatch ? numMatch[2].trim() : rawTitle;
      current = {
        index: sections.length + 1,
        rawTitle,
        title,
        slug: slugify(title),
        startLine: i + 1,
        endLine: lines.length,
        content: "",
      };
    }
  }
  if (current) {
    current.endLine = lines.length;
    current.content = lines.slice(current.startLine - 1).join("\n");
    sections.push(current);
  }
  return sections;
}

function stripSectionBody(sectionContent) {
  return String(sectionContent || "")
    .split(/\r?\n/)
    .slice(1)
    .join("\n")
    .trim();
}

function measureSubstantiveText(body) {
  return String(body || "")
    .replace(/\*\*[^*]+\*\*/g, "")
    .replace(/\.\.\./g, "")
    .replace(/<[A-Za-z0-9 _-]+>/g, "")
    .replace(/\b(?:TBD|TODO|FIXME)\b/gi, "")
    .replace(/[-*[\]#|`>]/g, "")
    .replace(/\s+/g, " ")
    .trim().length;
}

function findPlaceholderToken(line, nextLine = "") {
  if (/^\s*<!--/.test(line) || /^\s*>/.test(line)) return null;
  if (/\.\.\.(?:\s|$)/.test(line)) return "...";
  if (/<Project Name>/i.test(line)) return "<Project Name>";
  if (/<Feature Name>/i.test(line)) return "<Feature Name>";
  if (/<feature-slug>/i.test(line)) return "<feature-slug>";
  const todoMatch = /\b(TBD|TODO|FIXME)\b/i.exec(line);
  if (todoMatch) return todoMatch[1].toUpperCase();
  if (/^\s*[-*]\s*(?:\*\*[^*]+:\*\*)?\s*$/.test(line)) {
    const hasIndentedChildren = /^\s{2,}(?:[-*]|\d+\.)\s+\S/.test(nextLine);
    if (!hasIndentedChildren) return "empty bullet";
  }
  if (/^\s*\d+\.\s*$/.test(line)) return "empty numbered step";
  return null;
}

function extractLabeledSubBlock(sectionBody, headingRegex) {
  const lines = String(sectionBody || "").split(/\r?\n/);
  const captured = [];
  let capturing = false;
  let mode = "";
  let baseIndent = 0;

  for (const line of lines) {
    if (!capturing) {
      const bulletMatch = /^(\s*)(?:[-*]\s+)?\*\*([^*]+?)(?::)?\*\*:?(.*)$/.exec(line);
      if (bulletMatch && headingRegex.test(bulletMatch[2])) {
        capturing = true;
        mode = /^\s*[-*]\s+/.test(line) ? "bullet" : "label";
        baseIndent = bulletMatch[1].length;
        if (bulletMatch[3] && bulletMatch[3].trim()) {
          captured.push(bulletMatch[3].trim());
        }
        continue;
      }
      const subMatch = /^###+\s+(.+)$/.exec(line);
      if (subMatch && headingRegex.test(subMatch[1])) {
        capturing = true;
        mode = "subheading";
        continue;
      }
    } else {
      if (/^##(?!#)\s+/.test(line)) break;
      if (mode === "subheading") {
        if (/^###+\s+/.test(line)) break;
        captured.push(line);
      } else {
        if (/^###+\s+/.test(line)) break;
        const nextLabeled = /^(\s*)(?:[-*]\s+)?\*\*[^*]+?\*\*/.exec(line);
        if (nextLabeled && nextLabeled[1].length <= baseIndent) break;
        if (mode === "bullet") {
          const plainTopBullet = /^(\s*)[-*]\s+\S/.exec(line);
          if (plainTopBullet && plainTopBullet[1].length <= baseIndent) break;
        }
        captured.push(line);
      }
    }
  }
  return capturing ? captured.join("\n").trim() : null;
}

const REQ_ID_RE = /^(?:`?\[?(?:[A-Z]{1,4}\d+[-_.]AC\d+|REQ[-_.]?\d+|AC[-_.]?\d+)\]?`?)(?=$|\s|[:.\-])/i;
const MEASURABLE_NFR_RE = /\d+\s*(?:ms|s|sec|seconds?|min|minutes?|h|hr|hours?|%|rps|req\/s|kb|mb|gb|tb|users?|rows?|px|:\s*1)|\b(?:WCAG|TLS\s*1\.[23]|AES-\d+|Argon2|OWASP|HTTP\s*\d{3}|99\.\d+%)/i;

/**
 * Audits PRD.md completeness against the 7 PRD chapters,
 * unresolved placeholders, measurable acceptance criteria, Non-Goals, NFRs, Open Questions, and feature alignment.
 */
export function auditPrd(prdMarkdown, tasksData = null, options = {}) {
  const raw = String(prdMarkdown || "").replace(/^\uFEFF/, "");
  if (!raw.trim()) {
    return {
      exists: false,
      ok: false,
      ready: false,
      score: 0,
      sectionCount: 0,
      expectedSectionCount: STANDARD_PRD_SECTIONS.length,
      sections: [],
      missingStandardSections: STANDARD_PRD_SECTIONS.map((s) => s.title),
      placeholders: [],
      unresolvedOpenQuestions: [],
      vagueCriteria: [],
      errors: ["PRD.md is missing or empty. Run: node studio.mjs init"],
      warnings: [],
      advisories: [],
      checks: {
        hasBusinessGoals: false,
        hasBackgroundOpportunity: false,
        hasUsersRoles: false,
        hasNonGoals: false,
        hasAssumptionsDependencies: false,
        hasOpenQuestionsResolved: false,
        hasAcceptanceCriteria: false,
        hasRequirementIds: false,
        hasNoVagueCriteria: false,
        hasVisualDesign: false,
        hasArchitectureSecurity: false,
        hasNonFunctionalRequirements: false,
        hasMeasurableNfrs: false,
        hasMilestonesRisks: false,
        featureAlignment: false,
      },
    };
  }

  const sections = parsePrdSections(raw);
  const errors = [];
  const warnings = [];
  const advisories = [];

  if (sections.length === 0) {
    errors.push("PRD.md has no level-2 chapter headings (## 1. ...).");
  }

  const matchedByKey = new Map();
  const missingStandardSections = [];
  for (const std of STANDARD_PRD_SECTIONS) {
    const found = sections.find((s) => std.pattern.test(s.rawTitle) || std.pattern.test(s.title));
    if (found) matchedByKey.set(std.key, found);
    else missingStandardSections.push(std.title);
  }

  if (missingStandardSections.length > 0) {
    errors.push(`Missing required PRD chapter(s): ${missingStandardSections.join(", ")}`);
  }

  const lines = raw.split(/\r?\n/);
  const placeholders = [];
  let inCodeFence = false;
  let activeSection = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const secMatch = /^##\s+(.+)$/.exec(line);
    if (secMatch) {
      const title = secMatch[1].trim();
      const numMatch = /^(\d+)\.\s*(.+)$/.exec(title);
      activeSection = {
        rawTitle: title,
        slug: slugify(numMatch ? numMatch[2].trim() : title),
      };
      continue;
    }
    const token = findPlaceholderToken(line, lines[i + 1] || "");
    if (token) {
      placeholders.push({
        line: i + 1,
        section: activeSection ? activeSection.rawTitle : "Header",
        sectionSlug: activeSection ? activeSection.slug : "header",
        token,
        snippet: line.trim().slice(0, 90),
      });
    }
  }

  if (placeholders.length > 0) {
    warnings.push(`Found ${placeholders.length} unresolved placeholder(s) (such as '${placeholders[0].token}' on line ${placeholders[0].line}).`);
  }

  const secBodyLen = (key) => {
    const s = matchedByKey.get(key);
    return s ? measureSubstantiveText(stripSectionBody(s.content)) : 0;
  };

  const funcSec = matchedByKey.get("functional-requirements");
  const acSource = funcSec ? funcSec.content : raw;
  const acceptanceMatches = [...acSource.matchAll(/^\s*[-*]\s+\[[ xX]\]\s+(.+)$/gm)]
    .map((m) => m[1].trim())
    .filter((txt) => txt.length > 3 && !/\.\.\.|^(?:TBD|TODO)$/i.test(txt));

  const requirementIdCount = acceptanceMatches.filter((txt) => REQ_ID_RE.test(txt)).length;
  const vagueTerms = Array.isArray(options?.vagueTerms) && options.vagueTerms.length > 0
    ? options.vagueTerms
    : DEFAULT_VAGUE_AC_TERMS;
  const escapedVague = vagueTerms
    .map((t) => String(t || "").trim())
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const vagueRe = escapedVague.length > 0 ? new RegExp(`\\b(${escapedVague.join("|")})\\b`, "gi") : null;
  const vagueCriteria = [];
  if (vagueRe) {
    for (const txt of acceptanceMatches) {
      const txtWithoutId = txt.replace(REQ_ID_RE, "").trim();
      if (/\d|HTTP\s*\d{3}/i.test(txtWithoutId)) continue;
      const matches = [...txtWithoutId.matchAll(vagueRe)].map((m) => m[1].toLowerCase());
      if (matches.length > 0) {
        vagueCriteria.push({ text: txt, terms: [...new Set(matches)] });
      }
    }
  }

  const execSec = matchedByKey.get("executive-summary");
  const execBody = execSec ? stripSectionBody(execSec.content) : "";
  const bgSubBlock = execBody ? extractLabeledSubBlock(execBody, /background|business\s+opportunity|why\s+now/i) : null;
  const hasBackgroundOpportunity = Boolean(bgSubBlock && measureSubstantiveText(bgSubBlock) >= 15);

  const scopeSec = matchedByKey.get("scope-non-goals");
  const scopeBody = scopeSec ? stripSectionBody(scopeSec.content) : "";
  const nonGoalsSubBlock = scopeBody ? extractLabeledSubBlock(scopeBody, /explicit\s+non-goals|non-goals?|out\s+of\s+scope/i) : null;
  let hasNonGoals = false;
  if (nonGoalsSubBlock !== null) {
    hasNonGoals = measureSubstantiveText(nonGoalsSubBlock) >= 12;
  } else if (scopeSec) {
    const ngLines = scopeBody
      .split(/\r?\n/)
      .filter((l) => /non-goals?|out\s+of\s+scope|deferred|excluded/i.test(l))
      .join("\n");
    hasNonGoals = Boolean(ngLines && measureSubstantiveText(ngLines) >= 15);
  }
  const assumptionsSubBlock = scopeBody ? extractLabeledSubBlock(scopeBody, /assumptions|constraints|dependencies/i) : null;
  const hasAssumptionsDependencies = Boolean(assumptionsSubBlock && measureSubstantiveText(assumptionsSubBlock) >= 15);

  const oqSubBlock = scopeBody ? extractLabeledSubBlock(scopeBody, /open\s+questions?/i) : null;
  const unresolvedOpenQuestions = [];
  if (oqSubBlock) {
    for (const oqLine of oqSubBlock.split(/\r?\n/)) {
      const m = /^\s*[-*]\s+\[\s\]\s+(.+)$/.exec(oqLine);
      if (m) unresolvedOpenQuestions.push(m[1].trim());
    }
  }
  const hasOpenQuestionsResolved = unresolvedOpenQuestions.length === 0;

  const archSec = matchedByKey.get("architecture-security");
  const archBody = archSec ? stripSectionBody(archSec.content) : "";
  const nfrSubBlock = archBody ? extractLabeledSubBlock(archBody, /non-?functional\s+requirements?|nfrs?/i) : null;
  const hasNonFunctionalRequirements = Boolean(nfrSubBlock && measureSubstantiveText(nfrSubBlock) >= 15);
  const hasMeasurableNfrs = Boolean(hasNonFunctionalRequirements && MEASURABLE_NFR_RE.test(nfrSubBlock));

  const features = Array.isArray(tasksData?.features) ? tasksData.features : [];
  const lowerPrd = raw.toLowerCase();
  const missingFeatures = features
    .filter((f) => {
      const idMatch = f?.id && lowerPrd.includes(String(f.id).toLowerCase());
      const nameMatch = f?.name && lowerPrd.includes(String(f.name).toLowerCase());
      const titleMatch = f?.title && lowerPrd.includes(String(f.title).toLowerCase());
      return !idMatch && !nameMatch && !titleMatch;
    })
    .map((f) => f.name || f.title || f.id);

  const hasUi = options?.hasUi !== undefined ? Boolean(options.hasUi) : (tasksData?.hasUi !== false);
  const checks = {
    hasBusinessGoals: secBodyLen("executive-summary") >= 20,
    hasBackgroundOpportunity,
    hasUsersRoles: secBodyLen("users-roles") >= 15,
    hasNonGoals,
    hasAssumptionsDependencies,
    hasOpenQuestionsResolved,
    hasAcceptanceCriteria: acceptanceMatches.length > 0,
    hasRequirementIds: requirementIdCount > 0,
    hasNoVagueCriteria: vagueCriteria.length === 0,
    hasVisualDesign: !hasUi || secBodyLen("ux-visual-design") >= 15,
    hasArchitectureSecurity: secBodyLen("architecture-security") >= 20,
    hasNonFunctionalRequirements,
    hasMeasurableNfrs,
    hasMilestonesRisks: secBodyLen("milestones-risks") >= 15,
    featureAlignment: missingFeatures.length === 0,
  };

  if (!checks.hasBusinessGoals && matchedByKey.has("executive-summary")) {
    warnings.push("Chapter 1 (Executive Summary & Business Goals) still needs concrete problem and KPI details.");
  }
  if (!checks.hasNonGoals && matchedByKey.has("scope-non-goals")) {
    warnings.push("Chapter 3 (Scope & Non-Goals) must list concrete Non-Goals to prevent scope creep.");
  }
  if (unresolvedOpenQuestions.length > 0) {
    warnings.push(`Chapter 3 has ${unresolvedOpenQuestions.length} unresolved Open Question(s) (resolve or check off before Stage 2A).`);
  }
  if (!checks.hasAcceptanceCriteria) {
    warnings.push("No concrete acceptance criteria checklist items (- [ ] ...) found in Chapter 4.");
  }
  if (nfrSubBlock !== null && (!hasNonFunctionalRequirements || !hasMeasurableNfrs)) {
    warnings.push("Chapter 6 Non-Functional Requirements must include measurable targets or verifiable standards (e.g., ms, %, WCAG, TLS 1.3).");
  }
  if (missingFeatures.length > 0) {
    warnings.push(`Roadmap features missing from PRD text: ${missingFeatures.slice(0, 5).join(", ")}${missingFeatures.length > 5 ? "..." : ""}.`);
  }

  if (matchedByKey.has("executive-summary") && !checks.hasBackgroundOpportunity) {
    advisories.push("Chapter 1 is missing a Background & Business Opportunity note explaining why this is needed now.");
  }
  if (matchedByKey.has("scope-non-goals") && !checks.hasAssumptionsDependencies) {
    advisories.push("Chapter 3 is missing Assumptions, Constraints & Dependencies.");
  }
  if (checks.hasAcceptanceCriteria && !checks.hasRequirementIds) {
    advisories.push("Chapter 4 Acceptance Criteria lack stable IDs (for example F1-AC1) for test traceability.");
  }
  if (matchedByKey.has("architecture-security") && nfrSubBlock === null) {
    advisories.push("Chapter 6 is missing a measurable Non-Functional Requirements (NFR) sub-section.");
  }
  if (vagueCriteria.length > 0) {
    const firstTerms = [...new Set(vagueCriteria.flatMap((v) => v.terms))].slice(0, 3).join(", ");
    advisories.push(`Chapter 4 has ${vagueCriteria.length} vague acceptance criterion(a) using unmeasured term(s) (${firstTerms}); add numeric targets or observable states.`);
  }

  const thinPenalty = [
    checks.hasBusinessGoals,
    checks.hasUsersRoles,
    checks.hasVisualDesign,
    checks.hasArchitectureSecurity,
    checks.hasMilestonesRisks,
  ].filter((ok) => !ok).length * 4;

  const missingRigorPenalty =
    (checks.hasBackgroundOpportunity ? 0 : 2) +
    (checks.hasAssumptionsDependencies ? 0 : 2) +
    (checks.hasRequirementIds ? 0 : 2) +
    (checks.hasNonFunctionalRequirements ? 0 : 2);

  const rawScore =
    100 -
    Math.min(40, missingStandardSections.length * 10) -
    Math.min(28, placeholders.length * 4) -
    (checks.hasAcceptanceCriteria ? 0 : 10) -
    (checks.hasNonGoals ? 0 : 10) -
    (checks.featureAlignment ? 0 : 8) -
    thinPenalty -
    Math.min(12, unresolvedOpenQuestions.length * 4) -
    (nfrSubBlock !== null && !hasMeasurableNfrs ? 8 : 0) -
    Math.min(12, vagueCriteria.length * 4) -
    missingRigorPenalty;

  const score = Math.max(0, Math.min(100, rawScore));
  const ok = errors.length === 0;
  const ready = errors.length === 0 && warnings.length === 0;
  const scopeSlug = scopeSec ? scopeSec.slug : "";
  const funcSlug = funcSec ? funcSec.slug : "";

  return {
    exists: true,
    ok,
    ready,
    score,
    sectionCount: sections.length,
    expectedSectionCount: STANDARD_PRD_SECTIONS.length,
    sections: sections.map(({ content, ...meta }) => ({
      ...meta,
      chars: content.length,
      placeholderCount: placeholders.filter((p) => p.sectionSlug === meta.slug).length,
      openQuestionCount: meta.slug === scopeSlug ? unresolvedOpenQuestions.length : 0,
      vagueCount: meta.slug === funcSlug ? vagueCriteria.length : 0,
    })),
    missingStandardSections,
    placeholders,
    unresolvedOpenQuestions,
    vagueCriteria,
    errors,
    warnings,
    advisories,
    checks,
  };
}

function readReplacementText(paths, flags) {
  if (typeof flags.file === "string" && flags.file.trim()) {
    const filePath = isAbsolute(flags.file) ? flags.file : join(paths.root, flags.file);
    if (!existsSync(filePath)) failExit(`PRD revision content file not found: ${filePath}`);
    return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").trim();
  }
  if (typeof flags.content === "string" && flags.content.trim()) {
    return flags.content.trim();
  }
  failExit('Provide revision text with --content "..." or --file <path>.');
}

function appendPrdRevision(paths, entry) {
  const history = readOptionalJson(paths.prdRevisions, { version: 1, updatedAt: nowIso(), entries: [] });
  if (!Array.isArray(history.entries)) history.entries = [];
  history.version = 1;
  history.updatedAt = nowIso();
  history.entries.push({
    id: `rev-${history.entries.length + 1}`,
    at: nowIso(),
    ...entry,
  });
  writeFileSync(paths.prdRevisions, JSON.stringify(history, null, 2) + "\n", "utf8");
  return history;
}

/**
 * Applies a targeted chapter revision or appends a new custom chapter to PRD.md,
 * while logging the change to .studio/prd-revisions.json.
 */
export function revisePrdSection(paths, prdPath, options) {
  const raw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");
  const sections = parsePrdSections(raw);
  const lines = raw.split(/\r?\n/);

  if (options.mode === "revise") {
    const query = String(options.target || "").trim().toLowerCase();
    if (!query) failExit("Specify which PRD chapter to revise, e.g.: prd --revise 3 --content \"...\"");

    let targetSection = sections.find((s) => String(s.index) === query || s.slug === query);
    if (!targetSection) {
      const partial = sections.filter((s) => s.slug.includes(query) || s.rawTitle.toLowerCase().includes(query));
      if (partial.length === 1) targetSection = partial[0];
      else if (partial.length > 1) {
        failExit(`Multiple PRD chapters match '${options.target}': ${partial.map((s) => s.rawTitle).join(", ")}. Use the chapter number instead.`);
      }
    }
    if (!targetSection) {
      failExit(`PRD chapter '${options.target}' not found. Run: prd --outline`);
    }

    const oldHeading = targetSection.rawTitle;
    let nextHeading = oldHeading;
    if (typeof options.title === "string" && options.title.trim()) {
      const customTitle = options.title.trim();
      const numMatch = /^(\d+\.\s*)/.exec(oldHeading);
      nextHeading = /^\d+\./.test(customTitle) || !numMatch ? customTitle : `${numMatch[1]}${customTitle}`;
    }

    const cleanBody = options.content.replace(/^##\s+.*\r?\n+/, "").trim();
    const before = lines.slice(0, targetSection.startLine - 1);
    const after = lines.slice(targetSection.endLine);
    const updated = [...before, `## ${nextHeading}`, cleanBody, "", ...after]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n";

    if (readPrdVersions(paths).versions.length === 0) {
      syncPrdVersions(paths, raw, {
        source: "baseline",
        note: "Initial PRD before revision",
        tasksData: options.tasksData || null,
      });
    }
    writeFileSync(prdPath, updated, "utf8");
    const noteText = options.note || `Updated chapter ${targetSection.index}: ${nextHeading}`;
    const history = appendPrdRevision(paths, {
      action: "revise",
      target: nextHeading,
      note: noteText,
    });
    const verSync = syncPrdVersions(paths, updated, {
      source: "revise",
      note: noteText,
      appVersion: options.appVersion,
      tasksData: options.tasksData || null,
    });
    return {
      action: "revise",
      title: nextHeading,
      prdPath,
      revisionCount: history.entries.length,
      versionCount: verSync.versions.length,
      appVersion: verSync.appVersion,
      report: auditPrd(updated, options.tasksData || null),
    };
  }

  if (options.mode === "add") {
    const rawNewTitle = String(options.title || "").trim();
    if (!rawNewTitle) failExit('Specify a title with --add-section "<Chapter Title>".');
    const nextNum = sections.length + 1;
    const heading = /^\d+\./.test(rawNewTitle) ? rawNewTitle : `${nextNum}. ${rawNewTitle}`;
    const cleanBody = options.content.replace(/^##\s+.*\r?\n+/, "").trim();
    const updated = `${raw.trimEnd()}\n\n## ${heading}\n${cleanBody}\n`;

    if (readPrdVersions(paths).versions.length === 0) {
      syncPrdVersions(paths, raw, {
        source: "baseline",
        note: "Initial PRD before revision",
        tasksData: options.tasksData || null,
      });
    }
    writeFileSync(prdPath, updated, "utf8");
    const noteText = options.note || `Added chapter: ${heading}`;
    const history = appendPrdRevision(paths, {
      action: "add-section",
      target: heading,
      note: noteText,
    });
    const verSync = syncPrdVersions(paths, updated, {
      source: "add-section",
      note: noteText,
      appVersion: options.appVersion,
      tasksData: options.tasksData || null,
    });
    return {
      action: "add-section",
      title: heading,
      prdPath,
      revisionCount: history.entries.length,
      versionCount: verSync.versions.length,
      appVersion: verSync.appVersion,
      report: auditPrd(updated, options.tasksData || null),
    };
  }

  failExit("Unknown PRD revision mode.");
}

export function cmdPrd(paths, flags, helpers = {}) {
  const prdPath = resolvePrdPath(paths);
  if (!prdPath) {
    if (flags.check && flags.json) {
      const missingReport = auditPrd("");
      console.log(formatJsonOutput(missingReport));
      process.exit(1);
    }
    failExit(`PRD not found at ${paths.dirName}/${PRD_FILE} or docs/${PRD_FILE}.`);
  }

  const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;

  if (flags.versions) {
    const rawForVer = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");
    const verSync = syncPrdVersions(paths, rawForVer, { tasksData, source: "cli" });
    const out = {
      appVersion: verSync.appVersion,
      total: verSync.versions.length,
      versions: verSync.versions.map(({ markdown, ...meta }) => ({
        ...meta,
        chars: String(markdown || "").length,
      })),
    };
    if (flags.json) {
      console.log(formatJsonOutput(out));
      return;
    }
    printVisualCard("PRD VERSION HISTORY", prdPath, [
      `Current Version : Version ${out.appVersion}`,
      `Total Versions  : ${out.total}`,
      ...out.versions.slice(-10).map((v) => `Version ${v.appVersion} · ${v.summary}`),
    ]);
    return;
  }

  if (flags.history) {
    const history = readOptionalJson(paths.prdRevisions, { version: 1, updatedAt: null, entries: [] });
    if (flags.json) {
      console.log(formatJsonOutput(history));
      return;
    }
    const entries = Array.isArray(history.entries) ? history.entries : [];
    printVisualCard("PRD REVISION HISTORY", prdPath, [
      `Total Revisions : ${entries.length}`,
      ...(entries.slice(-10).map((e) => `${e.at} · [${e.action}] ${e.target}${e.note ? ` — ${e.note}` : ""}`)),
    ]);
    return;
  }

  if (typeof flags.revise === "string" || typeof flags["add-section"] === "string") {
    const body = readReplacementText(paths, flags);
    const appVerFlag = typeof flags["app-version"] === "string" ? flags["app-version"] : (typeof flags.version === "string" ? flags.version : "");
    const res = revisePrdSection(paths, prdPath, {
      mode: typeof flags.revise === "string" ? "revise" : "add",
      target: typeof flags.revise === "string" ? flags.revise : "",
      title: typeof flags["add-section"] === "string" ? flags["add-section"] : (typeof flags.title === "string" ? flags.title : ""),
      content: body,
      note: typeof flags.note === "string" ? flags.note : "",
      appVersion: appVerFlag,
      tasksData,
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput(res));
      return;
    }
    printVisualCard("PRD REVISED", res.title, [
      `Action      : ${res.action}`,
      `PRD Version : Version ${res.appVersion}`,
      `Revisions   : ${res.revisionCount} recorded`,
      `PRD Score   : ${res.report.score}/100 (${res.report.ready ? "Ready" : `${res.report.warnings.length} warning(s)`})`,
    ]);
    return;
  }

  const raw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");

  if (flags.check) {
    const report = auditPrd(raw, tasksData);
    if (flags.json) {
      console.log(formatJsonOutput(report));
    } else {
      const lines = [
        `Completeness : ${report.score}/100 (${report.sectionCount}/${report.expectedSectionCount} PRD chapters)`,
        `Status       : ${report.ready ? "READY FOR PLANNING SIGN-OFF" : report.ok ? "DRAFT (needs details)" : "INCOMPLETE"}`,
      ];
      for (const e of report.errors) lines.push(`ERROR: ${e}`);
      for (const w of report.warnings) lines.push(`WARN : ${w}`);
      for (const a of (report.advisories || [])) lines.push(`INFO : ${a}`);
      printVisualCard("PRD COMPLETENESS CHECK", prdPath, lines);
    }
    if (!report.ok || (flags.strict && !report.ready)) {
      process.exit(1);
    }
    return;
  }

  const sections = parsePrdSections(raw);

  if (flags.outline) {
    if (flags.json) {
      console.log(formatJsonOutput(sections.map(({ content, ...meta }) => ({ ...meta, chars: content.length }))));
      return;
    }
    console.log(`PRD Outline (${prdPath}):`);
    for (const s of sections) {
      console.log(`  ${s.index}. ${s.rawTitle} [slug: ${s.slug}] (${s.content.length} chars, L${s.startLine}-${s.endLine})`);
    }
    return;
  }

  if (typeof flags.section === "string") {
    const picks = flags.section.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const matched = sections.filter((s) =>
      picks.some((p) => String(s.index) === p || s.slug === p || s.slug.includes(p)),
    );
    if (matched.length === 0) {
      failExit(`Section '${flags.section}' not found. Check with: prd --outline`);
    }
    for (const m of matched) {
      console.log(m.content);
      console.log("");
    }
    return;
  }

  console.log(raw);
}
