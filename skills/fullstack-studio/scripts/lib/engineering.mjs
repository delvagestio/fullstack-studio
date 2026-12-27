import {execFileSync} from 'node:child_process';
import {detectSecretLeaks} from './common.mjs';

const pairs = [
  [/\.(sql|prisma)$|migrations?\//i, /erd|data-model|schema\.md/i, 'ERD'],
  [/routes?|controllers?|\.graphql$|\/api\/|^api\//i, /openapi|swagger|api.*\.md|\.graphqls$/i, 'API_DOC'],
  [/features?\/|modules?\//i, /prd|requirements/i, 'PRD'],
  [/dockerfile|compose.*ya?ml|\.env\.example|terraform/i, /deploy|runbook|operations/i, 'DEPLOY_DOC'],
  [/(^|\/)(package\.json|Cargo.toml|VERSION|pyproject.toml)$/i, /changelog/i, 'CHANGELOG'],
  [/\.(js|ts|jsx|tsx|mjs|rs|py|go|php|java|sql)$/i, /(^|[\/._-])(tests?|specs?)[\/._-]/i, 'TEST'],
];
const sensitive=/(^|\/)(\.env(?!\.(?:example|sample|template)$)(?:\..*)?|id_(?:rsa|ed25519)|credentials\.json|.*\.(?:key|pem|p12|pfx))$/i;

/** Inspect object IDs, never working-tree copies or user-defined diff drivers. */
export function inspect(root,base){
  const blockers=[],warnings=[],files=[],changed=[];
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:10000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
  try {
    if(git('rev-parse','--show-prefix').trim()) throw Error();
    const range=['--cached'];
    if(base!==undefined){
      if(typeof base!=='string'||!base)throw Error();
      const ref=git('rev-parse','--verify','--end-of-options',base+'^{commit}').trim();
      range.push(git('merge-base',ref,'HEAD').trim());
    }
    const entries=git('diff','--raw','--no-abbrev','--no-renames','--no-ext-diff','-z',...range,'--').split('\0');
    for(let i=0;i<entries.length-1;i+=2){
      const [,mode,,oid,status]=entries[i].split(' '),name=entries[i+1];
      const label=JSON.stringify(name).replace(/[\u202a-\u202e\u2066-\u2069]/g,'?');
      changed.push(name);
      if(status==='D') continue;
      files.push(name);
      if(sensitive.test(name)){blockers.push('SENSITIVE '+label);continue;}
      if(mode==='160000'){warnings.push('SUBMODULE review '+label);continue;}
      if(!/^[AMT]$/.test(status)||Number(git('cat-file','-s',oid))>4194304){blockers.push('UNSCANNED '+label);continue;}
      const text=git('cat-file','blob',oid);
      if(text.includes('\0'))warnings.push('BINARY manual review '+label);
      if(detectSecretLeaks(text,label).length || /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\b(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*['"][\w+/=-]{20,}['"]/i.test(text)) blockers.push('SECRET '+label);
      if(/\.(?:[cm]?[jt]sx?|rs|php|py|go|java)$/i.test(name)&&text.split('\n').length>500)warnings.push('SIZE split responsibilities: '+label);
    }
    for(const [source,doc,id] of pairs)if(changed.some(p=>source.test(p))&&!files.some(p=>doc.test(p)))warnings.push(id+' review missing companion change');
    if(!changed.length)warnings.push('EMPTY no changes selected');
  }catch{blockers.push('GIT_SCAN unavailable: check repository root, index and base history');}
  return {scope:base===undefined?'index':'merge-base to index',count:changed.length,blockers,warnings};
}
export function premerge(root,flags){
  const report=inspect(root,flags.base);
  if(flags.json)console.log(JSON.stringify(report));
  else console.log([`Pre-merge: ${report.count} paths`,...report.blockers.map(x=>'BLOCK '+x),...report.warnings.map(x=>'WARN '+x)].join('\n'));
  if(report.blockers.length)process.exitCode=1;
}
