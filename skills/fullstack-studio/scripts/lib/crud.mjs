import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ERD_JSON_FILE,
  failExit,
  LAYER_ORDER,
  nowIso,
  printVisualCard,
  readOptionalJson,
  withTasksLock,
  writeFileAtomic,
} from "./common.mjs";
import { normalizeRoleId } from "./agents.mjs";

function parseListFlag(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split(/[|,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parsePipeList(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  const delim = raw.includes("|") ? "|" : ",";
  return raw
    .split(delim)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * CLI handler for `studio.mjs epic add ...` (alias `feature add`) so agents never hand-edit tasks.json JSON arrays.
 */
export function cmdFeature(paths, subcmd, flags, helpers) {
  if (subcmd !== "add") {
    failExit('Usage: studio.mjs epic add --id <slug> --name "<Name>" [--milestone <n>] [--stories "a,b"] [--desc "..."] [--json]');
  }
  const lock = helpers.withTasksLock || withTasksLock;
  const feature = lock(paths, () => {
    const data = helpers.readTasks(paths);
    const id = typeof flags.id === "string" ? flags.id.trim() : "";
    const name = typeof flags.name === "string" ? flags.name.trim() : "";
    if (!id || !name) {
      failExit("Both --id and --name are required to add an Epic.");
    }
    if (!Array.isArray(data.features)) data.features = [];
    if (data.features.some((f) => f.id === id)) {
      failExit(`Epic '${id}' already exists in ${paths.dirName}/tasks.json.`);
    }

    const rawMilestone = flags.milestone ?? flags.phase ?? "1";
    const phase = Math.max(1, Number.parseInt(String(rawMilestone), 10) || 1);
    const subFeatures = parsePipeList(flags.stories ?? flags.sub);
    const entry = {
      id,
      name,
      phase,
      ...(typeof flags.desc === "string" && flags.desc.trim() ? { description: flags.desc.trim() } : {}),
      subFeatures,
      stories: subFeatures.map((title, idx) => ({
        id: `${id}-story-${idx + 1}`,
        title,
        userStory: title,
        acceptanceCriteria: [],
      })),
    };
    data.features.push(entry);
    helpers.saveTasks(paths, data);
    return { entry, totalEpics: data.features.length, subFeatures };
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, epic: feature.entry, feature: feature.entry, totalEpics: feature.totalEpics, totalFeatures: feature.totalEpics }, null, 2));
    return;
  }
  printVisualCard("EPIC ADDED", `${feature.entry.id}: ${feature.entry.name}`, [
    `Milestone    : Milestone ${feature.entry.phase}`,
    `User Stories : ${feature.subFeatures.length > 0 ? feature.subFeatures.join(", ") : "(none)"}`,
  ]);
}

export const cmdEpic = cmdFeature;

/**
 * CLI handler for `studio.mjs story add --epic <id> --title "<Title>" [--as "<role>"] [--want "<action>"] [--so "<benefit>"] [--ac "c1|c2"]`.
 */
export function cmdStory(paths, subcmd, flags, helpers) {
  if (subcmd !== "add") {
    failExit('Usage: studio.mjs story add --epic <id> --title "<Title>" [--as "<role>"] [--want "<action>"] [--so "<benefit>"] [--ac "c1|c2"] [--json]');
  }
  const lock = helpers.withTasksLock || withTasksLock;
  const saved = lock(paths, () => {
    const data = helpers.readTasks(paths);
    const epicId = String(flags.epic ?? flags.feature ?? "").trim();
    const title = typeof flags.title === "string" ? flags.title.trim() : "";
    if (!epicId || !title) {
      failExit("Both --epic and --title are required to add a User Story.");
    }
    const epic = (data.features ?? []).find((f) => f.id === epicId);
    if (!epic) {
      failExit(`Epic '${epicId}' does not exist. Create it first with: studio.mjs epic add`);
    }
    if (!Array.isArray(epic.subFeatures)) epic.subFeatures = [];
    if (!Array.isArray(epic.stories)) epic.stories = [];

    const slug = String(flags.id || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || `story-${epic.stories.length + 1}`;
    if (epic.stories.some((s) => s.id === slug)) {
      failExit(`User Story '${slug}' already exists in Epic '${epicId}'.`);
    }

    const asRole = typeof flags.as === "string" ? flags.as.trim() : "";
    const wantAction = typeof flags.want === "string" ? flags.want.trim() : "";
    const soBenefit = typeof flags.so === "string" ? flags.so.trim() : "";
    const userStory = typeof flags.statement === "string" && flags.statement.trim()
      ? flags.statement.trim()
      : (asRole || wantAction || soBenefit)
        ? `As a ${asRole || "user"}, I want ${wantAction || title}, so that ${soBenefit || "the goal is achieved"}.`
        : title;
    const acceptanceCriteria = parsePipeList(flags.ac);
    const requirementIds = parseListFlag(flags.reqs ?? flags["req-ids"]).map((id) => id.toUpperCase());
    const storyObj = {
      id: slug,
      title,
      userStory,
      acceptanceCriteria: acceptanceCriteria.length > 0 ? acceptanceCriteria : [`${title} behavior verified by automated tests`],
      ...(requirementIds.length > 0 ? { requirementIds } : {}),
    };

    epic.stories.push(storyObj);
    if (!epic.subFeatures.includes(title)) epic.subFeatures.push(title);
    helpers.saveTasks(paths, data);
    return { epicId, storyObj, totalStories: epic.stories.length };
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, epicId: saved.epicId, story: saved.storyObj, totalStories: saved.totalStories }, null, 2));
    return;
  }
  printVisualCard("USER STORY ADDED", `${saved.epicId} / ${saved.storyObj.title}`, [
    `Statement : ${saved.storyObj.userStory}`,
    `Criteria  : ${saved.storyObj.acceptanceCriteria.length} acceptance criterion(a)`,
  ]);
}

/**
 * CLI handler for `studio.mjs subtask add ...` (alias `task add`) with automatic position calculation and schema safety.
 */
export function cmdTask(paths, subcmd, flags, helpers) {
  if (subcmd !== "add") {
    failExit('Usage: studio.mjs subtask add --ref <epic/slug> --title "<Title>" [--epic <id>] [--story "<story>"] [--milestone <n>] [--layer <layer>] [--kind feature|revision|foundation] [--files "a,b"] [--deps "x,y"] [--ac "c1|c2"] [--role <specialist>] [--exclusive] [--json]');
  }
  const lock = helpers.withTasksLock || withTasksLock;
  const saved = lock(paths, () => {
    const data = helpers.readTasks(paths);
    const ref = typeof flags.ref === "string" ? flags.ref.trim() : "";
    const title = typeof flags.title === "string" ? flags.title.trim() : "";
    if (!ref || !title) {
      failExit("Both --ref and --title are required to add a Sub-task.");
    }

    const inferredFeature = ref.includes("/") ? ref.split("/")[0].trim() : "";
    const rawEpic = flags.epic ?? flags.feature ?? "";
    const featureId = (typeof rawEpic === "string" && rawEpic.trim()) ? rawEpic.trim() : inferredFeature;
    const featureObj = (data.features ?? []).find((f) => f.id === featureId);
    if (!featureObj) {
      failExit(`Epic '${featureId || "(missing)"}' does not exist. Create it first with: studio.mjs epic add`);
    }
    if (!Array.isArray(data.tasks)) data.tasks = [];
    if (data.tasks.some((t) => t.ref === ref)) {
      failExit(`Sub-task '${ref}' already exists in ${paths.dirName}/tasks.json.`);
    }

    const layer = typeof flags.layer === "string" && flags.layer.trim() ? flags.layer.trim().toLowerCase() : "frontend";
    if (!LAYER_ORDER.includes(layer)) {
      failExit(`Invalid --layer '${layer}'. Allowed: ${LAYER_ORDER.join(", ")}`);
    }
    const rawKind = typeof flags.kind === "string" ? flags.kind.trim().toLowerCase() : "feature";
    const kind = rawKind === "revision" ? "revision" : rawKind === "foundation" ? "foundation" : "feature";
    const rawMilestone = flags.milestone ?? flags.phase ?? featureObj.phase ?? "1";
    const phase = Math.max(1, Number.parseInt(String(rawMilestone), 10) || 1);

    const siblings = data.tasks.filter((t) => (t.phase ?? 1) === phase && t.layer === layer && t.feature === featureId);
    const maxPos = siblings.reduce((m, t) => Math.max(m, Number(t.position) || 0), 0);
    const position = Number.isInteger(Number(flags.position)) && Number(flags.position) > 0
      ? Number(flags.position)
      : maxPos + 1;

    const files = parseListFlag(flags.files);
    const dependsOn = parseListFlag(flags.deps);
    const ac = parsePipeList(flags.ac);
    const requirementIds = parseListFlag(flags.reqs ?? flags["req-ids"]).map((id) => id.toUpperCase());
    const testRefs = parseListFlag(flags["test-refs"] ?? flags.tests);
    const evidenceRefs = parseListFlag(flags["evidence-refs"]);
    const readinessPlan = typeof flags["verification-plan"] === "string" && flags["verification-plan"].trim()
      ? flags["verification-plan"].trim()
      : (typeof flags["test-plan"] === "string" && flags["test-plan"].trim() ? flags["test-plan"].trim() : "");
    const filesUnknownReason = typeof flags["files-unknown"] === "string" && flags["files-unknown"].trim()
      ? flags["files-unknown"].trim()
      : (flags["files-unknown"] === true ? "Target files cannot be determined until discovery" : "");
    const role = typeof flags.role === "string" && flags.role.trim() ? normalizeRoleId(flags.role.trim()) : undefined;
    const story = typeof flags.story === "string" && flags.story.trim() ? flags.story.trim() : undefined;

    const task = {
      ref,
      title,
      ...(typeof flags.desc === "string" && flags.desc.trim() ? { description: flags.desc.trim() } : {}),
      feature: featureId,
      ...(story ? { story } : {}),
      phase,
      layer,
      kind,
      position,
      status: "todo",
      ...(role ? { role } : {}),
      ...(flags.exclusive ? { exclusive: true } : {}),
      ...(flags["technical-only"] ? { technicalOnly: true } : {}),
      ...(files.length > 0 ? { files } : {}),
      ...(filesUnknownReason ? { filesUnknownReason } : {}),
      ...(dependsOn.length > 0 ? { dependsOn } : {}),
      ...(requirementIds.length > 0 ? { requirementIds } : {}),
      ...(testRefs.length > 0 ? { testRefs } : {}),
      ...(evidenceRefs.length > 0 ? { evidenceRefs } : {}),
      ...(readinessPlan ? { readinessPlan } : {}),
      acceptanceCriteria: ac.length > 0 ? ac : ["Verify implemented behavior and automated tests"],
      log: [],
    };

    data.tasks.push(task);
    helpers.saveTasks(paths, data);
    return { task, totalTasks: data.tasks.length, files, story };
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, subtask: saved.task, task: saved.task, totalSubtasks: saved.totalTasks, totalTasks: saved.totalTasks }, null, 2));
    return;
  }
  printVisualCard("SUB-TASK ADDED", `${saved.task.ref}: ${saved.task.title}`, [
    `Epic      : ${saved.task.feature} | Milestone ${saved.task.phase} | Layer ${saved.task.layer}`,
    `Kind      : ${saved.task.kind} | Position ${saved.task.position}${saved.story ? ` | Story: ${saved.story}` : ""}`,
    ...(saved.files.length > 0 ? [`Files     : ${saved.files.join(", ")}`] : []),
  ]);
}

