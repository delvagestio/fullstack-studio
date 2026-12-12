import { existsSync, writeFileSync } from "node:fs";
import { ERD_JSON_FILE, failExit, printVisualCard, readJsonObjectSafe, readOptionalJson } from "./common.mjs";

const VALID_CARDINALITIES = new Set(["1:1", "1:N", "M:N"]);
const VALID_ON_DELETE = new Set(["CASCADE", "RESTRICT", "SET NULL", "NO ACTION"]);

/**
 * Resolves a normalized SQL dialect key from an optional override or engine string.
 */
export function resolveSqlDialect(dialectOverride, engineName = "") {
  const raw = String(dialectOverride || engineName || "postgresql").trim().toLowerCase();
  if (raw.includes("mysql") || raw.includes("maria")) return "mysql";
  if (raw.includes("sqlite")) return "sqlite";
  return "postgres";
}

/**
 * Validates .studio/erd.json integrity: PKs, foreign keys, relations, indexes, and comments.
 */
export function auditErd(erdData) {
  const erd = erdData && typeof erdData === "object" ? erdData : { engine: "", engineReason: "", tables: [], relations: [] };
  const tables = Array.isArray(erd.tables) ? erd.tables : [];
  const relations = Array.isArray(erd.relations) ? erd.relations : [];
  const errors = [];
  const warnings = [];

  if (!String(erd.engine || "").trim()) {
    errors.push("Missing 'engine' in erd.json (e.g. PostgreSQL, MySQL, or SQLite).");
  }
  if (!String(erd.engineReason || "").trim()) {
    warnings.push("Missing 'engineReason' explaining why this RDBMS fits the project.");
  }

  const seenIds = new Set();
  const seenNames = new Set();
  const tableById = new Map();
  const tableByName = new Map();
  let totalColumns = 0;
  let totalIndexes = 0;

  for (const t of tables) {
    const tid = String(t?.id || "").trim();
    const tname = String(t?.name || tid || "").trim();
    if (!tid) {
      errors.push("A table entry in erd.json is missing 'id'.");
      continue;
    }
    if (seenIds.has(tid)) errors.push(`Duplicate table id '${tid}'.`);
    seenIds.add(tid);

    if (!tname) {
      errors.push(`Table '${tid}' is missing 'name'.`);
    } else {
      if (seenNames.has(tname)) errors.push(`Duplicate table name '${tname}'.`);
      seenNames.add(tname);
    }

    tableById.set(tid, t);
    if (tname) tableByName.set(tname, t);

    if (!String(t?.comment || "").trim()) {
      warnings.push(`Table '${tname || tid}' has no plain-language 'comment'.`);
    }

    const cols = Array.isArray(t?.columns) ? t.columns : [];
    if (cols.length === 0) {
      errors.push(`Table '${tname || tid}' has no columns defined.`);
      continue;
    }

    const colNames = new Set();
    let pkCount = 0;
    for (const c of cols) {
      totalColumns++;
      const cname = String(c?.name || "").trim();
      if (!cname) {
        errors.push(`Table '${tname || tid}' contains a column with an empty 'name'.`);
        continue;
      }
      if (colNames.has(cname)) {
        errors.push(`Table '${tname || tid}' has duplicate column '${cname}'.`);
      }
      colNames.add(cname);
      if (!String(c?.type || "").trim()) {
        warnings.push(`Column '${tname}.${cname}' is missing a data 'type'.`);
      }
      if (!String(c?.comment || "").trim()) {
        warnings.push(`Column '${tname}.${cname}' has no plain-language 'comment'.`);
      }
      if (c?.pk) pkCount++;
    }

    if (pkCount === 0) {
      errors.push(`Table '${tname || tid}' has no Primary Key column (pk: true).`);
    }

    const idxs = Array.isArray(t?.indexes) ? t.indexes : [];
    for (const idx of idxs) {
      totalIndexes++;
      const idxCols = Array.isArray(idx?.columns) ? idx.columns : [];
      if (idxCols.length === 0) {
        errors.push(`Index '${idx?.name || "unnamed"}' on table '${tname}' must list at least one column.`);
        continue;
      }
      for (const ic of idxCols) {
        if (!colNames.has(String(ic))) {
          errors.push(`Index '${idx?.name || "unnamed"}' on '${tname}' references missing column '${ic}'.`);
        }
      }
    }
  }

  for (const t of tables) {
    const tname = String(t?.name || t?.id || "");
    for (const c of t?.columns ?? []) {
      if (!c?.fk) continue;
      const fkStr = String(c.fk).trim();
      const parts = fkStr.split(".");
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        errors.push(`Column '${tname}.${c.name}' has invalid fk format '${fkStr}' (expected 'table.column').`);
        continue;
      }
      const [targetTblKey, targetCol] = parts;
      const targetTable = tableById.get(targetTblKey) || tableByName.get(targetTblKey);
      if (!targetTable) {
        errors.push(`Foreign key '${tname}.${c.name}' references unknown table '${targetTblKey}'.`);
        continue;
      }
      const targetCols = new Set((targetTable.columns || []).map((tc) => String(tc.name)));
      if (!targetCols.has(targetCol)) {
        errors.push(`Foreign key '${tname}.${c.name}' references missing column '${targetTblKey}.${targetCol}'.`);
      }
    }
  }

  const connectedIds = new Set();
  for (const r of relations) {
    const fromId = String(r?.from || "").trim();
    const toId = String(r?.to || "").trim();
    const fromTbl = tableById.get(fromId) || tableByName.get(fromId);
    const toTbl = tableById.get(toId) || tableByName.get(toId);
    if (!fromTbl) {
      errors.push(`Relation references missing 'from' table '${fromId}'.`);
    }
    if (!toTbl) {
      errors.push(`Relation references missing 'to' table '${toId}'.`);
    }
    if (fromTbl && toTbl) {
      connectedIds.add(fromTbl.id);
      connectedIds.add(toTbl.id);
      if (r?.fromCol) {
        const hasFromCol = (fromTbl.columns || []).some((c) => c.name === r.fromCol);
        if (!hasFromCol) errors.push(`Relation fromCol '${fromId}.${r.fromCol}' does not exist.`);
      } else {
        warnings.push(`Relation '${fromId} -> ${toId}' is missing 'fromCol'.`);
      }
      if (r?.toCol) {
        const hasToCol = (toTbl.columns || []).some((c) => c.name === r.toCol);
        if (!hasToCol) errors.push(`Relation toCol '${toId}.${r.toCol}' does not exist.`);
      } else {
        warnings.push(`Relation '${fromId} -> ${toId}' is missing 'toCol'.`);
      }
    }
    const card = String(r?.cardinality || "").trim();
    if (!VALID_CARDINALITIES.has(card)) {
      warnings.push(`Relation '${fromId} -> ${toId}' has unknown cardinality '${card || "empty"}' (use 1:1, 1:N, or M:N).`);
    }
    if (r?.onDelete) {
      const del = String(r.onDelete).trim().toUpperCase();
      if (!VALID_ON_DELETE.has(del)) {
        warnings.push(`Relation '${fromId} -> ${toId}' has unsupported onDelete '${r.onDelete}'.`);
      }
    }
  }

  const isolatedTables = tables.filter((t) => !connectedIds.has(t.id)).length;

  return {
    ready: errors.length === 0,
    errors,
    warnings,
    stats: {
      tables: tables.length,
      columns: totalColumns,
      relations: relations.length,
      indexes: totalIndexes,
      isolatedTables,
    },
  };
}

