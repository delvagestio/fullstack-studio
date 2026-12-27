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
test('select only applicable guidance and load persisted layers',t=>{
 const {run,cwd}=fixture(t);
 const r=run('standards','--stack','Axum,GraphQL,React');assert.match(r.stdout,/resolver/);assert.match(r.stdout,/unwrap/);assert.doesNotMatch(r.stdout,/WebSocket/);
 run('init','--name','fixture');writeFileSync(join(cwd,'.studio/techstack.json'),JSON.stringify({layers:[{items:['MariaDB']}]}));
 assert.match(run('standards').stdout,/parameterized/);
});