export const cmdSubtask = cmdTask;

function normalizeStringList(val, pipeMode = false) {
  if (Array.isArray(val)) {
    return val.map((v) => String(v ?? "").trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return pipeMode ? parsePipeList(val) : parseListFlag(val);
  }
  return [];
}

/**
 * CLI handler for `studio.mjs backlog import --file <path.json> [--stdin] [--skip-existing] [--compact] [--json]`.
 * Atomically imports multiple Epics (with nested Stories) and Sub-tasks in a single locked write.
 */
export function cmdBacklog(paths, subcmd, flags, helpers) {
  if (subcmd !== "import") {
    failExit('Usage: studio.mjs backlog import (--file <path.json> | --stdin) [--skip-existing] [--compact] [--json]');
  }
  let rawJson = "";
  if (flags.stdin) {
    try {
      rawJson = readFileSync(0, "utf8");
    } catch (err) {
      failExit(`Failed to read backlog JSON from stdin: ${err?.message || err}`);
    }
  } else if (typeof flags.file === "string" && flags.file.trim()) {
    const filePath = resolve(paths.root, flags.file.trim());
    if (!existsSync(filePath)) {
      failExit(`Backlog JSON file not found: ${filePath}`);
    }
    rawJson = readFileSync(filePath, "utf8");
  } else {
    failExit('Provide --file <path.json> or --stdin for backlog import.');
  }

  let payload;
  try {
    payload = JSON.parse(rawJson);
  } catch (err) {
    failExit(`Invalid backlog JSON: ${err?.message || err}`);
  }
  if (!payload || typeof payload !== "object") {
    failExit("Backlog JSON root must be an object with optional epics[] and subtasks[] arrays.");
  }

  const epicsInput = Array.isArray(payload.epics)
    ? payload.epics
    : Array.isArray(payload.features)
      ? payload.features
      : [];
  const subtasksInput = Array.isArray(payload.subtasks)
    ? payload.subtasks
    : Array.isArray(payload.tasks)
      ? payload.tasks
      : [];
  const skipExisting = Boolean(flags["skip-existing"]);
  const lock = helpers.withTasksLock || withTasksLock;

  const summary = lock(paths, () => {
    const data = helpers.readTasks(paths);
    if (!Array.isArray(data.features)) data.features = [];
    if (!Array.isArray(data.tasks)) data.tasks = [];

    let epicsAdded = 0;
    let storiesAdded = 0;
    let subtasksAdded = 0;
    let skipped = 0;

    for (const rawEpic of epicsInput) {
      if (!rawEpic || typeof rawEpic !== "object") continue;
      const id = typeof rawEpic.id === "string" ? rawEpic.id.trim() : "";
      const name = typeof rawEpic.name === "string" ? rawEpic.name.trim() : "";
      if (!id || !name) {
        failExit("Each epic in backlog JSON requires non-empty 'id' and 'name'.");
      }
      const existingEpic = data.features.find((f) => f.id === id);
      if (existingEpic) {
        if (skipExisting) {
          skipped++;
          continue;
        }
        failExit(`Epic '${id}' already exists in ${paths.dirName}/tasks.json (pass --skip-existing to skip duplicates).`);
      }

      const phase = Math.max(1, Number.parseInt(String(rawEpic.milestone ?? rawEpic.phase ?? 1), 10) || 1);
      const desc = typeof rawEpic.description === "string" && rawEpic.description.trim()
        ? rawEpic.description.trim()
        : (typeof rawEpic.desc === "string" && rawEpic.desc.trim() ? rawEpic.desc.trim() : "");
      const rawStories = Array.isArray(rawEpic.stories)
        ? rawEpic.stories
        : normalizeStringList(rawEpic.stories ?? rawEpic.subFeatures, true);

      const stories = [];
      const subFeatures = [];
      for (let i = 0; i < rawStories.length; i++) {
        const s = rawStories[i];
        if (typeof s === "string" && s.trim()) {
          const title = s.trim();
          stories.push({
            id: `${id}-story-${i + 1}`,
            title,
            userStory: title,
            acceptanceCriteria: [`${title} behavior verified by automated tests`],
          });
          subFeatures.push(title);
          storiesAdded++;
        } else if (s && typeof s === "object" && typeof s.title === "string" && s.title.trim()) {
          const title = s.title.trim();
          const slug = String(s.id || title)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 48) || `${id}-story-${i + 1}`;
          const asRole = typeof s.as === "string" ? s.as.trim() : "";
          const wantAction = typeof s.want === "string" ? s.want.trim() : "";
          const soBenefit = typeof s.so === "string" ? s.so.trim() : "";
          const userStory = typeof s.userStory === "string" && s.userStory.trim()
            ? s.userStory.trim()
            : typeof s.statement === "string" && s.statement.trim()
              ? s.statement.trim()
              : (asRole || wantAction || soBenefit)
                ? `As a ${asRole || "user"}, I want ${wantAction || title}, so that ${soBenefit || "the goal is achieved"}.`
                : title;
          const ac = normalizeStringList(s.ac ?? s.acceptanceCriteria, true);
          const reqs = normalizeStringList(s.reqs ?? s.requirementIds, false).map((r) => r.toUpperCase());
          stories.push({
            id: slug,
            title,
            userStory,
            acceptanceCriteria: ac.length > 0 ? ac : [`${title} behavior verified by automated tests`],
            ...(reqs.length > 0 ? { requirementIds: reqs } : {}),
          });
          subFeatures.push(title);
          storiesAdded++;
        }
      }

      data.features.push({
        id,
        name,
        phase,
        ...(desc ? { description: desc } : {}),
        subFeatures,
        stories,
      });
      epicsAdded++;
    }

    for (const rawTask of subtasksInput) {
      if (!rawTask || typeof rawTask !== "object") continue;
      const ref = typeof rawTask.ref === "string" ? rawTask.ref.trim() : "";
      const title = typeof rawTask.title === "string" ? rawTask.title.trim() : "";
      if (!ref || !title) {
        failExit("Each subtask in backlog JSON requires non-empty 'ref' and 'title'.");
      }
      const inferredFeature = ref.includes("/") ? ref.split("/")[0].trim() : "";
      const featureId = typeof rawTask.epic === "string" && rawTask.epic.trim()
        ? rawTask.epic.trim()
        : typeof rawTask.feature === "string" && rawTask.feature.trim()
          ? rawTask.feature.trim()
          : inferredFeature;
      const featureObj = data.features.find((f) => f.id === featureId);
      if (!featureObj) {
        failExit(`Epic '${featureId || "(missing)"}' does not exist for subtask '${ref}'.`);
      }
      if (data.tasks.some((t) => t.ref === ref)) {
        if (skipExisting) {
          skipped++;
          continue;
        }
        failExit(`Sub-task '${ref}' already exists in ${paths.dirName}/tasks.json (pass --skip-existing to skip duplicates).`);
      }

      const layer = typeof rawTask.layer === "string" && rawTask.layer.trim()
        ? rawTask.layer.trim().toLowerCase()
        : "frontend";
      if (!LAYER_ORDER.includes(layer)) {
        failExit(`Invalid layer '${layer}' on subtask '${ref}'. Allowed: ${LAYER_ORDER.join(", ")}`);
      }
      const rawKind = typeof rawTask.kind === "string" ? rawTask.kind.trim().toLowerCase() : "feature";
      const kind = rawKind === "revision" ? "revision" : rawKind === "foundation" ? "foundation" : "feature";
      const phase = Math.max(1, Number.parseInt(String(rawTask.milestone ?? rawTask.phase ?? featureObj.phase ?? 1), 10) || 1);
      const siblings = data.tasks.filter((t) => (t.phase ?? 1) === phase && t.layer === layer && t.feature === featureId);
      const maxPos = siblings.reduce((m, t) => Math.max(m, Number(t.position) || 0), 0);
      const position = Number.isInteger(Number(rawTask.position)) && Number(rawTask.position) > 0
        ? Number(rawTask.position)
        : maxPos + 1;

      const files = normalizeStringList(rawTask.files, false);
      const dependsOn = normalizeStringList(rawTask.deps ?? rawTask.dependsOn, false);
      const ac = normalizeStringList(rawTask.ac ?? rawTask.acceptanceCriteria, true);
      const requirementIds = normalizeStringList(rawTask.reqs ?? rawTask.requirementIds, false).map((r) => r.toUpperCase());
      const testRefs = normalizeStringList(rawTask.testRefs ?? rawTask.tests, false);
      const evidenceRefs = normalizeStringList(rawTask.evidenceRefs, false);
      const role = typeof rawTask.role === "string" && rawTask.role.trim() ? normalizeRoleId(rawTask.role.trim()) : undefined;
      const story = typeof rawTask.story === "string" && rawTask.story.trim() ? rawTask.story.trim() : undefined;
      const desc = typeof rawTask.description === "string" && rawTask.description.trim()
        ? rawTask.description.trim()
        : (typeof rawTask.desc === "string" && rawTask.desc.trim() ? rawTask.desc.trim() : "");

      data.tasks.push({
        ref,
        title,
        ...(desc ? { description: desc } : {}),
        feature: featureId,
        ...(story ? { story } : {}),
        phase,
        layer,
        kind,
        position,
        status: "todo",
        ...(role ? { role } : {}),
        ...(rawTask.exclusive ? { exclusive: true } : {}),
        ...(rawTask.technicalOnly ? { technicalOnly: true } : {}),
        ...(files.length > 0 ? { files } : {}),
        ...(dependsOn.length > 0 ? { dependsOn } : {}),
        ...(requirementIds.length > 0 ? { requirementIds } : {}),
        ...(testRefs.length > 0 ? { testRefs } : {}),
        ...(evidenceRefs.length > 0 ? { evidenceRefs } : {}),
        acceptanceCriteria: ac.length > 0 ? ac : ["Verify implemented behavior and automated tests"],
        log: [],
      });
      subtasksAdded++;
    }

    helpers.saveTasks(paths, data);
    return {
      epicsAdded,
      storiesAdded,
      subtasksAdded,
      skipped,
      totalEpics: data.features.length,
      totalSubtasks: data.tasks.length,
    };
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, ...summary }, null, 2));
    return;
  }
  printVisualCard("BACKLOG IMPORTED", `+${summary.epicsAdded} epic(s), +${summary.storiesAdded} story(ies), +${summary.subtasksAdded} sub-task(s)`, [
    `Totals  : ${summary.totalEpics} epics, ${summary.totalSubtasks} sub-tasks`,
    ...(summary.skipped > 0 ? [`Skipped : ${summary.skipped} existing item(s)`] : []),
  ]);
}

