import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {exchange} from '../skills/fullstack-studio/scripts/exchange.mjs';
import {inspectPrototypes} from '../skills/fullstack-studio/scripts/lib/prototype-review.mjs';
test('live actions bind current screen, content and origin',t=>{
 const dir=mkdtempSync(join(tmpdir(),'exchange-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const prototypesDir=join(dir,'prototypes');mkdirSync(prototypesDir);
 const paths={dir,prototypesDir,prototypesManifest:join(prototypesDir,'manifest.json')};
 const file=join(prototypesDir,'main.html');writeFileSync(file,'hello');
 const headers={host:'localhost:4173',origin:'http://localhost:4173','content-type':'application/json'};
 const body={screenId:'main',approved:true,hash:inspectPrototypes(paths).screens[0].contentHash};
 assert.throws(()=>exchange(paths,{...headers,origin:'null'},body,'approve'));
 assert.ok(exchange(paths,headers,{...body,command:'snapshot'},'revision').ok);
 assert.ok(exchange(paths,headers,body,'approve').approved);
 writeFileSync(file,'changed');assert.throws(()=>exchange(paths,headers,body,'approve'),/stale/i);
});
