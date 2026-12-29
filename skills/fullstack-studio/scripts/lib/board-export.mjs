import { existsSync } from "node:fs";
import { basename } from "node:path";
import { COORDINATOR_ROLE, SPECIALIST_ROLES } from "./agents.mjs";
import {
  BOARD_HTML_FILE,
  ERD_JSON_FILE,
  LAYER_ORDER,
  LESSONS_JSON_FILE,
  nowIso,
  renderProgressBar,
  ROADMAP_FILE,
  TASKS_FILE,
  writeFileAtomic,
} from "./common.mjs";

export function layerRank(layer) {
  const idx = LAYER_ORDER.indexOf(layer);
  return idx === -1 ? 99 : idx;
}

export function featureRank(data, featureId) {
  const list = Array.isArray(data.features) ? data.features : [];
  const idx = list.findIndex((f) => f.id === featureId);
  return idx === -1 ? 999 : idx;
}

export function sortTasks(data, tasks) {
  return [...tasks].sort((a, b) => {
    const phaseDiff = (a.phase ?? 1) - (b.phase ?? 1);
    if (phaseDiff !== 0) return phaseDiff;
    const layerDiff = layerRank(a.layer) - layerRank(b.layer);
    if (layerDiff !== 0) return layerDiff;
    const featDiff = featureRank(data, a.feature) - featureRank(data, b.feature);
    if (featDiff !== 0) return featDiff;
    const posDiff = (a.position ?? 0) - (b.position ?? 0);
    if (posDiff !== 0) return posDiff;
    return String(a.ref).localeCompare(String(b.ref));
  });
}

export function computeFeatureStatus(ft) {
  if (ft.length === 0) return "CREATED";
  if (ft.some((t) => t.status === "failed")) return "FAILED";
  if (ft.every((t) => t.status === "done")) return "DONE";
  if (ft.some((t) => t.status === "doing" || t.status === "done")) return "IN PROGRESS";
  return "CREATED";
}

export function writeErdMd(paths, erdData) {
  const tables = Array.isArray(erdData?.tables) ? erdData.tables : [];
  const relations = Array.isArray(erdData?.relations) ? erdData.relations : [];
  if (tables.length === 0 && !existsSync(paths.erdJson)) return;
  const lines = [];
  lines.push("# ERD Design & RDBMS Choice");
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${ERD_JSON_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\``);
  lines.push("");
  lines.push(`- **Chosen RDBMS:** ${erdData.engine || "Not chosen yet"}`);
  if (erdData.engineReason) lines.push(`- **Selection Reason:** ${erdData.engineReason}`);
  lines.push("");
  lines.push("```mermaid");
  lines.push("erDiagram");
  const cardSymbol = (c) => {
    if (c === "1:1") return "||--||";
    if (c === "M:N") return "}o--o{";
    return "||--o{";
  };
  for (const r of relations) {
    const labelSuffix = r.onDelete ? ` [ON DELETE ${String(r.onDelete).toUpperCase()}]` : "";
    lines.push(`    ${r.from} ${cardSymbol(r.cardinality)} ${r.to} : "${String((r.label || r.cardinality || "relation") + labelSuffix).replace(/"/g, "'")}"`);
  }
  for (const t of tables) {
    lines.push(`    ${t.name} {`);
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? "FK" : c.unique ? "UK" : "";
      const cleanType = String(c.type || "text").replace(/\s+/g, "_");
      lines.push(`        ${cleanType} ${c.name}${key ? ` ${key}` : ""}`);
    }
    lines.push("    }");
  }
  lines.push("```");
  lines.push("");
  for (const t of tables) {
    lines.push(`### Table \`${t.name}\`${t.label ? ` — ${t.label}` : ""}`);
    if (t.comment) lines.push(t.comment);
    lines.push("");
    lines.push("| Column | Type | Key | Description |");
    lines.push("| --- | --- | --- | --- |");
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? `FK -> ${c.fk}` : c.unique ? "Unique" : "-";
      lines.push(`| \`${c.name}\` | \`${c.type}\` | ${key} | ${c.comment || "-"} |`);
    }
    if (Array.isArray(t.indexes) && t.indexes.length > 0) {
      lines.push("");
      lines.push("**Indexes:**");
      for (const idx of t.indexes) {
        const idxName = idx.name || `idx_${t.name}_${(idx.columns || []).join("_")}`;
        lines.push(`- \`${idxName}\` (${(idx.columns || []).join(", ")})${idx.unique ? " [UNIQUE]" : ""}`);
      }
    }
    lines.push("");
  }
  writeFileAtomic(paths.erdMd, lines.join("\n"));
}

