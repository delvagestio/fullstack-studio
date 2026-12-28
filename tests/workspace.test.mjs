import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderStudioHtml} from '../skills/fullstack-studio/scripts/render-studio-ui.mjs';
import {Script} from 'node:vm';
test('board embeds four destinations, sandbox workspace and parses as JS',()=>{
 const html=renderStudioHtml({root:'/demo'}, {project:'Studio',tasks:[],features:[]},{designPages:[{id:'a',html:'</script><script>bad()</script>'}]});
 for(const name of ['Plan','Design','Build','Ship'])assert.ok(html.includes('data-space="'+name+'"'),name);
 assert.ok(html.includes('showModal()'));
 assert.ok(!html.includes('<script>bad()'));
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1]; new Script(js);
});
test('section rows honor source module, local overrides, selection and flow',async()=>{
 const {arrange,brief}=await import('../skills/fullstack-studio/scripts/workspace.mjs');
 const pages=[{id:'a',module:'auth'},{id:'b',module:'auth'},{id:'c',module:'shop'}];
 const boxes=arrange(pages,{b:'shop'},{});
 assert.equal(boxes[1].y,boxes[2].y);assert.ok(boxes[1].x<boxes[2].x);assert.ok(boxes[0].y<boxes[1].y);
 const msg=brief(boxes.slice(0,1),'fix','#cta',{a:'c'});
 assert.ok(msg.includes('#cta') && msg.includes('fix') && msg.includes('→ c') && !msg.includes('shop'));
});
