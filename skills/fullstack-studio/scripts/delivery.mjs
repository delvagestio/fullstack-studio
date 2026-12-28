#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const usage = `node delivery.mjs foundation [--stack NAME]
node delivery.mjs tests [--ref TASK]
node delivery.mjs uat [--ref TASK]
node delivery.mjs uat CASE_ID pass|fail|blocked "Observation"`;
const json = value => JSON.stringify(value, null, 2) + "\n";
const create = (file, text) => writeFile(file, text, { flag: "wx" });
const text = value => typeof value === "string" && value.trim().length > 0;

async function directory(path) {
  if (!(await lstat(path)).isDirectory()) throw new Error(`Expected local directory: ${path}`);
}

async function load(path) {
  if (!(await lstat(path)).isFile()) throw new Error(`Expected local file: ${path}`);
  return JSON.parse(await readFile(path, "utf8"));
}

async function foundation(project, stack = "HTML + CSS") {
  const title = project.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  await mkdir("foundation");
  await create("foundation/stack.json", json({ project, stack }));
  await create("foundation/index.html", `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>body{font:1.2rem/1.6 system-ui;margin:10vh auto;padding:1rem;max-width:42rem;color:#143a37}main{border-top:5px solid #008267}</style>
<main><h1>${title}</h1><p>Start with one user journey. Replace this page with your first feature.</p></main></html>\n`);
  await create("foundation/README.md", "# First slice\n\nOpen index.html locally. Review stack.json before choosing tooling. Replace the starter with one task, then verify its acceptance criteria.\n");
  return { directory: "foundation", stack };
}

const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 20);

function requirements(project, tasks, ref) {
  const cases = [];
  for (const task of tasks) {
    if (ref && task.ref !== ref) continue;
    if (!Array.isArray(task.acceptanceCriteria)) continue;
    if (!text(task.ref)) throw new Error("Missing task ref");
    task.acceptanceCriteria.forEach((expected, index) => {
      if (!text(expected)) return;
      const id = digest([project, task.ref, index, expected]);
      cases.push({ id, ref: task.ref, step: `Exercise ${task.title || task.ref} and compare the result.`, expected });
    });
  }
  if (!cases.length) throw new Error("No acceptance criteria in scope; check --ref and tasks.json");
  if (new Set(cases.map(row => row.id)).size !== cases.length) throw new Error("Duplicate requirement IDs");
  return cases;
}

async function generate(cases) {
  const file = `acceptance-${digest(cases)}.test.mjs`;
  const lines = cases.map(({ id, ref, expected }) => `test.todo(${JSON.stringify(`${ref} [${id}] ${expected}`)});`);
  await create(file, 'import test from "node:test";\n\n// Replace each TODO with an action and an assertion against the application.\n' + lines.join("\n") + "\n");
  return { file, cases };
}

const store = join(".studio", "uat");
const statuses = ["pass", "fail", "blocked"];

async function history() {
  try {
    await directory(store);
    return await readdir(store);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function guide(cases, [id, status, observation] = []) {
  const selected = cases.find(row => row.id === id);
  if (id !== undefined && !selected) throw new Error("Unknown case ID; rerun uat");
  const attempts = new Map();
  for (const name of await history()) {
    const match = /^([a-f0-9]{20})-(\d{8})\.json$/.exec(name);
    if (match) attempts.set(match[1], Math.max(attempts.get(match[1]) || 0, Number(match[2])));
  }
  const filename = (key, n) => join(store, `${key}-${String(n).padStart(8, "0")}.json`);
  const rows = [];
  for (const row of cases) {
    const count = attempts.get(row.id) || 0;
    if (!count) {
      rows.push({ ...row, status: "pending" });
      continue;
    }
    const previous = await load(filename(row.id, count));
    if (previous.id !== row.id || previous.expected !== row.expected || previous.ref !== row.ref ||
        !statuses.includes(previous.status) || !text(previous.observation)) throw new Error("Invalid UAT record");
    rows.push(previous);
  }
  let file;
  if (selected) {
    const count = attempts.get(id) || 0;
    if (count >= 99999999) throw new Error("Attempt limit reached");
    const record = { ...selected, status, observation, recordedAt: new Date().toISOString() };
    if (status === "fail") {
      record.revisionDraft = { ref: selected.ref, title: `Fix ${selected.ref}: ${selected.expected}`,
        actual: observation, acceptanceCriteria: [selected.expected], retest: id };
    }
    await mkdir(store, { recursive: true });
    await directory(store);
    file = filename(id, count + 1);
    await create(file, json(record));
    rows[cases.indexOf(selected)] = record;
  }
  const next = rows.find(row => row.status === "pending") ?? rows.find(row => row.status !== "pass") ?? null;
  return { file, next, cases: rows };
}

async function main([command, ...args]) {
  if (!command || command === "--help") return usage;
  if (command === "--version") return "delivery 1";
  await directory(".studio");
  const { project, tasks } = await load(".studio/tasks.json");
  if (!text(project) || !Array.isArray(tasks)) throw new Error("Expected a Studio project with tasks");
  if (command === "foundation" && (!args.length || (args.length === 2 && args[0] === "--stack" && text(args[1])))) {
    return foundation(project, args[1]);
  }
  if (["tests", "uat"].includes(command) && (!args.length || (args.length === 2 && args[0] === "--ref" && text(args[1])))) {
    const cases = requirements(project, tasks, args[1]);
    return command === "tests" ? generate(cases) : guide(cases);
  }
  if (command === "uat" && args.length === 3 && statuses.includes(args[1]) && text(args[2])) {
    return guide(requirements(project, tasks), args);
  }
  throw new Error(usage);
}

try {
  const result = await main(process.argv.slice(2));
  console.log(typeof result === "string" ? result : JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
