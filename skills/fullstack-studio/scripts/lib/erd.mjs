import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ERD_JSON_FILE, failExit, nowIso, printVisualCard, readJsonObjectSafe, readOptionalJson, writeFileAtomic } from "./common.mjs";

const VALID_CARDINALITIES = new Set(["1:1", "1:N", "M:N"]);
const VALID_ON_DELETE = new Set(["CASCADE", "RESTRICT", "SET NULL", "NO ACTION"]);
const PLACEHOLDER_ENGINE_RE = /^(not chosen|tbd|todo|placeholder|none yet)/i;
const NO_DB_ENGINE_RE = /^(none|no database|no-db|n\/a|stateless|in-memory only)$/i;
const PLACEHOLDER_REASON_RE = /^(?:discuss\s+the\s+(?:rdbms|database)\s+choice|tbd|todo|placeholder)/i;

function splitTopLevelCommas(text) {
  const parts = [];
  let cur = "";
  let depth = 0;
  let quote = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      cur += ch;
      if (ch === quote && text[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")" && depth > 0) depth--;
    else if (ch === "," && depth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function extractBalancedBlock(text, openBraceIdx) {
  let depth = 0;
  for (let i = openBraceIdx; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) return text.slice(openBraceIdx + 1, i);
    }
  }
  return "";
}

function collectCandidateSchemaFiles(rootDir) {
  const prismaFiles = [];
  const drizzleFiles = [];
  const sqlFiles = [];

  const pushIfExists = (arr, absPath) => {
    if (existsSync(absPath)) arr.push(absPath);
  };

  for (const rel of ["prisma/schema.prisma", "schema.prisma"]) {
    pushIfExists(prismaFiles, join(rootDir, rel));
  }
  for (const rel of ["src/db/schema.ts", "src/db/schema.js", "db/schema.ts", "db/schema.js", "drizzle/schema.ts", "src/schema.ts"]) {
    pushIfExists(drizzleFiles, join(rootDir, rel));
  }
  for (const subRoot of ["apps", "packages"]) {
    const subDir = join(rootDir, subRoot);
    if (!existsSync(subDir)) continue;
    for (const d of readdirSync(subDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      pushIfExists(prismaFiles, join(subDir, d.name, "prisma", "schema.prisma"));
      pushIfExists(drizzleFiles, join(subDir, d.name, "src", "db", "schema.ts"));
      pushIfExists(drizzleFiles, join(subDir, d.name, "db", "schema.ts"));
    }
  }

  const walkSql = (dirPath, depth = 0) => {
    if (!existsSync(dirPath) || depth > 2 || sqlFiles.length >= 30) return;
    for (const entry of readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (sqlFiles.length >= 30) break;
      const full = join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walkSql(full, depth + 1);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".sql")) {
        sqlFiles.push(full);
      }
    }
  };
  for (const dirName of ["migrations", "prisma/migrations", "supabase/migrations", "drizzle", "db/migrations", "sql"]) {
    walkSql(join(rootDir, dirName), 0);
  }

  return {
    prismaFiles: [...new Set(prismaFiles)],
    drizzleFiles: [...new Set(drizzleFiles)],
    sqlFiles: [...new Set(sqlFiles)],
  };
}

