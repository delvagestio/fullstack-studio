import { main, readRevisionPages } from './revisions.mjs';
import { inspectPrototypes } from './lib/prototype-review.mjs';
import { setPrototypeApproval } from './lib/design.mjs';

export function exchange(paths,headers,body,action) {
  if(headers.origin!==`http://${headers.host}` || headers['content-type']?.split(';')[0]!=='application/json') {
    throw Object.assign(new Error('Use the local Studio watch origin'),{statusCode:403});
  }
  const screen=inspectPrototypes(paths).screens.find(s=>s.id===body?.screenId);
  if(!screen || screen.contentHash!==body.hash)throw Object.assign(new Error('Stale screen: reload before review'),{statusCode:409});
  if(action==='approve' && typeof body.approved==='boolean')return setPrototypeApproval(paths,screen.id,body.approved,{hash:body.hash});
  if(action==='revision') {
    const {command,file,revision}=body;
    if(command==='snapshot')main(paths,[command,screen.file]);
    else if(command==='variation')main(paths,[command,screen.file,file]);
    else if(command==='restore' && readRevisionPages(paths).some(r=>r.file===screen.file && r.id===revision))main(paths,[command,revision]);
    else throw new Error('Invalid revision action');
    return {ok:true};
  }
  throw new Error('Invalid approval action');
}
