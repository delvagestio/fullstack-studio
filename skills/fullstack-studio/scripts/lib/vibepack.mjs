import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { printVisualCard, readTasksSafe, RESOURCES_DIR, writeFileAtomic } from "./common.mjs";

const VIBE_PLACEHOLDER_PATTERNS = [
  /<Project Name>/i,
  /<Module Name>/i,
  /<table_name>/i,
  /<ENV_VAR_NAME>/i,
  /<1-sentence purpose/i,
  /<e\.g\.\s+Stripe/i,
  /<e\.g\.\s+React|<e\.g\.\s+Express|<e\.g\.\s+PostgreSQL|<e\.g\.\s+Vitest/i,
  /<npm install>|<npm run /i,
  /\.\.\.(?:\s|$|\|)/,
  /\b(?:TBD|TODO)\b/i,
];

function detectContractFile(paths) {
  const geminiPath = join(paths.root, "GEMINI.md");
  if (existsSync(geminiPath)) {
    return { rel: "GEMINI.md", fullPath: geminiPath, kind: "GEMINI.md" };
  }
  const agentsPath = join(paths.root, "AGENTS.md");
  if (existsSync(agentsPath)) {
    return { rel: "AGENTS.md", fullPath: agentsPath, kind: "AGENTS.md" };
  }
  return { rel: "AGENTS.md", fullPath: agentsPath, kind: "none" };
}

function findUnresolvedVibePlaceholders(raw) {
  const lines = String(raw || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const hits = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*>/.test(line)) continue;
    for (const re of VIBE_PLACEHOLDER_PATTERNS) {
      if (re.test(line)) {
        hits.push({ line: i + 1, snippet: line.trim().slice(0, 90) });
        break;
      }
    }
  }
  return hits;
}

/**
 * Audits docs/feature-map.md, docs/prompt-guide.md, and root contract (GEMINI.md or AGENTS.md).
 */
export function auditVibePack(paths) {
  const featureMapPath = join(paths.root, "docs", "feature-map.md");
  const promptGuidePath = join(paths.root, "docs", "prompt-guide.md");
  const contract = detectContractFile(paths);

  const files = [
    { rel: "docs/feature-map.md", fullPath: featureMapPath },
    { rel: "docs/prompt-guide.md", fullPath: promptGuidePath },
    { rel: contract.rel, fullPath: contract.fullPath },
  ];

  const missingFiles = [];
  const placeholderFiles = [];
  const errors = [];
  const warnings = [];

  for (const f of files) {
    if (!existsSync(f.fullPath)) {
      missingFiles.push(f.rel);
      errors.push(`Missing Vibe Pack file: ${f.rel}`);
      continue;
    }
    const raw = readFileSync(f.fullPath, "utf8").replace(/^\uFEFF/, "");
    if (raw.trim().length < 25) {
      placeholderFiles.push({ file: f.rel, count: 1, firstLine: 1 });
      warnings.push(`${f.rel} is too thin (${raw.trim().length} chars); fill concrete project details.`);
      continue;
    }
    const hits = findUnresolvedVibePlaceholders(raw);
    if (hits.length > 0) {
      placeholderFiles.push({ file: f.rel, count: hits.length, firstLine: hits[0].line });
      warnings.push(`${f.rel} still has ${hits.length} unresolved placeholder(s) (line ${hits[0].line}).`);
    }
  }

  return {
    ok: errors.length === 0,
    ready: errors.length === 0 && warnings.length === 0,
    contractFile: contract.rel,
    missingFiles,
    placeholderFiles,
    errors,
    warnings,
  };
}

/**
 * CLI handler for `studio.mjs vibepack [--init [--force] [--name "..."]] [--check [--strict]] [--json]`.
 */
export function cmdVibePack(paths, flags, helpers = {}) {
  if (flags.init) {
    const tasksData = readTasksSafe(paths);
    const projectName = (typeof flags.name === "string" && flags.name.trim())
      ? flags.name.trim()
      : (tasksData?.project || basename(paths.root));
    const docsDir = join(paths.root, "docs");
    if (!existsSync(docsDir)) mkdirSync(docsDir, { recursive: true });

    const contract = detectContractFile(paths);
    const targets = [
      { rel: "docs/feature-map.md", fullPath: join(docsDir, "feature-map.md"), tpl: "feature-map-template.md" },
      { rel: "docs/prompt-guide.md", fullPath: join(docsDir, "prompt-guide.md"), tpl: "prompt-guide-template.md" },
      ...(contract.kind === "GEMINI.md"
        ? []
        : [{ rel: "AGENTS.md", fullPath: join(paths.root, "AGENTS.md"), tpl: "agents-template.md" }]),
    ];

    const created = [];
    const skipped = [];
    if (contract.kind === "GEMINI.md") {
      skipped.push("GEMINI.md (respected existing contract)");
    }

    for (const t of targets) {
      if (existsSync(t.fullPath) && !flags.force) {
        skipped.push(t.rel);
        continue;
      }
      const tplPath = join(RESOURCES_DIR, t.tpl);
      const raw = existsSync(tplPath)
        ? readFileSync(tplPath, "utf8").replace(/^\uFEFF/, "")
        : `# ${t.rel} — <Project Name>\n`;
      const rendered = raw.replace(/<Project Name>/g, projectName);
      writeFileAtomic(t.fullPath, rendered);
      created.push(t.rel);
    }

    if (typeof helpers.onChanged === "function") helpers.onChanged();
    const report = auditVibePack(paths);
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, created, skipped, report }, null, 2));
      return;
    }
    printVisualCard("VIBE PACK INITIALIZED", `${projectName} (${report.contractFile})`, [
      `Created  : ${created.length > 0 ? created.join(", ") : "(none)"}`,
      `Skipped  : ${skipped.length > 0 ? skipped.join(", ") : "(none)"}`,
      `Status   : ${report.ready ? "READY" : `${report.warnings.length} file(s) still need project customization`}`,
      `Next     : Customize placeholders, then run: node studio.mjs vibepack --check --strict`,
    ]);
    return;
  }

  const report = auditVibePack(paths);
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printVisualCard(
      report.ready ? "VIBE PACK READY" : "VIBE PACK INCOMPLETE",
      `Contract: ${report.contractFile}`,
      [
        `Status   : ${report.ready ? "READY" : report.ok ? "NEEDS CUSTOMIZATION" : "MISSING FILES"}`,
        ...report.errors.map((e) => `ERROR    : ${e}`),
        ...report.warnings.map((w) => `WARN     : ${w}`),
      ],
    );
  }
  if (!report.ok || (flags.strict && !report.ready)) {
    process.exit(1);
  }
}