function mapSqlType(rawType, dialect) {
  const t = String(rawType || "text").trim();
  const lower = t.toLowerCase();
  if (dialect === "mysql") {
    if (lower === "uuid") return "CHAR(36)";
    if (lower === "timestamptz" || lower === "timestamp") return "DATETIME";
    if (lower === "jsonb") return "JSON";
    if (lower === "boolean" || lower === "bool") return "TINYINT(1)";
    if (lower.startsWith("numeric(")) return t.replace(/^numeric/i, "DECIMAL");
    return t;
  }
  if (dialect === "sqlite") {
    if (lower === "uuid" || lower === "text" || lower.startsWith("varchar") || lower.startsWith("char") || lower.includes("timestamp") || lower === "jsonb" || lower === "json") {
      return "TEXT";
    }
    if (
      lower === "integer" || lower === "int" || lower === "bigint"
      || lower === "smallint" || lower === "tinyint"
      || lower === "serial" || lower === "bigserial" || lower === "smallserial"
      || lower === "boolean" || lower === "bool"
    ) {
      return "INTEGER";
    }
    if (lower.startsWith("numeric") || lower.startsWith("decimal") || lower === "real" || lower === "float" || lower === "double") {
      return "REAL";
    }
    return "TEXT";
  }
  return t;
}

