import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import {
  failExit,
  nowIso,
  PRD_FILE,
  printVisualCard,
  readOptionalJson,
} from "./common.mjs";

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
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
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

/**
 * Audits PRD.md completeness against the 7 standard business sections,
 * unresolved placeholders, measurable acceptance criteria, Non-Goals, and feature alignment.
 */
export function auditPrd(prdMarkdown, tasksData = null) {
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
      errors: ["PRD.md is missing or empty. Run: node studio.mjs init"],
      warnings: [],
      checks: {
        hasBusinessGoals: false,
        hasUsersRoles: false,
        hasNonGoals: false,
        hasAcceptanceCriteria: false,
        hasVisualDesign: false,
        hasArchitectureSecurity: false,
        hasMilestonesRisks: false,
        featureAlignment: false,
      },
    };
  }

  const sections = parsePrdSections(raw);
  const errors = [];
  const warnings = [];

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
    errors.push(`Missing standard business chapter(s): ${missingStandardSections.join(", ")}`);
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

  const acceptanceMatches = [...raw.matchAll(/^\s*[-*]\s+\[[ xX]\]\s+(.+)$/gm)]
    .map((m) => m[1].trim())
    .filter((txt) => txt.length > 3 && !/\.\.\.|^(?:TBD|TODO)$/i.test(txt));

  const scopeSec = matchedByKey.get("scope-non-goals");
  const scopeBody = scopeSec ? stripSectionBody(scopeSec.content) : "";
  const hasNonGoals = Boolean(
    scopeSec &&
      /non-goals|out of scope/i.test(scopeSec.rawTitle + "\n" + scopeBody) &&
      measureSubstantiveText(scopeBody) >= 20,
  );

  const features = Array.isArray(tasksData?.features) ? tasksData.features : [];
  const lowerPrd = raw.toLowerCase();
  const missingFeatures = features
    .filter((f) => {
      const idMatch = f?.id && lowerPrd.includes(String(f.id).toLowerCase());
      const titleMatch = f?.title && lowerPrd.includes(String(f.title).toLowerCase());
      return !idMatch && !titleMatch;
    })
    .map((f) => f.title || f.id);

  const checks = {
    hasBusinessGoals: secBodyLen("executive-summary") >= 20,
    hasUsersRoles: secBodyLen("users-roles") >= 15,
    hasNonGoals,
    hasAcceptanceCriteria: acceptanceMatches.length > 0,
    hasVisualDesign: secBodyLen("ux-visual-design") >= 15,
    hasArchitectureSecurity: secBodyLen("architecture-security") >= 20,
    hasMilestonesRisks: secBodyLen("milestones-risks") >= 15,
    featureAlignment: missingFeatures.length === 0,
  };

  if (!checks.hasBusinessGoals && matchedByKey.has("executive-summary")) {
    warnings.push("Chapter 1 (Executive Summary & Business Goals) still needs concrete problem and KPI details.");
  }
  if (!checks.hasNonGoals && matchedByKey.has("scope-non-goals")) {
    warnings.push("Chapter 3 (Scope & Non-Goals) must list concrete Non-Goals to prevent scope creep.");
  }
  if (!checks.hasAcceptanceCriteria) {
    warnings.push("No concrete acceptance criteria checklist items (- [ ] ...) found in Chapter 4.");
  }
  if (missingFeatures.length > 0) {
    warnings.push(`Roadmap features missing from PRD text: ${missingFeatures.slice(0, 5).join(", ")}${missingFeatures.length > 5 ? "..." : ""}.`);
  }

  const thinPenalty = [
    checks.hasBusinessGoals,
    checks.hasUsersRoles,
    checks.hasVisualDesign,
    checks.hasArchitectureSecurity,
    checks.hasMilestonesRisks,
  ].filter((ok) => !ok).length * 4;

  const rawScore =
    100 -
    Math.min(40, missingStandardSections.length * 10) -
    Math.min(28, placeholders.length * 4) -
    (checks.hasAcceptanceCriteria ? 0 : 10) -
    (checks.hasNonGoals ? 0 : 10) -
    (checks.featureAlignment ? 0 : 8) -
    thinPenalty;

  const score = Math.max(0, Math.min(100, rawScore));
  const ok = errors.length === 0;
  const ready = errors.length === 0 && warnings.length === 0;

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
    })),
    missingStandardSections,
    placeholders,
    errors,
    warnings,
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

    writeFileSync(prdPath, updated, "utf8");
    const history = appendPrdRevision(paths, {
      action: "revise",
      target: nextHeading,
      note: options.note || `Updated chapter ${targetSection.index}: ${nextHeading}`,
    });
    return { action: "revise", title: nextHeading, prdPath, revisionCount: history.entries.length, report: auditPrd(updated) };
  }

  if (options.mode === "add") {
    const rawNewTitle = String(options.title || "").trim();
    if (!rawNewTitle) failExit('Specify a title with --add-section "<Chapter Title>".');
    const nextNum = sections.length + 1;
    const heading = /^\d+\./.test(rawNewTitle) ? rawNewTitle : `${nextNum}. ${rawNewTitle}`;
    const cleanBody = options.content.replace(/^##\s+.*\r?\n+/, "").trim();
    const updated = `${raw.trimEnd()}\n\n## ${heading}\n${cleanBody}\n`;

    writeFileSync(prdPath, updated, "utf8");
    const history = appendPrdRevision(paths, {
      action: "add-section",
      target: heading,
      note: options.note || `Added chapter: ${heading}`,
    });
    return { action: "add-section", title: heading, prdPath, revisionCount: history.entries.length, report: auditPrd(updated) };
  }

  failExit("Unknown PRD revision mode.");
}

