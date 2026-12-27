import {readOptionalJson} from './common.mjs';

const packs = [
  [/graphql|apollo|relay/i,'GraphQL: cap depth and cost, rate-limit batched calls, bound pages, authorize each resolver and review production introspection. Test cross-tenant denial.'],
  [/rust|axum|tokio|sqlx/i,'Rust: typed errors instead of unwrap on input, isolate blocking work, set timeouts and keep transactions short. Run cargo fmt, clippy and tests.'],
  [/react|vue|svelte|angular/i,'UI: isolate API state from rendering, handle loading/error/empty states, use accessible controls, escape user content and never ship server secrets.'],
  [/node|express|nest[j.]?s|fastify/i,'Node: validate requests, centralize safe errors, avoid synchronous IO in request handlers, enforce body limits and pin dependencies.'],
  [/mariadb|mysql|postgres|sqlite|sqlx/i,'SQL: parameterized queries, least privilege, bounded transactions and indexes verified against real access patterns. Rehearse migration rollback.'],
  [/websocket|socket\.io/i,'WebSocket: authenticate handshake, restrict origins, authorize every message, cap payload and rate, expire sessions.'],
  [/docker|kubernetes|podman/i,'Containers: pin images, run unprivileged, drop capabilities, use runtime secrets and verify readiness probes.'],
  [/laravel|symfony|php/i,'PHP: validate DTOs, enforce policies, whitelist writable fields and check for N+1 queries.'],
  [/django|fastapi|python/i,'Python: separate schemas from persistence, bound concurrency, disable debug responses and test validation failures.'],
  [/oauth|jwt|auth|oidc/i,'Identity: check issuer, audience, expiry, rotation, revocation and server-side object permissions.'],
  [/openai|llm|gemini|anthropic/i,'LLM: treat model output as untrusted, scope tools, minimize private data and require confirmation for side effects.'],
];
export function standards(paths, flags){
  const layers=readOptionalJson(paths.techstackJson,{})?.layers;
  const stack=typeof flags.stack==='string'?flags.stack:(Array.isArray(layers)?layers:[])
    .flatMap(l=>Array.isArray(l?.items)?l.items:[]).map(i=>typeof i==='string'?i:i?.name).join(' ');
  return ['Core: separate transport, domain and persistence. Reuse existing modules. Validate boundaries, deny by default, redact logs, test failure paths.',
    ...packs.filter(([re])=>re.test(stack)).map(([,text])=>text),
    ...(!stack.trim()?['No selected layers: sync techstack or pass --stack.']:[])];
}
