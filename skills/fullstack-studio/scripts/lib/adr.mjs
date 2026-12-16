import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { failExit, nowIso, printVisualCard, writeFileAtomic } from "./common.mjs";

const VALID_ADR_STATUSES = new Set(["Proposed", "Accepted", "Superseded", "Deprecated"]);
const DEFAULT_BASELINE_TEXT = "Adopt the documented stack in techstack.json and relational schema in erd.json as the agreed architecture baseline.";

/**
 * Returns true if the record is still only the uncustomized baseline ADR scaffold.
 */
export function isDefaultBaselineAdr(record) {
  return record?.file === "001-architecture-baseline.md" && String(record?.content || "").includes(DEFAULT_BASELINE_TEXT);
}

function slugifyTitle(text) {
  return String(text || "decision")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "decision";
}

function parseAdrFile(fileName, content) {
  const clean = String(content || "").replace(/^\uFEFF/, "");
  const titleMatch = clean.match(/^#\s+(?:ADR-\d+:\s*)?(.+)$/m);
  const statusMatch = clean.match(/[-*]\s*\*\*Status:\*\*\s*([^\n\r]+)/i);
  const dateMatch = clean.match(/[-*]\s*\*\*Date:\*\*\s*([^\n\r]+)/i);
  const idMatch = fileName.match(/^(\d+)-/) || clean.match(/^#\s+(ADR-\d+)/m);
  const num = idMatch ? String(idMatch[1]).replace(/^ADR-/i, "").padStart(3, "0") : "000";
  const decisionMatch = clean.match(/###\s+Decision\s*\r?\n+([\s\S]*?)(?:\r?\n###\s+|$)/i);
  return {
    id: `ADR-${num}`,
    num: Number.parseInt(num, 10) || 0,
    file: fileName,
    title: titleMatch ? titleMatch[1].trim() : basename(fileName, ".md"),
    status: statusMatch ? statusMatch[1].trim() : "Accepted",
    date: dateMatch ? dateMatch[1].trim() : nowIso().slice(0, 10),
    decisionSummary: decisionMatch ? decisionMatch[1].trim().split(/\r?\n/)[0].slice(0, 220) : "",
    content: clean,
  };
}

/**
 * Loads ADR index and individual ADR records from `.studio/adr/*.md` and `.studio/ADR.md`.
 */
export function loadAdrDocs(paths) {
  const records = [];
  if (paths?.adrDir && existsSync(paths.adrDir)) {
    const entries = readdirSync(paths.adrDir, { withFileTypes: true })
      .filter((d) => d.isFile() && d.name.toLowerCase().endsWith(".md"))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      try {
        const raw = readFileSync(join(paths.adrDir, entry.name), "utf8");
        records.push(parseAdrFile(entry.name, raw));
      } catch {}
    }
  }
  let indexMarkdown = "";
  if (paths?.adrMd && existsSync(paths.adrMd)) {
    try {
      indexMarkdown = readFileSync(paths.adrMd, "utf8").replace(/^\uFEFF/, "");
    } catch {}
  }
  return { indexMarkdown, records };
}

function writeAdrIndex(paths, records) {
  const lines = [
    "# Architecture Decision Records (ADR)",
    "",
    `> Tracked architectural decisions in \`${paths.dirName}/adr/\` | Updated: ${nowIso()}`,
    "",
    "| ID | Title | Status | Date | File |",
    "| --- | --- | --- | --- | --- |",
  ];
  if (records.length === 0) {
    lines.push("| - | *(No decisions recorded yet)* | - | - | - |");
  } else {
    for (const r of records) {
      lines.push(`| ${r.id} | ${r.title} | ${r.status} | ${r.date} | \`adr/${r.file}\` |`);
    }
  }
  lines.push("");
  if (records.length > 0) {
    lines.push("## Summary of Decisions");
    lines.push("");
    for (const r of records) {
      lines.push(`### ${r.id}: ${r.title} (${r.status})`);
      if (r.decisionSummary) lines.push(r.decisionSummary);
      lines.push("");
    }
  }
  const md = lines.join("\n");
  writeFileAtomic(paths.adrMd, md);
  return md;
}

/**
 * CLI handler for `studio.mjs adr [--init | add | supersede | list]`.
 */
export function cmdAdr(paths, subcmd, flags, helpers = {}) {
  mkdirSync(paths.adrDir, { recursive: true });
  const existing = loadAdrDocs(paths).records;

  if (flags.init || subcmd === "init") {
    if (existing.length === 0) {
      const today = nowIso().slice(0, 10);
      const baseline = [
        "# ADR-001: Architecture Baseline",
        "",
        "- **Status:** Accepted",
        `- **Date:** ${today}`,
        "",
        "### Context",
        "Initial technical direction established during Stage 1 planning for runtime, framework, data storage, and deployment.",
        "",
        "### Decision",
        "Adopt the documented stack in techstack.json and relational schema in erd.json as the agreed architecture baseline.",
        "",
        "### Alternatives Considered",
        "- Alternative stacks evaluated during Stage 1 consultation before locking constraints.",
        "",
        "### Consequences",
        "- **Positive:** Clear boundaries across frontend, backend, data, and deployment layers.",
        "- **Trade-offs:** Future structural changes require a new superseding ADR.",
        "",
      ].join("\n");
      writeFileAtomic(join(paths.adrDir, "001-architecture-baseline.md"), baseline);
    }
    const updated = loadAdrDocs(paths).records;
    writeAdrIndex(paths, updated);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, count: updated.length, records: updated.map(({ content, ...rest }) => rest) }, null, 2));
      return;
    }
    printVisualCard("ADR INITIALIZED", `${updated.length} ADR record(s) in ${paths.dirName}/adr/`, [
      `Index : ${paths.dirName}/ADR.md`,
      `Next  : node studio.mjs adr add --title "Choose database" --decision "..."`,
    ]);
    return;
  }

  if (subcmd === "add") {
    const title = typeof flags.title === "string" ? flags.title.trim() : "";
    if (!title) {
      failExit('Usage: studio.mjs adr add --title "<Title>" [--context "..."] [--decision "..."] [--consequences "..."] [--status Accepted] [--json]');
    }
    const rawStatus = typeof flags.status === "string" && flags.status.trim() ? flags.status.trim() : "Accepted";
    const status = VALID_ADR_STATUSES.has(rawStatus) ? rawStatus : "Accepted";
    const nextNum = existing.reduce((max, r) => Math.max(max, Number(r.num) || 0), 0) + 1;
    const padded = String(nextNum).padStart(3, "0");
    const fileName = `${padded}-${slugifyTitle(title)}.md`;
    const today = nowIso().slice(0, 10);
    const context = typeof flags.context === "string" && flags.context.trim()
      ? flags.context.trim()
      : "Technical trade-off evaluated for this feature or milestone.";
    const decision = typeof flags.decision === "string" && flags.decision.trim()
      ? flags.decision.trim()
      : title;
    const consequences = typeof flags.consequences === "string" && flags.consequences.trim()
      ? flags.consequences.trim()
      : "Verify impact on maintainability, tests, and deployment pipeline.";
    const alternatives = typeof flags.alternatives === "string" && flags.alternatives.trim()
      ? flags.alternatives.trim()
      : "Documented alternative approaches reviewed prior to selection.";

    const markdown = [
      `# ADR-${padded}: ${title}`,
      "",
      `- **Status:** ${status}`,
      `- **Date:** ${today}`,
      "",
      "### Context",
      context,
      "",
      "### Decision",
      decision,
      "",
      "### Alternatives Considered",
      alternatives,
      "",
      "### Consequences",
      consequences,
      "",
    ].join("\n");

    const filePath = join(paths.adrDir, fileName);
    writeFileAtomic(filePath, markdown);
    const updated = loadAdrDocs(paths).records;
    writeAdrIndex(paths, updated);
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    const created = updated.find((r) => r.file === fileName);
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, adr: created, totalAdrs: updated.length }, null, 2));
      return;
    }
    printVisualCard("ADR RECORDED", `ADR-${padded}: ${title}`, [
      `Status : ${status}`,
      `File   : ${paths.dirName}/adr/${fileName}`,
      `Index  : ${paths.dirName}/ADR.md`,
    ]);
    return;
  }

  if (subcmd === "supersede") {
    const idArg = typeof flags.id === "string" ? flags.id.trim() : "";
    if (!idArg) {
      failExit('Usage: studio.mjs adr supersede --id <ADR-001|001|filename> [--by <ADR-002>] [--json]');
    }
    const norm = idArg.toLowerCase();
    const numMatch = norm.match(/^adr-0*(\d+)$/) || norm.match(/^0*(\d+)$/);
    const targetNum = numMatch ? Number.parseInt(numMatch[1], 10) : null;
    const match = existing.find((r) =>
      r.id.toLowerCase() === norm
      || r.file.toLowerCase() === norm
      || (targetNum !== null && Number(r.num) === targetNum),
    );
    if (!match) {
      failExit(`ADR '${idArg}' was not found in ${paths.dirName}/adr/.`);
    }
    const byArg = typeof flags.by === "string" && flags.by.trim() ? flags.by.trim() : "";
    const nextStatus = byArg ? `Superseded by ${byArg}` : "Superseded";
    const statusLineRe = /^([-*]\s*\*\*Status:\*\*)\s*[^\n\r]+/im;
    const nextContent = statusLineRe.test(match.content)
      ? match.content.replace(statusLineRe, `$1 ${nextStatus}`)
      : `${match.content.trimEnd()}\n\n- **Status:** ${nextStatus}\n`;
    writeFileAtomic(join(paths.adrDir, match.file), nextContent);
    const updated = loadAdrDocs(paths).records;
    writeAdrIndex(paths, updated);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    const updatedRec = updated.find((r) => r.file === match.file);
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, adr: updatedRec, status: nextStatus, totalAdrs: updated.length }, null, 2));
      return;
    }
    printVisualCard("ADR SUPERSEDED", `${match.id}: ${match.title}`, [
      `Status : ${nextStatus}`,
      `File   : ${paths.dirName}/adr/${match.file}`,
      `Index  : ${paths.dirName}/ADR.md`,
    ]);
    return;
  }

  if (subcmd && subcmd !== "list") {
    failExit(`Unknown adr subcommand '${subcmd}'. Use --init, add, supersede, or list.`);
  }

  const indexMd = writeAdrIndex(paths, existing);
  if (flags.json) {
    console.log(JSON.stringify({ count: existing.length, indexMarkdown: indexMd, records: existing.map(({ content, ...rest }) => rest) }, null, 2));
    return;
  }
  printVisualCard("ARCHITECTURE DECISIONS", `${existing.length} ADR(s) in ${paths.dirName}/ADR.md`, [
    ...(existing.length === 0
      ? ["No ADRs recorded yet. Run: node studio.mjs adr --init"]
      : existing.map((r) => `${r.id} [${r.status}] ${r.title} (${r.file})`)),
  ]);
}