export function cmdPrd(paths, flags, helpers = {}) {
  const prdPath = resolvePrdPath(paths);
  if (!prdPath) {
    if (flags.check && flags.json) {
      const missingReport = auditPrd("");
      console.log(JSON.stringify(missingReport, null, 2));
      process.exit(1);
    }
    failExit(`PRD not found at ${paths.dirName}/${PRD_FILE} or docs/${PRD_FILE}.`);
  }

  if (flags.history) {
    const history = readOptionalJson(paths.prdRevisions, { version: 1, updatedAt: null, entries: [] });
    if (flags.json) {
      console.log(JSON.stringify(history, null, 2));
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
    const res = revisePrdSection(paths, prdPath, {
      mode: typeof flags.revise === "string" ? "revise" : "add",
      target: typeof flags.revise === "string" ? flags.revise : "",
      title: typeof flags["add-section"] === "string" ? flags["add-section"] : (typeof flags.title === "string" ? flags.title : ""),
      content: body,
      note: typeof flags.note === "string" ? flags.note : "",
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    printVisualCard("PRD REVISED", res.title, [
      `Action    : ${res.action}`,
      `Revisions : ${res.revisionCount} recorded`,
      `PRD Score : ${res.report.score}/100 (${res.report.ready ? "Ready" : `${res.report.warnings.length} warning(s)`})`,
    ]);
    return;
  }

  const raw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");

  if (flags.check) {
    const tasksData = typeof helpers.readTasksSafe === "function" ? helpers.readTasksSafe(paths) : null;
    const report = auditPrd(raw, tasksData);
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const lines = [
        `Completeness : ${report.score}/100 (${report.sectionCount}/${report.expectedSectionCount} standard business chapters)`,
        `Status       : ${report.ready ? "READY FOR PLANNING SIGN-OFF" : report.ok ? "DRAFT (needs details)" : "INCOMPLETE"}`,
      ];
      for (const e of report.errors) lines.push(`ERROR: ${e}`);
      for (const w of report.warnings) lines.push(`WARN : ${w}`);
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
      console.log(JSON.stringify(sections.map(({ content, ...meta }) => ({ ...meta, chars: content.length })), null, 2));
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
