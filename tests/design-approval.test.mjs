import { evaluateStageGates } from "../skills/fullstack-studio/scripts/lib/gate.mjs";
import { getPaths } from "../skills/fullstack-studio/scripts/lib/common.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");


function makeTempDir(prefix) {
  const dir = join(tmpdir(), `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runStudio(cwd, args) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd, stdio: "pipe",
    encoding: "utf8",
  });
}

function fixture(t) {
  const root = makeTempDir("studio-design");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  runStudio(root, ["init", "--name", "Reviews", "--compact"]);
  const dir = join(root, ".studio", "prototypes");
  mkdirSync(dir, {recursive:true});
  const write = (file, body) => writeFileSync(join(dir, file), body);
  const manifest = () => JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const save = data => write("manifest.json", JSON.stringify(data));
  const design = (...args) => JSON.parse(runStudio(root, ["design", ...args, "--json"]));
  const gate = () => JSON.parse(runStudio(root, ["gate", "--stage", "2b", "--json"])).targetGate.blockers.join(" ");
  write("home.html", "<main>Home</main>");
  save({ provider:"foldline", screens:[{ id:"home", file:"home.html", version:2, module:"core", approved:true }] });
  return {root, write, manifest, save, design, gate};
}

test("Gate 2B requires fresh versions and bytes for every local screen, including loose files", t => {
  const {write, manifest, save, design, gate} = fixture(t);
  assert.match(gate(), /home/);
  assert.throws(() => design("--approve-screen", "missing"));
  assert.throws(() => design("--approve-screen", "home", "--version", "1"));
  assert.equal(design("--approve-screen", "home").approvedVersion, 2);
  assert.doesNotMatch(gate(), /home/);
  write("other.html", "<main>Other</main>");
  assert.match(gate(), /other/);
  design("--approve-screen", "other");
  const data = manifest();
  data.screens[0].version++;
  save(data);
  assert.match(gate(), /home/);
  design("--approve-screen", "home");
  write("home.html", "changed");
  assert.match(gate(), /home/);
  design("--approve-screen", "home");
  write("tokens.css", ":root{color:red}");
  assert.match(gate(), /home/);
});

test("optional skips require a reason and bind to the reviewed version", t => {
  const {write, manifest, save, design, gate} = fixture(t);
  write("extra.html", "Extra");
  const data = manifest();
  data.screens.push({id:"extra", optional:true, module:"extras"});
  save(data);
  assert.throws(() => design("--skip-screen", "home", "--reason", "Deferred"));
  design("--approve-screen", "home");
  assert.match(gate(), /extra/);
  assert.throws(() => design("--skip-screen", "extra"));
  assert.equal(design("--skip-screen", "extra", "--reason", "Deferred").skipped, true);
  assert.doesNotMatch(gate(), /extra/);
  write("extra.html", "Revised");
  assert.match(gate(), /extra/);
});

test("module handoff exports only verified screens; empty, unknown and blocked scopes fail closed", t => {
  const {write, manifest, save, design} = fixture(t);
  write("other.html", "Other");
  design("--approve-screen", "home");
  const review = design("--readiness");
  assert.equal(review.ready, false);
  assert.equal(review.modules.find(m => m.id === "core").ready, true);
  assert.throws(() => design("--handoff"));
  assert.throws(() => design("--handoff", "--module", "unknown"));
  const handoff = design("--handoff", "--module", "core");
  assert.deepEqual(handoff.screens.map(s => s.id), ["home"]);
  assert.equal(handoff.screens[0].contentHash, manifest().screens[0].approvedHash);
  assert.equal(handoff.provider, "foldline");
  write("home.html", "Edited");
  assert.throws(() => design("--handoff", "--module", "core"));
  const data = manifest();
  data.screens[0].file = "../home.html";
  save(data);
  assert.throws(() => design("--handoff"));
  assert.throws(() => design("--approve-screen", "home"));
});

test("local screens cannot be bypassed with existing-project, task or manual signoff shortcuts", t => {
  const {root} = fixture(t);
  const data = { projectType: "existing", signoffs: { stage2aManual: {approvedAt: "2026-01-01"} } };
  const extras = { designCheck: {ready: true} };
  for (const tasks of [[], [{ layer: "prototype", status: "done" }]]) {
    const result = evaluateStageGates(getPaths(root), {...data, tasks}, extras);
    assert.match(result.gates.find(g => g.id === "2b").blockers.join(" "), /home/);
  }
});
