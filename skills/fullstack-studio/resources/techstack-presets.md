# Fullstack Tech Stack Combinations Catalog (PRD Stage 1.3)

> Present 2–3 relevant end-to-end packages from this catalog (or mix layers using the decision matrix below) during Stage 1.3, tailored to the user's product goals, team skills, offline/realtime needs, and hosting budget. Write the final choice into `.studio/PRD.md` Chapter 6 and sync `.studio/techstack.json` via `node $STUDIO techstack --sync`.

---

## End-to-End Architecture Presets (Frontend to Deploy)

| Preset | Best For | Frontend | Backend | Database & ORM | API & Integration | Testing & QA | Deploy & Hosting | Cost / Maintenance Profile |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1. Modern TypeScript SaaS** *(Default Web Rec)* | Multi-tenant SaaS, admin portals, B2B dashboards, Stripe billing | Next.js / React + Tailwind CSS + TypeScript | Next.js Route Handlers or Hono / NestJS on Node / Bun | PostgreSQL + Drizzle ORM or Prisma ORM (+ optional Redis) | tRPC or Versioned REST JSON + Zod + TanStack Query | Vitest + Playwright + GitHub Actions CI | Vercel + Managed Postgres, OR Docker + Coolify/Dokploy VPS | Low-to-moderate cost; single language end-to-end |
| **2. High-Performance Operations** | Inventory, ERP/WMS, POS, high concurrency, strict financial/stock ledger | Vite + React / Vue / Svelte + Tailwind + TypeScript | Rust (Axum + Tokio) or Go (Gin / Fiber / Chi) | PostgreSQL or MySQL/MariaDB (+ SQLx / pgx / GORM + Redis) | OpenAPI REST JSON + generated typed client + TanStack Query | Cargo Test / Go Test + Playwright + `k6` load testing | Linux VPS + Docker Compose + Nginx/Caddy + Cloudflare Tunnel | Lowest VPS cost per RPS; strongest memory/type safety |
| **3. Rapid Business Monolith** | Internal company tools, CRUD backoffice, classic e-commerce | Laravel Blade / Inertia (React or Vue) + Tailwind CSS | Laravel PHP 8+ (Controllers, Policies, Queues) | MySQL / MariaDB or PostgreSQL + Eloquent ORM (+ Redis) | Inertia shared props or REST Sanctum API | Pest / PHPUnit + Playwright | Forge / Coolify VPS or standard cloud PHP server | Fastest CRUD delivery; single repo deployment |
| **4. Data, Analytics & AI Platform** | AI assistants, RAG document search, ETL, analytics portals | Next.js or Vite React + TypeScript | Python (FastAPI or Django) | PostgreSQL (+ `pgvector`) + SQLAlchemy & Alembic (+ Redis) | OpenAPI REST + Pydantic validation + TanStack Query | Pytest + Playwright + API contract suite | Docker containers on VPS / Cloud Run / Railway | Richest Python AI & data ecosystem |
| **5. Lean BaaS MVP (Serverless)** | Solo-founder MVPs, rapid launch, realtime collaborative boards | Next.js, Vite React, Vue, or Flutter | Managed BaaS (Supabase Edge Functions or Firebase) | Managed PostgreSQL (Supabase RLS) or Firestore + Storage | Supabase SDK / PostgREST or Firebase SDK + Zod | Vitest + Playwright | Vercel / Cloudflare Pages + Supabase / Firebase | Near-zero ops overhead; fast initial launch |
| **6. Cross-Platform Mobile + API** | Consumer mobile apps, field-ops scanners, offline-first drivers | Flutter or React Native (Expo) + Capacitor option | Hono / NestJS / Go Fiber / FastAPI REST API | PostgreSQL + Redis + S3/R2 object storage | Versioned REST JSON + Zod/Pydantic + Offline queue | Flutter Test / Jest + Detox or Maestro + API integration | App Store / Play Store + Docker API VPS + Cloudflare | True native hardware + offline sync reliability |
| **7. Static Content & Edge Brand Site** | Marketing sites, documentation hubs, high-SEO portals | Astro + Tailwind CSS + Islands (React/Svelte optional) | None (build-time SSG / tiny edge functions if forms needed) | Markdown / Headless CMS (no database server needed) | Static JSON / Headless CMS API | Playwright + web-quality-audit (Lighthouse CI) | Cloudflare Pages or Vercel Edge CDN | Free/minimal hosting; near-instant TTFB |
| **8. Local-First & Browser Extension** | Chrome extensions, desktop utilities, zero-cloud privacy tools | Vite React / Svelte + Chrome Extension Manifest V3 | Background Service Worker / Local IPC (no remote server) | IndexedDB or Embedded SQLite / LibSQL | Typed message passing / local storage adapter | Vitest + extension smoke tests | Chrome Web Store / GitHub Releases | Zero server bill; works 100% offline |

