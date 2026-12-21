import { existsSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { failExit, formatJsonOutput, isCompactMode, nowIso, printVisualCard, writeFileAtomic } from "./common.mjs";
import { extractDesignPalette } from "./design.mjs";
import { parsePrdSections } from "./prd.mjs";

function sanitizeContextFilename(ref) {
  return String(ref || "context")
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "context";
}

function extractPrdExcerpt(prdMarkdown, keywords, layer = "", maxChars = 1800) {
  const clean = String(prdMarkdown || "").trim();
  if (!clean) return "_No PRD.md found yet._";

  const sections = clean.split(/(?=^##\s+)/m).filter((s) => s.trim());
  const kwLower = keywords.map((k) => String(k || "").toLowerCase()).filter((k) => k.length >= 3);
  const normLayer = String(layer || "").toLowerCase();
  const isUiLayer = normLayer === "frontend" || normLayer === "prototype";
  const isBackendLayer = normLayer === "backend" || normLayer === "integration";

  const priority = [];
  const secondary = [];
  for (const sec of sections) {
    const firstLine = sec.split(/\r?\n/)[0] || "";
    const low = sec.toLowerCase();
    const isScope = /^##\s*(?:3\.\s*)?.*(?:scope|non-goals|assumptions)/i.test(firstLine);
    const isFunctional = /^##\s*(?:4\.\s*)?.*(?:functional|requirements|flows)/i.test(firstLine);
    const isDesign = /^##\s*(?:5\.\s*)?.*(?:design|ux|interface)/i.test(firstLine);
    const isTech = /^##\s*(?:6\.\s*)?.*(?:technical|architecture|nfr|non-functional)/i.test(firstLine);
    const hitsKeyword = kwLower.some((k) => low.includes(k));

    if (isScope) {
      priority.push(sec.trim());
    } else if (isUiLayer) {
      if (isDesign || isFunctional) {
        priority.push(sec.trim());
      } else if (hitsKeyword) {
        secondary.push(sec.trim());
      }
    } else if (isBackendLayer) {
      if (isTech) {
        priority.push(sec.trim());
      } else if (hitsKeyword && !isDesign) {
        secondary.push(sec.trim());
      }
    } else {
      if (isFunctional || isTech) {
        priority.push(sec.trim());
      } else if (hitsKeyword) {
        secondary.push(sec.trim());
      }
    }
  }
  const matched = [...priority, ...secondary];
  const source = matched.length > 0 ? matched.join("\n\n") : clean;
  if (source.length <= maxChars) return source;
  return `${source.slice(0, maxChars).trimEnd()}\n\n...[truncated for fresh-session token hygiene]`;
}

function selectRelatedTables(erdData, keywords, allowFallback = true) {
  const tables = Array.isArray(erdData?.tables) ? erdData.tables : [];
  if (tables.length === 0) return [];
  if (allowFallback && tables.length <= 5) return tables;
  const kwLower = keywords.map((k) => String(k || "").toLowerCase()).filter((k) => k.length >= 3);
  const picked = tables.filter((t) => {
    const hay = `${t.name || ""} ${t.comment || ""} ${(t.columns || []).map((c) => c.name).join(" ")}`.toLowerCase();
    return kwLower.some((k) => hay.includes(k));
  });
  if (picked.length > 0) return picked;
  return allowFallback ? tables.slice(0, 5) : [];
}

function selectRelevantAdrs(adrs, keywords, maxCount = 5) {
  if (!Array.isArray(adrs) || adrs.length === 0) return [];
  if (adrs.length <= maxCount) return adrs;
  const kwLower = keywords.map((k) => String(k || "").toLowerCase()).filter((k) => k.length >= 3);
  const matched = [];
  const rest = [];
  for (const r of adrs) {
    const hay = `${r.id || ""} ${r.title || ""} ${r.decisionSummary || ""}`.toLowerCase();
    if (kwLower.some((k) => hay.includes(k))) matched.push(r);
    else rest.push(r);
  }
  const combined = [...matched, ...rest.slice(-Math.max(0, maxCount - matched.length))];
  return combined.slice(0, maxCount);
}

/**
 * Builds a concise, fresh-session-ready Markdown context bundle for a Sub-task or Epic.
 */
export function buildContextPack(paths, data, extras, targetRef) {
  const features = Array.isArray(data?.features) ? data.features : [];
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];

  const task = tasks.find((t) => t.ref === targetRef) || null;
  const feature = task
    ? features.find((f) => f.id === task.feature) || null
    : features.find((f) => f.id === targetRef) || null;

  if (!task && !feature) {
    return null;
  }

  const epicName = feature?.name || task?.feature || targetRef;
  const milestone = task?.phase ?? feature?.phase ?? 1;
  const keywords = [
    targetRef,
    epicName,
    feature?.id,
    task?.title,
    task?.story,
    ...(task?.files || []),
    ...(task?.description ? [task.description] : []),
  ]
    .join(" ")
    .split(/[^a-zA-Z0-9_-]+/)
    .filter((w) => w.length >= 3);

  const stories = Array.isArray(feature?.stories) ? feature.stories : [];
  const matchedStory = task?.story
    ? stories.find((s) => s.id === task.story || s.title === task.story || s.userStory === task.story)
    : null;

  const acList = [];
  if (Array.isArray(task?.acceptanceCriteria)) acList.push(...task.acceptanceCriteria);
  if (Array.isArray(matchedStory?.acceptanceCriteria)) {
    for (const c of matchedStory.acceptanceCriteria) {
      if (!acList.includes(c)) acList.push(c);
    }
  }

  const lines = [];
  lines.push(`# Fresh-Session Context Pack: ${task ? task.ref : epicName}`);
  lines.push("");
  lines.push(`> Generated by Fullstack Studio at ${nowIso()} | Paste this pack into a clean session or subagent brief to prevent context poisoning.`);
  lines.push("");
  lines.push("## 1. Scope & Assignment");
  lines.push(`- **Project:** ${data?.project || basename(paths.root)} (${data?.projectType === "existing" ? "Existing Codebase" : "New Project"})`);
  lines.push(`- **Epic:** ${epicName} (\`${feature?.id || task?.feature || targetRef}\`)`);
  lines.push(`- **Milestone:** Milestone ${milestone}`);
  if (task) {
    lines.push(`- **Sub-task:** \`${task.ref}\` — ${task.title}`);
    lines.push(`- **Layer / Kind / Specialist:** \`${task.layer || "frontend"}\` / \`${task.kind || "feature"}\` / \`${task.role || "auto"}\``);
    if (matchedStory?.userStory) {
      lines.push(`- **User Story:** ${matchedStory.userStory}`);
    } else if (task.story) {
      lines.push(`- **User Story:** ${task.story}`);
    }
    if (task.description) lines.push(`- **Details:** ${task.description}`);
    lines.push(`- **Target Files:** ${(task.files || []).length > 0 ? task.files.map((f) => `\`${f}\``).join(", ") : "*(unspecified — assign explicit files before running in parallel)*"}`);
    lines.push(`- **Dependencies:** ${(task.dependsOn || []).length > 0 ? task.dependsOn.map((d) => `\`${d}\``).join(", ") : "None"}`);
  } else {
    const epicTasks = tasks.filter((t) => t.feature === feature.id);
    lines.push(`- **Sub-tasks in Epic:** ${epicTasks.length}`);
    for (const et of epicTasks) {
      lines.push(`  - [${et.status === "done" ? "x" : " "}] \`${et.ref}\` (${et.layer}) — ${et.title}`);
    }
  }
  lines.push("");

  lines.push("## 2. Acceptance Criteria & Definition of Done");
  if (acList.length > 0) {
    lines.push("### Acceptance Criteria");
    for (const c of acList) lines.push(`- [ ] ${c}`);
    lines.push("");
  }
  lines.push("### Mandatory Definition of Done");
  lines.push("- [ ] Implementation matches target files and project conventions without leaked secrets");
  lines.push("- [ ] Unit / integration tests pass locally after the final edit");
  if (task) {
    lines.push(`- [ ] Close sub-task with verification proof: \`node studio.mjs complete "${task.ref}" --test-proof "<summary>"\``);
  }
  lines.push("");

  const taskLayer = String(task?.layer || "").toLowerCase();
  let nextSecNum = 3;
  if (taskLayer !== "prototype") {
    const relatedTables = selectRelatedTables(extras?.erdData, keywords, taskLayer !== "frontend");
    if (relatedTables.length > 0 || taskLayer !== "frontend") {
      lines.push(`## ${nextSecNum}. Related Data Model (ERD)`);
      if (relatedTables.length === 0) {
        lines.push("_No ERD tables defined yet._");
      } else {
        lines.push(`Engine: **${extras?.erdData?.engine || "Unspecified"}**`);
        lines.push("");
        for (const t of relatedTables) {
          const cols = (t.columns || [])
            .slice(0, 12)
            .map((c) => `${c.name}:${c.type}${c.pk ? "(PK)" : c.fk ? `(FK->${c.fk})` : ""}`)
            .join(", ");
          lines.push(`- **${t.name}**: ${cols || "no columns"}`);
        }
      }
      lines.push("");
      nextSecNum++;
    }
  }

  const adrs = selectRelevantAdrs(extras?.adrDocs?.records, keywords, 5);
  lines.push(`## ${nextSecNum}. Accepted Architecture Decisions (ADR)`);
  if (adrs.length === 0) {
    lines.push("_No ADRs recorded yet._");
  } else {
    for (const r of adrs) {
      lines.push(`- **${r.id} (${r.status}):** ${r.title}${r.decisionSummary ? ` — ${r.decisionSummary}` : ""}`);
    }
  }
  lines.push("");
  nextSecNum++;

  const needsDesignSpec = data?.hasUi !== false && Boolean(String(extras?.designMd || "").trim()) &&
    (!task || task.layer === "prototype" || task.layer === "frontend");
  if (needsDesignSpec) {
    lines.push(`## ${nextSecNum}. Design System & Screen Spec (DESIGN.md)`);
    const palette = extractDesignPalette(extras.designMd).slice(0, 8);
    if (palette.length > 0) {
      lines.push(`- **Palette:** ${palette.map((p) => `${p.name} (\`${p.hex}\`)${p.role ? ` — ${p.role}` : ""}`).join(" | ")}`);
    }
    const designSections = parsePrdSections(extras.designMd);
    const themeSec = designSections.find((s) => /visual\s+theme|atmosphere|purpose/i.test(s.rawTitle));
    const themeModeLine = themeSec?.content.split(/\r?\n/).find((l) => /(?:default\s+)?theme\s+mode/i.test(l));
    if (themeModeLine) lines.push(themeModeLine.trim());
    const typoSec = designSections.find((s) => /typography|typeface|fonts?/i.test(s.rawTitle));
    if (typoSec) {
      const typoLines = typoSec.content.split(/\r?\n/).slice(1).map((l) => l.trim()).filter(Boolean).slice(0, 3);
      if (typoLines.length > 0) lines.push(...typoLines);
    }
    const screensSec = designSections.find((s) => /core\s+screen|screen\s+inventory|stitch/i.test(s.rawTitle));
    if (screensSec) {
      const screenLines = screensSec.content.split(/\r?\n/).slice(1).map((l) => l.trim()).filter(Boolean);
      const kwLower = keywords.map((k) => String(k || "").toLowerCase()).filter((k) => k.length >= 3);
      const matchedScreens = screenLines.filter((l) => kwLower.some((k) => l.toLowerCase().includes(k)));
      const pickedScreens = (matchedScreens.length > 0 ? matchedScreens : screenLines).slice(0, 4);
      if (pickedScreens.length > 0) {
        lines.push("- **Target Screens:**");
        for (const sl of pickedScreens) lines.push(`  ${sl.startsWith("-") ? sl : `- ${sl}`}`);
      }
    }
    lines.push("");
    nextSecNum++;
  }

  lines.push(`## ${nextSecNum}. Relevant PRD Excerpt`);
  lines.push(extractPrdExcerpt(extras?.prdMarkdown, keywords, taskLayer));
  lines.push("");
  nextSecNum++;

  const scopeData = extras?.scopeData || null;
  if (
    scopeData
    && (
      (scopeData.readOnlyPaths && scopeData.readOnlyPaths.length > 0)
      || (scopeData.allowedPaths && scopeData.allowedPaths.length > 0)
      || (scopeData.forbiddenActions && scopeData.forbiddenActions.length > 0)
      || (scopeData.dataBoundaries && scopeData.dataBoundaries.length > 0)
    )
  ) {
    lines.push(`## ${nextSecNum}. Scope Guard & Boundaries`);
    if (scopeData.readOnlyPaths?.length > 0) {
      lines.push(`- **Read-Only Paths (Do NOT Modify):** ${scopeData.readOnlyPaths.map((p) => `\`${p}\``).join(", ")}`);
    }
    if (scopeData.allowedPaths?.length > 0) {
      lines.push(`- **Allowed Edit Paths:** ${scopeData.allowedPaths.map((p) => `\`${p}\``).join(", ")}`);
    }
    if (scopeData.forbiddenActions?.length > 0) {
      lines.push(`- **Forbidden Actions:** ${scopeData.forbiddenActions.join("; ")}`);
    }
    if (scopeData.dataBoundaries?.length > 0) {
      lines.push(`- **Data Boundaries:** ${scopeData.dataBoundaries.join("; ")}`);
    }
    lines.push("");
    nextSecNum++;
  }

  const handoffEntries = Array.isArray(extras?.handoffData?.entries) ? extras.handoffData.entries : [];
  if (handoffEntries.length > 0) {
    const latest = handoffEntries[handoffEntries.length - 1];
    lines.push(`## ${nextSecNum}. Latest Session Handoff (${latest.id})`);
    lines.push(`- **Stage / Recorded:** ${latest.stage || "Workflow"} (${latest.createdAt || "-"})`);
    lines.push(`- **Summary:** ${latest.summary}`);
    if (latest.decisions) lines.push(`- **Key Decisions:** ${latest.decisions}`);
    if (latest.risks) lines.push(`- **Open Risks:** ${latest.risks}`);
    lines.push(`- **Immediate Next Step:** ${latest.next}`);
    lines.push("");
  }

  return lines.join("\n");
}

/**
 * CLI handler for `studio.mjs context <subtask-ref|epic-id> [--out <file>] [--json]`.
 */
export function cmdContext(paths, targetRef, flags, helpers) {
  if (!targetRef) {
    failExit('Usage: studio.mjs context <subtask-ref|epic-id> [--out <file>] [--json]');
  }
  const data = helpers.readTasks(paths);
  const extras = helpers.loadWorkspaceExtras(paths, data);
  const markdown = buildContextPack(paths, data, extras, targetRef);
  if (!markdown) {
    failExit(`No Sub-task or Epic matching '${targetRef}' was found in ${paths.dirName}/tasks.json.`);
  }
  const outPath = typeof flags.out === "string" && flags.out.trim()
    ? resolve(paths.root, flags.out.trim())
    : join(paths.contextDir, `${sanitizeContextFilename(targetRef)}.md`);

  writeFileAtomic(outPath, markdown);

  if (flags.json) {
    const payload = isCompactMode()
      ? { ok: true, ref: targetRef, outPath, exists: existsSync(outPath), chars: markdown.length }
      : { ok: true, ref: targetRef, outPath, exists: existsSync(outPath), markdown };
    console.log(formatJsonOutput(payload));
    return;
  }
  printVisualCard("CONTEXT PACK READY", `${targetRef}`, [
    `Saved : ${outPath}`,
    `Size  : ${markdown.length} chars (PRD excerpt + ERD + ADRs + DoD)`,
    `Usage : Paste this file into a fresh AI session or subagent prompt.`,
  ]);
}
