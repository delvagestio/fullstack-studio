#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const EXACT_FILES = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  "package.json",
  "hooks.json",
  "skills/fullstack-studio/SKILL.md",
];

const WALK_DIRS = [
  { dir: "hooks", extRe: /\.json$/i },
  { dir: "rules", extRe: /\.(?:md|mdc)$/i },
  { dir: "cursor-rules", extRe: /\.(?:md|mdc)$/i },
  { dir: "scripts", extRe: /\.mjs$/i },
  { dir: "skills/fullstack-studio/references", extRe: /\.md$/i },
  { dir: "skills/fullstack-studio/resources", extRe: /\.(?:md|json)$/i },
  { dir: "skills/fullstack-studio/scripts", extRe: /\.mjs$/i },
];

function walkFiles(absDir, extRe, out = []) {
  if (!existsSync(absDir)) return out;
  for (const entry of readdirSync(absDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(absDir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, extRe, out);
    } else if (entry.isFile() && extRe.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

export function computeNormalizedSha256(filePath) {
  const raw = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

function main() {
  const relSet = new Set();
  for (const rel of EXACT_FILES) {
    if (existsSync(join(REPO_ROOT, rel))) relSet.add(rel);
  }
  for (const { dir, extRe } of WALK_DIRS) {
    for (const abs of walkFiles(join(REPO_ROOT, dir), extRe)) {
      relSet.add(relative(REPO_ROOT, abs).replace(/\\/g, "/"));
    }
  }
  const sorted = [...relSet].sort((a, b) => a.localeCompare(b));
  const lines = sorted.map((rel) => `${computeNormalizedSha256(join(REPO_ROOT, rel))}  ${rel}`);
  const outPath = join(REPO_ROOT, "MANIFEST.sha256");
  writeFileSync(outPath, lines.join("\n") + "\n", "utf8");
  console.log(`Wrote MANIFEST.sha256 (${sorted.length} files, LF-normalized SHA-256).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