---

## 7-Layer Mix-and-Match Decision Table

Use this reference when customizing individual layers beyond the 8 presets above:

| Layer | Option Pool | When to Pick What |
| --- | --- | --- |
| **1. Frontend** | `Next.js`, `Vite + React`, `Vue / Nuxt`, `SvelteKit`, `Astro`, `Flutter`, `React Native Expo`, `Chrome Extension MV3` | Pick `Next.js` or `Vite + React/Vue` for web apps, `Astro` for content/SEO, `Flutter`/`Expo` for mobile, and `Extension MV3` for browser tools. |
| **2. Backend** | `Node (Hono / Fastify / Express / NestJS)`, `Bun`, `Rust (Axum + Tokio)`, `Go (Gin / Fiber / Echo / Chi)`, `Python (FastAPI / Django / Flask)`, `Laravel PHP`, `Java Spring Boot`, `Supabase / Firebase BaaS` | Pick `Hono`/`NestJS` for TS speed, `Go`/`Rust` for strict concurrency/performance, `FastAPI`/`Django` for AI/data, `Laravel` for CRUD speed, or `BaaS` to skip custom auth/server setup. |
| **3. Database & Cache** | `PostgreSQL` *(Primary Rec)*, `MySQL / MariaDB`, `SQLite / LibSQL`, `MongoDB`, `Redis` (Cache/Queue), `S3 / Cloudflare R2 / MinIO` (Media) | Default to `PostgreSQL` for transactional integrity and JSONB flexibility; add `Redis` for queues/caching and `S3/R2` for uploaded files. |
| **4. API Contract** | `REST OpenAPI + JSON`, `tRPC` (TS monorepo), `GraphQL`, `Server Actions / Inertia`, `BaaS PostgREST SDK` | Pick `tRPC` inside TypeScript monorepos, `OpenAPI REST` for multi-client/mobile backends, or `GraphQL` for complex nested graphs. |
| **5. Frontend Integration** | `TanStack Query + Typed Fetch`, `tRPC React Client`, `Generated OpenAPI Client`, `Inertia Form Helpers`, `Supabase/Firebase Client SDK` | Match your API choice so loading, retry, cache invalidation, and error handling remain uniform across screens. |
| **6. Auth & Validation** | `HttpOnly Cookie Sessions + Argon2id + RBAC`, `Better Auth / Lucia`, `JWT + Refresh Token Rotation`, `Zod` (TS) / `Pydantic` (Py) / `Serde` (Rust) | Prefer `HttpOnly` cookie sessions + `Argon2id` + strict server-side input validation and RBAC checks on every route. |
| **7. Testing & Deploy** | `Vitest / Pytest / Go Test / Cargo Test` + `Playwright / agent-browser` + optional `k6` & Security Checklist; Deploy to `Docker + Coolify/Dokploy VPS`, `Vercel`, `Cloudflare`, or `Railway/Fly.io` | Combine unit/integration tests with browser flow QA; host stateless web on Vercel/Cloudflare or full-stack services on Docker + Reverse Proxy + TLS. |