function mergeUniqueStrings(existing = [], additions = [], upper = false) {
  const out = [...(Array.isArray(existing) ? existing : [])];
  const seen = new Set(out.map((v) => (upper ? String(v).toUpperCase() : String(v))));
  for (const raw of additions) {
    const val = upper ? String(raw).trim().toUpperCase() : String(raw).trim();
    if (!val || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
  }
  return out;
}

/**
 * CLI handler for `studio.mjs link <ref> [--reqs "FR-1,FR-2"] [--test-refs "..."] [--evidence-refs "..."] [--story "..."] [--files "..."] [--verification-plan "..."] [--technical-only] [--json]`.
 */
export function cmdLink(paths, ref, flags, helpers) {
  if (!ref) {
    failExit('Usage: studio.mjs link <ref> [--reqs "FR-1,F1-AC1"] [--test-refs "tests/a.test.mjs"] [--evidence-refs "..."] [--story "<id>"] [--files "a,b"] [--verification-plan "..."] [--technical-only] [--json]');
  }
  const lock = helpers.withTasksLock || withTasksLock;
  const updated = lock(paths, () => {
    const data = helpers.readTasks(paths);
    const task = (data.tasks || []).find((t) => t.ref === ref);
    if (!task) {
      failExit(`Sub-task '${ref}' was not found in ${paths.dirName}/tasks.json.`);
    }

    const reqs = parseListFlag(flags.reqs ?? flags["req-ids"]);
    const testRefs = parseListFlag(flags["test-refs"] ?? flags.tests);
    const evidenceRefs = parseListFlag(flags["evidence-refs"]);
    const files = parseListFlag(flags.files);
    const ac = parsePipeList(flags.ac);
    const plan = typeof flags["verification-plan"] === "string" && flags["verification-plan"].trim()
      ? flags["verification-plan"].trim()
      : (typeof flags["test-plan"] === "string" && flags["test-plan"].trim() ? flags["test-plan"].trim() : "");

    if (reqs.length > 0) task.requirementIds = mergeUniqueStrings(task.requirementIds, reqs, true);
    if (testRefs.length > 0) task.testRefs = mergeUniqueStrings(task.testRefs, testRefs, false);
    if (evidenceRefs.length > 0) task.evidenceRefs = mergeUniqueStrings(task.evidenceRefs, evidenceRefs, false);
    if (files.length > 0) task.files = mergeUniqueStrings(task.files, files, false);
    if (ac.length > 0) task.acceptanceCriteria = ac;
    if (typeof flags.story === "string" && flags.story.trim()) task.story = flags.story.trim();
    if (plan) task.readinessPlan = plan;
    if (flags["technical-only"]) task.technicalOnly = true;
    if (typeof flags["files-unknown"] === "string" && flags["files-unknown"].trim()) {
      task.filesUnknownReason = flags["files-unknown"].trim();
    } else if (flags["files-unknown"] === true) {
      task.filesUnknownReason = "Target files cannot be determined until discovery";
    }

    helpers.saveTasks(paths, data);
    return task;
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, task: updated }, null, 2));
    return;
  }
  printVisualCard("TRACEABILITY LINKED", `${updated.ref}: ${updated.title}`, [
    `Requirements : ${(updated.requirementIds || []).length ? updated.requirementIds.join(", ") : "(none)"}`,
    `Test Refs    : ${(updated.testRefs || []).length ? updated.testRefs.join(", ") : "(none)"}`,
    `Evidence Refs: ${(updated.evidenceRefs || []).length ? updated.evidenceRefs.join(", ") : "(none)"}`,
    ...(updated.readinessPlan ? [`Verify Plan  : ${updated.readinessPlan}`] : []),
  ]);
}

