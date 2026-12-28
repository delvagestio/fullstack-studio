import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, linkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/fullstack-studio/scripts/impact.mjs', import.meta.url));
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'studio-impact-'));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  const dir = join(cwd, '.studio');
  mkdirSync(dir);
  const put = (name, text) => writeFileSync(join(dir, name), text);
  put('PRD.md', '# Checkout');
  put('tasks.json', '[]');
  put('tests.json', '[]');
  writeFileSync(join(cwd, 'DESIGN.md'), 'Checkout form');
  const invoke = (...args) => spawnSync(process.execPath, [script, ...args], {cwd, encoding:'utf8'});
  const ok = (...args) => {
    const result = invoke(...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  const fail = (...args) => {
    const result = invoke(...args);
    assert.equal(result.status, 1);
    return result.stderr;
  };
  return {ok, fail, put, dir, state:join(dir, 'impact.json')};
}

test('context assembles upstream and downstream documents without writing', t => {
  const {ok, state} = fixture(t);
  const pack = ok('context', 'design');
  assert.deepEqual(pack.upstream, ['prd']);
  assert.deepEqual(pack.downstream, ['tasks', 'tests']);
  assert.equal(pack.artifacts.prd.content, '# Checkout');
  assert.equal(pack.artifacts.design.content, 'Checkout form');
  assert.deepEqual(pack.artifacts.tasks.dependencies, ['prd', 'design']);
  assert.deepEqual(pack.artifacts.design.dependents, ['tasks']);
  assert.equal(existsSync(state), false);
});

test('explicit dependencies are reversible, bounded and cycle safe', t => {
  const {ok, put, fail, dir} = fixture(t);
  put('impact-links.json', '[["prd","tests"]]');
  const {artifacts, downstream} = ok('context','tests');
  assert.deepEqual(downstream, ['prd','design','tasks']);
  assert.deepEqual(artifacts.prd.dependencies, ['tests']);
  put('impact-links.json', '[["prd","../private"]]');
  assert.match(fail('context','prd'), /Invalid link/);
  put('impact-links.json', '[]');
  assert.match(fail('context','../private'), /Unknown/);
  linkSync(join(dir,'tasks.json'), join(dir,'reviews.json'));
  assert.match(fail('context','prd'), /Unsafe/);
});

test('preview requires exact approval and only flags downstream artifacts once', t => {
  const {ok, fail, state, dir} = fixture(t);
  const {affected, token} = ok('preview','design');
  assert.deepEqual(affected, ['tasks','tests']);
  assert.match(token, /^[a-f0-9]{64}$/);
  fail('apply','design');
  fail('apply','prd','--approve',token);
  assert.equal(existsSync(state), false);
  ok('apply','design','--approve',token);
  const saved = JSON.parse(readFileSync(state));
  assert.deepEqual(Object.keys(saved.flags), affected);
  assert.equal(saved.flags.tasks.needsReview, true);
  assert.equal(readFileSync(join(dir,'tasks.json'),'utf8'), '[]');
  assert.match(fail('apply','design','--approve',token), /Stale/);
  assert.equal(ok('context','design').artifacts.tasks.review.needsReview, true);
});

test('stale document, graph and sidecar invalidate approval', t => {
  const {ok, fail, put, state} = fixture(t);
  for (const [name, text] of [['PRD.md','new'], ['tests.json','[1]'], ['impact-links.json','[["tests","prd"]]'], ['impact-links.json','[]'], ['impact-links.json','[["tasks","prd"]]'], ['impact.json','{"version":1,"revision":1,"flags":{}}']]) {
    const {token} = ok('preview','prd');
    put(name,text);
    assert.match(fail('apply','prd','--approve',token), /Stale/);
  }
  put('impact.json','{}');
  assert.match(fail('preview','prd'), /Invalid/);
  assert.equal(readFileSync(state,'utf8'),'{}');
});