function quoteIdent(name, dialect) {
  const clean = String(name || "").replace(/["`]/g, "");
  return dialect === "mysql" ? `\`${clean}\`` : `"${clean}"`;
}

/**
 * Generates baseline SQL DDL from .studio/erd.json for PostgreSQL, MySQL/MariaDB, or SQLite.
 */
export function exportErdSql(erdData, dialectOverride) {
  const erd = erdData && typeof erdData === "object" ? erdData : { engine: "", tables: [], relations: [] };
  const dialect = resolveSqlDialect(dialectOverride, erd.engine);
  const rawTables = Array.isArray(erd.tables) ? erd.tables : [];
  const relations = Array.isArray(erd.relations) ? erd.relations : [];
  const q = (id) => quoteIdent(id, dialect);

  const idToName = new Map();
  const tableKeyByRef = new Map();
  rawTables.forEach((t, idx) => {
    const tName = t.name || t.id || `table_${idx + 1}`;
    if (t.id) {
      idToName.set(String(t.id), tName);
      tableKeyByRef.set(String(t.id), idx);
    }
    if (t.name) {
      idToName.set(String(t.name), tName);
      tableKeyByRef.set(String(t.name), idx);
    }
  });

  // Topological sort so parent tables appear before dependent child tables
  const sortedTables = [];
  const visited = new Set();
  const visiting = new Set();
  const visitTable = (idx) => {
    if (visited.has(idx) || visiting.has(idx)) return;
    visiting.add(idx);
    const t = rawTables[idx];
    for (const c of t?.columns ?? []) {
      if (c?.fk && String(c.fk).includes(".")) {
        const refTbl = String(c.fk).split(".")[0].trim();
        const depIdx = tableKeyByRef.get(refTbl);
        if (depIdx !== undefined && depIdx !== idx) {
          visitTable(depIdx);
        }
      }
    }
    visiting.delete(idx);
    visited.add(idx);
    sortedTables.push(t);
  };
  for (let i = 0; i < rawTables.length; i++) visitTable(i);
  const tables = sortedTables;

  const relRuleByFk = new Map();
  for (const r of relations) {
    if (r?.to && r?.toCol && r?.onDelete) {
      relRuleByFk.set(`${r.to}.${r.toCol}`, String(r.onDelete).trim().toUpperCase());
    }
  }

  const lines = [];
  lines.push(`-- Generated by Fullstack Studio (${dialect.toUpperCase()})`);
  if (erd.engine) lines.push(`-- RDBMS Engine: ${erd.engine}`);
  if (erd.engineReason) lines.push(`-- Rationale: ${erd.engineReason}`);
  lines.push("");

  for (const t of tables) {
    const tName = t.name || t.id;
    if (t.comment) lines.push(`-- ${tName}: ${t.comment}`);
    lines.push(`CREATE TABLE ${q(tName)} (`);

    const cols = Array.isArray(t.columns) ? t.columns : [];
    const pkCols = cols.filter((c) => c.pk);
    const compositePk = pkCols.length > 1;
    const defs = [];
    const fkClauses = [];
    for (const c of cols) {
      const colSql = [`  ${q(c.name)} ${mapSqlType(c.type, dialect)}`];
      if (c.pk && !compositePk) colSql.push("PRIMARY KEY");
      if (!c.nullable && (!c.pk || compositePk)) colSql.push("NOT NULL");
      if (c.unique && !c.pk) colSql.push("UNIQUE");
      defs.push(colSql.join(" "));

      if (c.fk && String(c.fk).includes(".")) {
        const [refTbl, refCol] = String(c.fk).split(".");
        const resolvedRefTbl = idToName.get(refTbl.trim()) || refTbl.trim();
        const onDelete = c.onDelete || relRuleByFk.get(`${t.id}.${c.name}`) || relRuleByFk.get(`${tName}.${c.name}`);
        const delClause = onDelete ? ` ON DELETE ${String(onDelete).toUpperCase()}` : "";
        fkClauses.push(`  FOREIGN KEY (${q(c.name)}) REFERENCES ${q(resolvedRefTbl)} (${q(refCol.trim())})${delClause}`);
      }
    }
    if (compositePk) {
      defs.push(`  PRIMARY KEY (${pkCols.map((c) => q(c.name)).join(", ")})`);
    }

    const allDefs = [...defs, ...fkClauses];
    lines.push(allDefs.join(",\n"));
    lines.push(dialect === "mysql" ? ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;" : ");");

    for (const idx of t.indexes ?? []) {
      const idxCols = (idx.columns || []).map((ic) => q(ic)).join(", ");
      if (!idxCols) continue;
      const idxName = idx.name || `idx_${tName}_${(idx.columns || []).join("_")}`;
      const uniq = idx.unique ? "UNIQUE " : "";
      lines.push(`CREATE ${uniq}INDEX ${q(idxName)} ON ${q(tName)} (${idxCols});`);
    }
    lines.push("");
  }

  return { dialect, sql: lines.join("\n").trim() + "\n" };
}

/**
 * CLI handler for `studio.mjs erd [--check [--strict]] [--export-sql [--dialect <d>] [--out <file>]] [--json]`.
 */
export function cmdErd(paths, flags) {
  if (!existsSync(paths.erdJson)) {
    failExit(`File ${paths.dirName}/${ERD_JSON_FILE} does not exist yet. Run "init" first.`);
  }
  const parsed = readJsonObjectSafe(paths.erdJson);
  if (!parsed) {
    failExit(`Failed to parse ${paths.dirName}/${ERD_JSON_FILE} as valid JSON.`);
  }
  const erdData = readOptionalJson(paths.erdJson, parsed);

  if (flags["export-sql"]) {
    const exported = exportErdSql(erdData, typeof flags.dialect === "string" ? flags.dialect : "");
    if (typeof flags.out === "string" && flags.out.trim()) {
      writeFileSync(flags.out.trim(), exported.sql, "utf8");
    }
    if (flags.json) {
      console.log(JSON.stringify({ ...exported, out: typeof flags.out === "string" ? flags.out : null }, null, 2));
      return;
    }
    if (typeof flags.out === "string" && flags.out.trim()) {
      printVisualCard("ERD SQL EXPORTED", `${exported.dialect.toUpperCase()} DDL written`, [
        `Output : ${flags.out}`,
        `Tables : ${(erdData.tables || []).length}`,
      ]);
      return;
    }
    console.log(exported.sql);
    return;
  }

  const audit = auditErd(erdData);
  if (flags.check) {
    if (flags.json) {
      console.log(JSON.stringify({ engine: erdData.engine || "", ...audit }, null, 2));
    } else {
      const badge = audit.ready && (!flags.strict || audit.warnings.length === 0) ? "ERD VALID" : "ERD ISSUES";
      printVisualCard(badge, `${audit.stats.tables} tables · ${audit.stats.relations} relations`, [
        `RDBMS   : ${erdData.engine || "Not selected"}`,
        `Errors  : ${audit.errors.length}`,
        `Warnings: ${audit.warnings.length}`,
        `Isolated: ${audit.stats.isolatedTables} table(s)`,
      ]);
      if (audit.errors.length > 0) {
        console.log("Errors:");
        for (const e of audit.errors) console.log(`  - ${e}`);
      }
      if (audit.warnings.length > 0) {
        console.log("Warnings:");
        for (const w of audit.warnings) console.log(`  - ${w}`);
      }
    }
    if (!audit.ready || (flags.strict && audit.warnings.length > 0)) {
      process.exit(1);
    }
    return;
  }

  if (flags.json) {
    console.log(JSON.stringify({ engine: erdData.engine || "", engineReason: erdData.engineReason || "", audit, tables: erdData.tables || [], relations: erdData.relations || [] }, null, 2));
    return;
  }

  printVisualCard("ERD DESIGN", `${audit.stats.tables} tables · ${audit.stats.relations} relations`, [
    `Engine  : ${erdData.engine || "Not chosen"}`,
    ...(erdData.engineReason ? [`Reason  : ${erdData.engineReason}`] : []),
    `Indexes : ${audit.stats.indexes} · Isolated: ${audit.stats.isolatedTables}`,
    `Integrity: ${audit.ready ? "OK" : `${audit.errors.length} error(s)`} (${audit.warnings.length} warning(s))`,
  ]);
}