function parseColumnSpec(spec, tableName) {
  const parts = String(spec || "").split(":").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const col = {
    name: parts[0],
    type: parts[1] || "text",
    comment: `${parts[0]} field on ${tableName}`,
  };
  for (const mod of parts.slice(2)) {
    const lower = mod.toLowerCase();
    if (lower === "pk") col.pk = true;
    else if (lower === "unique") col.unique = true;
    else if (lower === "nullable") col.nullable = true;
    else if (lower.startsWith("fk=")) col.fk = mod.slice(3).trim();
    else if (lower.startsWith("ondelete=")) col.onDelete = mod.slice(9).trim().toUpperCase();
    else if (lower.startsWith("comment=")) col.comment = mod.slice(8).trim() || col.comment;
  }
  return col;
}

/**
 * CLI handler for `studio.mjs erd set-engine`, `add-table`, and `add-relation`.
 */
export function cmdErdMutate(paths, subcmd, flags, helpers) {
  const erdData = existsSync(paths.erdJson)
    ? readOptionalJson(paths.erdJson, { updatedAt: nowIso(), engine: "PostgreSQL", engineReason: "", tables: [], relations: [] })
    : { updatedAt: nowIso(), engine: "PostgreSQL", engineReason: "Relational application data store", tables: [], relations: [] };
  if (!Array.isArray(erdData.tables)) erdData.tables = [];
  if (!Array.isArray(erdData.relations)) erdData.relations = [];

  if (subcmd === "set-engine") {
    const engine = typeof flags.engine === "string" ? flags.engine.trim() : "";
    if (!engine) {
      failExit('Usage: studio.mjs erd set-engine --engine "<Engine|None>" [--reason "<Why this database fits the chosen stack>"] [--json]');
    }
    const reasonRaw = typeof flags.reason === "string" && flags.reason.trim()
      ? flags.reason.trim()
      : (typeof flags["engine-reason"] === "string" && flags["engine-reason"].trim() ? flags["engine-reason"].trim() : "");
    erdData.engine = engine;
    if (reasonRaw) erdData.engineReason = reasonRaw;
    erdData.updatedAt = nowIso();
    writeFileAtomic(paths.erdJson, JSON.stringify(erdData, null, 2) + "\n");
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, engine: erdData.engine, engineReason: erdData.engineReason || "", totalTables: erdData.tables.length }, null, 2));
      return;
    }
    printVisualCard("ERD ENGINE UPDATED", `${erdData.engine}`, [
      `Reason  : ${erdData.engineReason || "(not set)"}`,
      `Tables  : ${erdData.tables.length}`,
    ]);
    return;
  }

  if (subcmd === "add-table") {
    const id = typeof flags.id === "string" && flags.id.trim()
      ? flags.id.trim()
      : (typeof flags.name === "string" ? flags.name.trim() : "");
    if (!id) {
      failExit('Usage: studio.mjs erd add-table --id <table> [--name <table>] [--cols "id:uuid:pk,email:text:unique"] [--comment "..."] [--engine "PostgreSQL"]');
    }
    const name = typeof flags.name === "string" && flags.name.trim() ? flags.name.trim() : id;
    if (typeof flags.engine === "string" && flags.engine.trim()) erdData.engine = flags.engine.trim();
    if (typeof flags["engine-reason"] === "string" && flags["engine-reason"].trim()) {
      erdData.engineReason = flags["engine-reason"].trim();
    }

    const colSpecs = parsePipeList(flags.cols);
    const columns = colSpecs.map((s) => parseColumnSpec(s, name)).filter(Boolean);
    if (columns.length === 0) {
      columns.push({ name: "id", type: "uuid", pk: true, comment: `Unique identifier for ${name}` });
    }
    const comment = typeof flags.comment === "string" && flags.comment.trim()
      ? flags.comment.trim()
      : `${name} domain records`;

    const existingIdx = erdData.tables.findIndex((t) => t.id === id || t.name === name);
    const nextTable = { id, name, comment, columns };
    if (existingIdx !== -1) {
      erdData.tables[existingIdx] = { ...erdData.tables[existingIdx], ...nextTable };
    } else {
      erdData.tables.push(nextTable);
    }
    erdData.updatedAt = nowIso();
    writeFileAtomic(paths.erdJson, JSON.stringify(erdData, null, 2) + "\n");
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, table: nextTable, totalTables: erdData.tables.length }, null, 2));
      return;
    }
    printVisualCard("ERD TABLE SAVED", `${nextTable.name} (${nextTable.columns.length} columns)`, [
      `Engine  : ${erdData.engine}`,
      `Comment : ${nextTable.comment}`,
    ]);
    return;
  }

  if (subcmd === "add-relation") {
    const from = typeof flags.from === "string" ? flags.from.trim() : "";
    const to = typeof flags.to === "string" ? flags.to.trim() : "";
    const toCol = typeof flags["to-col"] === "string" ? flags["to-col"].trim() : "";
    if (!from || !to || !toCol) {
      failExit('Usage: studio.mjs erd add-relation --from <parent> --to <child> --to-col <fk_col> [--from-col id] [--cardinality 1:N] [--on-delete CASCADE] [--comment "..."]');
    }
    const fromCol = typeof flags["from-col"] === "string" && flags["from-col"].trim() ? flags["from-col"].trim() : "id";
    const cardinality = typeof flags.cardinality === "string" && ["1:1", "1:N", "M:N"].includes(flags.cardinality.trim())
      ? flags.cardinality.trim()
      : "1:N";
    const label = typeof flags.label === "string" && flags.label.trim() ? flags.label.trim() : `${from} -> ${to}`;
    const comment = typeof flags.comment === "string" && flags.comment.trim()
      ? flags.comment.trim()
      : `${cardinality} relation from ${from}.${fromCol} to ${to}.${toCol}`;
    const onDelete = typeof flags["on-delete"] === "string" && flags["on-delete"].trim()
      ? flags["on-delete"].trim().toUpperCase()
      : undefined;

    const rel = { from, fromCol, to, toCol, cardinality, label, ...(onDelete ? { onDelete } : {}), comment };
    const relIdx = erdData.relations.findIndex((r) => r.from === from && r.to === to && r.toCol === toCol);
    if (relIdx !== -1) erdData.relations[relIdx] = rel;
    else erdData.relations.push(rel);

    const childTable = erdData.tables.find((t) => t.id === to || t.name === to);
    const childCol = childTable && Array.isArray(childTable.columns)
      ? childTable.columns.find((c) => c.name === toCol)
      : null;
    if (childCol) {
      childCol.fk = `${from}.${fromCol}`;
      if (onDelete) childCol.onDelete = onDelete;
    }

    erdData.updatedAt = nowIso();
    writeFileAtomic(paths.erdJson, JSON.stringify(erdData, null, 2) + "\n");
    if (typeof helpers.onChanged === "function") helpers.onChanged();

    if (flags.json) {
      console.log(JSON.stringify({ ok: true, relation: rel, totalRelations: erdData.relations.length }, null, 2));
      return;
    }
    printVisualCard("ERD RELATION SAVED", `${from}.${fromCol} -> ${to}.${toCol} (${cardinality})`, [
      `OnDelete: ${onDelete || "not set"}`,
      `Comment : ${comment}`,
    ]);
    return;
  }

  failExit(`Unknown erd subcommand '${subcmd}'. Use set-engine, add-table, or add-relation.`);
}
