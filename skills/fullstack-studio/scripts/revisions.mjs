import { randomUUID } from "node:crypto";
import { lstatSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { getPaths, writeFileAtomic } from "./lib/common.mjs";

const MiB = 1024 * 1024;
const historyPath = paths => join(paths.dir, "prototype-revisions.json");
const validFile = name => typeof name === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}\.html$/.test(name);
const stat = path => lstatSync(path, { throwIfNoEntry: false });

function checkDirs(paths) {
  for (const dir of [paths.dir, paths.prototypesDir]) {
    const info = stat(dir);
    if (info && !info.isDirectory()) throw new Error(`Expected a local directory: ${dir}`);
  }
}

function read(path, limit, fallback) {
  const info = stat(path);
  if (!info && fallback !== undefined) return fallback;
  if (!info?.isFile() || info.size > limit) throw new Error(`Missing, unsafe or oversized file: ${path}`);
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
}

function load(paths) {
  checkDirs(paths);
  const rows = JSON.parse(read(historyPath(paths), 16 * MiB, "[]"));
  if (!Array.isArray(rows) || rows.length > 100 || rows.some(row =>
    !validFile(row?.file) || typeof row.id !== "string" || !/^[a-f0-9-]{36}$/.test(row.id) ||
    typeof row.html !== "string" || Buffer.byteLength(row.html) > MiB)) {
    throw new Error("Invalid prototype history");
  }
  return rows;
}

/** Synchronous like loadDesignPages; damaged optional history must not break the board. */
export function readRevisionPages(paths) {
  try {
    return load(paths).slice(0, 20).map(({ file, html, id }) => ({ file, html, id }));
  } catch {
    return [];
  }
}

function metadata({ id, file, createdAt }) {
  return { id, file, createdAt };
}

function current(paths, file) {
  if (!validFile(file)) throw new Error("Expected a simple screen basename ending in .html");
  return read(join(paths.prototypesDir, file), MiB);
}

function snapshot(paths, rows, file) {
  const row = { id: randomUUID(), file, createdAt: new Date().toISOString(), html: current(paths, file) };
  const data = JSON.stringify([row, ...rows]) + "\n";
  if (rows.length >= 100 || Buffer.byteLength(data) > 16 * MiB) {
    throw new Error("History full; archive prototype-revisions.json before adding snapshots");
  }
  writeFileAtomic(historyPath(paths), data);
  return row;
}

function manifestFor(paths) {
  const raw = read(paths.prototypesManifest, MiB, '{"schemaVersion":1,"provider":"canvas","screens":[]}');
  const manifest = JSON.parse(raw.replace(/^\uFEFF/, ""));
  if (!Array.isArray(manifest?.screens)) throw new Error("Invalid prototype manifest");
  return manifest;
}

function saveManifest(paths, manifest) {
  const data = JSON.stringify({ ...manifest, updatedAt: new Date().toISOString() }, null, 2) + "\n";
  if (Buffer.byteLength(data) > MiB) throw new Error("Manifest too large");
  writeFileAtomic(paths.prototypesManifest, data);
}

function matches(screen, file) {
  return screen?.id === file.slice(0, -5) || screen?.id === file || basename(String(screen?.file || "")) === file;
}

function restore(paths, rows, id) {
  const row = rows.find(item => item.id === id);
  if (!row) throw new Error("Unknown snapshot ID");
  const manifest = manifestFor(paths);
  const backup = snapshot(paths, rows, row.file);
  // Clear signoff before publishing changed HTML, even if the final write fails.
  const screens = manifest.screens.map(screen => matches(screen, row.file)
    ? { ...screen, approved: false, approvedAt: null } : screen);
  saveManifest(paths, { ...manifest, screens });
  writeFileAtomic(join(paths.prototypesDir, row.file), row.html);
  return { ...metadata(row), backup: metadata(backup) };
}

function variation(paths, rows, source, file) {
  if (!validFile(file)) throw new Error("Expected a new screen basename ending in .html");
  const manifest = manifestFor(paths);
  const target = join(paths.prototypesDir, file);
  if (stat(target) || manifest.screens.some(screen => matches(screen, file))) {
    throw new Error("Variation already exists");
  }
  const original = snapshot(paths, rows, source);
  const { width, height, deviceType, module, moduleId } = manifest.screens.find(screen => matches(screen, source)) || {};
  const fork = {
    id: file.slice(0, -5), file, width, height, deviceType, module, moduleId, variationOf: source,
    sourceRevision: original.id, approved: false, approvedAt: null,
  };
  writeFileSync(target, original.html, { flag: "wx" });
  try {
    saveManifest(paths, { ...manifest, screens: [...manifest.screens, fork] });
  } catch (error) {
    unlinkSync(target);
    throw error;
  }
  return fork;
}

export function main(paths, [command, ...args]) {
  const rows = load(paths);
  if (command === "list" && !args.length) return rows.map(metadata);
  if (command === "snapshot" && args.length === 1) return metadata(snapshot(paths, rows, args[0]));
  if (command === "restore" && args.length === 1) return restore(paths, rows, args[0]);
  if (command === "variation" && args.length === 2) return variation(paths, rows, ...args);
  throw new Error("Usage: node revisions.mjs list | snapshot FILE.html | restore ID | variation SOURCE.html NEW.html");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(main(getPaths(), process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
