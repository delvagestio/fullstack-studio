import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cli = fileURLToPath(new URL("../skills/fullstack-studio/scripts/delivery.mjs", import.meta.url));
async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), "delivery test "));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const path = name => join(cwd, name);
  const exec = async (...args) => (await promisify(execFile)(process.execPath, args, { cwd, env: { ...process.env, NODE_TEST_CONTEXT: undefined } })).stdout;
  const run = async (...args) => JSON.parse(await exec(cli, ...args));
  const read = name => readFile(path(name), "utf8");
  await mkdir(path(".studio"));
  const board = { project: "A <B>", tasks: [{ ref: "cart/add", title: "Cart", acceptanceCriteria: ["Count increases", "Reject `0` ${x}"] }] };
  const persist = () => writeFile(path(".studio/tasks.json"), JSON.stringify(board));
  await persist();
  return { path, run, exec, read, board, persist };
}

test("foundation isolates stack choices, escapes HTML and refuses overwrite", async t => {
  const { run, read, path } = await fixture(t);
  const result = await run("foundation", "--stack", "Go + Svelte");
  assert.equal(result.stack, "Go + Svelte");
  assert.match(await read("foundation/index.html"), /A &lt;B&gt;/);
  assert.deepEqual((await readdir(path("foundation"))).sort(), ["README.md", "index.html", "stack.json"]);
  await writeFile(path("foundation/index.html"), "mine");
  await assert.rejects(run("foundation"), /EEXIST/);
  assert.equal(await read("foundation/index.html"), "mine");
});

test("tests map requirements to safe executable TODOs and reject empty scope", async t => {
  const { run, exec, read, path } = await fixture(t);
  await assert.rejects(run("tests", "--ref", "missing"), /No acceptance/);
  const { file, cases } = await run("tests", "--ref", "cart/add");
  assert.equal(cases.length, 2);
  assert.match(await read(file), /Reject `0` \$\{x\}/);
  assert.match(await exec("--test", file), /todo 2/i);
  await writeFile(path(file), "mine");
  await assert.rejects(run("tests"), /EEXIST/);
  assert.equal(await read(file), "mine");
});

test("UAT resumes, drafts failures, retains retests and invalidates changed criteria", async t => {
  const { run, board, persist, read } = await fixture(t);
  const before = await read(".studio/tasks.json");
  const { next, cases } = await run("uat", "--ref", "cart/add");
  assert.equal(next.expected, "Count increases");
  await assert.rejects(run("uat", next.id, "fail"), /Usage|Observation/);
  const result = await run("uat", next.id, "fail", "Count stayed at zero");
  assert.equal(result.next.id, cases[1].id);
  const record = JSON.parse(await read(result.file));
  assert.equal(record.revisionDraft.ref, "cart/add");
  assert.equal(record.revisionDraft.actual, "Count stayed at zero");
  await run("uat", cases[1].id, "blocked", "Missing fixture");
  assert.equal((await run("uat")).next.status, "fail");
  await run("uat", next.id, "pass", "Now one");
  await run("uat", cases[1].id, "pass", "Rejected");
  assert.equal((await run("uat")).next, null);
  assert.deepEqual(JSON.parse(await read(result.file)), record);
  assert.equal(await read(".studio/tasks.json"), before);
  board.tasks[0].acceptanceCriteria[0] = "Count doubles";
  await persist();
  await assert.rejects(run("uat", next.id, "pass", "stale"), /Unknown/);
  assert.equal((await run("uat")).next.status, "pending");
});

test("UAT rejects linked storage", async t => {
  const { run, path } = await fixture(t);
  await symlink(path(".studio"), path(".studio/uat"), "junction");
  await assert.rejects(run("uat"), /local directory/);
});
