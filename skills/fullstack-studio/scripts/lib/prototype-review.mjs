import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readOptionalJson } from "./common.mjs";

const extension = /\.(?:html?|png|jpe?g|webp|svg)$/i;
const stem = file => file.replace(extension, "");
const text = value => typeof value === "string" && value.trim() !== "";
const digest = value => createHash("sha256").update(value).digest("hex");

export function loadManifest(paths) {
  if (!existsSync(paths.prototypesManifest)) return { schemaVersion: 1, provider: "canvas", updatedAt: null, screens: [] };
  const raw = readOptionalJson(paths.prototypesManifest, null);
  if (!Array.isArray(raw?.screens)) throw new Error("Invalid prototypes/manifest.json: expected screens array");
  return { schemaVersion: 1, provider: "canvas", updatedAt: null, ...raw };
}

// Mirror Studio's two-level canvas discovery. Never read paths supplied by the manifest.
function inventory(dir, prefix = "", depth = 0, files = new Map()) {
  if (!existsSync(dir)) return files;
  if (lstatSync(dir).isSymbolicLink()) throw new Error("Unsafe prototypes directory");
  for (const item of readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
    const file = prefix + item.name;
    if (item.isDirectory() && depth < 2) inventory(join(dir, item.name), file + "/", depth + 1, files);
    if (!extension.test(file)) continue;
    if (!item.isFile()) throw new Error(`Invalid prototype file: ${file}`);
    if (!files.has(stem(file))) files.set(stem(file), []);
    files.get(stem(file)).push(file);
  }
  return files;
}

export function inspectPrototypes(paths) {
  const manifest = loadManifest(paths);
  const files = inventory(paths.prototypesDir);
  const entries = new Map();
  const ids = new Set();
  for (const row of manifest.screens) {
    const id = row?.id ?? (text(row?.file) ? stem(row.file) : null);
    const file = row?.file ?? files.get(id)?.[0] ?? `${id}.html`;
    if (!text(id) || !text(file) || !extension.test(file) || /\\|(^|\/)\.{0,2}\//.test(file)) throw new Error("Invalid prototype id or file");
    if (ids.has(id) || entries.has(stem(file)) || (files.has(id) && id !== stem(file))) throw new Error(`Ambiguous prototype: ${id}`);
    ids.add(id);
    entries.set(stem(file), { ...row, id, file });
  }
  for (const [id, group] of files) {
    if (!entries.has(id)) entries.set(id, { id, file: group[0], title: id.replace(/[-_]+/g, " "), deviceType: "DESKTOP" });
  }
  const shared = ["tokens.css", "shell.css"].map(name => {
    const path = join(paths.prototypesDir, name);
    if (!existsSync(path)) return null;
    if (!lstatSync(path).isFile()) throw new Error(`Invalid ${name}`);
    return digest(readFileSync(path));
  });
  const screens = Array.from(entries.values(), row => {
    const { id, file, version = 1 } = row;
    if (!(Number.isSafeInteger(version) && version > 0) && !text(version)) throw new Error(`Invalid version: ${id}`);
    const module = row.module ?? row.moduleId ?? "default";
    if (!text(module)) throw new Error(`Invalid module: ${id}`);
    const group = files.get(stem(file)) || [];
    const hashes = group.map(name => {
      const bytes = readFileSync(join(paths.prototypesDir, name));
      return [name, bytes.length && (!/\.html?$/i.test(name) || bytes.toString().trim()) ? digest(bytes) : null];
    });
    const missing = !group.includes(file) || hashes.some(([,hash]) => !hash);
    const contentHash = digest(JSON.stringify([id, file, version, module, shared, hashes]));
    const approved = !missing && row.approved === true && row.approvedVersion === version && row.approvedHash === contentHash && Boolean(row.approvedAt);
    const optional = row.required !== true && (row.optional === true || row.required === false);
    const skipped = optional && row.skipped === true && row.approved === false && row.skippedVersion === version
      && row.skippedHash === contentHash && Boolean(row.skippedAt) && text(row.skipReason);
    const status = skipped ? "skipped" : missing ? "missing" : approved ? "approved" : row.approved || row.skipped ? "stale" : "pending";
    return { ...row, module, version, contentHash, approved, optional, skipped, status };
  });
  return { manifest, screens, ...summarize(screens) };
}

export function prototypeReadiness(paths) {
  try { return inspectPrototypes(paths); }
  catch (error) { return { screens: [], ready: false, blockers: [error.message] }; }
}

function summarize(screens) {
  const approved = screens.filter(s => s.approved).length;
  const skipped = screens.filter(s => s.skipped).length;
  const blockers = screens.filter(s => !s.approved && !s.skipped).map(s => `${s.id} (${s.status})`);
  return { total: screens.length, approved, skipped, blockers, ready: screens.length > 0 && !blockers.length };
}

export function prototypeReport(paths, moduleId, handoff = false) {
  const { manifest, screens } = inspectPrototypes(paths);
  const scope = moduleId === undefined ? screens : screens.filter(s => s.module === moduleId);
  if (moduleId !== undefined && !scope.length) throw new Error(`Unknown prototype module: ${moduleId}`);
  const summary = summarize(scope);
  if (handoff && !summary.ready) throw new Error(`Prototype handoff blocked: ${summary.blockers.join(", ") || "no screens"}`);
  const modules = [...new Set(scope.map(s => s.module))].map(id => ({ id, ...summarize(scope.filter(s => s.module === id)) }));
  const rows = scope.map(({ id, title, file, module, version, contentHash, status, optional, approvedAt, skippedAt, skipReason, deviceType, width, height }) => ({
    id, title: text(title) ? title : id, file, module, version, contentHash, status, optional,
    approvedAt: status === "approved" ? approvedAt : null,
    ...(status === "skipped" ? { skippedAt, skipReason } : {}),
    deviceType, width, height,
  }));
  return {
    schemaVersion: 1, provider: manifest.provider === "foldline" ? "foldline" : "canvas",
    module: moduleId ?? null, ...summary, modules,
    screens: handoff ? rows.filter(s => s.status === "approved") : rows,
    skippedScreens: rows.filter(s => s.status === "skipped"),
  };
}
