import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { failExit, printVisualCard, RESOURCES_DIR } from "./common.mjs";
import { parsePrdSections, resolvePrdPath } from "./prd.mjs";

const DESIGN_SECTIONS = [
  { key: "theme", title: "1. Visual Theme, Atmosphere & Purpose", pattern: /(visual\s+theme|atmosphere|purpose)/i },
  { key: "colors", title: "2. Color Palette & Functional Roles", pattern: /(color\s+palette|palette|colors)/i },
  { key: "typography", title: "3. Typography Rules", pattern: /(typography|typeface|fonts?)/i },
  { key: "components", title: "4. Component Stylings & Interactive States", pattern: /(component|buttons?|cards?|states)/i },
  { key: "layout", title: "5. Layout, Rhythm & Mobile Responsiveness", pattern: /(layout|rhythm|responsive|grid|mobile)/i },
  { key: "motion", title: "6. Motion & Micro-Interactions", pattern: /(motion|animation|micro-interaction)/i },
  { key: "guardrails", title: "7. Anti-Slop Guardrails (Never-Do Rules)", pattern: /(anti-slop|anti-pattern|never-do|guardrail|banned)/i },
  { key: "screens", title: "8. Core Screen Inventory (PRD -> Stitch)", pattern: /(core\s+screen|screen\s+inventory|stitch)/i },
];

