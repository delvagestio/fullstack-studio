import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const cli=fileURLToPath(new URL('../skills/fullstack-studio/scripts/studio.mjs',import.meta.url));
function fixture(t){
 const cwd=mkdtempSync(join(tmpdir(),'studio-guard-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd});git('init','-q');
 const put=(name,data)=>{writeFileSync(join(cwd,name),data);git('add',name)};
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8'});
 return {git,put,run,cwd};
}
test('premerge reads staged blobs only; secrets block without disclosure',t=>{
 const {put,run,cwd}=fixture(t);const token='ghp_'+'Q'.repeat(36);
 put('route.js',token);writeFileSync(join(cwd,'route.js'),'clean');
 const r=run('premerge','--json');assert.match(r.stdout,/SECRET/);assert.equal(r.status,1);assert.ok(!(r.stdout+r.stderr).includes(token));
 put('route.js','clean');assert.equal(run('premerge').status,0);
 put('id_rsa','fixture');assert.match(run('premerge').stdout,/SENSITIVE/);
});
test('committed API changes warn about docs and tests, not block; invalid base fails closed',t=>{
 const {git,put,run}=fixture(t);const commit=()=>git('-c','user.name=Tester','-c','user.email=test@example.org','commit','-qm','fixture');
 put('README.md','base');commit();put('routes.js','// route\n'.repeat(550));commit();
 const r=run('premerge','--base','HEAD~1');assert.match(r.stdout,/API_DOC/);assert.match(r.stdout,/SIZE/);assert.match(r.stdout,/TEST/);assert.equal(r.status,0);
 assert.notEqual(run('premerge','--base','unknown').status,0);
});
test('Gate 6 includes staged secret blockers',t=>{
 const {run,put}=fixture(t);assert.equal(run('init','--name','Fixture').status,0);put('a.key','demo');
 assert.match(run('gate','--stage','6','--json').stdout,/SENSITIVE/);
});
