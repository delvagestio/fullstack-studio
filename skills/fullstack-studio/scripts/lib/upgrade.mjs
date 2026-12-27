import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {detectSecretLeaks} from './common.mjs';

// No package installation, migrations or server calls. Only verify recorded evidence.
export async function upgrade(root,flags){
  const {component,from,to}=flags;
  if(typeof component!=='string'||!component.trim()||![from,to].every(n=>/^\d{1,4}$/.test(String(n)))||+from>=+to||to-from>50){
    console.error('Supply --component NAME --from MAJOR --to HIGHER_MAJOR (max 50 steps)');process.exitCode=1;return;
  }
  const keys=['baseline','compatibility','breakingChanges','backup','rollback','regression','verification'];
  const steps=Array.from({length:to-from},(_,i)=>({from:+from+i,to:+from+i+1,evidence:Object.fromEntries(keys.map(k=>[k,'']))}));
  const plan={component,steps};
  if(!flags.verify){console.log(JSON.stringify(plan,null,2));return;}
  const blockers=[];
  try{
    const text=await readFile(join(root,'upgrade.json'),'utf8');
    const saved=JSON.parse(text);
    if(detectSecretLeaks(text).length||saved.component!==component||!Array.isArray(saved.steps)||saved.steps.length!==steps.length)throw Error();
    for(const [i,step] of steps.entries()){
      const actual=saved.steps[i];
      if(actual.from!==step.from||actual.to!==step.to)throw Error();
      for(const key of keys){
        const value=actual.evidence?.[key];
        if(typeof value!=='string'||value.trim().length<5||/^(todo|pending|tbd|failed?|not run|blocked)\b/i.test(value.trim())) blockers.push(`${step.from} to ${step.to}: ${key}`);
      }
    }
  }catch{blockers.push('Missing, unsafe or mismatched upgrade.json');}
  if(blockers.length)process.exitCode=1;
  console.log(JSON.stringify({evidenceComplete:!blockers.length,blockers}));
}
