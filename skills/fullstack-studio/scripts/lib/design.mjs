import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative } from "node:path";
import { failExit, formatJsonOutput, nowIso, printVisualCard, readOptionalJson, RESOURCES_DIR, writeFileAtomic } from "./common.mjs";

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

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
}

function rgbToHex(r, g, b) {
  const hex = [clampByte(r), clampByte(g), clampByte(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `#${hex}`;
}

function hslToHex(hDeg, sPct, lPct) {
  const h = (((Number(hDeg) || 0) % 360) + 360) % 360;
  const s = Math.max(0, Math.min(1, (Number(sPct) || 0) / 100));
  const l = Math.max(0, Math.min(1, (Number(lPct) || 0) / 100));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

function oklchToHex(lRaw, cRaw, hRaw) {
  const L = String(lRaw).trim().endsWith("%") ? Number.parseFloat(lRaw) / 100 : Number.parseFloat(lRaw);
  const C = Number.parseFloat(cRaw);
  const hStr = String(hRaw).trim().toLowerCase();
  let hDeg = Number.parseFloat(hStr) || 0;
  if (hStr.endsWith("rad")) hDeg = (hDeg * 180) / Math.PI;
  else if (hStr.endsWith("turn")) hDeg = hDeg * 360;
  if (!Number.isFinite(L) || !Number.isFinite(C)) return "";

  const hRad = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;
  const linR = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const linG = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const linB = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const toSrgb = (c) => {
    const clamped = Math.max(0, Math.min(1, c));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };
  return rgbToHex(toSrgb(linR) * 255, toSrgb(linG) * 255, toSrgb(linB) * 255);
}

function parseCssColorToHex(rawValue) {
  const val = String(rawValue || "").trim();
  const hexMatch = /^(#[0-9a-fA-F]{3,8})\b/.exec(val);
  if (hexMatch) return expandShortHex(hexMatch[1]);

  const oklchMatch = /^oklch\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/)]+)/i.exec(val);
  if (oklchMatch) return oklchToHex(oklchMatch[1], oklchMatch[2], oklchMatch[3]);

  const hslFuncMatch = /^hsla?\(\s*([0-9.-]+)(?:deg)?[\s,]+([0-9.-]+)%?[\s,]+([0-9.-]+)%?/i.exec(val);
  if (hslFuncMatch) return hslToHex(hslFuncMatch[1], hslFuncMatch[2], hslFuncMatch[3]);

  const bareHslMatch = /^([0-9]+(?:\.[0-9]+)?)\s+([0-9]+(?:\.[0-9]+)?)%\s+([0-9]+(?:\.[0-9]+)?)%(?:\s*\/\s*[^\s;]+)?$/.exec(val);
  if (bareHslMatch) return hslToHex(bareHslMatch[1], bareHslMatch[2], bareHslMatch[3]);

  const rgbMatch = /^rgba?\(\s*([0-9.-]+)(%?)\s*[\s,]\s*([0-9.-]+)(%?)\s*[\s,]\s*([0-9.-]+)(%?)/i.exec(val);
  if (rgbMatch) {
    const r = rgbMatch[2] === "%" ? Number(rgbMatch[1]) * 2.55 : Number(rgbMatch[1]);
    const g = rgbMatch[4] === "%" ? Number(rgbMatch[3]) * 2.55 : Number(rgbMatch[3]);
    const b = rgbMatch[6] === "%" ? Number(rgbMatch[5]) * 2.55 : Number(rgbMatch[5]);
    return rgbToHex(r, g, b);
  }
  return "";
}

/**
 * Extracts CSS custom-property colors (hex, RGB, HSL, shadcn triples, Tailwind v4 OKLCH),
 * Tailwind theme colors, and font families from an existing repository.
 */
export function detectDesignTokensFromCode(paths) {
  const candidateDirs = [paths.root];
  for (const d of ["frontend", "web", "client", "packages/ui", "packages/design-system"]) {
    const sub = join(paths.root, d);
    if (existsSync(sub)) candidateDirs.push(sub);
  }
  const appsDir = join(paths.root, "apps");
  if (existsSync(appsDir)) {
    for (const ent of readdirSync(appsDir, { withFileTypes: true })) {
      if (ent.isDirectory()) candidateDirs.push(join(appsDir, ent.name));
    }
  }

  const cssFiles = [
    "src/index.css",
    "src/globals.css",
    "src/styles/globals.css",
    "src/app/globals.css",
    "app/globals.css",
    "app/index.css",
    "styles/globals.css",
    "src/styles.css",
    "src/App.css",
    "index.css",
  ];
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
    if (seenColorKeys.has(key) || colors.length >= 16) return;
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
      for (const m of raw.matchAll(/--([a-zA-Z0-9_-]+)\s*:\s*([^;{}\r\n]+);/g)) {
        if (/^font-/i.test(m[1])) continue;
        const resolvedHex = parseCssColorToHex(m[2]);
        if (resolvedHex) pushColor(formatTokenName(m[1]), resolvedHex, rel);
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
  { key: "screens", title: "8. Core Screen Inventory & Business Flows (PRD -> Stitch / FigCraft)", pattern: /(core\s+screen|screen\s+inventory|stitch|figcraft)/i },
];

const SLOP_RULES = [
  { id: "pure-black", label: "Pure black #000000 surface/ink", regex: /#000000\b|#000(?![0-9a-f])/i },
  { id: "generic-inter", label: "Generic default Inter/Times font", regex: /\b(?:Inter|Times New Roman)\b/ },
  { id: "fake-metrics", label: "Fabricated metrics or generic placeholder name", regex: /\b(?:99\.99%|99\.98%|Acme|John Doe)\b/i },
  { id: "copy-cliche", label: "Generic AI copywriting cliche", regex: /\b(?:Elevate|Seamless|Unleash|Next-Gen)\b/i },
];

export function findDesignMdPath(paths) {
  const candidates = [
    paths.designMdRoot,
    join(paths.root, "design.md"),
    paths.designMdStudio,
    join(paths.dir, "design.md"),
    paths.designMdDocs || join(paths.root, "docs", "DESIGN.md"),
    join(paths.root, "docs", "design.md"),
    join(paths.root, "apps", "web", "DESIGN.md"),
  ];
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

  const lightBgs = bgItems.filter((b) => relativeLuminance(b.hex) >= 0.35);
  const darkBgs = bgItems.filter((b) => relativeLuminance(b.hex) < 0.35);
  const hasDualThemes = lightBgs.length > 0 && darkBgs.length > 0;

  const checks = [];
  const seenPairs = new Set();
  for (const fg of fgItems) {
    const fgMeta = `${fg.name || ""} ${fg.role || ""}`;
    let targetBgs = bgItems.slice(0, 2);
    if (hasDualThemes) {
      const wantsDarkBg = /\b(?:dark\s+(?:mode|theme|ink|text)|on\s+dark)\b/i.test(fgMeta) ||
        (!/\b(?:light\s+(?:mode|theme|ink|text)|on\s+light)\b/i.test(fgMeta) && relativeLuminance(fg.hex) >= 0.35);
      targetBgs = (wantsDarkBg ? darkBgs : lightBgs).slice(0, 2);
    }
    for (const bg of targetBgs) {
      const key = `${fg.hex}->${bg.hex}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      const ratio = Number(contrastRatio(fg.hex, bg.hex).toFixed(2));
      const isPrimaryInk = /\b(?:primary\s+ink|pure\s+ink|ink|foreground|body|text)\b/i.test(fgMeta) &&
        !/\b(?:muted|secondary|placeholder|disabled)\b/i.test(fgMeta);
      checks.push({
        fgName: fg.name,
        fgHex: fg.hex,
        bgName: bg.name,
        bgHex: bg.hex,
        ratio,
        passesAA: ratio >= 4.5,
        passesLargeAA: ratio >= 3.0,
        isPrimaryPair: isPrimaryInk,
        isAccentCheck: false,
      });
    }
  }

  const primaryBg = lightBgs[0] || bgItems[0] || null;
  const accentItems = palette.filter(
    (p) => /\b(?:accent|cta|brand|primary\s+button)\b/i.test(`${p.name || ""} ${p.role || ""}`) &&
      !bgRe.test(String(p.name || "").toLowerCase()),
  );
  for (const accent of accentItems.slice(0, 3)) {
    const ratioWhite = contrastRatio("#FFFFFF", accent.hex);
    const ratioDark = contrastRatio("#0F172A", accent.hex);
    const useWhite = ratioWhite >= ratioDark;
    const bestRatio = Number(Math.max(ratioWhite, ratioDark).toFixed(2));
    const uiRatio = primaryBg ? Number(contrastRatio(accent.hex, primaryBg.hex).toFixed(2)) : null;
    checks.push({
      fgName: useWhite ? "Button Text (#FFFFFF)" : "Button Text (#0F172A)",
      fgHex: useWhite ? "#FFFFFF" : "#0F172A",
      bgName: accent.name,
      bgHex: accent.hex,
      ratio: bestRatio,
      uiRatio,
      passesAA: bestRatio >= 4.5,
      passesLargeAA: bestRatio >= 3.0,
      passesUiContrast: uiRatio === null || uiRatio >= 3.0,
      isPrimaryPair: false,
      isAccentCheck: true,
    });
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
      checks: {
        hasBusinessPurpose: false,
        hasVisualReferences: false,
        hasDefaultThemeMode: false,
        hasDeviceContext: false,
        hasTasteDials: false,
        usesDefaultTemplatePalette: false,
        hasWcagContrast: false,
        hasMobileReflow: false,
        hasScreenInventory: false,
      },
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
  const failedPrimaryContrast = contrastChecks.filter((c) => !c.isAccentCheck && c.isPrimaryPair && !c.passesAA);
  const failedSecondaryContrast = contrastChecks.filter((c) => !c.isAccentCheck && !c.isPrimaryPair && !c.passesAA);
  const failedAccentContrast = contrastChecks.filter((c) => c.isAccentCheck && (!c.passesAA || c.passesUiContrast === false));

  for (const fc of failedPrimaryContrast) {
    errors.push(`WCAG AA contrast failure: ${fc.fgName} (${fc.fgHex}) on ${fc.bgName} (${fc.bgHex}) is ${fc.ratio}:1 (minimum 4.5:1 required).`);
  }
  for (const sc of failedSecondaryContrast) {
    warnings.push(`Low secondary contrast: ${sc.fgName} (${sc.fgHex}) on ${sc.bgName} (${sc.bgHex}) is ${sc.ratio}:1 (recommended >= 4.5:1 for body/metadata text).`);
  }
  for (const ac of failedAccentContrast) {
    if (!ac.passesAA) {
      warnings.push(`Low accent button contrast: ${ac.fgName} on ${ac.bgName} (${ac.bgHex}) is ${ac.ratio}:1 (minimum 4.5:1 for CTA label legibility).`);
    } else if (ac.passesUiContrast === false) {
      warnings.push(`Low accent UI contrast: ${ac.bgName} (${ac.bgHex}) vs primary background is ${ac.uiRatio}:1 (minimum 3.0:1 recommended for focus rings and buttons).`);
    }
  }

  const sec1 = sections.find((s) => DESIGN_SECTIONS[0].pattern.test(s.rawTitle) || DESIGN_SECTIONS[0].pattern.test(s.title));
  const sec1Body = sec1 ? sec1.content.replace(/^##\s+.*\r?\n?/, "") : "";
  const sec2 = sections.find((s) => DESIGN_SECTIONS[1].pattern.test(s.rawTitle) || DESIGN_SECTIONS[1].pattern.test(s.title));
  const sec2Body = sec2 ? sec2.content.replace(/^##\s+.*\r?\n?/, "") : "";
  const hasBusinessPurpose = Boolean(
    sec1Body &&
      (/\b(?:business|conversion|persona|trust|revenue|operational|kpi|workflow|checkout|retention|efficiency)\b/i.test(sec1Body) ||
        sec1Body.replace(/\.\.\./g, "").trim().length >= 120),
  );
  const likesLine = sec1Body.split(/\r?\n/).find((l) => /(visual\s+references?|reference\s+(?:apps?|images?|screenshots?|urls?|links?)|likes)/i.test(l) && !/anti-references?/i.test(l)) || "";
  const dislikesLine = sec1Body.split(/\r?\n/).find((l) => /(anti-references?|dislikes)/i.test(l)) || "";
  const stripLabel = (line) => line.replace(/^\s*[-*]?\s*\*\*[^*]+\*\*\s*:?\s*/i, "").replace(/\.\.\./g, "").trim();
  const hasVisualReferences = Boolean(stripLabel(likesLine).length >= 8 && stripLabel(dislikesLine).length >= 8);
  const themeLine = sec1Body.split(/\r?\n/).find((l) => /(?:default\s+)?theme\s+mode/i.test(l)) || "";
  const hasDefaultThemeMode = /\b(?:light|dark|system|single|fixed|no\s+toggle|no\s+switcher|none|optional|skipped)\b/i.test(stripLabel(themeLine));
  const deviceLine = sec1Body.split(/\r?\n/).find((l) => /(device|real-world\s+context|ergonomics)/i.test(l)) || "";
  const hasDeviceContext = stripLabel(deviceLine).length >= 8 || /\b(?:desktop|mobile|tablet)\b/i.test(sec1Body);
  const hasTasteDials =
    !/\[1-10\]/.test(sec1Body) &&
    /density\D{0,12}\b(?:10|[1-9])\b/i.test(sec1Body) &&
    /variance\D{0,12}\b(?:10|[1-9])\b/i.test(sec1Body) &&
    /motion\D{0,12}\b(?:10|[1-9])\b/i.test(sec1Body);

  const sec8 = sections.find((s) => DESIGN_SECTIONS[7].pattern.test(s.rawTitle) || DESIGN_SECTIONS[7].pattern.test(s.title));
  const sec8Body = sec8 ? sec8.content.replace(/^##\s+.*\r?\n?/, "") : "";
  const hasGenericScreenScaffold = /(?:clear primary CTA, business outcome check|define primary user goal, first-glance metric, main CTA).*loading\/empty\/error states/i.test(sec8Body);
  const hasScreenInventory = Boolean(sec8Body && sec8Body.replace(/\.\.\./g, "").trim().length >= 20 && !hasGenericScreenScaffold);
  const defaultTemplateHexes = ["#F8FAFC", "#FFFFFF", "#0F172A", "#475569", "#E2E8F0"];
  const paletteExplicitlyConfirmed = /\b(?:user-approved|confirmed|intentionally\s+kept|kept\s+intentionally)\b/i.test(sec2Body);
  const usesDefaultTemplatePalette = defaultTemplateHexes.every((h) => hexSet.has(h)) && hexSet.size <= 6 && !paletteExplicitlyConfirmed;
  const hasWcagContrast = /(wcag|4\.5:1|contrast)/i.test(raw) && failedPrimaryContrast.length === 0;
  const hasMobileReflow = /(44px|768px|mobile|responsive)/i.test(raw);
  const advisories = [];

  if (!hasBusinessPurpose) {
    warnings.push("Section 1 should state a clear business goal, target persona fit, or user trust signal aligned with PRD Chapters 1-2.");
  }
  if (!hasVisualReferences) {
    warnings.push("Section 1 must specify concrete Visual References (Likes) and Anti-References (Dislikes) from the Phase 1C design interview.");
  }
  if (!hasDefaultThemeMode) {
    advisories.push("Optional: Section 1 does not specify a Theme Mode (Light only, Dark only, Light+Dark+System, or single fixed theme).");
  }
  if (!hasDeviceContext) {
    warnings.push("Section 1 must document Device & Real-World Context (desktop/mobile ergonomics and lighting).");
  }
  if (!hasTasteDials) {
    warnings.push("Section 1 must set concrete numeric Calibrated Taste Dials (Density, Variance, Motion on 1-10).");
  }
  if (usesDefaultTemplatePalette) {
    warnings.push("Section 2 retains all 5 unconfirmed default template palette hexes; pick an intentional accent/surface palette or mark it (user-approved) after the interview.");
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
  } else if (!hasScreenInventory) {
    warnings.push("Section 8 must list at least one concrete screen entry with target frame and primary CTA.");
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
        Math.min(10, failedAccentContrast.length * 5) -
        (hexSet.size < 4 ? 10 : 0) -
        (hasBusinessPurpose ? 0 : 8) -
        (hasGenericScreenScaffold || !hasScreenInventory ? 10 : 0) -
        (hasVisualReferences ? 0 : 5) -
        (hasDeviceContext ? 0 : 4) -
        (hasTasteDials ? 0 : 4) -
        (usesDefaultTemplatePalette ? 6 : 0),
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
      hasDefaultThemeMode,
      hasDeviceContext,
      hasTasteDials,
      usesDefaultTemplatePalette,
      hasWcagContrast,
      hasMobileReflow,
      hasScreenInventory,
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
    const prdSections = parsePrdSections(prdRaw);
    const ch4 = prdSections.find((s) => /(functional\s+requirements|user\s+flows|feature\s+list)/i.test(s.rawTitle) || s.index === 4);
    const headingSource = ch4 ? ch4.content : prdRaw;
    const featureHeadings = [...headingSource.matchAll(/^###\s+(.+)$/gm)]
      .map((m) => m[1].replace(/\s*\(`[^`]+`\)\s*/g, " ").replace(/\s+[—-]\s+(?:Phase|Milestone)\s+\d+$/i, "").trim())
      .filter((h) => !/<Feature Name>/i.test(h))
      .slice(0, 8);
    if (featureHeadings.length > 0) {
      const screenLines = featureHeadings
        .map((h) => `- **${h}**: Target \`DESKTOP\` / \`MOBILE\`; ... (define primary user goal, first-glance metric, main CTA, and loading/empty/error states)`)
        .join("\n");
      out = out.replace(/## 8\. Core Screen Inventory[^\r\n]*\r?\n-\s*\.\.\.[^\r\n]*/, `## 8. Core Screen Inventory & Business Flows (PRD -> Stitch / FigCraft)\n${screenLines}`);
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
  if (typeof flags.provider === "string") {
    const provider = flags.provider.trim().toLowerCase();
    const allowed = new Set(["auto", "canvas", "foldline", "stitch", "figcraft", "manual"]);
    if (!allowed.has(provider)) {
      failExit(`Invalid --provider '${flags.provider}'. Use: auto, canvas, foldline, stitch, figcraft, or manual.`);
    }
    if (typeof helpers.setDesignProvider !== "function") {
      failExit("Design provider persistence helper is unavailable.");
    }
    helpers.setDesignProvider(provider);
    const out = { ok: true, designProvider: provider };
    if (flags.json) {
      console.log(formatJsonOutput(out));
      return;
    }
    const labelMap = {
      auto: "Auto-detect (.studio/prototypes/, .figcraft/, and .stitch/)",
      canvas: "Studio Prototype Canvas (100% local/offline .studio/prototypes/)",
      foldline: "Foldline MCP + Studio Prototype Canvas (local HTML + Foldline assets)",
      stitch: "Google Stitch MCP (cloud, consented)",
      figcraft: "FigCraft MCP (100% local/offline)",
      manual: "Manual local wireframes (signoff --stage 2a-manual)",
    };
    printVisualCard("DESIGN PROVIDER UPDATED", paths.root, [
      `Provider : ${provider} — ${labelMap[provider]}`,
      `Saved To : ${paths.dirName}/tasks.json`,
    ]);
    return;
  }

  if (flags["sync-tokens"]) {
    const res = syncPrototypeTokens(paths, { provider: typeof helpers.getDesignProvider === "function" ? helpers.getDesignProvider() : "canvas" });
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput(res));
      return;
    }
    printVisualCard("PROTOTYPE TOKENS SYNCED", res.tokensPath, [
      `Tokens   : ${res.tokenCount} CSS variables from ${res.designPath || "defaults"}`,
      `Shell    : ${res.shellPath}`,
      `Manifest : ${res.manifestPath} (${res.screenCount} screen(s))`,
    ]);
    return;
  }

  if (typeof flags["approve-screen"] === "string" || typeof flags["unapprove-screen"] === "string") {
    const approve = typeof flags["approve-screen"] === "string";
    const screenId = String(approve ? flags["approve-screen"] : flags["unapprove-screen"]).trim();
    const res = setPrototypeApproval(paths, screenId, approve);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput(res));
      return;
    }
    printVisualCard(approve ? "PROTOTYPE APPROVED" : "PROTOTYPE UNAPPROVED", screenId, [
      `Approved : ${res.approved ? "Yes" : "No"}`,
      `Manifest : ${res.manifestPath}`,
    ]);
    return;
  }

  const existingPath = findDesignMdPath(paths);

  if (flags.detect) {
    const detected = detectDesignTokensFromCode(paths);
    if (flags.json) {
      console.log(formatJsonOutput(detected));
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
      console.log(formatJsonOutput({ path: targetPath, report }));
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
      console.log(formatJsonOutput(history));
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
      console.log(formatJsonOutput(res));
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
      console.log(formatJsonOutput(sections.map(({ content, ...meta }) => ({ ...meta, chars: content.length }))));
      return;
    }
    console.log(`DESIGN.md Outline (${existingPath}):`);
    for (const s of sections) {
      console.log(`  ${s.index}. ${s.rawTitle} [slug: ${s.slug}] (${s.content.length} chars, L${s.startLine}-${s.endLine})`);
    }
    return;
  }

  if (typeof flags.section === "string") {
    if (!existingPath) failExit("DESIGN.md not found. Run: node studio.mjs design --init");
    const sections = parsePrdSections(designMd);
    const q = flags.section.trim().toLowerCase();
    let target = sections.find((s) => String(s.index) === q || s.slug === q);
    if (!target) {
      const partial = sections.filter((s) => s.slug.includes(q) || s.rawTitle.toLowerCase().includes(q));
      if (partial.length === 1) target = partial[0];
      else if (partial.length > 1) {
        failExit(`Multiple DESIGN.md sections match '${flags.section}': ${partial.map((s) => s.rawTitle).join(", ")}.`);
      }
    }
    if (!target) {
      failExit(`DESIGN.md section '${flags.section}' not found. Run: node studio.mjs design --outline`);
    }
    if (flags.json) {
      console.log(formatJsonOutput({ path: existingPath, ...target }));
      return;
    }
    console.log(target.content);
    return;
  }

  const report = auditDesignMd(designMd, prdMarkdown);

  if (flags.check || !existingPath) {
    if (flags.json) {
      console.log(formatJsonOutput({ path: existingPath, ...report }));
    } else {
      const lines = [
        `Score   : ${report.score}/100 (${report.sectionCount}/8 sections, ${report.hexCount} palette hex codes)`,
        `Contrast: ${report.contrastChecks.length} hex pair(s) checked (${report.contrastChecks.filter((c) => !c.passesAA).length} below 4.5:1)`,
        `Status  : ${report.ready ? "READY FOR STAGE 2A (STITCH / FIGCRAFT)" : report.ok ? "DRAFT (customize placeholders before prototyping)" : "BLOCKED"}`,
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
    console.log(formatJsonOutput({ path: existingPath, ...report }));
    return;
  }
  console.log(designMd);
}

function cssVarSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "token";
}

function extractSimpleTokenGroup(raw, headingRe) {
  const sections = parsePrdSections(String(raw || ""));
  const sec = sections.find((s) => headingRe.test(s.rawTitle) || headingRe.test(s.title));
  if (!sec) return [];
  const items = [];
  for (const line of sec.content.split(/\r?\n/)) {
    const m = /^\s*[-*]\s+\*\*([^*]+)\*\*\s*:\s*(.+)$/.exec(line);
    if (m) {
      const val = m[2].replace(/`/g, "").trim();
      if (val) items.push({ name: m[1].trim(), value: val });
    }
  }
  return items;
}

/**
 * Extracts structured color, typography, spacing, and radius tokens from DESIGN.md for the Design System editor.
 */
export function extractStructuredDesignTokens(designMd) {
  const raw = String(designMd || "");
  const colors = extractDesignPalette(raw).map((sw) => ({
    key: cssVarSlug(sw.name),
    name: sw.name,
    hex: sw.hex,
    role: sw.role || "",
  }));
  const typography = extractSimpleTokenGroup(raw, /typography|type|font/i).slice(0, 12);
  const spacing = extractSimpleTokenGroup(raw, /spacing|layout|grid/i).slice(0, 12);
  const radius = extractSimpleTokenGroup(raw, /radius|border|shape|component/i).slice(0, 12);
  return { colors, typography, spacing, radius };
}

export function readPrototypesManifest(paths) {
  const raw = readOptionalJson(paths.prototypesManifest, null);
  const screens = Array.isArray(raw?.screens) ? raw.screens : [];
  return {
    schemaVersion: 1,
    provider: raw?.provider || "canvas",
    updatedAt: raw?.updatedAt || null,
    screens,
  };
}

/**
 * Generates .studio/prototypes/tokens.css, shell.css, and manifest.json directly from DESIGN.md.
 */
export function syncPrototypeTokens(paths, options = {}) {
  mkdirSync(paths.prototypesDir, { recursive: true });
  const designPath = findDesignMdPath(paths);
  const designMd = designPath ? readFileSync(designPath, "utf8").replace(/^\uFEFF/, "") : "";
  const tokens = extractStructuredDesignTokens(designMd);

  const rootLines = [
    "/* Generated by Fullstack Studio (design --sync-tokens). Edit DESIGN.md or use board.html Design System editor. */",
    ":root {",
  ];
  const seenKeys = new Set();
  for (const c of tokens.colors) {
    let key = c.key;
    if (seenKeys.has(key)) key = `${key}-${seenKeys.size + 1}`;
    seenKeys.add(key);
    rootLines.push(`  --color-${key}: ${c.hex};`);
  }
  if (tokens.colors.length === 0) {
    rootLines.push("  --color-canvas: #F8FAFC;");
    rootLines.push("  --color-surface: #FFFFFF;");
    rootLines.push("  --color-ink: #0F172A;");
    rootLines.push("  --color-muted: #475569;");
    rootLines.push("  --color-border: #CBD5E1;");
    rootLines.push("  --color-accent: #0F766E;");
  }
  rootLines.push("  --font-sans: system-ui, -apple-system, 'Segoe UI', sans-serif;");
  rootLines.push("  --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;");
  rootLines.push("  --radius-sm: 6px;");
  rootLines.push("  --radius-md: 10px;");
  rootLines.push("  --radius-lg: 14px;");
  rootLines.push("  --space-1: 4px;");
  rootLines.push("  --space-2: 8px;");
  rootLines.push("  --space-3: 12px;");
  rootLines.push("  --space-4: 16px;");
  rootLines.push("  --space-6: 24px;");
  rootLines.push("}");
  const tokensCss = rootLines.join("\n") + "\n";
  writeFileAtomic(paths.prototypesTokens, tokensCss);

  if (!existsSync(paths.prototypesShell)) {
    const shellCss = [
      "/* Shared minimal prototype reset and reduced-motion guardrails */",
      "*, *::before, *::after { box-sizing: border-box; }",
      "html, body { margin: 0; padding: 0; font-family: var(--font-sans, system-ui, sans-serif); background: var(--color-canvas, #F8FAFC); color: var(--color-ink, #0F172A); }",
      "a { color: inherit; }",
      "@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }",
      "",
    ].join("\n");
    writeFileAtomic(paths.prototypesShell, shellCss);
  }

  const manifest = readPrototypesManifest(paths);
  manifest.provider = options.provider || manifest.provider || "canvas";
  manifest.updatedAt = nowIso();
  writeFileAtomic(paths.prototypesManifest, JSON.stringify(manifest, null, 2) + "\n");

  return {
    ok: true,
    designPath,
    tokensPath: paths.prototypesTokens,
    shellPath: paths.prototypesShell,
    manifestPath: paths.prototypesManifest,
    tokenCount: Math.max(tokens.colors.length, 6),
    screenCount: manifest.screens.length,
    tokens,
  };
}

/**
 * Computes a deterministic SHA-256 hex hash for a prototype HTML file (BOM-normalized).
 */
export function computePrototypeFileHash(filePath) {
  if (!filePath || !existsSync(filePath)) return null;
  try {
    const content = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    return createHash("sha256").update(content, "utf8").digest("hex");
  } catch {
    return null;
  }
}

/**
 * Resolves the absolute path to a prototype screen HTML file inside .studio/prototypes/.
 */
export function resolvePrototypeScreenFile(paths, screenId, entry = null) {
  const candidates = [];
  if (entry?.file) candidates.push(String(entry.file).replace(/^prototypes\//i, ""));
  if (screenId) {
    const clean = String(screenId).trim().replace(/^prototypes\//i, "");
    candidates.push(clean.endsWith(".html") || clean.endsWith(".htm") ? clean : `${clean}.html`);
  }
  for (const rel of candidates) {
    const abs = join(paths.prototypesDir, rel);
    if (existsSync(abs)) return abs;
  }
  if (existsSync(paths.prototypesDir) && screenId) {
    try {
      const targetStem = basename(String(screenId), ".html").toLowerCase();
      for (const f of readdirSync(paths.prototypesDir, { withFileTypes: true })) {
        if (f.isFile() && /\.(?:html|htm)$/i.test(f.name) && basename(f.name, ".html").toLowerCase() === targetStem) {
          return join(paths.prototypesDir, f.name);
        }
      }
    } catch {}
  }
  return null;
}

/**
 * Persists approval state (and SHA-256 content hash) for a Studio Prototype Canvas screen inside .studio/prototypes/manifest.json.
 */
export function setPrototypeApproval(paths, screenId, approved) {
  const id = String(screenId || "").trim();
  if (!id) failExit("Provide a screen id with --approve-screen <id> or --unapprove-screen <id>.");
  mkdirSync(paths.prototypesDir, { recursive: true });
  const manifest = readPrototypesManifest(paths);
  let entry = manifest.screens.find((s) => s && (s.id === id || s.file === id || basename(String(s.file || ""), ".html") === id));
  if (!entry) {
    entry = { id, title: id.replace(/[-_]+/g, " "), deviceType: "DESKTOP", file: `${id}.html` };
    manifest.screens.push(entry);
  }
  const htmlFile = resolvePrototypeScreenFile(paths, entry.id, entry);
  const approvedHash = approved ? computePrototypeFileHash(htmlFile) : null;
  entry.approved = Boolean(approved);
  entry.approvedAt = approved ? nowIso() : null;
  entry.approvedHash = approvedHash;
  manifest.updatedAt = nowIso();
  writeFileAtomic(paths.prototypesManifest, JSON.stringify(manifest, null, 2) + "\n");
  return {
    ok: true,
    screenId: entry.id,
    approved: entry.approved,
    approvedAt: entry.approvedAt,
    approvedHash: entry.approvedHash,
    manifestPath: paths.prototypesManifest,
  };
}

/**
 * Updates color hex values inside DESIGN.md and regenerates .studio/prototypes/tokens.css atomically.
 */
export function updateDesignTokens(paths, patch = {}) {
  const designPath = findDesignMdPath(paths);
  if (!designPath || !existsSync(designPath)) {
    return { ok: false, error: "DESIGN.md not found. Run design --init first." };
  }
  let raw = readFileSync(designPath, "utf8").replace(/^\uFEFF/, "");
  const colorUpdates = Array.isArray(patch?.colors) ? patch.colors : [];
  let updatedCount = 0;

  for (const item of colorUpdates) {
    const targetName = String(item?.name || "").trim();
    const nextHex = expandShortHex(item?.hex || "");
    if (!targetName || !/^#[0-9A-F]{6}$/.test(nextHex)) continue;
    const escapedName = targetName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const lineRe = new RegExp(`(^\\s*[-*]\\s+\\*\\*${escapedName}\\*\\*[^\\n]*?)#[0-9a-fA-F]{3,6}\\b`, "im");
    if (lineRe.test(raw)) {
      raw = raw.replace(lineRe, `$1${nextHex}`);
      updatedCount++;
    }
  }
  if (updatedCount > 0) {
    writeFileAtomic(designPath, raw);
    appendDesignRevision(paths, {
      action: "tokens",
      target: "Color Palette",
      note: `Updated ${updatedCount} color token(s) via Design System editor`,
    });
  }
  const syncRes = syncPrototypeTokens(paths);
  return { ok: true, updatedCount, path: designPath, tokens: syncRes.tokens, tokensPath: syncRes.tokensPath };
}