function parsePrismaSchema(raw, relPath, out) {
  const providerMatch = /datasource\s+\w+\s*\{[\s\S]*?provider\s*=\s*"([^"]+)"/i.exec(raw);
  if (providerMatch && !out.engine) {
    const prov = providerMatch[1].toLowerCase();
    if (prov.includes("postgres")) out.engine = "PostgreSQL";
    else if (prov.includes("mysql")) out.engine = "MySQL / MariaDB";
    else if (prov.includes("sqlite")) out.engine = "SQLite";
  }

  const modelBlocks = [];
  const modelHeaderRe = /^model\s+(\w+)\s*\{/gm;
  let m;
  while ((m = modelHeaderRe.exec(raw)) !== null) {
    const braceStart = m.index + m[0].length - 1;
    const body = extractBalancedBlock(raw, braceStart);
    const mapMatch = /@@map\(\s*"([^"]+)"\s*\)/.exec(body);
    modelBlocks.push({
      modelName: m[1],
      tableName: mapMatch ? mapMatch[1] : m[1],
      body,
    });
  }
  const modelToTable = new Map(modelBlocks.map((mb) => [mb.modelName, mb.tableName]));

  for (const mb of modelBlocks) {
    const columns = [];
    const relTargets = new Map();
    const lines = mb.body.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
      const relMatch = /^(\w+)\s+(\w+)(?:\[\])?(\?)?\s+.*@relation\(([^)]+)\)/.exec(line);
      if (relMatch) {
        const targetTable = modelToTable.get(relMatch[2]) || relMatch[2];
        const relArgs = relMatch[4];
        const fieldsMatch = /fields:\s*\[([^\]]+)\]/.exec(relArgs);
        const refsMatch = /references:\s*\[([^\]]+)\]/.exec(relArgs);
        const delMatch = /onDelete:\s*(\w+)/.exec(relArgs);
        if (fieldsMatch && refsMatch) {
          const fkCols = fieldsMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
          const refCols = refsMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
          const onDelete = delMatch ? delMatch[1].toUpperCase().replace("SETNULL", "SET NULL").replace("NOACTION", "NO ACTION") : undefined;
          fkCols.forEach((fkCol, idx) => {
            const refCol = refCols[idx] || refCols[0] || "id";
            relTargets.set(fkCol, { targetTable, refCol, onDelete });
            out.relations.push({
              from: targetTable,
              fromCol: refCol,
              to: mb.tableName,
              toCol: fkCol,
              cardinality: "1:N",
              label: `${targetTable} -> ${mb.tableName}`,
              ...(onDelete ? { onDelete } : {}),
              comment: `Auto-detected Prisma relation in ${relPath}`,
            });
          });
        }
        continue;
      }

      const colMatch = /^(\w+)\s+([A-Za-z0-9_]+)(\[\])?(\?)?(.*)$/.exec(line);
      if (!colMatch) continue;
      if (colMatch[3] || modelToTable.has(colMatch[2])) continue;
      const colName = colMatch[1];
      const prismaType = colMatch[2].toLowerCase();
      const rest = colMatch[5] || "";
      const typeMap = {
        string: "text",
        int: "integer",
        bigint: "bigint",
        float: "real",
        decimal: "numeric",
        boolean: "boolean",
        datetime: "timestamptz",
        json: "jsonb",
      };
      const col = {
        name: colName,
        type: typeMap[prismaType] || prismaType,
        ...(rest.includes("@id") ? { pk: true } : {}),
        ...(rest.includes("@unique") ? { unique: true } : {}),
        ...(colMatch[4] ? { nullable: true } : {}),
        comment: `Auto-detected from ${relPath}`,
      };
      columns.push(col);
    }

    for (const c of columns) {
      const fkInfo = relTargets.get(c.name);
      if (fkInfo) {
        c.fk = `${fkInfo.targetTable}.${fkInfo.refCol}`;
        if (fkInfo.onDelete) c.onDelete = fkInfo.onDelete;
      }
    }

    if (columns.length > 0) {
      out.tables.push({
        id: mb.tableName,
        name: mb.tableName,
        comment: `Auto-detected model from ${relPath}`,
        columns,
      });
    }
  }
}

