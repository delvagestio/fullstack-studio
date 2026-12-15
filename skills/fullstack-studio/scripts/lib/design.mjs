import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative } from "node:path";
import { failExit, nowIso, printVisualCard, readOptionalJson, RESOURCES_DIR } from "./common.mjs";

function formatTokenName(raw) {
  return String(raw || "")
    .replace(/^--+/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function expandShortHex(hex) {
  const clean = String(hex || "").trim();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toUpperCase();
  }
  return clean.slice(0, 7).toUpperCase();
}

/**
 * Extracts CSS custom-property colors, Tailwind theme colors, and font families from an existing repository.
 */
export function detectDesignTokensFromCode(paths) {
  const candidateDirs = [paths.root];
  for (const d of ["frontend", "web", "client"]) {
    const sub = join(paths.root, d);
    if (existsSync(sub)) candidateDirs.push(sub);
  }
  const appsDir = join(paths.root, "apps");
  if (existsSync(appsDir)) {
    for (const ent of readdirSync(appsDir, { withFileTypes: true })) {
      if (ent.isDirectory()) candidateDirs.push(join(appsDir, ent.name));
    }
  }

  const cssFiles = ["src/index.css", "src/globals.css", "src/app/globals.css", "app/globals.css", "styles/globals.css", "src/styles.css", "src/App.css", "index.css"];
  const twFiles = ["tailwind.config.ts", "tailwind.config.js", "tailwind.config.mjs", "tailwind.config.cjs"];

  const sources = [];
  const colors = [];
  const seenColorKeys = new Set();
  const fonts = [];
  const seenFonts = new Set();
  const genericFonts = new Set(["sans-serif", "serif", "monospace", "system-ui", "inherit", "initial", "ui-sans-serif", "ui-serif", "ui-monospace"]);

  const pushColor = (name, hex, rel) => {
    const cleanHex = expandShortHex(hex);
    if (!/^#[0-9A-F]{6}$/.test(cleanHex)) return;
    const key = `${name.toLowerCase()}@${cleanHex}`;
    if (seenColorKeys.has(key) || colors.length >= 12) return;
    seenColorKeys.add(key);
    colors.push({ name, hex: cleanHex, role: `Detected from ${rel}` });
  };

  const pushFont = (rawFontList) => {
    for (const part of String(rawFontList || "").split(",")) {
      const clean = part.trim().replace(/^["']|["']$/g, "");
      if (!clean || clean.startsWith("var(") || genericFonts.has(clean.toLowerCase())) continue;
      if (!seenFonts.has(clean.toLowerCase())) {
        seenFonts.add(clean.toLowerCase());
        fonts.push(clean);
      }
      break;
    }
  };

  for (const dir of candidateDirs) {
    for (const relCss of cssFiles) {
      const full = join(dir, relCss);
      if (!existsSync(full)) continue;
      const rel = relative(paths.root, full).replace(/\\/g, "/");
      sources.push(rel);
      const raw = readFileSync(full, "utf8").replace(/^\uFEFF/, "");
      for (const m of raw.matchAll(/--([a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) {
        pushColor(formatTokenName(m[1]), m[2], rel);
      }
      for (const fm of raw.matchAll(/(?:--font-[a-zA-Z0-9_-]+|font-family)\s*:\s*([^;{}\r\n]+);/gi)) {
        pushFont(fm[1]);
      }
    }
    for (const relTw of twFiles) {
      const full = join(dir, relTw);
      if (!existsSync(full)) continue;
      const rel = relative(paths.root, full).replace(/\\/g, "/");
      sources.push(rel);
      const raw = readFileSync(full, "utf8").replace(/^\uFEFF/, "");
      for (const m of raw.matchAll(/['"]?([a-zA-Z][a-zA-Z0-9_-]{1,30})['"]?\s*:\s*['"](#[0-9a-fA-F]{3,8})['"]/g)) {
        pushColor(formatTokenName(m[1]), m[2], rel);
      }
      for (const fm of raw.matchAll(/fontFamily[\s\S]{0,200}?:\s*\[([^\]]+)\]/g)) {
        pushFont(fm[1]);
      }
    }
  }

  return {
    sources: [...new Set(sources)],
    colors,
    fonts,
    hasPureBlack: colors.some((c) => c.hex === "#000000"),
  };
}
import { parsePrdSections, resolvePrdPath, slugify } from "./prd.mjs";

const DESIGN_SECTIONS = [
  { key: "theme", title: "1. Visual Theme, Atmosphere & Business Purpose", pattern: /(visual\s+theme|atmosphere|purpose|business)/i },
  { key: "colors", title: "2. Color Palette & Functional Roles", pattern: /(color\s+palette|palette|colors)/i },
  { key: "typography", title: "3. Typography Rules", pattern: /(typography|typeface|fonts?)/i },
  { key: "components", title: "4. Component Stylings & Interactive States", pattern: /(component|buttons?|cards?|states)/i },
  { key: "layout", title: "5. Layout, Rhythm & Mobile Responsiveness", pattern: /(layout|rhythm|responsive|grid|mobile)/i },
  { key: "motion", title: "6. Motion & Micro-Interactions", pattern: /(motion|animation|micro-interaction)/i },
  { key: "guardrails", title: "7. Anti-Slop Guardrails (Never-Do Rules)", pattern: /(anti-slop|anti-pattern|never-do|guardrail|banned)/i },
  { key: "screens", title: "8. Core Screen Inventory & Business Flows (PRD -> Stitch)", pattern: /(core\s+screen|screen\s+inventory|stitch)/i },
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

function normalizeHex(hex) {
  const clean = String(hex || "").trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return "";
}

export function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  return {
    r: Number.parseInt(norm.slice(1, 3), 16),
    g: Number.parseInt(norm.slice(3, 5), 16),
    b: Number.parseInt(norm.slice(5, 7), 16),
  };
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const lin = [rgb.r, rgb.g, rgb.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function isNegatedRuleLine(line) {
  return /\b(?:no|never|banned|forbidden|avoid|do\s+not|don't|without|zero)\b/i.test(line) ||
    /^\s*[-*]\s*\*{0,2}banned\b/i.test(line);
}

function hasEmDashUiCopyViolation(line) {
  if (!line.includes("\u2014")) return false;
  if (/"[^"\n]*\u2014[^"\n]*"/.test(line) || /'[^'\n]*\u2014[^'\n]*'/.test(line)) return true;
  return /^\s*[-*]?\s*(?:\*\*?)?(?:CTA|Headline|Subheadline|Label|Button|Empty\s+State|Error\s+State|Helper\s+Text)\b/i.test(line);
}

/**
 * Extracts color swatches ({ name, hex, role }) from Section 2 or positive color lines.
 */
export function extractDesignPalette(raw) {
  const sections = parsePrdSections(String(raw || ""));
  const colorSec = sections.find((s) => DESIGN_SECTIONS[1].pattern.test(s.rawTitle) || DESIGN_SECTIONS[1].pattern.test(s.title));
  const sourceLines = (colorSec ? colorSec.content : String(raw || "")).split(/\r?\n/);
  const palette = [];
  const seen = new Set();

  for (const line of sourceLines) {
    if (/^\s*>|^\s*##/.test(line)) continue;
    const namedMatch = /^\s*[-*]\s+\*\*([^*]+)\*\*\s*(?:\(\s*`?(#(?:[0-9a-f]{6}|[0-9a-f]{3}))`?\s*\)|`?(#(?:[0-9a-f]{6}|[0-9a-f]{3}))`?)\s*(?:[:\u2014-]+\s*(.+))?$/i.exec(line);
    if (namedMatch) {
      const hex = normalizeHex(namedMatch[2] || namedMatch[3]);
      if (!hex) continue;
      const role = (namedMatch[4] || "").replace(/\s*\(never use[\s\S]*$/i, "").trim();
      const key = `${hex}:${namedMatch[1].trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        palette.push({ name: namedMatch[1].trim(), hex, role });
      }
      continue;
    }
    if (!isNegatedRuleLine(line)) {
      for (const m of line.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
        const hex = normalizeHex(m[0]);
        if (hex && !palette.some((p) => p.hex === hex)) {
          palette.push({ name: hex, hex, role: "" });
        }
      }
    }
  }
  return palette;
}

function evaluateContrastChecks(palette) {
  const bgItems = [];
  const fgItems = [];
  const bgRe = /\b(?:canvas|background|bg|surface|card|page|shell)\b/;
  const fgRe = /\b(?:ink|text|foreground|copy|body|heading|primary\s+copy|muted)\b/;
  for (const item of palette) {
    const nameLower = String(item.name || "").toLowerCase();
    const roleLower = String(item.role || "").toLowerCase();
    if (fgRe.test(nameLower)) {
      fgItems.push(item);
    } else if (bgRe.test(nameLower)) {
      bgItems.push(item);
    } else if (bgRe.test(roleLower)) {
      bgItems.push(item);
    } else if (fgRe.test(roleLower)) {
      fgItems.push(item);
    }
  }

  const checks = [];
  const seenPairs = new Set();
  for (const fg of fgItems) {
    for (const bg of bgItems.slice(0, 2)) {
      const key = `${fg.hex}->${bg.hex}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      const ratio = Number(contrastRatio(fg.hex, bg.hex).toFixed(2));
      const isPrimaryInk = /\b(?:primary\s+ink|pure\s+ink|ink|foreground|body|text)\b/i.test(`${fg.name} ${fg.role}`) &&
        !/\b(?:muted|secondary|placeholder|disabled)\b/i.test(`${fg.name} ${fg.role}`);
      checks.push({
        fgName: fg.name,
        fgHex: fg.hex,
        bgName: bg.name,
        bgHex: bg.hex,
        ratio,
        passesAA: ratio >= 4.5,
        passesLargeAA: ratio >= 3.0,
        isPrimaryPair: isPrimaryInk,
      });
    }
  }
  return checks;
}

/**
 * Audits DESIGN.md readiness for Google Stitch push, business alignment, WCAG contrast, and anti-slop quality gates.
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
      palette: [],
      contrastChecks: [],
      placeholders: [],
      slopViolations: [],
      warnings: [],
      advisories: [],
      errors: ["DESIGN.md not found or empty. Run: node studio.mjs design --init"],
      checks: { hasBusinessPurpose: false, hasVisualReferences: false, usesDefaultTemplatePalette: false, hasWcagContrast: false, hasMobileReflow: false },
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
      if (hasEmDashUiCopyViolation(line)) {
        slopViolations.push({
          line: i + 1,
          id: "em-dash-ui-copy",
          label: "Em dash character in UI copy",
          snippet: line.trim().slice(0, 90),
        });
      }
    }
  }

  const palette = extractDesignPalette(raw);
  const contrastChecks = evaluateContrastChecks(palette);
  const failedPrimaryContrast = contrastChecks.filter((c) => c.isPrimaryPair && !c.passesAA);
  const failedSecondaryContrast = contrastChecks.filter((c) => !c.isPrimaryPair && !c.passesAA);

  for (const fc of failedPrimaryContrast) {
    errors.push(`WCAG AA contrast failure: ${fc.fgName} (${fc.fgHex}) on ${fc.bgName} (${fc.bgHex}) is ${fc.ratio}:1 (minimum 4.5:1 required).`);
  }
  for (const sc of failedSecondaryContrast) {
    warnings.push(`Low secondary contrast: ${sc.fgName} (${sc.fgHex}) on ${sc.bgName} (${sc.bgHex}) is ${sc.ratio}:1 (recommended >= 4.5:1 for body/metadata text).`);
  }

  const sec1 = sections.find((s) => DESIGN_SECTIONS[0].pattern.test(s.rawTitle) || DESIGN_SECTIONS[0].pattern.test(s.title));
  const sec1Body = sec1 ? sec1.content.replace(/^##\s+.*\r?\n?/, "") : "";
  const hasBusinessPurpose = Boolean(
    sec1Body &&
      (/\b(?:business|conversion|persona|trust|revenue|operational|kpi|workflow|checkout|retention|efficiency)\b/i.test(sec1Body) ||
        sec1Body.replace(/\.\.\./g, "").trim().length >= 120),
  );
  const hasVisualReferences = Boolean(
    sec1Body &&
      /(visual\s+references?|anti-references?|likes|dislikes|reference\s+apps?)/i.test(sec1Body) &&
      sec1Body.replace(/\.\.\./g, "").trim().length >= 80,
  );
  const sec8 = sections.find((s) => DESIGN_SECTIONS[7].pattern.test(s.rawTitle) || DESIGN_SECTIONS[7].pattern.test(s.title));
  const sec8Body = sec8 ? sec8.content.replace(/^##\s+.*\r?\n?/, "") : "";
  const hasGenericScreenScaffold = /clear primary CTA, business outcome check, and loading\/empty\/error states/i.test(sec8Body);
  const defaultTemplateHexes = ["#F8FAFC", "#FFFFFF", "#0F172A", "#475569", "#E2E8F0"];
  const usesDefaultTemplatePalette = defaultTemplateHexes.every((h) => hexSet.has(h)) && hexSet.size <= 6;
  const hasWcagContrast = /(wcag|4\.5:1|contrast)/i.test(raw) && failedPrimaryContrast.length === 0;
  const hasMobileReflow = /(44px|768px|mobile|responsive)/i.test(raw);
  const advisories = [];

  if (!hasBusinessPurpose) {
    warnings.push("Section 1 should state a clear business goal, target persona fit, or user trust signal aligned with PRD Chapters 1-2.");
  }
  if (!hasVisualReferences) {
    advisories.push("Section 1 is missing Visual References (Likes) and Anti-References (Dislikes) from the Stage 1C design interview.");
  }
  if (usesDefaultTemplatePalette) {
    advisories.push("Section 2 retains all 5 default template palette hexes; confirm colors were chosen intentionally during the design interview.");
  }
  if (hexSet.size < 4) {
    warnings.push(`Color palette defines only ${hexSet.size} hex value(s); include at least 4 (background, surface, ink, muted/border, accent).`);
  }
  if (!/(wcag|4\.5:1|contrast)/i.test(raw)) {
    warnings.push("Missing explicit WCAG AA contrast guidance (4.5:1 normal text).");
  }
  if (!hasMobileReflow) {
    warnings.push("Missing mobile reflow (< 768px) or minimum 44px tap-target rules.");
  }
  if (placeholders.length > 0) {
    warnings.push(`DESIGN.md contains ${placeholders.length} unresolved placeholder(s) (first on line ${placeholders[0].line}).`);
  }
  if (slopViolations.length > 0) {
    errors.push(`Anti-slop rule violation on line ${slopViolations[0].line}: ${slopViolations[0].label}.`);
  }
  if (hasGenericScreenScaffold) {
    warnings.push("Section 8 still contains generic auto-generated screen text; customize each screen's layout priority and primary CTA from the design interview.");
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
        Math.min(20, failedPrimaryContrast.length * 15) -
        (hexSet.size < 4 ? 10 : 0) -
        (hasBusinessPurpose ? 0 : 8) -
        (hasGenericScreenScaffold ? 10 : 0) -
        (hasVisualReferences ? 0 : 4) -
        (usesDefaultTemplatePalette ? 4 : 0),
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
    palette,
    contrastChecks,
    placeholders,
    slopViolations,
    warnings,
    advisories,
    errors,
    checks: {
      hasBusinessPurpose,
      hasVisualReferences,
      usesDefaultTemplatePalette,
      hasWcagContrast,
      hasMobileReflow,
    },
  };
}

function buildDesignMdFromPrd(paths, projectName) {
  const tplPath = join(RESOURCES_DIR, "design-md-template.md");
  const baseTpl = existsSync(tplPath)
    ? readFileSync(tplPath, "utf8").replace(/^\uFEFF/, "")
    : "# Design System: <Project Name>\n\n## 1. Visual Theme, Atmosphere & Business Purpose\n- **Business & Conversion Goal:** ...\n";

  let out = baseTpl.replace(/<Project Name>/g, projectName);
  const detected = detectDesignTokensFromCode(paths);
  if (detected.colors.length >= 2) {
    const tokenLines = detected.colors
      .map((c) => `- **${c.name}** (\`${c.hex}\`): ${c.role}`)
      .join("\n");
    out = out.replace(
      /(## 2\. Color Palette & Functional Roles[^\r\n]*\r?\n)/,
      `$1### Detected Existing Theme Tokens\n${tokenLines}\n`,
    );
  }
  if (detected.fonts.length > 0) {
    out = out.replace(
      "- **Display & Headings:** ...",
      `- **Display & Headings:** ${detected.fonts[0]} (auto-detected from codebase)`,
    );
    out = out.replace(
      "- **Body Copy:** ...",
      `- **Body Copy:** ${detected.fonts[1] || detected.fonts[0]} (minimum \`14px\`/\`1rem\`, line height \`1.55\`, \`65ch\` max measure)`,
    );
  }

  const prdPath = resolvePrdPath(paths);
  if (prdPath) {
    const prdRaw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");
    const featureHeadings = [...prdRaw.matchAll(/^###\s+(.+)$/gm)]
      .map((m) => m[1].replace(/\s*\(`[^`]+`\)\s*/g, " ").trim())
      .filter((h) => !/<Feature Name>/i.test(h))
      .slice(0, 8);
    if (featureHeadings.length > 0) {
      const screenLines = featureHeadings
        .map((h) => `- **${h}**: Target \`DESKTOP\` / \`MOBILE\`; ... (define primary user goal, first-glance metric, main CTA, and loading/empty/error states)`)
        .join("\n");
      out = out.replace(/## 8\. Core Screen Inventory[^\r\n]*\r?\n-\s*\.\.\.[^\r\n]*/, `## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)\n${screenLines}`);
    }
  }
  return out;
}

function readDesignReplacementText(paths, flags) {
  if (typeof flags.file === "string" && flags.file.trim()) {
    const filePath = isAbsolute(flags.file) ? flags.file : join(paths.root, flags.file);
    if (!existsSync(filePath)) failExit(`DESIGN.md revision content file not found: ${filePath}`);
    return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").trim();
  }
  if (typeof flags.content === "string" && flags.content.trim()) {
    return flags.content.trim();
  }
  failExit('Provide revision text with --content "..." or --file <path>.');
}

function appendDesignRevision(paths, entry) {
  const history = readOptionalJson(paths.designRevisions, { version: 1, updatedAt: nowIso(), entries: [] });
  if (!Array.isArray(history.entries)) history.entries = [];
  history.version = 1;
  history.updatedAt = nowIso();
  history.entries.push({
    id: `drev-${history.entries.length + 1}`,
    at: nowIso(),
    ...entry,
  });
  writeFileSync(paths.designRevisions, JSON.stringify(history, null, 2) + "\n", "utf8");
  return history;
}

/**
 * Updates a targeted DESIGN.md section by index or slug and logs the change to .studio/design-revisions.json.
 */
export function reviseDesignSection(paths, designPath, options) {
  const raw = readFileSync(designPath, "utf8").replace(/^\uFEFF/, "");
  const sections = parsePrdSections(raw);
  const lines = raw.split(/\r?\n/);
  const query = String(options.target || "").trim().toLowerCase();
  if (!query) failExit('Specify which DESIGN.md section to revise, e.g.: design --revise 2 --content "..."');

  let targetSection = sections.find((s) => String(s.index) === query || s.slug === query);
  if (!targetSection) {
    const partial = sections.filter((s) => s.slug.includes(query) || s.rawTitle.toLowerCase().includes(query));
    if (partial.length === 1) targetSection = partial[0];
    else if (partial.length > 1) {
      failExit(`Multiple DESIGN.md sections match '${options.target}': ${partial.map((s) => s.rawTitle).join(", ")}. Use the section number instead.`);
    }
  }
  if (!targetSection) {
    failExit(`DESIGN.md section '${options.target}' not found. Run: design --outline`);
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

  writeFileSync(designPath, updated, "utf8");
  const history = appendDesignRevision(paths, {
    action: "revise",
    target: nextHeading,
    note: options.note || `Updated DESIGN.md section ${targetSection.index}: ${nextHeading}`,
  });
  return { action: "revise", title: nextHeading, path: designPath, revisionCount: history.entries.length, report: auditDesignMd(updated) };
}

export function cmdDesign(paths, flags, helpers = {}) {
  const existingPath = findDesignMdPath(paths);

  if (flags.detect) {
    const detected = detectDesignTokensFromCode(paths);
    if (flags.json) {
      console.log(JSON.stringify(detected, null, 2));
      return;
    }
    printVisualCard("DESIGN TOKENS DETECTED", `${detected.colors.length} color(s) · ${detected.fonts.length} font(s)`, [
      `Sources : ${detected.sources.length > 0 ? detected.sources.join(", ") : "None found"}`,
      ...detected.colors.slice(0, 6).map((c) => `  - ${c.name}: ${c.hex} (${c.role})`),
      ...(detected.fonts.length > 0 ? [`Fonts   : ${detected.fonts.join(", ")}`] : []),
    ]);
    return;
  }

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
      `Readiness: ${report.score}/100 (fill business goal, accent hex, and typography before Stitch push)`,
      `Next     : node studio.mjs design --check`,
    ]);
    return;
  }

  if (flags.history) {
    const history = readOptionalJson(paths.designRevisions, { version: 1, updatedAt: null, entries: [] });
    if (flags.json) {
      console.log(JSON.stringify(history, null, 2));
      return;
    }
    const entries = Array.isArray(history.entries) ? history.entries : [];
    printVisualCard("DESIGN.MD REVISION HISTORY", existingPath || paths.designMdRoot, [
      `Total Revisions : ${entries.length}`,
      ...(entries.slice(-10).map((e) => `${e.at} · [${e.action}] ${e.target}${e.note ? ` — ${e.note}` : ""}`)),
    ]);
    return;
  }

  if (typeof flags.revise === "string") {
    if (!existingPath) failExit("DESIGN.md not found. Run: node studio.mjs design --init");
    const body = readDesignReplacementText(paths, flags);
    const res = reviseDesignSection(paths, existingPath, {
      target: flags.revise,
      title: typeof flags.title === "string" ? flags.title : "",
      content: body,
      note: typeof flags.note === "string" ? flags.note : "",
    });
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    printVisualCard("DESIGN.MD REVISED", res.title, [
      `Location  : ${res.path}`,
      `Revisions : ${res.revisionCount} recorded`,
      `Score     : ${res.report.score}/100 (${res.report.ready ? "Ready for Stitch" : `${res.report.warnings.length} warning(s)`})`,
    ]);
    return;
  }

  const prdPath = resolvePrdPath(paths);
  const prdMarkdown = prdPath ? readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "") : "";
  const designMd = existingPath ? readFileSync(existingPath, "utf8").replace(/^\uFEFF/, "") : "";

  if (flags.outline) {
    if (!existingPath) failExit("DESIGN.md not found. Run: node studio.mjs design --init");
    const sections = parsePrdSections(designMd);
    if (flags.json) {
      console.log(JSON.stringify(sections.map(({ content, ...meta }) => ({ ...meta, chars: content.length })), null, 2));
      return;
    }
    console.log(`DESIGN.md Outline (${existingPath}):`);
    for (const s of sections) {
      console.log(`  ${s.index}. ${s.rawTitle} [slug: ${s.slug}] (${s.content.length} chars, L${s.startLine}-${s.endLine})`);
    }
    return;
  }

  const report = auditDesignMd(designMd, prdMarkdown);

  if (flags.check || !existingPath) {
    if (flags.json) {
      console.log(JSON.stringify({ path: existingPath, ...report }, null, 2));
    } else {
      const lines = [
        `Score   : ${report.score}/100 (${report.sectionCount}/8 sections, ${report.hexCount} palette hex codes)`,
        `Contrast: ${report.contrastChecks.length} hex pair(s) checked (${report.contrastChecks.filter((c) => !c.passesAA).length} below 4.5:1)`,
        `Status  : ${report.ready ? "READY FOR STITCH MCP PUSH" : report.ok ? "DRAFT (customize placeholders before Stitch)" : "BLOCKED"}`,
      ];
      for (const e of report.errors) lines.push(`ERROR: ${e}`);
      for (const w of report.warnings) lines.push(`WARN : ${w}`);
      for (const a of (report.advisories || [])) lines.push(`INFO : ${a}`);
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