export function writeLessonsMd(paths, lessonsData) {
  const entries = Array.isArray(lessonsData?.entries) ? lessonsData.entries : [];
  if (entries.length === 0 && !existsSync(paths.lessonsJson)) return;
  const lines = [];
  lines.push("# AI Review Notes & Self-Learning");
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${LESSONS_JSON_FILE}\` | Total lessons: ${entries.length}`);
  lines.push("");
  if (entries.length === 0) {
    lines.push("No lessons recorded yet. Every user correction or phase review is logged here automatically and synced to Supermemory.");
  } else {
    for (const e of entries) {
      lines.push(`### [Phase ${e.phase || 1}] ${e.summary}`);
      lines.push(`- **Category:** ${e.category || "preference"} | **Scope:** ${e.scope || "project"} | **Supermemory:** ${e.supermemorySynced ? "Synced" : "Local"}`);
      if (e.trigger) lines.push(`- **Trigger:** ${e.trigger}`);
      lines.push(`- **AI Behavior Change:** ${e.action}`);
      lines.push(`- **Recorded:** ${e.createdAt || "-"}`);
      lines.push("");
    }
  }
  writeFileAtomic(paths.lessonsMd, lines.join("\n"));
}

export function buildLivePayload(paths, data, extras) {
  return {
    project: data.project || basename(paths.root),
    projectType: data.projectType === "existing" ? "existing" : "new",
    docProfile: data.docProfile === "enterprise" ? "enterprise" : "standard",
    hasUi: data.hasUi !== false,
    dirName: paths.dirName,
    appVersion: extras.appVersion || "1.0.0",
    updatedAt: data.updatedAt || nowIso(),
    executionMode: data.executionMode || "checkpoint",
    signoffs: data.signoffs || {},
    vibePackCheck: extras.vibePackCheck || null,
    features: Array.isArray(data.features) ? data.features : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    prdMarkdown: extras.prdMarkdown || "",
    prdCheck: extras.prdCheck || null,
    prdRevisions: Array.isArray(extras.prdRevisions) ? extras.prdRevisions : [],
    prdVersions: Array.isArray(extras.prdVersions) ? extras.prdVersions : [],
    adrDocs: extras.adrDocs || { indexMarkdown: "", records: [] },
    workflowData: extras.workflowData || { sourceFile: "", sourceLabel: "", flows: [], totalNodes: 0, totalEdges: 0 },
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    indexProgress: extras.indexProgress || { pendingFiles: 0, summarizedFiles: 0, coveragePct: 0 },
    workspaceNotes: extras.workspaceNotes || {},
    designMd: extras.designMd || "",
    designCheck: extras.designCheck || null,
    designTokens: extras.designTokens || { colors: [], typography: [], spacing: [], radius: [] },
    plansInfo: extras.plansInfo || { active: { planNumber: 1, planName: "Plan 1", taskCount: 0, doneCount: 0 }, archived: [] },
    designSync: extras.designSync || null,
    designRevisions: Array.isArray(extras.designRevisions) ? extras.designRevisions : [],
    designMeta: extras.designMeta || {},
    designPages: Array.isArray(extras.designPages) ? extras.designPages : [],
    erdData: extras.erdData && Array.isArray(extras.erdData.tables) ? extras.erdData : { engine: "", engineReason: "", tables: [], relations: [] },
    erdCheck: extras.erdCheck || { ready: true, errors: [], warnings: [], stats: { tables: 0, columns: 0, relations: 0, indexes: 0, isolatedTables: 0 } },
    erdSql: extras.erdSql || { dialect: "postgres", sql: "" },
    specialistCatalog: { coordinator: COORDINATOR_ROLE, roles: SPECIALIST_ROLES },
    techStack: extras.techStack && Array.isArray(extras.techStack.layers) ? extras.techStack : { summary: "", layers: [], connections: [] },
    scopeMd: extras.scopeMd || "",
    governanceMd: extras.governanceMd || "",
    handoffMd: extras.handoffMd || "",
    reviewsMd: extras.reviewsMd || "",
    behavioralReviewSummary: extras.behavioralReviewSummary || null,
    traceabilityReport: extras.traceabilityReport || null,
    readinessSummary: extras.readinessSummary || null,
    scopeAuditSummary: extras.scopeAuditSummary || null,
    convergeAudit: extras.convergeAudit || null,
    enterpriseSpecs: extras.enterpriseSpecs || { dirExists: false, indexMarkdown: "", docs: [] },
  };
}