function parseSqlSchema(raw, relPath, out) {
  if (!out.engine) {
    if (/ENGINE\s*=\s*InnoDB|AUTO_INCREMENT/i.test(raw)) out.engine = "MySQL / MariaDB";
    else if (/AUTOINCREMENT/i.test(raw)) out.engine = "SQLite";
    else if (/SERIAL|UUID|TIMESTAMPTZ|JSONB/i.test(raw)) out.engine = "PostgreSQL";
  }

  const clean = raw.replace(/--[^\r\n]*/g, "");
  const tblRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(?:"?[a-zA-Z0-9_]+"?\.)?["`]?([a-zA-Z0-9_]+)["`]?)\s*\(/gi;
  let m;
  while ((m = tblRe.exec(clean)) !== null) {
    const tName = m[1];
    let depth = 1;
    let endIdx = -1;
    for (let i = m.index + m[0].length; i < clean.length; i++) {
      if (clean[i] === "(") depth++;
      else if (clean[i] === ")") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx === -1) continue;
    const body = clean.slice(m.index + m[0].length, endIdx);
    const items = splitTopLevelCommas(body);
    const columns = [];
    const compositePks = new Set();
    const tableFks = new Map();

    for (const item of items) {
      const pkConstraint = /^(?:CONSTRAINT\s+["`]?[a-zA-Z0-9_]+["`]?\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i.exec(item);
      if (pkConstraint) {
        pkConstraint[1].split(",").forEach((c) => compositePks.add(c.replace(/["`\s]/g, "")));
        continue;
      }
      const fkConstraint = /^(?:CONSTRAINT\s+["`]?[a-zA-Z0-9_]+["`]?\s+)?FOREIGN\s+KEY\s*\(["`]?([a-zA-Z0-9_]+)["`]?\)\s*REFERENCES\s+(?:["`]?[a-zA-Z0-9_]+["`]?\.)?["`]?([a-zA-Z0-9_]+)["`]?\s*\(["`]?([a-zA-Z0-9_]+)["`]?\)(?:\s+ON\s+DELETE\s+(CASCADE|RESTRICT|SET\s+NULL|NO\s+ACTION))?/i.exec(item);
      if (fkConstraint) {
        const [, fkCol, refTbl, refCol, onDelete] = fkConstraint;
        const cleanDel = onDelete ? onDelete.replace(/\s+/g, " ").toUpperCase() : undefined;
        tableFks.set(fkCol, { refTbl, refCol, onDelete: cleanDel });
        out.relations.push({
          from: refTbl,
          fromCol: refCol,
          to: tName,
          toCol: fkCol,
          cardinality: "1:N",
          label: `${refTbl} -> ${tName}`,
          ...(cleanDel ? { onDelete: cleanDel } : {}),
          comment: `Auto-detected SQL FK in ${relPath}`,
        });
        continue;
      }
      if (/^(?:CONSTRAINT|UNIQUE|CHECK|INDEX|KEY)\b/i.test(item)) continue;

      const colMatch = /^["`]?([a-zA-Z0-9_]+)["`]?\s+([A-Za-z0-9_]+(?:\([^)]*\))?)(.*)$/i.exec(item);
      if (!colMatch) continue;
      const [, colName, colType, rest] = colMatch;
      const isPk = /\bPRIMARY\s+KEY\b/i.test(rest);
      const isUnique = /\bUNIQUE\b/i.test(rest);
      const isNotNull = /\bNOT\s+NULL\b/i.test(rest) || isPk;
      const inlineRef = /\bREFERENCES\s+(?:["`]?[a-zA-Z0-9_]+["`]?\.)?["`]?([a-zA-Z0-9_]+)["`]?\s*\(["`]?([a-zA-Z0-9_]+)["`]?\)(?:\s+ON\s+DELETE\s+(CASCADE|RESTRICT|SET\s+NULL|NO\s+ACTION))?/i.exec(rest);
      const col = {
        name: colName,
        type: colType.toLowerCase(),
        ...(isPk ? { pk: true } : {}),
        ...(isUnique ? { unique: true } : {}),
        ...(!isNotNull ? { nullable: true } : {}),
        comment: `Auto-detected from ${relPath}`,
      };
      if (inlineRef) {
        const cleanDel = inlineRef[3] ? inlineRef[3].replace(/\s+/g, " ").toUpperCase() : undefined;
        col.fk = `${inlineRef[1]}.${inlineRef[2]}`;
        if (cleanDel) col.onDelete = cleanDel;
        out.relations.push({
          from: inlineRef[1],
          fromCol: inlineRef[2],
          to: tName,
          toCol: colName,
          cardinality: "1:N",
          label: `${inlineRef[1]} -> ${tName}`,
          ...(cleanDel ? { onDelete: cleanDel } : {}),
          comment: `Auto-detected SQL FK in ${relPath}`,
        });
      }
      columns.push(col);
    }

    for (const c of columns) {
      if (compositePks.has(c.name)) {
        c.pk = true;
        delete c.nullable;
      }
      const fkInfo = tableFks.get(c.name);
      if (fkInfo && !c.fk) {
        c.fk = `${fkInfo.refTbl}.${fkInfo.refCol}`;
        if (fkInfo.onDelete) c.onDelete = fkInfo.onDelete;
      }
    }

    if (columns.length > 0) {
      out.tables.push({
        id: tName,
        name: tName,
        comment: `Auto-detected SQL table from ${relPath}`,
        columns,
      });
    }
  }
}

function parseDrizzleSchema(raw, relPath, out) {
  const tblBlocks = [];
  const drizzleRe = /(?:const\s+(\w+)\s*=\s*)?(pgTable|mysqlTable|sqliteTable)\s*\(\s*["'`]([^"'`]+)["'`]\s*,\s*\{/g;
  let m;
  while ((m = drizzleRe.exec(raw)) !== null) {
    if (!out.engine) {
      if (m[2] === "pgTable") out.engine = "PostgreSQL";
      else if (m[2] === "mysqlTable") out.engine = "MySQL / MariaDB";
      else if (m[2] === "sqliteTable") out.engine = "SQLite";
    }
    const braceIdx = m.index + m[0].length - 1;
    tblBlocks.push({
      varName: m[1] || m[3],
      tableName: m[3],
      body: extractBalancedBlock(raw, braceIdx),
    });
  }
  const varToSqlTable = new Map(tblBlocks.map((tb) => [tb.varName, tb.tableName]));

  for (const tb of tblBlocks) {
    const columns = [];
    const lines = tb.body.split(/\r?\n/);
    for (const line of lines) {
      const colMatch = /^\s*([a-zA-Z0-9_]+)\s*:\s*(uuid|text|varchar|char|integer|int|bigint|smallint|serial|bigserial|boolean|timestamp|timestamptz|date|numeric|decimal|real|doublePrecision|jsonb|json)\s*\([^)]*\)(.*)$/.exec(line);
      if (!colMatch) continue;
      const [, colName, dType, chain] = colMatch;
      const isPk = /\.primaryKey\s*\(/.test(chain);
      const isUnique = /\.unique\s*\(/.test(chain);
      const isNotNull = /\.notNull\s*\(/.test(chain) || isPk;
      const refMatch = /\.references\s*\(\s*\(\)\s*=>\s*([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)/.exec(chain);
      const delMatch = /onDelete\s*:\s*["'`](cascade|restrict|set null|no action)["'`]/i.exec(chain);
      const col = {
        name: colName,
        type: dType === "doublePrecision" ? "real" : dType,
        ...(isPk ? { pk: true } : {}),
        ...(isUnique ? { unique: true } : {}),
        ...(!isNotNull ? { nullable: true } : {}),
        comment: `Auto-detected Drizzle column in ${relPath}`,
      };
      if (refMatch) {
        const refTbl = varToSqlTable.get(refMatch[1]) || refMatch[1];
        const refCol = refMatch[2];
        const cleanDel = delMatch ? delMatch[1].toUpperCase() : undefined;
        col.fk = `${refTbl}.${refCol}`;
        if (cleanDel) col.onDelete = cleanDel;
        out.relations.push({
          from: refTbl,
          fromCol: refCol,
          to: tb.tableName,
          toCol: colName,
          cardinality: "1:N",
          label: `${refTbl} -> ${tb.tableName}`,
          ...(cleanDel ? { onDelete: cleanDel } : {}),
          comment: `Auto-detected Drizzle FK in ${relPath}`,
        });
      }
      columns.push(col);
    }

    if (columns.length > 0) {
      out.tables.push({
        id: tb.tableName,
        name: tb.tableName,
        comment: `Auto-detected Drizzle table from ${relPath}`,
        columns,
      });
    }
  }
}

/**
 * Reverse-engineers database tables and relations from Prisma, Drizzle, and SQL migration files.
 */
export function detectErdFromCode(paths) {
  const { prismaFiles, drizzleFiles, sqlFiles } = collectCandidateSchemaFiles(paths.root);
  const out = { engine: "", engineReason: "", sources: [], tables: [], relations: [] };

  for (const abs of prismaFiles) {
    const rel = relative(paths.root, abs).replace(/\\/g, "/");
    out.sources.push(rel);
    parsePrismaSchema(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""), rel, out);
  }
  for (const abs of drizzleFiles) {
    const rel = relative(paths.root, abs).replace(/\\/g, "/");
    out.sources.push(rel);
    parseDrizzleSchema(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""), rel, out);
  }
  for (const abs of sqlFiles) {
    const rel = relative(paths.root, abs).replace(/\\/g, "/");
    out.sources.push(rel);
    parseSqlSchema(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""), rel, out);
  }

  const dedupTables = new Map();
  for (const t of out.tables) {
    const key = String(t.name || t.id).toLowerCase();
    if (!dedupTables.has(key)) {
      dedupTables.set(key, t);
    } else {
      const existing = dedupTables.get(key);
      const colNames = new Set((existing.columns || []).map((c) => c.name));
      for (const c of t.columns || []) {
        if (!colNames.has(c.name)) {
          existing.columns.push(c);
          colNames.add(c.name);
        }
      }
    }
  }

  const relKeySet = new Set();
  const dedupRelations = [];
  for (const r of out.relations) {
    const rk = `${r.from}.${r.fromCol}->${r.to}.${r.toCol}`.toLowerCase();
    if (!relKeySet.has(rk)) {
      relKeySet.add(rk);
      dedupRelations.push(r);
    }
  }

  if (!out.engine) out.engine = "PostgreSQL";
  out.engineReason = out.sources.length > 0
    ? `Auto-detected from repository schema files (${out.sources.slice(0, 3).join(", ")})`
    : "No existing Prisma, Drizzle, or SQL schema files were detected.";
  out.tables = [...dedupTables.values()];
  out.relations = dedupRelations;
  return out;
}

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

  const engineStr = String(erd.engine || "").trim();
  const reasonStr = String(erd.engineReason || "").trim();
  const isNoDb = NO_DB_ENGINE_RE.test(engineStr);

  if (!engineStr || PLACEHOLDER_ENGINE_RE.test(engineStr)) {
    errors.push("Database engine is not chosen yet in erd.json (set an engine via 'erd set-engine --engine <Engine> --reason <Reason>', or use 'None' if no database is needed).");
  }
  if (isNoDb) {
    if (!reasonStr || PLACEHOLDER_REASON_RE.test(reasonStr)) {
      errors.push("Database engine is 'None', so a concrete 'engineReason' is required explaining why no database is needed.");
    }
  } else {
    if (!reasonStr || PLACEHOLDER_REASON_RE.test(reasonStr)) {
      warnings.push("Missing concrete 'engineReason' explaining why this database fits the chosen stack.");
    }
    if (tables.length === 0) {
      errors.push(`No tables defined in erd.json for engine '${engineStr || "unset"}'. Add tables with 'erd add-table' or run 'erd set-engine --engine None --reason ...' for database-free apps.`);
    }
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
    if (!String(r?.comment || "").trim()) {
      warnings.push(`Relation '${fromId} -> ${toId}' has no plain-language 'comment'.`);
    }
    if (fromTbl && toTbl && r?.toCol) {
      const toColObj = (toTbl.columns || []).find((c) => c.name === r.toCol);
      if (toColObj && !String(toColObj.fk || "").trim()) {
        warnings.push(`Relation '${fromId}.${r.fromCol || "id"} -> ${toId}.${r.toCol}' is not mirrored on column '${toId}.${r.toCol}' (missing 'fk' property).`);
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
export function cmdErd(paths, flags, helpers = {}) {
  if (flags.detect || flags.sync) {
    const detected = detectErdFromCode(paths);
    let mode = "detected";
    if (flags.sync) {
      const current = existsSync(paths.erdJson)
        ? readOptionalJson(paths.erdJson, { updatedAt: nowIso(), engine: "Not chosen yet", engineReason: "", tables: [], relations: [] })
        : { updatedAt: nowIso(), engine: "Not chosen yet", engineReason: "", tables: [], relations: [] };

      const existingByName = new Map((current.tables || []).map((t) => [String(t.name || t.id).toLowerCase(), t]));
      for (const dt of detected.tables) {
        const key = String(dt.name || dt.id).toLowerCase();
        const prev = existingByName.get(key);
        if (!prev) {
          if (!Array.isArray(current.tables)) current.tables = [];
          current.tables.push(dt);
          existingByName.set(key, dt);
        } else {
          const prevCols = new Map((prev.columns || []).map((c) => [c.name, c]));
          for (const dc of dt.columns || []) {
            const pc = prevCols.get(dc.name);
            if (!pc) prev.columns.push(dc);
            else Object.assign(pc, { ...dc, comment: pc.comment || dc.comment });
          }
        }
      }

      const relSeen = new Set((current.relations || []).map((r) => `${r.from}.${r.fromCol}->${r.to}.${r.toCol}`.toLowerCase()));
      for (const dr of detected.relations) {
        const rk = `${dr.from}.${dr.fromCol}->${dr.to}.${dr.toCol}`.toLowerCase();
        if (!relSeen.has(rk)) {
          if (!Array.isArray(current.relations)) current.relations = [];
          current.relations.push(dr);
          relSeen.add(rk);
        }
      }

      if (!current.engine || current.engine === "Not chosen yet") current.engine = detected.engine;
      if (!current.engineReason || PLACEHOLDER_REASON_RE.test(current.engineReason)) current.engineReason = detected.engineReason;
      current.updatedAt = nowIso();
      writeFileAtomic(paths.erdJson, JSON.stringify(current, null, 2) + "\n");
      if (typeof helpers.onChanged === "function") helpers.onChanged();
      mode = "synced";
    }

    if (flags.json) {
      console.log(JSON.stringify({ mode, ...detected }, null, 2));
      return;
    }
    printVisualCard(
      mode === "synced" ? "ERD SYNCED FROM CODE" : "ERD SCHEMA DETECTED",
      `${detected.tables.length} table(s) · ${detected.relations.length} relation(s)`,
      [
        `Engine  : ${detected.engine}`,
        `Sources : ${detected.sources.length > 0 ? detected.sources.join(", ") : "None found"}`,
      ],
    );
    return;
  }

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
