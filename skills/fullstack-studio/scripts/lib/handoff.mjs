import { existsSync } from "node:fs";
import { basename } from "node:path";
import { detectSecretLeaks, failExit, nowIso, printVisualCard, readOptionalJson, writeFileAtomic } from "./common.mjs";

/**
 * Loads .studio/handoff.json safely.
 */
export function loadHandoff(paths) {
  if (!paths?.handoffJson || !existsSync(paths.handoffJson)) {
    return { version: 1, updatedAt: null, entries: [] };
  }
  const raw = readOptionalJson(paths.handoffJson, { version: 1, updatedAt: null, entries: [] });
  return {
    version: 1,
    updatedAt: raw.updatedAt || null,
    entries: Array.isArray(raw.entries) ? raw.entries : [],
  };
}

/**
 * Renders .studio/HANDOFF.md from handoff.json (append-only session continuity log).
 */
export function renderHandoffMarkdown(paths, store) {
  const entries = Array.isArray(store?.entries) ? store.entries : [];
  const lines = [];
  lines.push(`# Session Handoffs & Offline Project Memory — ${basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/handoff.json\` | Total handoffs: ${entries.length} | Zero external dependencies`);
  lines.push("> Cross-session baton pass only. Link architecture decisions by ID (ADR-xxx) and record reusable AI guardrails via `lesson add`.");
  lines.push("");
  if (entries.length === 0) {
    lines.push("_No session handoffs recorded yet. Run `node studio.mjs handoff add --summary \"...\" --next \"...\"` before ending a session._");
    lines.push("");
    return lines.join("\n");
  }

  for (const e of [...entries].reverse()) {
    lines.push(`### ${e.id} — ${e.stage || "Workflow"} (${e.createdAt || "-"})`);
    lines.push(`- **Agent / Owner:** ${e.agent || "main-agent"}`);
    lines.push(`- **Completed Summary:** ${e.summary}`);
    if (e.decisions) lines.push(`- **Key Decisions:** ${e.decisions}`);
    if (e.risks) lines.push(`- **Open Risks / Blockers:** ${e.risks}`);
    if (Array.isArray(e.refs) && e.refs.length > 0) lines.push(`- **Related Refs:** ${e.refs.map((r) => `\`${r}\``).join(", ")}`);
    lines.push(`- **Immediate Next Step:** ${e.next}`);
    lines.push("");
  }
  return lines.join("\n");
}

/**
 * Persists handoff.json atomically and renders HANDOFF.md.
 */
export function saveHandoff(paths, store) {
  const next = {
    version: 1,
    updatedAt: nowIso(),
    entries: Array.isArray(store?.entries) ? store.entries : [],
  };
  writeFileAtomic(paths.handoffJson, JSON.stringify(next, null, 2) + "\n");
  writeFileAtomic(paths.handoffMd, renderHandoffMarkdown(paths, next));
  return next;
}

/**
 * Appends an immutable H-xxx handoff entry after checking for pasted secrets.
 */
export function appendHandoff(paths, input = {}) {
  const summary = String(input.summary || "").trim();
  const nextStep = String(input.next || "").trim();
  const stage = String(input.stage || "Workflow").trim();
  const decisions = String(input.decisions || "").trim();
  const risks = String(input.risks || "").trim();
  const agent = String(input.agent || "main-agent").trim();
  const refs = Array.isArray(input.refs)
    ? input.refs.map((r) => String(r).trim()).filter(Boolean)
    : [];

  const combined = [summary, nextStep, stage, decisions, risks].filter(Boolean).join("\n");
  const leaks = detectSecretLeaks(combined, "handoff");
  if (leaks.length > 0) {
    throw new Error(`Refused to save handoff containing potential secret (${leaks[0].rule}). Remove secrets or credentials first.`);
  }

  const store = loadHandoff(paths);
  const nextId = `H-${String(store.entries.length + 1).padStart(3, "0")}`;
  const entry = {
    id: nextId,
    stage,
    agent,
    summary,
    ...(decisions ? { decisions } : {}),
    ...(risks ? { risks } : {}),
    ...(refs.length > 0 ? { refs } : {}),
    next: nextStep,
    createdAt: nowIso(),
  };
  store.entries.push(entry);
  const saved = saveHandoff(paths, store);
  return { entry, store: saved };
}

/**
 * CLI handler for `studio.mjs handoff [add|list] ...`.
 */
export function cmdHandoff(paths, subcmd, flags, helpers = {}) {
  const action = (subcmd || "list").toLowerCase();

  if (action === "add") {
    const summary = typeof flags.summary === "string" ? flags.summary.trim() : "";
    const nextStep = typeof flags.next === "string" ? flags.next.trim() : "";
    if (!summary || !nextStep) {
      failExit('Usage: studio.mjs handoff add --summary "<what was done>" --next "<next step>" [--stage "<stage>"] [--decisions "..."] [--risks "..."] [--refs "r1,r2"] [--agent "<name>"] [--json]');
    }
    const refs = typeof flags.refs === "string"
      ? flags.refs.split(/[|,]/).map((s) => s.trim()).filter(Boolean)
      : [];

    let result;
    try {
      result = appendHandoff(paths, {
        summary,
        next: nextStep,
        stage: typeof flags.stage === "string" ? flags.stage : "Workflow",
        decisions: typeof flags.decisions === "string" ? flags.decisions : "",
        risks: typeof flags.risks === "string" ? flags.risks : "",
        agent: typeof flags.agent === "string" ? flags.agent : "main-agent",
        refs,
      });
    } catch (err) {
      failExit(err.message);
    }

    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, entry: result.entry, total: result.store.entries.length }, null, 2));
      return;
    }
    printVisualCard("SESSION HANDOFF SAVED", `${result.entry.id} (${result.entry.stage})`, [
      `Summary : ${result.entry.summary}`,
      `Next    : ${result.entry.next}`,
      `File    : ${paths.dirName}/HANDOFF.md`,
    ]);
    return;
  }

  const store = loadHandoff(paths);
  const latest = store.entries.length > 0 ? store.entries[store.entries.length - 1] : null;
  if (flags.json) {
    console.log(JSON.stringify(flags.latest ? { latest, total: store.entries.length } : store, null, 2));
    return;
  }
  const items = flags.latest ? (latest ? [latest] : []) : store.entries;
  printVisualCard("OFFLINE SESSION HANDOFFS", `${store.entries.length} recorded in ${paths.dirName}/handoff.json`, [
    ...(items.length === 0
      ? ["No handoffs recorded yet."]
      : items.map((e) => `${e.id} [${e.stage}] ${e.summary} -> Next: ${e.next}`)),
  ]);
}
