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
test('incremental upgrade plan and evidence gate',t=>{
 const {run,cwd}=fixture(t);const args=['upgrade','--component','Node','--from','18','--to','20','--json'];
 const r=run(...args);assert.match(r.stdout,/rollback/);const plan=JSON.parse(r.stdout);assert.equal(plan.steps.length,2);
 assert.notEqual(run(...args,'--verify').status,0);
 for (const step of plan.steps) for (const field of Object.keys(step.evidence)) step.evidence[field]='record #103';
 writeFileSync(join(cwd,'upgrade.json'),JSON.stringify(plan));assert.equal(run(...args,'--verify').status,0);
 plan.steps.pop();writeFileSync(join(cwd,'upgrade.json'),JSON.stringify(plan));assert.notEqual(run(...args,'--verify').status,0);
 assert.notEqual(run('upgrade','--from','22','--to','18','--component','Node').status,0);
});
