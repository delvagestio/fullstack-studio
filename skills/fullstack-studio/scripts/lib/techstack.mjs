import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { nowIso, printVisualCard, readOptionalJson } from "./common.mjs";
import { resolvePrdPath } from "./prd.mjs";

function readTextSafe(filePath) {
  if (!existsSync(filePath)) return "";
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

export function collectManifestFiles(root) {
  const pkgs = [];
  const cargos = [];
  const pyManifests = [];
  const goMods = [];
  const pubspecs = [];
  const javaManifests = [];
  let hasExtensionManifest = false;

  const candidates = [root];
  for (const sub of ["apps", "packages"]) {
    const subDir = join(root, sub);
    if (existsSync(subDir)) {
      for (const d of readdirSync(subDir, { withFileTypes: true })) {
        if (d.isDirectory()) candidates.push(join(subDir, d.name));
      }
    }
  }

  for (const dir of candidates) {
    const pkg = readOptionalJson(join(dir, "package.json"), null);
    if (pkg) pkgs.push({ dir, pkg });

    for (const mf of ["manifest.json", join("public", "manifest.json")]) {
      const mData = readOptionalJson(join(dir, mf), null);
      if (mData && (mData.manifest_version === 2 || mData.manifest_version === 3)) {
        hasExtensionManifest = true;
      }
    }

    const cargo = readTextSafe(join(dir, "Cargo.toml"));
    if (cargo) cargos.push({ dir, text: cargo });

    const pyproject = readTextSafe(join(dir, "pyproject.toml"));
    if (pyproject) pyManifests.push({ dir, text: pyproject });

    const reqTxt = readTextSafe(join(dir, "requirements.txt"));
    if (reqTxt) pyManifests.push({ dir, text: reqTxt });

    const goMod = readTextSafe(join(dir, "go.mod"));
    if (goMod) goMods.push({ dir, text: goMod });

    const pubspec = readTextSafe(join(dir, "pubspec.yaml"));
    if (pubspec) pubspecs.push({ dir, text: pubspec });

    for (const jf of ["pom.xml", "build.gradle", "build.gradle.kts"]) {
      const jt = readTextSafe(join(dir, jf));
      if (jt) javaManifests.push({ dir, text: jt });
    }
  }

  const composer = readOptionalJson(join(root, "composer.json"), null);
  return { pkgs, cargos, pyManifests, goMods, pubspecs, javaManifests, composer, hasExtensionManifest };
}

export function readMajorVersion(pkgs, depName) {
  for (const { pkg } of pkgs || []) {
    const raw = pkg?.dependencies?.[depName] ?? pkg?.devDependencies?.[depName];
    if (typeof raw === "string") {
      const m = /(?:^|[^\d])(\d{1,2})\./.exec(raw.trim());
      if (m) return m[1];
      const exact = /^[^\d]*(\d{1,2})$/.exec(raw.trim());
      if (exact) return exact[1];
    }
  }
  return "";
}

export function readCargoVersion(cargos, crateName) {
  const escaped = crateName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const simpleRe = new RegExp(`^\\s*${escaped}\\s*=\\s*"[~^=]?(\\d+(?:\\.\\d+)?)"`, "m");
  const tableRe = new RegExp(`^\\s*${escaped}\\s*=\\s*\\{[^}]*version\\s*=\\s*"[~^=]?(\\d+(?:\\.\\d+)?)"`, "m");
  for (const { text } of cargos || []) {
    const m1 = simpleRe.exec(text);
    if (m1) return m1[1];
    const m2 = tableRe.exec(text);
    if (m2) return m2[1];
  }
  return "";
}

function addUnique(arr, item) {
  if (!arr.some((x) => x.name === item.name)) arr.push(item);
}

/**
 * Detects architecture stack items and dynamic topology from local manifests, erd.json, and PRD.md.
 */
export function detectTechStack(paths, erdData, prdMarkdown, options = {}) {
  if (!options.forceDetect) {
    const explicit = readOptionalJson(paths.techstackJson, null);
    if (explicit && Array.isArray(explicit.layers) && explicit.layers.length > 0) {
      return {
        ...explicit,
        source: explicit.source || "techstack.json",
        topology: explicit.topology || `${explicit.layers.length}-node custom workflow`,
      };
    }
  }

  const { pkgs, cargos, pyManifests, goMods, pubspecs, javaManifests, composer, hasExtensionManifest } = collectManifestFiles(paths.root);
  const allDeps = new Set();
  for (const { pkg } of pkgs) {
    for (const k of Object.keys(pkg.dependencies ?? {})) allDeps.add(k);
    for (const k of Object.keys(pkg.devDependencies ?? {})) allDeps.add(k);
  }
  const cargoText = cargos.map((c) => c.text.toLowerCase()).join("\n");
  const pyText = pyManifests.map((p) => p.text.toLowerCase()).join("\n");
  const goText = goMods.map((g) => g.text.toLowerCase()).join("\n");
  const pubText = pubspecs.map((p) => p.text.toLowerCase()).join("\n");
  const javaText = javaManifests.map((j) => j.text.toLowerCase()).join("\n");
  const compText = JSON.stringify(composer || {}).toLowerCase();
  const prdLower = String(prdMarkdown || "").toLowerCase();
  const isDefaultTemplateErd = String(erdData?.engineReason || "").includes("Chosen as the primary RDBMS because it preserves relational transaction consistency");
  const eng = isDefaultTemplateErd ? "" : String(erdData?.engine || "").toLowerCase();

  // Frontend Web items
  const feItems = [];
  if (allDeps.has("next")) addUnique(feItems, { name: "Next.js", icon: "nextjs", role: "Fullstack React framework" });
  if (allDeps.has("react")) {
    const reactMaj = readMajorVersion(pkgs, "react");
    addUnique(feItems, { name: reactMaj ? `React ${reactMaj}` : "React", icon: "react", role: "Interactive component UI" });
  }
  if (allDeps.has("nuxt")) addUnique(feItems, { name: "Nuxt", icon: "nuxt", role: "Fullstack Vue framework" });
  else if (allDeps.has("vue")) addUnique(feItems, { name: "Vue.js", icon: "vue", role: "Reactive frontend UI framework" });
  if (allDeps.has("svelte") || allDeps.has("@sveltejs/kit")) addUnique(feItems, { name: "SvelteKit", icon: "svelte", role: "Compiled reactive UI framework" });
  if (allDeps.has("astro")) addUnique(feItems, { name: "Astro", icon: "astro", role: "Content-first web framework" });
  if (allDeps.has("vite")) {
    const viteMaj = readMajorVersion(pkgs, "vite");
    addUnique(feItems, { name: viteMaj ? `Vite ${viteMaj}` : "Vite", icon: "vite", role: "Fast bundler for dev & production" });
  }
  if (allDeps.has("tailwindcss") || allDeps.has("@tailwindcss/vite")) {
    const twMaj = readMajorVersion(pkgs, "tailwindcss") || readMajorVersion(pkgs, "@tailwindcss/vite");
    addUnique(feItems, { name: twMaj ? `Tailwind CSS v${twMaj}` : "Tailwind CSS", icon: "tailwind", role: "Utility-first responsive styling" });
  }
  if (allDeps.has("typescript")) addUnique(feItems, { name: "TypeScript", icon: "typescript", role: "Compile-time type safety" });
  if (allDeps.has("vite-plugin-pwa") || prdLower.includes("pwa")) addUnique(feItems, { name: "PWA Offline", icon: "pwa", role: "Offline cache & web install" });
  if (prdLower.includes("indexeddb")) addUnique(feItems, { name: "IndexedDB", icon: "indexeddb", role: "On-device local storage" });

  // Mobile / Native client items
  const mobileItems = [];
  if (allDeps.has("@capacitor/core")) {
    const capMaj = readMajorVersion(pkgs, "@capacitor/core");
    addUnique(mobileItems, { name: capMaj ? `Capacitor ${capMaj} Android` : "Capacitor Android", icon: "android", role: "Native Android APK wrapper and WebView bridge" });
  }
  if (
    allDeps.has("@capacitor/local-notifications") ||
    allDeps.has("@capacitor/haptics") ||
    allDeps.has("@capacitor/geolocation") ||
    allDeps.has("@capacitor/share")
  ) {
    addUnique(mobileItems, { name: "Native Alarms & Haptics", icon: "android", role: "Android exact alarms, haptics, GPS, and share sheet" });
  }
  if (allDeps.has("react-native") || allDeps.has("expo")) addUnique(mobileItems, { name: "React Native / Expo", icon: "react", role: "Cross-platform iOS & Android app" });
  if (pubText.includes("flutter")) addUnique(mobileItems, { name: "Flutter", icon: "flutter", role: "Cross-platform mobile & web UI" });

  // Browser Extension client items
  const extItems = [];
  if (allDeps.has("@types/chrome") || hasExtensionManifest || prdLower.includes("extension")) {
    addUnique(extItems, { name: "Chrome Extension MV3", icon: "chrome", role: "Manifest V3 Service Worker and popup UI" });
    if (hasExtensionManifest || allDeps.has("@types/chrome")) {
      addUnique(extItems, { name: "Extension Local Storage", icon: "indexeddb", role: "chrome.storage.local & offscreen audio" });
    }
  }

  // External 3rd-party API services
  const externalItems = [];
  if (allDeps.has("adhan") || prdLower.includes("myquran") || prdLower.includes("api.myquran.com")) {
    addUnique(externalItems, { name: "MyQuran / Kemenag API", icon: "api", role: "Public prayer schedule API plus offline adhan fallback" });
  }
  if (allDeps.has("stripe") || allDeps.has("@stripe/stripe-js")) {
    addUnique(externalItems, { name: "Stripe Payments", icon: "api", role: "Checkout and payment webhooks" });
  }
  if (allDeps.has("@google/genai") || allDeps.has("openai") || allDeps.has("@anthropic-ai/sdk")) {
    addUnique(externalItems, { name: "AI Model API", icon: "api", role: "LLM inference and multimodal SDK" });
  }
  if (allDeps.has("@googlemaps/js-api-loader") || allDeps.has("@vis.gl/react-google-maps")) {
    addUnique(externalItems, { name: "Google Maps API", icon: "api", role: "Maps, geocoding, and places" });
  }
  if (allDeps.has("resend") || allDeps.has("nodemailer") || allDeps.has("@sendgrid/mail")) {
    addUnique(externalItems, { name: "Email Delivery API", icon: "api", role: "Transactional email dispatch" });
  }

  // API items
  const apiItems = [];
  if (allDeps.has("@trpc/server") || allDeps.has("@trpc/client")) addUnique(apiItems, { name: "tRPC", icon: "trpc", role: "End-to-end type-safe API" });
  if (allDeps.has("graphql") || allDeps.has("@apollo/server") || prdLower.includes("graphql")) addUnique(apiItems, { name: "GraphQL", icon: "graphql", role: "Typed query & mutation schema" });
  if (allDeps.has("@tanstack/react-query")) {
    const rqMaj = readMajorVersion(pkgs, "@tanstack/react-query");
    addUnique(apiItems, { name: rqMaj ? `TanStack Query v${rqMaj}` : "TanStack Query", icon: "query", role: "Client data sync & cache" });
  }
  if (allDeps.has("openapi-typescript") || cargoText.includes("utoipa") || prdLower.includes("openapi")) addUnique(apiItems, { name: "REST OpenAPI", icon: "api", role: "Standardized endpoint contract" });
  if (allDeps.has("openapi-typescript")) addUnique(apiItems, { name: "openapi-typescript", icon: "typescript", role: "Generates typed client from OpenAPI spec" });
  if (allDeps.has("@supabase/supabase-js") || prdLower.includes("supabase")) addUnique(apiItems, { name: "Supabase SDK / PostgREST", icon: "supabase", role: "Managed Auth, API & realtime client" });
  if (allDeps.has("firebase") || allDeps.has("firebase-admin") || prdLower.includes("firebase")) addUnique(apiItems, { name: "Firebase SDK", icon: "firebase", role: "Managed client SDK & realtime sync" });
  if (apiItems.length === 0) addUnique(apiItems, { name: "REST JSON API", icon: "api", role: "Structured JSON endpoint contract" });

  // Auth & Security items
  const authItems = [];
  if (cargoText.includes("argon2") || pyText.includes("argon2") || allDeps.has("argon2") || prdLower.includes("argon2")) addUnique(authItems, { name: "Argon2id Hash", icon: "auth", role: "Secure password hashing" });
  if (prdLower.includes("httponly") || prdLower.includes("session") || prdLower.includes("rbac") || prdLower.includes("auth") || allDeps.has("better-auth") || allDeps.has("lucia")) {
    addUnique(authItems, { name: "HttpOnly Cookie & RBAC", icon: "auth", role: "Session & role access protection" });
  }
  if (allDeps.has("zod") || prdLower.includes("zod")) addUnique(authItems, { name: "Zod Validation", icon: "zod", role: "Input schema guard" });
  if (pyText.includes("pydantic")) addUnique(authItems, { name: "Pydantic Validation", icon: "python", role: "Typed Python schema checks" });
  if (prdLower.includes("csrf")) addUnique(authItems, { name: "CSRF Guard", icon: "auth", role: "Cross-site request forgery protection" });
  if (authItems.length === 0) addUnique(authItems, { name: "Input & Auth Guard", icon: "auth", role: "Data validation and access security" });

  // Backend items
  const beItems = [];
  if (cargoText.includes("axum")) {
    const axumVer = readCargoVersion(cargos, "axum");
    addUnique(beItems, { name: axumVer ? `Rust + Axum ${axumVer}` : "Rust + Axum", icon: "axum", role: "High-performance safe API server" });
  }
  else if (cargos.length > 0) addUnique(beItems, { name: "Rust", icon: "rust", role: "Memory-efficient backend runtime" });
  if (cargoText.includes("tokio")) addUnique(beItems, { name: "Tokio Async", icon: "tokio", role: "Concurrent connection handling" });
  if (pyText.includes("fastapi")) addUnique(beItems, { name: "Python + FastAPI", icon: "python", role: "Typed async Python REST API" });
  else if (pyText.includes("django")) addUnique(beItems, { name: "Python + Django", icon: "python", role: "Batteries-included Python web framework" });
  else if (pyText.includes("flask")) addUnique(beItems, { name: "Python + Flask", icon: "python", role: "Lightweight Python HTTP server" });
  else if (pyManifests.length > 0) addUnique(beItems, { name: "Python", icon: "python", role: "Python application backend" });
  if (goText.includes("gin-gonic/gin")) addUnique(beItems, { name: "Go + Gin", icon: "go", role: "Fast Go HTTP router and middleware" });
  else if (goText.includes("gofiber/fiber")) addUnique(beItems, { name: "Go + Fiber", icon: "go", role: "High-throughput Go web server" });
  else if (goText.includes("labstack/echo")) addUnique(beItems, { name: "Go + Echo", icon: "go", role: "Minimalist Go API framework" });
  else if (goText.includes("go-chi/chi")) addUnique(beItems, { name: "Go + Chi", icon: "go", role: "Composable Go HTTP router" });
  else if (goMods.length > 0) addUnique(beItems, { name: "Go", icon: "go", role: "Compiled concurrent backend runtime" });
  if (javaText.includes("spring-boot")) addUnique(beItems, { name: "Spring Boot", icon: "java", role: "Enterprise Java/Kotlin backend" });
  else if (javaManifests.length > 0) addUnique(beItems, { name: "Java / JVM", icon: "java", role: "JVM backend application" });
  if (allDeps.has("hono")) addUnique(beItems, { name: "Hono Server", icon: "hono", role: "Ultra-fast edge & Node API" });
  if (allDeps.has("fastify")) addUnique(beItems, { name: "Fastify", icon: "fastify", role: "Low-overhead Node web server" });
  if (allDeps.has("@nestjs/core")) addUnique(beItems, { name: "NestJS", icon: "nestjs", role: "Modular enterprise Node architecture" });
  if (allDeps.has("express")) addUnique(beItems, { name: "Node + Express", icon: "express", role: "HTTP middleware & routing" });
  if (compText.includes("laravel") || prdLower.includes("laravel")) addUnique(beItems, { name: "Laravel PHP", icon: "laravel", role: "Fullstack PHP MVC & artisan" });
  if (existsSync(join(paths.root, "bun.lockb")) || existsSync(join(paths.root, "bun.lock")) || prdLower.includes("bun ")) {
    addUnique(beItems, { name: "Bun Runtime", icon: "bun", role: "High-speed JS/TS runtime" });
  }

  // Database items
  const dbItems = [];
  const hasPostgres = eng.includes("postgres") || cargoText.includes("postgres") || goText.includes("pgx") || pyText.includes("psycopg") || allDeps.has("pg") || allDeps.has("postgres") || prdLower.includes("postgresql") || allDeps.has("@supabase/supabase-js");
  const hasMysql = eng.includes("mysql") || eng.includes("mariadb") || allDeps.has("mysql2") || prdLower.includes("mysql") || prdLower.includes("mariadb");
  const hasSqlite = eng.includes("sqlite") || allDeps.has("better-sqlite3") || allDeps.has("@libsql/client") || prdLower.includes("sqlite") || prdLower.includes("libsql");
  const hasMongo = eng.includes("mongo") || allDeps.has("mongodb") || allDeps.has("mongoose") || prdLower.includes("mongodb");
  if (hasPostgres) {
    const pgMatch = /postgresql\s*(\d+)/i.exec(String(erdData?.engine || ""));
    addUnique(dbItems, { name: pgMatch ? `PostgreSQL ${pgMatch[1]}` : "PostgreSQL", icon: "postgres", role: "Primary high-integrity RDBMS" });
  }
  else if (hasMysql) addUnique(dbItems, { name: "MySQL / MariaDB", icon: "mysql", role: "Server relational database" });
  else if (hasSqlite) addUnique(dbItems, { name: "SQLite / LibSQL", icon: "sqlite", role: "Embedded relational database" });
  else if (hasMongo) addUnique(dbItems, { name: "MongoDB", icon: "mongodb", role: "Document database store" });
  if (cargoText.includes("sqlx")) {
    const sqlxVer = readCargoVersion(cargos, "sqlx");
    addUnique(dbItems, { name: sqlxVer ? `SQLx ${sqlxVer}` : "SQLx Queries", icon: "sqlx", role: "Compile-time verified SQL" });
  }
  if (pyText.includes("sqlalchemy") || pyText.includes("alembic")) addUnique(dbItems, { name: "SQLAlchemy / Alembic", icon: "python", role: "Python ORM & migrations" });
  if (goText.includes("gorm.io/gorm") || goText.includes("jackc/pgx")) addUnique(dbItems, { name: goText.includes("gorm.io/gorm") ? "GORM" : "pgx SQL", icon: "go", role: "Go database driver & ORM" });
  if (javaText.includes("hibernate") || javaText.includes("spring-boot-starter-data-jpa")) addUnique(dbItems, { name: "Hibernate / JPA", icon: "java", role: "JVM relational persistence" });
  if (allDeps.has("drizzle-orm")) addUnique(dbItems, { name: "Drizzle ORM", icon: "drizzle", role: "TypeScript schema & queries" });
  if (allDeps.has("prisma") || allDeps.has("@prisma/client")) addUnique(dbItems, { name: "Prisma ORM", icon: "prisma", role: "Migrations & database client" });

  // Cache / Queue & Object Storage (optional extra topology nodes!)
  const cacheItems = [];
  if (allDeps.has("redis") || allDeps.has("ioredis") || allDeps.has("bullmq") || cargoText.includes("redis") || prdLower.includes("redis")) {
    addUnique(cacheItems, { name: "Redis Cache / Queue", icon: "redis", role: "In-memory cache & background jobs" });
  }
  const storageItems = [];
  if (allDeps.has("@aws-sdk/client-s3") || allDeps.has("minio") || prdLower.includes("cloudflare r2") || prdLower.includes("s3 bucket") || prdLower.includes("object storage")) {
    addUnique(storageItems, { name: "S3 / R2 Object Storage", icon: "s3", role: "Media uploads & binary buckets" });
  }

  // Testing & Deploy items
  const opsItems = [];
  if (allDeps.has("vitest")) addUnique(opsItems, { name: "Vitest", icon: "vitest", role: "Automated unit & domain tests" });
  if (allDeps.has("@playwright/test") || allDeps.has("playwright")) addUnique(opsItems, { name: "Playwright", icon: "playwright", role: "End-to-end browser tests" });
  if (cargos.length > 0) addUnique(opsItems, { name: "Cargo Test", icon: "rust", role: "Rust integration & unit tests" });
  if (pyText.includes("pytest")) addUnique(opsItems, { name: "Pytest", icon: "python", role: "Automated Python test suite" });
  if (goMods.length > 0) addUnique(opsItems, { name: "Go Test", icon: "go", role: "Standard Go unit & race checks" });
  if (pubText.includes("flutter_test") || pubText.includes("flutter")) addUnique(opsItems, { name: "Flutter Test", icon: "flutter", role: "Widget & integration tests" });
  if (prdLower.includes("k6")) addUnique(opsItems, { name: "k6 Load Test", icon: "k6", role: "Server load resilience tests" });
  if (prdLower.includes("agent-browser")) addUnique(opsItems, { name: "Browser QA", icon: "chrome", role: "Interactive browser verification" });
  const hasDeployDir = existsSync(join(paths.root, "deploy")) || existsSync(join(paths.root, "Dockerfile")) || existsSync(join(paths.root, "docker-compose.yml"));
  if (hasDeployDir || prdLower.includes("docker")) addUnique(opsItems, { name: "Docker & Proxy", icon: "docker", role: "Containers & HTTPS reverse proxy" });
  if (existsSync(join(paths.root, "vercel.json")) || prdLower.includes("vercel")) addUnique(opsItems, { name: "Vercel Deploy", icon: "vercel", role: "Managed edge & serverless hosting" });
  if (existsSync(join(paths.root, ".github", "workflows")) || prdLower.includes("github actions")) addUnique(opsItems, { name: "GitHub Actions", icon: "github", role: "Automated CI/CD checks" });
  if (prdLower.includes("cloudflare")) addUnique(opsItems, { name: "Cloudflare", icon: "cloudflare", role: "CDN, tunnel & TLS protection" });
  if (opsItems.length === 0) addUnique(opsItems, { name: "Automated QA & Build", icon: "vitest", role: "Test verification & release package" });

  // Determine dynamic topology from detected architecture
  const hasSupabase = allDeps.has("@supabase/supabase-js") || prdLower.includes("supabase");
  const hasFirebase = allDeps.has("firebase") || allDeps.has("firebase-admin") || prdLower.includes("firebase");
  const hasBaas = hasSupabase || hasFirebase;
  const hasCustomBackend = beItems.length > 0;
  const hasRemoteDb = hasPostgres || hasMysql || hasMongo;
  const hasWebFrontend = feItems.length > 0;
  const hasLocalOnlySignals = allDeps.has("@types/chrome") || hasExtensionManifest || prdLower.includes("extension") || prdLower.includes("indexeddb") || hasSqlite;
  const hasSeparateSpa = allDeps.has("react") || allDeps.has("vue") || allDeps.has("nuxt") || allDeps.has("svelte") || allDeps.has("next");
  const isLaravelOrDjango = compText.includes("laravel") || pyText.includes("django") || prdLower.includes("laravel");

  if (!hasCustomBackend && !hasBaas && !hasRemoteDb && hasLocalOnlySignals) {
    const localFe = [...feItems];
    for (const mi of mobileItems) addUnique(localFe, mi);
    if (extItems.length > 0) addUnique(localFe, { name: "Chrome Extension", icon: "chrome", role: "Extension popup & browser API" });
    if (localFe.length === 0) addUnique(localFe, { name: "HTML / JavaScript UI", icon: "javascript", role: "Application user interface" });
    const localDb = dbItems.length ? dbItems : [{ name: "IndexedDB / Local Cache", icon: "indexeddb", role: "Offline browser or on-device storage" }];
    return {
      updatedAt: nowIso(),
      source: "auto-detected",
      topology: "local-first",
      summary: "Local-first architecture without a remote backend server: UI communicates directly with background workers and local on-device storage.",
      layers: [
        { id: "frontend", title: "Extension / Local UI", subtitle: "On-Device Screen", accent: "#38bdf8", col: 1, row: 1, description: "Renders interactive views directly inside the user's browser or local app window.", items: localFe },
        { id: "auth", title: "App & Background Logic", subtitle: "Local Worker", accent: "#f59e0b", col: 2, row: 1, description: "Runs validation, permissions, and offline sync rules without external server latency.", items: authItems },
        { id: "database", title: "Local Storage", subtitle: "On-Device Data", accent: "#10b981", col: 3, row: 1, description: "Persists settings and user records offline in IndexedDB, SQLite, or extension storage.", items: localDb },
        { id: "deploy-testing", title: "Testing & Release", subtitle: "Package & Store", accent: "#f43f5e", col: 4, row: 1, description: "Verifies behavior with automated tests and packages the build for distribution.", items: opsItems },
      ],
      connections: [
        { from: "frontend", to: "auth", label: "Trigger Worker", description: "UI dispatches validated actions to background scripts." },
        { from: "auth", to: "database", label: "Read / Persist", description: "App logic saves state safely in local storage." },
        { from: "auth", to: "deploy-testing", label: "Verify & Bundle", description: "Build checks test and package the local bundle." },
      ],
    };
  }

  if (allDeps.has("astro") && !hasCustomBackend && !hasBaas && !hasRemoteDb && !hasLocalOnlySignals) {
    return {
      updatedAt: nowIso(),
      source: "auto-detected",
      topology: "static-site",
      summary: "3-node content & edge-static architecture optimized for instant page loads and low hosting cost.",
      layers: [
        { id: "frontend", title: "Static Frontend", subtitle: "Pre-rendered UI", accent: "#38bdf8", col: 1, row: 1, description: "Builds clean, zero-bloat HTML pages at build time for instant load speed.", items: feItems },
        { id: "api", title: "Content & Assets", subtitle: "Markdown / CMS", accent: "#a855f7", col: 2, row: 1, description: "Supplies structured page content, schemas, and media assets during build.", items: apiItems },
        { id: "deploy-testing", title: "CDN & Deploy", subtitle: "Edge Hosting", accent: "#f43f5e", col: 3, row: 1, description: "Runs build checks and publishes assets globally to edge CDN nodes.", items: opsItems },
      ],
      connections: [
        { from: "api", to: "frontend", label: "Hydrate Content", description: "Content collections compile directly into static routes." },
        { from: "frontend", to: "deploy-testing", label: "Ship to Edge", description: "Compiled static files deploy to global CDN." },
      ],
    };
  }

  if (hasBaas && !hasCustomBackend) {
    const baasDb = dbItems.length ? dbItems : [{ name: hasSupabase ? "Supabase Postgres" : "Firestore", icon: hasSupabase ? "supabase" : "firebase", role: "Managed cloud database" }];
    if (storageItems.length) baasDb.push(...storageItems);
    return {
      updatedAt: nowIso(),
      source: "auto-detected",
      topology: "baas-serverless",
      summary: "4-node BaaS architecture: client connects directly to managed Auth, API, and cloud Database without maintaining custom backend servers.",
      layers: [
        { id: "frontend", title: "Client UI", subtitle: "Web / Mobile", accent: "#38bdf8", col: 1, row: 1, description: "Interactive client application calling managed cloud SDKs directly.", items: feItems },
        { id: "api", title: "BaaS Auth & API", subtitle: "Managed Gate", accent: "#a855f7", col: 2, row: 1, description: "Handles authentication tokens, row-level access policies, and realtime channels.", items: [...apiItems, ...authItems] },
        { id: "database", title: "Managed DB & Storage", subtitle: "Cloud Persistence", accent: "#10b981", col: 3, row: 1, description: "Stores application tables and user files with row-level security enforcement.", items: baasDb },
        { id: "deploy-testing", title: "Testing & Edge Deploy", subtitle: "CI & Hosting", accent: "#f43f5e", col: 4, row: 1, description: "Automates quality verification and ships the frontend to managed edge hosting.", items: opsItems },
      ],
      connections: [
        { from: "frontend", to: "api", label: "Auth & RPC", description: "Client authenticates and sends queries via BaaS SDK." },
        { from: "api", to: "database", label: "RLS Query", description: "Row-level security rules guard every database operation." },
        { from: "frontend", to: "deploy-testing", label: "Build & Release", description: "Automated tests verify flows before edge deploy." },
      ],
    };
  }

  if (isLaravelOrDjango && !hasSeparateSpa) {
    const monoDb = dbItems.length ? dbItems : [{ name: "PostgreSQL / MySQL", icon: "postgres", role: "Relational database" }];
    const layers = [
      { id: "frontend", title: "Server Views / UI", subtitle: "Templates & CSS", accent: "#38bdf8", col: 1, row: 1, description: "Server-rendered pages and progressive enhancements served directly to browsers.", items: feItems },
      { id: "backend", title: "Monolith App & Auth", subtitle: "Controllers & Security", accent: "#6366f1", col: 2, row: 1, description: "Unified server handling routing, CSRF/session auth, and core business logic.", items: [...beItems, ...authItems] },
      { id: "database", title: "Database", subtitle: "RDBMS Storage", accent: "#10b981", col: 3, row: 1, description: "Relational tables managed through framework ORM migrations.", items: monoDb },
      { id: "deploy-testing", title: "Testing & Deploy", subtitle: "Test & Go Live", accent: "#f43f5e", col: 4, row: 1, description: "Runs integration suites and deploys the monolith safely.", items: opsItems },
    ];
    const connections = [
      { from: "frontend", to: "backend", label: "Form / Request", description: "Server routes handle form posts and page loads." },
      { from: "backend", to: "database", label: "ORM Query", description: "Monolith models read and commit relational rows." },
      { from: "backend", to: "deploy-testing", label: "Test & Deploy", description: "CI tests and ships container/server release." },
    ];
    if (cacheItems.length || storageItems.length) {
      layers.push({ id: "cache", title: "Cache & Storage", subtitle: "Speed & Media", accent: "#ef4444", col: 3, row: 2, description: "Accelerates jobs/sessions and stores uploaded files cleanly.", items: [...cacheItems, ...storageItems] });
      connections.push({ from: "backend", to: "cache", label: "Cache / Files", description: "Queues background jobs and stores uploaded assets." });
    }
    return {
      updatedAt: nowIso(),
      source: "auto-detected",
      topology: "monolith-ssr",
      summary: "Unified server-monolith topology combining routing, session security, and server views for rapid delivery.",
      layers,
      connections,
    };
  }

  // Fullstack Client-Server / Multi-Client Monorepo Topology (default + optional Mobile / Extension / External API / Cache / Storage nodes)
  if (beItems.length === 0 && pkgs.length > 0) addUnique(beItems, { name: "Node.js", icon: "nodejs", role: "Server runtime & app scripts" });
  if (beItems.length === 0) addUnique(beItems, { name: "Backend Service", icon: "nodejs", role: "Application business logic" });
  if (dbItems.length === 0) addUnique(dbItems, { name: erdData?.engine || "PostgreSQL", icon: "postgres", role: "Structured relational database" });

  const splitMobile = hasWebFrontend && mobileItems.length > 0;
  const splitExtension = extItems.length > 0;
  const finalFeItems = [...feItems];
  if (!splitMobile) {
    for (const mi of mobileItems) addUnique(finalFeItems, mi);
  }
  if (finalFeItems.length === 0) addUnique(finalFeItems, { name: "HTML / JavaScript UI", icon: "javascript", role: "Application user interface" });

  const layers = [
    { id: "frontend", title: "Frontend", subtitle: splitMobile ? "Web PWA & Screens" : "User Screens", accent: "#38bdf8", col: 1, row: 1, description: "Renders responsive screens, interactive forms, and client state for end users.", items: finalFeItems },
    { id: "api", title: "API Layer", subtitle: "Data Bridge", accent: "#a855f7", col: 2, row: 1, description: "Connects Frontend and Backend with typed request/response contracts.", items: apiItems },
    { id: "auth", title: "Auth & Security Layer", subtitle: "Security Gate", accent: "#f59e0b", col: 2, row: 2, description: "Verifies user sessions, hashes credentials, and blocks invalid inputs.", items: authItems },
    { id: "backend", title: "Backend", subtitle: "Server Brain", accent: "#6366f1", col: 3, row: 1, description: "Executes core business rules, role authorization, and database transactions.", items: beItems },
    { id: "database", title: "Database", subtitle: "RDBMS Storage", accent: "#10b981", col: 4, row: 1, description: "Stores permanent relational data with strict foreign-key integrity.", items: dbItems },
    { id: "deploy-testing", title: "Testing & Deploy", subtitle: "Test & Go Live", accent: "#f43f5e", col: 4, row: 2, description: "Automates QA suites, build verification, and production server deployment.", items: opsItems },
  ];
  const connections = [
    { from: "frontend", to: "api", label: "Send Request", description: "Frontend requests and sends data through the API contract." },
    { from: "frontend", to: "auth", label: "Carry Session", description: "Sensitive actions pass session and schema checks." },
    { from: "api", to: "backend", label: "Enter Server", description: "API forwards validated requests to server handlers." },
    { from: "auth", to: "backend", label: "Pass Permission", description: "Authorized requests enter backend business logic." },
    { from: "backend", to: "database", label: "Query SQL", description: "Backend reads and writes transactional database records." },
    { from: "backend", to: "deploy-testing", label: "Test & Release", description: "Automated tests verify builds before deployment." },
  ];

  if (splitMobile) {
    layers.push({
      id: "mobile",
      title: "Mobile / Native App",
      subtitle: "Android / iOS",
      accent: "#22d3ee",
      col: 1,
      row: 2,
      description: "Packages the web client into a native mobile shell with device alarms, haptics, geolocation, and file sharing.",
      items: mobileItems,
    });
    connections.push({ from: "mobile", to: "api", label: "Mobile API", description: "Native mobile wrapper fetches live content and caches snapshots locally." });
  }
  if (splitExtension) {
    layers.push({
      id: "extension",
      title: "Browser Extension",
      subtitle: "Chrome & Edge MV3",
      accent: "#14b8a6",
      col: 1,
      row: splitMobile ? 3 : 2,
      description: "Runs a standalone Manifest V3 browser companion with offscreen audio playback and local storage.",
      items: extItems,
    });
    if (externalItems.length > 0) {
      connections.push({ from: "extension", to: "external-api", label: "Direct Sync", description: "Browser extension syncs public schedule updates directly without backend login." });
    } else {
      connections.push({ from: "extension", to: "api", label: "Extension Sync", description: "Browser extension connects to shared read-only endpoints." });
    }
  }
  if (externalItems.length > 0) {
    layers.push({
      id: "external-api",
      title: "External Services",
      subtitle: "3rd-Party APIs",
      accent: "#f97316",
      col: 3,
      row: 2,
      description: "Provides external schedule, payment, map, or AI endpoints with local offline fallbacks when unavailable.",
      items: externalItems,
    });
    connections.push({ from: "api", to: "external-api", label: "External API", description: "Client data layer syncs external public feeds alongside offline fallbacks." });
  }
  if (cacheItems.length) {
    layers.push({ id: "cache", title: "Cache & Queue", subtitle: "In-Memory Speed", accent: "#ef4444", col: 3, row: externalItems.length ? 3 : 2, description: "Accelerates hot reads, rate limits, and asynchronous worker queues.", items: cacheItems });
    connections.push({ from: "backend", to: "cache", label: "Cache / Job", description: "Backend offloads queues and caches frequent queries." });
  }
  if (storageItems.length) {
    layers.push({ id: "storage", title: "Object Storage", subtitle: "Media Buckets", accent: "#ea580c", col: 4, row: 3, description: "Stores uploaded files, documents, and images outside app servers.", items: storageItems });
    connections.push({ from: "backend", to: "storage", label: "Presigned URL", description: "Backend issues signed links for media uploads and downloads." });
  }

  const topology = splitMobile || splitExtension ? "fullstack-monorepo" : "fullstack-server";
  return {
    updatedAt: nowIso(),
    source: "auto-detected",
    topology,
    summary:
      topology === "fullstack-monorepo"
        ? `Multi-client monorepo (${layers.length} nodes) connecting Web, Mobile/Extension clients, External APIs, Backend, Database, and Deploy.`
        : `Client-server ${layers.length}-node architecture mapping how Frontend, API, Auth, Backend, Storage, and Deploy interact.`,
    layers,
    connections,
  };
}

/**
 * Inspects, force-detects, or syncs .studio/techstack.json from manifests, erd.json, and PRD.md.
 */
export function cmdTechStack(paths, flags, helpers = {}) {
  const erdData = readOptionalJson(paths.erdJson, { engine: "", engineReason: "", tables: [], relations: [] });
  const prdPath = resolvePrdPath(paths);
  const prdMarkdown = prdPath ? readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "") : "";

  const forceDetect = Boolean(flags.detect || flags.sync);
  const result = detectTechStack(paths, erdData, prdMarkdown, { forceDetect });

  if (flags.sync) {
    writeFileSync(paths.techstackJson, JSON.stringify(result, null, 2) + "\n", "utf8");
    if (typeof helpers.onChanged === "function") helpers.onChanged();
  }

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const headerTitle = flags.sync ? "TECH STACK SYNCED" : flags.detect ? "TECH STACK DETECTED" : "TECH STACK STATUS";
  const layerSummary = result.layers.map((l) => `${l.title} (${(l.items || []).map((i) => i.name).join(", ")})`);
  printVisualCard(headerTitle, `Topology: ${result.topology || "custom"} (${result.source})`, [
    `Nodes    : ${result.layers.length} layers · ${(result.connections || []).length} connections`,
    ...layerSummary.slice(0, 8),
  ]);
}
