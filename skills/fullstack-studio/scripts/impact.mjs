#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { lstat, readFile, rename, open, unlink } from 'node:fs/promises';

// All filesystem inputs are fixed, never CLI arguments or document references.
const catalog = {
  prd: ['.studio/PRD.md', 'docs/PRD.md', 'PRD.md'],
  design: ['DESIGN.md', '.studio/DESIGN.md', 'docs/DESIGN.md'],
  techstack: ['.studio/techstack.json'],
  erd: ['.studio/erd.json'],
  scope: ['.studio/scope.json'],
  prototype: ['.studio/prototypes/manifest.json'],
  tasks: ['.studio/tasks.json'],
  tests: ['.studio/tests.json', '.studio/TESTS.md'],
  reviews: ['.studio/reviews.json'],
};
const defaults = {
  prd: [], design: ['prd'], techstack: ['prd'], erd: ['prd', 'techstack'], scope: ['prd'],
  prototype: ['design'], tasks: ['prd', 'design', 'techstack', 'erd', 'scope', 'prototype'],
  tests: ['tasks'], reviews: ['tasks', 'tests'],
};
const digest = value => createHash('sha256').update(value).digest('hex');
const ids = Object.keys(catalog);
const statePath = '.studio/impact.json';

async function local(path) {
  const parts = path.split('/');
  for (let i = 1; i <= parts.length; i++) {
    const info = await lstat(parts.slice(0, i).join('/')).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!info) return null;
    if (i < parts.length ? !info.isDirectory() : !info.isFile() || info.nlink !== 1 || info.size > 4194304) {
      throw new Error(`Unsafe or oversized artifact: ${path}`);
    }
  }
  return readFile(path);
}

function reach(graph, start, direction) {
  const seen = new Set([start]);
  for (const id of seen) for (const next of graph[id][direction]) seen.add(next);
  return [...seen].slice(1);
}

async function snapshot(source) {
  const graph = {};
  for (const id of ids) {
    for (const path of catalog[id]) {
      const data = await local(path);
      if (!data) continue;
      graph[id] = {path, sha256: digest(data), dependencies: [], dependents: [],
        content: data.subarray(0, 8192).toString(), truncated: data.length > 8192};
      break;
    }
  }
  if (!Object.hasOwn(graph, source)) throw new Error('Unknown or missing artifact');
  for (const id of Object.keys(graph)) {
    for (const dep of defaults[id]) {
      if (!graph[dep]) continue;
      graph[id].dependencies.push(dep);
      graph[dep].dependents.push(id);
    }
  }
  const linkData = await local('.studio/impact-links.json');
  const links = parse(linkData, []);
  if (!Array.isArray(links) || links.length > ids.length ** 2) throw new Error('Invalid links');
  for (const pair of links) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] ||
        !pair.every(id => ids.includes(id) && graph[id])) throw new Error('Invalid link');
    const [id, dep] = pair;
    if (!graph[id].dependencies.includes(dep)) {
      graph[id].dependencies.push(dep);
      graph[dep].dependents.push(id);
    }
  }
  const upstream = reach(graph, source, 'dependencies');
  const downstream = reach(graph, source, 'dependents');
  const artifacts = Object.fromEntries([source, ...upstream, ...downstream].map(id => [id, graph[id]]));
  return {source, upstream, downstream, artifacts, graph, linkHash:linkData && digest(linkData)};
}

function parse(data, fallback) {
  if (!data) return fallback;
  try { return JSON.parse(data.toString()); }
  catch { throw new Error('Invalid impact JSON'); }
}

const usage = `Usage: node impact.mjs context ID | preview ID | apply ID --approve TOKEN
IDs: ${ids.join(', ')}. Run in the project root. Review preview before apply.`;
const hashPattern = /^[a-f0-9]{64}$/;

async function inspect(source) {
  const {graph, linkHash, ...context} = await snapshot(source);
  const raw = await local(statePath);
  const state = parse(raw, {version:1, revision:0, flags:{}});
  if (state?.version !== 1 || !Number.isSafeInteger(state.revision) || state.revision < 0 ||
      state.revision >= Number.MAX_SAFE_INTEGER || !state.flags || typeof state.flags !== 'object' ||
      Array.isArray(state.flags)) throw new Error('Invalid impact state');
  for (const [id, flag] of Object.entries(state.flags)) {
    if (!ids.includes(id) || flag?.needsReview !== true || !ids.includes(flag.source) ||
        typeof flag.token !== 'string' || !hashPattern.test(flag.token)) throw new Error('Invalid review flag');
    if (graph[id]) graph[id].review = {needsReview:true, source:flag.source, token:flag.token};
  }
  const affected = context.downstream;
  const token = digest(JSON.stringify(['impact-v1', process.cwd(), source, graph, linkHash, affected, raw && digest(raw)]));
  const artifacts = Object.fromEntries(Object.entries(context.artifacts).map(([id, {content, truncated, ...meta}]) => [id, meta]));
  return {context, state, preview:{source, affected, artifacts, token}};
}

async function apply(source, approval) {
  // A single exclusive staging file serializes cooperating writers until rename.
  const temp = `${statePath}.lock`;
  const file = await open(temp, 'wx', 0o600);
  try {
    try {
      const {state, preview} = await inspect(source);
      if (approval !== preview.token) throw new Error('Stale or incorrect approval; preview again');
      if (!preview.affected.length) throw new Error('No downstream artifacts to flag');
      for (const id of preview.affected) {
        state.flags[id] = {needsReview:true, source, token:approval};
      }
      state.revision++;
      const json = JSON.stringify(state, null, 2) + '\n';
      if (Buffer.byteLength(json) > 4194304) throw new Error('Impact state too large');
      await file.writeFile(json);
      await file.close();
      if ((await inspect(source)).preview.token !== approval) throw new Error('Stale approval; preview again');
      await rename(temp, statePath);
      return {source, flagged:preview.affected, revision:state.revision};
    } finally {
      await file.close();
    }
  } catch (error) {
    await unlink(temp);
    throw error;
  }
}

async function main(args) {
  const [command, source, option, approval] = args;
  if (!args.length || (args.length === 1 && command === '--help')) return {usage};
  if (!ids.includes(source)) throw new Error(`Unknown artifact. ${usage}`);
  if (!(await lstat('.studio')).isDirectory()) throw new Error('Unsafe .studio directory');
  if (args.length === 2 && ['context', 'preview'].includes(command)) return (await inspect(source))[command];
  if (args.length === 4 && command === 'apply' && option === '--approve' && hashPattern.test(approval)) {
    return apply(source, approval);
  }
  throw new Error(usage);
}

try {
  const result = await main(process.argv.slice(2));
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
