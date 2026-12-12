import { existsSync } from "node:fs";
import {
  ERD_JSON_FILE,
  failExit,
  LAYER_ORDER,
  nowIso,
  printVisualCard,
  readOptionalJson,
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
 * CLI handler for `studio.mjs feature add ...` so agents never hand-edit tasks.json JSON arrays.
 */
export function cmdFeature(paths, subcmd, flags, helpers) {
  if (subcmd !== "add") {
    failExit('Usage: studio.mjs feature add --id <slug> --name "<Name>" [--phase <n>] [--sub "a,b"] [--desc "..."] [--json]');
  }
  const data = helpers.readTasks(paths);
  const id = typeof flags.id === "string" ? flags.id.trim() : "";
  const name = typeof flags.name === "string" ? flags.name.trim() : "";
  if (!id || !name) {
    failExit("Both --id and --name are required to add a feature.");
  }
  if (!Array.isArray(data.features)) data.features = [];
  if (data.features.some((f) => f.id === id)) {
    failExit(`Feature '${id}' already exists in ${paths.dirName}/tasks.json.`);
  }

  const phase = Math.max(1, Number.parseInt(String(flags.phase || "1"), 10) || 1);
  const subFeatures = parsePipeList(flags.sub);
  const feature = {
    id,
    name,
    phase,
    ...(typeof flags.desc === "string" && flags.desc.trim() ? { description: flags.desc.trim() } : {}),
    subFeatures,
  };
  data.features.push(feature);
  helpers.saveTasks(paths, data);

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, feature, totalFeatures: data.features.length }, null, 2));
    return;
  }
  printVisualCard("FEATURE ADDED", `${feature.id} — ${feature.name}`, [
    `Phase       : ${feature.phase}`,
    `SubFeatures : ${subFeatures.length > 0 ? subFeatures.join(", ") : "(none)"}`,
  ]);
}

/**
 * CLI handler for `studio.mjs task add ...` with automatic position calculation and schema safety.
 */
export function cmdTask(paths, subcmd, flags, helpers) {
  if (subcmd !== "add") {
    failExit('Usage: studio.mjs task add --ref <feature/slug> --title "<Title>" [--feature <id>] [--phase <n>] [--layer <layer>] [--kind feature|revision] [--files "a,b"] [--deps "x,y"] [--ac "c1|c2"] [--role <specialist>] [--exclusive] [--json]');
  }
  const data = helpers.readTasks(paths);
  const ref = typeof flags.ref === "string" ? flags.ref.trim() : "";
  const title = typeof flags.title === "string" ? flags.title.trim() : "";
  if (!ref || !title) {
    failExit("Both --ref and --title are required to add a task.");
  }

  const inferredFeature = ref.includes("/") ? ref.split("/")[0].trim() : "";
  const featureId = (typeof flags.feature === "string" && flags.feature.trim()) ? flags.feature.trim() : inferredFeature;
  const featureObj = (data.features ?? []).find((f) => f.id === featureId);
  if (!featureObj) {
    failExit(`Feature '${featureId || "(missing)"}' does not exist. Create it first with: studio.mjs feature add`);
  }
  if (!Array.isArray(data.tasks)) data.tasks = [];
  if (data.tasks.some((t) => t.ref === ref)) {
    failExit(`Task '${ref}' already exists in ${paths.dirName}/tasks.json.`);
  }

  const layer = typeof flags.layer === "string" && flags.layer.trim() ? flags.layer.trim().toLowerCase() : "frontend";
  if (!LAYER_ORDER.includes(layer)) {
    failExit(`Invalid --layer '${layer}'. Allowed: ${LAYER_ORDER.join(", ")}`);
  }
  const rawKind = typeof flags.kind === "string" ? flags.kind.trim().toLowerCase() : "feature";
  const kind = rawKind === "revision" ? "revision" : "feature";
  const phase = Math.max(1, Number.parseInt(String(flags.phase || featureObj.phase || "1"), 10) || 1);

  const siblings = data.tasks.filter((t) => (t.phase ?? 1) === phase && t.layer === layer && t.feature === featureId);
  const maxPos = siblings.reduce((m, t) => Math.max(m, Number(t.position) || 0), 0);
  const position = Number.isInteger(Number(flags.position)) && Number(flags.position) > 0
    ? Number(flags.position)
    : maxPos + 1;

  const files = parseListFlag(flags.files);
  const dependsOn = parseListFlag(flags.deps);
  const ac = parsePipeList(flags.ac);
  const role = typeof flags.role === "string" && flags.role.trim() ? normalizeRoleId(flags.role.trim()) : undefined;

  const task = {
    ref,
    title,
    ...(typeof flags.desc === "string" && flags.desc.trim() ? { description: flags.desc.trim() } : {}),
    feature: featureId,
    phase,
    layer,
    kind,
    position,
    status: "todo",
    ...(role ? { role } : {}),
    ...(flags.exclusive ? { exclusive: true } : {}),
    ...(files.length > 0 ? { files } : {}),
    ...(dependsOn.length > 0 ? { dependsOn } : {}),
    acceptanceCriteria: ac.length > 0 ? ac : ["Verify implemented behavior and automated tests"],
    log: [],
  };

  data.tasks.push(task);
  helpers.saveTasks(paths, data);

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, task, totalTasks: data.tasks.length }, null, 2));
    return;
  }
  printVisualCard("TASK ADDED", `${task.ref} — ${task.title}`, [
    `Feature  : ${task.feature} | Phase ${task.phase} | Layer ${task.layer}`,
    `Kind     : ${task.kind} | Position ${task.position}`,
    ...(files.length > 0 ? [`Files    : ${files.join(", ")}`] : []),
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
 * CLI handler for `studio.mjs erd add-table` and `studio.mjs erd add-relation`.
 */
export function cmdErdMutate(paths, subcmd, flags, helpers) {
  const erdData = existsSync(paths.erdJson)
    ? readOptionalJson(paths.erdJson, { updatedAt: nowIso(), engine: "PostgreSQL", engineReason: "", tables: [], relations: [] })
    : { updatedAt: nowIso(), engine: "PostgreSQL", engineReason: "Relational application data store", tables: [], relations: [] };
  if (!Array.isArray(erdData.tables)) erdData.tables = [];
  if (!Array.isArray(erdData.relations)) erdData.relations = [];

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

  failExit(`Unknown erd subcommand '${subcmd}'. Use add-table or add-relation.`);
}