const SLOP_RULES = [
  { id: "pure-black", label: "Pure black #000000 surface/ink", regex: /#000000\b|#000(?![0-9a-f])/i },
  { id: "generic-inter", label: "Generic default Inter/Times font", regex: /\b(?:Inter|Times New Roman)\b/ },
  { id: "fake-metrics", label: "Fabricated metrics or generic placeholder name", regex: /\b(?:99\.99%|99\.98%|Acme|John Doe)\b/i },
  { id: "copy-cliche", label: "Generic AI copywriting cliche", regex: /\b(?:Elevate|Seamless|Unleash|Next-Gen)\b/i },
];

export function findDesignMdPath(paths) {
  const candidates = [paths.designMdRoot, paths.designMdStudio, join(paths.root, "apps", "web", "DESIGN.md")];
  const appsDir = join(paths.root, "apps");
  if (existsSync(appsDir)) {
    for (const d of readdirSync(appsDir, { withFileTypes: true })) {
      if (d.isDirectory()) candidates.push(join(appsDir, d.name, "DESIGN.md"));
    }
  }
  return candidates.find((p) => existsSync(p)) || null;
}

function isNegatedRuleLine(line) {
  return /\b(?:no|never|banned|forbidden|avoid|do\s+not|don't|without|zero)\b/i.test(line) ||
    /^\s*[-*]\s*\*{0,2}banned\b/i.test(line);
}

/**
 * Audits DESIGN.md readiness for Google Stitch push and anti-slop quality gates.
 */
export function auditDesignMd(designMd, prdMarkdown = "") {
  const raw = String(designMd || "").replace(/^\uFEFF/, "");
  if (!raw.trim()) {
    return {
      exists: false,
      ok: false,
      ready: false,
      score: 0,
      sectionCount: 0,
      missingSections: DESIGN_SECTIONS.map((s) => s.title),
      hexCount: 0,
      placeholders: [],
      slopViolations: [],
      warnings: [],
      errors: ["DESIGN.md not found or empty. Run: node studio.mjs design --init"],
    };
  }

  const sections = parsePrdSections(raw);
  const missingSections = [];
  for (const req of DESIGN_SECTIONS) {
    const ok = sections.some((s) => req.pattern.test(s.rawTitle) || req.pattern.test(s.title));
    if (!ok) missingSections.push(req.title);
  }

  const errors = [];
  const warnings = [];
  if (missingSections.length > 0) {
    errors.push(`Missing DESIGN.md section(s): ${missingSections.join(", ")}`);
  }

  const lines = raw.split(/\r?\n/);
  const placeholders = [];
  const slopViolations = [];
  const hexSet = new Set();

  let inGuardrailSection = false;
  let inCodeFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const hMatch = /^##\s+(.+)$/.exec(line);
    if (hMatch) {
      inGuardrailSection = /(anti-slop|anti-pattern|never-do|guardrail|banned)/i.test(hMatch[1]);
      continue;
    }
    if (/^\s*>/.test(line)) continue;

    if (/\.\.\.(?:\s|$)/.test(line) || /#XXXXXX/i.test(line) || /\[(?:Project Title|Accent Name|1-10)[^\]]*\]/i.test(line) || /<Project Name>|\b(?:TBD|TODO)\b/i.test(line)) {
      placeholders.push({ line: i + 1, snippet: line.trim().slice(0, 90) });
    }

    if (!inGuardrailSection && !isNegatedRuleLine(line)) {
      for (const hex of line.matchAll(/#[0-9a-f]{6}\b/gi)) {
        hexSet.add(hex[0].toUpperCase());
      }
      for (const rule of SLOP_RULES) {
        if (rule.regex.test(line)) {
          slopViolations.push({ line: i + 1, id: rule.id, label: rule.label, snippet: line.trim().slice(0, 90) });
        }
      }
    }
  }

  if (hexSet.size < 4) {
    warnings.push(`Color palette defines only ${hexSet.size} hex value(s); include at least 4 (background, surface, ink, muted/border, accent).`);
  }
  if (!/(wcag|4\.5:1|contrast)/i.test(raw)) {
    warnings.push("Missing explicit WCAG AA contrast guidance (4.5:1 normal text).");
  }
  if (!/(44px|768px|mobile|responsive)/i.test(raw)) {
    warnings.push("Missing mobile reflow (< 768px) or minimum 44px tap-target rules.");
  }
  if (placeholders.length > 0) {
    warnings.push(`DESIGN.md contains ${placeholders.length} unresolved placeholder(s) (first on line ${placeholders[0].line}).`);
  }
  if (slopViolations.length > 0) {
    errors.push(`Anti-slop rule violation on line ${slopViolations[0].line}: ${slopViolations[0].label}.`);
  }
  if (prdMarkdown && !/##\s+8\./.test(raw)) {
    warnings.push("Verify Core Screen Inventory aligns with PRD functional requirements.");
  }

  const score = Math.max(
    0,
    Math.min(
      100,
      100 -
        Math.min(40, missingSections.length * 10) -
        Math.min(25, placeholders.length * 5) -
        Math.min(30, slopViolations.length * 15) -
        (hexSet.size < 4 ? 10 : 0),
    ),
  );

  return {
    exists: true,
    ok: errors.length === 0,
    ready: errors.length === 0 && warnings.length === 0,
    score,
    sectionCount: sections.length,
    missingSections,
    hexCount: hexSet.size,
    placeholders,
    slopViolations,
    warnings,
    errors,
  };
}

function buildDesignMdFromPrd(paths, projectName) {
  const tplPath = join(RESOURCES_DIR, "design-md-template.md");
  const baseTpl = existsSync(tplPath)
    ? readFileSync(tplPath, "utf8").replace(/^\uFEFF/, "")
    : "# Design System: <Project Name>\n\n## 1. Visual Theme, Atmosphere & Purpose\n- **Product Personality & Mood:** ...\n";

  let out = baseTpl.replace(/<Project Name>/g, projectName);
  const prdPath = resolvePrdPath(paths);
  if (prdPath) {
    const prdRaw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");
    const featureHeadings = [...prdRaw.matchAll(/^###\s+(.+)$/gm)]
      .map((m) => m[1].replace(/\s*\(`[^`]+`\)\s*/g, " ").trim())
      .filter((h) => !/<Feature Name>/i.test(h))
      .slice(0, 8);
    if (featureHeadings.length > 0) {
      const screenLines = featureHeadings.map((h) => `- **${h}** — Confirm target \`DESKTOP\` / \`MOBILE\` layout and all empty/error states before Stitch generation`).join("\n");
      out = out.replace(/## 8\. Core Screen Inventory \(PRD -> Stitch\)\r?\n-\s*\.\.\./, `## 8. Core Screen Inventory (PRD -> Stitch)\n${screenLines}`);
    }
  }
  return out;
}

export function cmdDesign(paths, flags, helpers = {}) {
  const existingPath = findDesignMdPath(paths);

  if (flags.init) {
    const targetPath = flags.studio ? paths.designMdStudio : (existingPath || paths.designMdRoot);
    if (existsSync(targetPath) && !flags.force) {
      failExit(`DESIGN.md already exists at ${targetPath}. Pass --force to overwrite or audit with: design --check`);
    }
    const projectName = typeof flags.name === "string" ? flags.name : basename(paths.root);
    const content = buildDesignMdFromPrd(paths, projectName);
    writeFileSync(targetPath, content, "utf8");
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    const report = auditDesignMd(content);
    if (flags.json) {
      console.log(JSON.stringify({ path: targetPath, report }, null, 2));
      return;
    }
    printVisualCard("DESIGN.MD CREATED", targetPath, [
      `Location : ${targetPath}`,
      `Readiness: ${report.score}/100 (fill brand mood, accent hex, and typography before Stitch push)`,
      `Next     : node studio.mjs design --check`,
    ]);
    return;
  }

  const prdPath = resolvePrdPath(paths);
  const prdMarkdown = prdPath ? readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "") : "";
  const designMd = existingPath ? readFileSync(existingPath, "utf8").replace(/^\uFEFF/, "") : "";
  const report = auditDesignMd(designMd, prdMarkdown);

  if (flags.check || !existingPath) {
    if (flags.json) {
      console.log(JSON.stringify({ path: existingPath, ...report }, null, 2));
    } else {
      const lines = [
        `Score   : ${report.score}/100 (${report.sectionCount}/8 sections, ${report.hexCount} palette hex codes)`,
        `Status  : ${report.ready ? "READY FOR STITCH MCP PUSH" : report.ok ? "DRAFT (customize placeholders before Stitch)" : "BLOCKED"}`,
      ];
      for (const e of report.errors) lines.push(`ERROR: ${e}`);
      for (const w of report.warnings) lines.push(`WARN : ${w}`);
      printVisualCard("DESIGN.MD ANTI-SLOP AUDIT", existingPath || paths.designMdRoot, lines);
    }
    if (!report.ok || (flags.strict && !report.ready)) {
      process.exit(1);
    }
    return;
  }

  if (flags.json) {
    console.log(JSON.stringify({ path: existingPath, ...report }, null, 2));
    return;
  }
  console.log(designMd);
}