export function writeBoard(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const doingCount = tasks.filter((t) => t.status === "doing").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;
  const todoCount = tasks.filter((t) => t.status === "todo").length;

  const featureMap = new Map((data.features ?? []).map((f) => [f.id, f.name]));
  const lines = [];
  lines.push(`# Kanban Board — ${data.project || basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${TASKS_FILE}\` | Roadmap: \`${paths.dirName}/${ROADMAP_FILE}\` | Visual UI: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, total)}\``);
  lines.push(`- **Created (To Do):** ${todoCount} | **In Progress:** ${doingCount} | **Done:** ${doneCount} | **Failed:** ${failedCount}`);
  lines.push("");

  if ((data.features ?? []).length > 0) {
    lines.push("## Epic Summary");
    lines.push("");
    lines.push("| Epic | Status | Progress |");
    lines.push("| --- | --- | --- |");
    for (const f of data.features) {
      const ft = tasks.filter((t) => t.feature === f.id);
      const fd = ft.filter((t) => t.status === "done").length;
      lines.push(`| ${f.name} (\`${f.id}\`) | ${computeFeatureStatus(ft)} | ${fd}/${ft.length} |`);
    }
    lines.push("");
  }

  const phases = [...new Set(tasks.map((t) => t.phase ?? 1))].sort((a, b) => a - b);
  for (const phase of phases) {
    const pt = tasks.filter((t) => (t.phase ?? 1) === phase);
    const pd = pt.filter((t) => t.status === "done").length;
    lines.push(`## Milestone ${phase} (${pd}/${pt.length})`);
    lines.push("");
    for (const layer of LAYER_ORDER) {
      const lt = pt.filter((t) => t.layer === layer);
      if (lt.length === 0) continue;
      lines.push(`### Layer: ${layer}`);
      lines.push("");
      for (const t of lt) {
        const icon =
          t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        const fname = featureMap.get(t.feature) || t.feature;
        const deps = (t.dependsOn ?? []).length > 0 ? ` *(deps: ${t.dependsOn.join(", ")})*` : "";
        const statusTag =
          t.status === "doing" ? " `[IN PROGRESS]`" : t.status === "failed" ? " `[FAILED]`" : t.status === "done" ? " `[DONE]`" : "";
        lines.push(`- ${icon} \`${t.ref}\` — **${t.title}** (${fname})${deps}${statusTag}`);
      }
      lines.push("");
    }
  }

  writeFileAtomic(paths.board, lines.join("\n"));
}

export function writeRoadmap(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const project = data.project || basename(paths.root);
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const lines = [];
  lines.push(`# Project Roadmap — ${project}`);
  lines.push("");
  lines.push(`> Auto-synced with \`${paths.dirName}/${TASKS_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, tasks.length)}\``);
  lines.push("");
  lines.push("## Roadmap Flow Map");
  lines.push("");
  lines.push("```mermaid");
  lines.push("flowchart LR");
  const safeNode = (id) => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const safeLabel = (txt) => String(txt || "").replace(/"/g, "'");
  lines.push(`    ROOT["${safeLabel(project)}"]`);
  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fId = `F_${safeNode(f.id)}`;
    lines.push(`    ${fId}["${safeLabel(f.name)} (Milestone ${f.phase ?? 1} · ${fd}/${ft.length})"]`);
    lines.push(`    ROOT --> ${fId}`);
    for (const t of ft) {
      const tId = `T_${safeNode(t.ref)}`;
      lines.push(`    ${tId}["${safeLabel(t.title)} [${t.status.toUpperCase()}]"]`);
      lines.push(`    ${fId} --> ${tId}`);
    }
  }
  lines.push("```");
  lines.push("");

  const allPhases = [...new Set([
    ...(data.features ?? []).map((f) => Number(f.phase) || 1),
    ...tasks.map((t) => Number(t.phase) || 1),
  ])].sort((a, b) => a - b);

  if (allPhases.length > 0 && (data.features ?? []).length > 0) {
    lines.push("## Epic x Milestone Matrix");
    lines.push("");
    lines.push(`| Epic | ${allPhases.map((p) => `Milestone ${p}`).join(" | ")} |`);
    lines.push(`| --- | ${allPhases.map(() => "---").join(" | ")} |`);
    for (const f of data.features ?? []) {
      const fTasks = tasks.filter((t) => t.feature === f.id);
      const cells = allPhases.map((p) => {
        const pt = fTasks.filter((t) => (Number(t.phase) || 1) === p);
        if (pt.length === 0) return "-";
        const pd = pt.filter((t) => t.status === "done").length;
        const hasRev = pt.some((t) => t.kind === "revision");
        return `${pd}/${pt.length}${hasRev ? " [Rev]" : ""}`;
      });
      lines.push(`| ${f.name} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }

  lines.push("## Epic Details, User Stories, and Sub-tasks");
  lines.push("");

  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fStatus = computeFeatureStatus(ft);
    lines.push(`### ${f.name}: Milestone ${f.phase ?? 1} (${fStatus}, ${fd}/${ft.length} sub-tasks)`);
    if (f.description) lines.push(`- **Description:** ${f.description}`);
    if ((f.subFeatures ?? []).length > 0) {
      lines.push("- **User Stories:**");
      for (const sf of f.subFeatures) lines.push(`  - ${sf}`);
    }
    lines.push("- **Sub-tasks:**");
    if (ft.length === 0) {
      lines.push("  - *(No tasks yet)*");
    } else {
      for (const t of ft) {
        const icon = t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        lines.push(`  - ${icon} \`${t.ref}\` — ${t.title} *(${t.layer})*`);
      }
    }
    lines.push("");
  }

  writeFileAtomic(paths.roadmap, lines.join("\n"));
}
