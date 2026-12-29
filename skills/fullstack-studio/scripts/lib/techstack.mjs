import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { failExit, formatJsonOutput, nowIso, printVisualCard, readOptionalJson } from "./common.mjs";
import { resolvePrdPath } from "./prd.mjs";
import { cmdScaffold } from "./scaffold.mjs";

export const DB_ENGINES = {
  mariadb: {
    id: "mariadb",
    label: "MariaDB / MySQL",
    icon: "mysql",
    dockerImage: "mariadb:11",
    role: "Relational ACID database (MariaDB 11 / MySQL compatible)",
    tsOrm: "Drizzle ORM (mysql2)",
    rustDriver: "SQLx (MySqlPool)",
  },
  postgresql: {
    id: "postgresql",
    label: "PostgreSQL",
    icon: "postgres",
    dockerImage: "postgres:16",
    role: "Relational ACID database with JSONB and pgvector support",
    tsOrm: "Drizzle ORM (pg)",
    rustDriver: "SQLx (PgPool)",
  },
  sqlite: {
    id: "sqlite",
    label: "SQLite / LibSQL",
    icon: "sqlite",
    dockerImage: "",
    role: "Embedded zero-Docker database for local-first MVPs and edge apps",
    tsOrm: "Drizzle ORM (better-sqlite3 / libsql)",
    rustDriver: "SQLx (SqlitePool)",
  },
  none: {
    id: "none",
    label: "None (Stateless / Client-Only)",
    icon: "database",
    dockerImage: "",
    role: "No persistent server database required",
    tsOrm: "",
    rustDriver: "",
  },
};

export const STACK_TEMPLATES = [
  {
    id: "nextjs-fullstack",
    name: "Starter Next.js Fullstack",
    summary: "Next.js App Router, Tailwind CSS, shadcn/ui, Better Auth, and Drizzle ORM",
    frontend: [
      { name: "Next.js", icon: "nextjs", role: "Fullstack React framework with App Router and SSR" },
      { name: "Tailwind CSS", icon: "tailwind", role: "Utility-first responsive styling" },
      { name: "shadcn/ui", icon: "react", role: "Accessible DESIGN.md-driven UI primitives" },
    ],
    api: [
      { name: "Next.js Route Handlers", icon: "api", role: "Typed REST JSON and Server Action endpoints" },
      { name: "Zod Validation", icon: "zod", role: "Runtime request and response validation" },
    ],
    auth: [
      { name: "Better Auth", icon: "auth", role: "Session cookies, OAuth, and RBAC guard" },
    ],
    backend: [
      { name: "Node.js Runtime", icon: "nodejs", role: "Server-side TypeScript application engine" },
    ],
    ormKind: "ts",
    deploy: [
      { name: "Docker Compose", icon: "docker", role: "Local DB and reproducible container deploy" },
      { name: "Vitest / Playwright", icon: "vitest", role: "Automated unit, integration, and E2E tests" },
    ],
  },
  {
    id: "tanstack-monorepo",
    name: "Starter TanStack Start Monorepo",
    summary: "TanStack Start web app + Express/Hono API monorepo, Tailwind CSS, Better Auth, Drizzle ORM",
    frontend: [
      { name: "TanStack Start", icon: "react", role: "Type-safe fullstack React router and SSR client" },
      { name: "Tailwind CSS", icon: "tailwind", role: "Utility-first responsive styling" },
      { name: "shadcn/ui", icon: "react", role: "Shared UI component system" },
    ],
    api: [
      { name: "TanStack Query", icon: "query", role: "Client caching, retries, and optimistic updates" },
      { name: "REST JSON API", icon: "api", role: "Dedicated versioned API contract" },
      { name: "Zod Validation", icon: "zod", role: "Shared schema validation across web and API" },
    ],
    auth: [
      { name: "Better Auth", icon: "auth", role: "HttpOnly session cookies and role-based access" },
    ],
    backend: [
      { name: "Express / Hono API", icon: "hono", role: "Dedicated Node.js API server in monorepo" },
    ],
    ormKind: "ts",
    deploy: [
      { name: "Docker Compose", icon: "docker", role: "Zero-setup local database and service orchestration" },
      { name: "Vitest", icon: "vitest", role: "Automated API and client verification suite" },
    ],
  },
  {
    id: "mobile-monorepo",
    name: "Starter Mobile Monorepo",
    summary: "React Native Expo (Android & iOS) + Express or Rust API monorepo with shared auth",
    frontend: [
      { name: "React Native / Expo", icon: "react", role: "Cross-platform Android and iOS mobile app" },
      { name: "NativeWind / RN UI", icon: "tailwind", role: "Token-driven mobile styling and primitives" },
    ],
    api: [
      { name: "REST OpenAPI", icon: "api", role: "Versioned JSON contract for mobile clients" },
      { name: "TanStack Query", icon: "query", role: "Offline-resilient mobile data sync and caching" },
    ],
    auth: [
      { name: "Bearer Token + Refresh Rotation", icon: "auth", role: "Secure mobile session auth with RBAC" },
    ],
    backend: [
      { name: "Express / Rust Axum API", icon: "nodejs", role: "Shared backend API serving mobile and admin clients" },
    ],
    ormKind: "ts",
    deploy: [
      { name: "Docker Compose + EAS", icon: "docker", role: "Local API/DB containers and Expo mobile builds" },
      { name: "Unit & API Tests", icon: "vitest", role: "Automated backend and mobile flow checks" },
    ],
  },
  {
    id: "rust-hybrid",
    name: "Starter Rust Fullstack Hybrid (Recommended Rust)",
    summary: "React + Vite + Tailwind + shadcn/ui + OpenAPI client -> Rust Axum + Tokio + SQLx + Argon2id",
    frontend: [
      { name: "React + Vite", icon: "react", role: "Fast SPA client with full Foldline & Canvas compatibility" },
      { name: "Tailwind CSS", icon: "tailwind", role: "DESIGN.md token-driven responsive UI" },
      { name: "shadcn/ui", icon: "react", role: "Accessible enterprise component primitives" },
    ],
    api: [
      { name: "OpenAPI / utoipa", icon: "api", role: "Typed contract exported directly from Rust handlers" },
      { name: "TanStack Query", icon: "query", role: "Typed client caching, polling, and mutations" },
    ],
    auth: [
      { name: "Argon2id + HttpOnly Sessions", icon: "auth", role: "Memory-hard password hashing and server RBAC sessions" },
      { name: "Serde Validation", icon: "rust", role: "Strict compile-time and runtime payload checks" },
    ],
    backend: [
      { name: "Rust + Axum", icon: "axum", role: "Memory-safe high-throughput HTTP API server" },
      { name: "Tokio Async", icon: "tokio", role: "Low-overhead concurrent async runtime" },
    ],
    ormKind: "rust",
    deploy: [
      { name: "Docker Compose", icon: "docker", role: "Multi-stage small Rust image and managed DB container" },
      { name: "cargo test + Playwright", icon: "rust", role: "Rust unit/integration tests and browser E2E checks" },
    ],
  },
  {
    id: "rust-pure",
    name: "Starter Pure Rust Fullstack (100% Rust)",
    summary: "Leptos / Dioxus WASM frontend + Rust Axum + Tokio + SQLx + Argon2id (heavier WASM compile)",
    frontend: [
      { name: "Leptos / Dioxus WASM", icon: "rust", role: "100% Rust reactive WebAssembly UI (note: slower WASM builds)" },
      { name: "Tailwind CSS", icon: "tailwind", role: "Utility styling mapped from DESIGN.md tokens" },
    ],
    api: [
      { name: "Typed Server Functions / REST", icon: "api", role: "Shared Rust structs across client and server" },
    ],
    auth: [
      { name: "Argon2id + HttpOnly Sessions", icon: "auth", role: "Server-side sessions with RBAC middleware" },
      { name: "Serde Validation", icon: "rust", role: "Strict shared DTO validation" },
    ],
    backend: [
      { name: "Rust + Axum", icon: "axum", role: "Unified fullstack Axum server and API runtime" },
      { name: "Tokio Async", icon: "tokio", role: "Concurrent async I/O runtime" },
    ],
    ormKind: "rust",
    deploy: [
      { name: "Docker Compose", icon: "docker", role: "Single container binary + WASM assets and DB" },
      { name: "cargo test", icon: "rust", role: "Shared Rust unit and integration tests" },
    ],
  },
];

export function buildTemplateTechStack(stackId, dbId = "mariadb") {
  const stack = STACK_TEMPLATES.find((s) => s.id === String(stackId || "").trim().toLowerCase());
  if (!stack) {
    failExit(`Unknown stack template '${stackId}'. Run: node studio.mjs techstack templates`);
  }
  const dbKey = String(dbId || "mariadb").trim().toLowerCase();
  const db = DB_ENGINES[dbKey];
  if (!db) {
    failExit(`Unknown database engine '${dbId}'. Use: mariadb, postgresql, sqlite, or none.`);
  }

  const layers = [
    {
      id: "frontend",
      title: "Frontend",
      subtitle: stack.name,
      accent: "#3b82f6",
      col: 1,
      row: 1,
      description: stack.summary,
      items: stack.frontend,
    },
    {
      id: "api",
      title: "API Layer",
      subtitle: "Contract & Client Sync",
      accent: "#06b6d4",
      col: 2,
      row: 1,
      description: "Connects client screens to backend handlers with typed validation.",
      items: stack.api,
    },
    {
      id: "auth",
      title: "Auth & Guard",
      subtitle: "Security Gate",
      accent: "#8b5cf6",
      col: 3,
      row: 1,
      description: "Enforces session integrity, password hashing, and role-based permissions.",
      items: stack.auth,
    },
    {
      id: "backend",
      title: "Backend",
      subtitle: "Server Engine",
      accent: "#f59e0b",
      col: 4,
      row: 1,
      description: "Executes business rules, data orchestration, and server validations.",
      items: stack.backend,
    },
  ];

  const connections = [
    { from: "frontend", to: "api", label: "Typed Request", description: "Client sends validated requests through the API layer." },
    { from: "api", to: "auth", label: "Session Check", description: "Incoming mutations and private reads pass auth verification." },
    { from: "auth", to: "backend", label: "Authorized Call", description: "Authenticated requests enter domain handlers." },
  ];

  if (db.id !== "none") {
    const dbItems = [{ name: db.label, icon: db.icon, role: db.role }];
    const driverName = stack.ormKind === "rust" ? db.rustDriver : db.tsOrm;
    if (driverName) dbItems.push({ name: driverName, icon: stack.ormKind === "rust" ? "rust" : "drizzle", role: "Type-safe database driver and migration layer" });
    if (db.dockerImage) dbItems.push({ name: `Docker ${db.dockerImage}`, icon: "docker", role: "Managed local dev database container" });
    layers.push({
      id: "database",
      title: "Database",
      subtitle: db.label,
      accent: "#10b981",
      col: 5,
      row: 1,
      description: db.role,
      items: dbItems,
    });
    connections.push({ from: "backend", to: "database", label: stack.ormKind === "rust" ? "SQLx Pool" : "ORM Query", description: "Backend reads and commits ACID transactions." });
  }

  layers.push({
    id: "deploy-testing",
    title: "Testing & Deploy",
    subtitle: "Foundation Band",
    band: "foundation",
    accent: "#64748b",
    col: 1,
    row: 2,
    description: "Automated verification, Docker packaging, and reproducible hosting.",
    items: stack.deploy,
  });

  return {
    updatedAt: nowIso(),
    source: `template:${stack.id}+${db.id}`,
    templateId: stack.id,
    databaseEngine: db.id,
    topology: "fullstack-server",
    summary: `${stack.name} paired with ${db.label}.`,
    layers,
    connections,
  };
}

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
  const hasPrd = (re) => re.test(prdLower);
  const isDefaultTemplateErd = String(erdData?.engineReason || "").includes("Chosen as the primary RDBMS because it preserves relational transaction consistency");
  const isExplicitNoDb = !isDefaultTemplateErd && /^(none|no database|no-db|n\/a|stateless|in-memory only)$/i.test(String(erdData?.engine || "").trim());
  const eng = isDefaultTemplateErd || isExplicitNoDb ? "" : String(erdData?.engine || "").toLowerCase();

  // Frontend Web items
  const feItems = [];
  if (allDeps.has("next") || hasPrd(/\bnext\.?js\b/)) addUnique(feItems, { name: "Next.js", icon: "nextjs", role: "Fullstack React framework" });
  if (allDeps.has("react")) {
    const reactMaj = readMajorVersion(pkgs, "react");
    addUnique(feItems, { name: reactMaj ? `React ${reactMaj}` : "React", icon: "react", role: "Interactive component UI" });
  } else if (hasPrd(/\breact\b(?!\s+native)/)) {
    addUnique(feItems, { name: "React", icon: "react", role: "Interactive component UI" });
  }
  if (allDeps.has("nuxt") || hasPrd(/\bnuxt(?:\.?js)?\b/)) addUnique(feItems, { name: "Nuxt", icon: "nuxt", role: "Fullstack Vue framework" });
  else if (allDeps.has("vue") || hasPrd(/\bvue(?:\.?js)?\b/)) addUnique(feItems, { name: "Vue.js", icon: "vue", role: "Reactive frontend UI framework" });
  if (allDeps.has("svelte") || allDeps.has("@sveltejs/kit") || hasPrd(/\bsvelte(?:kit)?\b/)) addUnique(feItems, { name: "SvelteKit", icon: "svelte", role: "Compiled reactive UI framework" });
  if (allDeps.has("astro") || hasPrd(/\bastro\b/)) addUnique(feItems, { name: "Astro", icon: "astro", role: "Content-first web framework" });
  if (allDeps.has("vite") || hasPrd(/\bvite\b/)) {
    const viteMaj = readMajorVersion(pkgs, "vite");
    addUnique(feItems, { name: viteMaj ? `Vite ${viteMaj}` : "Vite", icon: "vite", role: "Fast bundler for dev & production" });
  }
  if (allDeps.has("tailwindcss") || allDeps.has("@tailwindcss/vite") || hasPrd(/\btailwind(?:\s*css)?\b/)) {
    const twMaj = readMajorVersion(pkgs, "tailwindcss") || readMajorVersion(pkgs, "@tailwindcss/vite");
    addUnique(feItems, { name: twMaj ? `Tailwind CSS v${twMaj}` : "Tailwind CSS", icon: "tailwind", role: "Utility-first responsive styling" });
  }
  if (allDeps.has("typescript") || hasPrd(/\btypescript\b/)) addUnique(feItems, { name: "TypeScript", icon: "typescript", role: "Compile-time type safety" });
  if (allDeps.has("vite-plugin-pwa") || hasPrd(/\bpwa\b/)) addUnique(feItems, { name: "PWA Offline", icon: "pwa", role: "Offline cache & web install" });
  if (hasPrd(/\bindexeddb\b/)) addUnique(feItems, { name: "IndexedDB", icon: "indexeddb", role: "On-device local storage" });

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
  if (allDeps.has("react-native") || allDeps.has("expo") || hasPrd(/\breact\s+native\b|\bexpo\b/)) addUnique(mobileItems, { name: "React Native / Expo", icon: "react", role: "Cross-platform iOS & Android app" });
  if (pubText.includes("flutter") || hasPrd(/\bflutter\b/)) addUnique(mobileItems, { name: "Flutter", icon: "flutter", role: "Cross-platform mobile & web UI" });

  // Browser Extension client items
  const extItems = [];
  if (allDeps.has("@types/chrome") || hasExtensionManifest || hasPrd(/\bchrome\s+extension\b|\bmanifest\s+v3\b|\bextension\b/)) {
    addUnique(extItems, { name: "Chrome Extension MV3", icon: "chrome", role: "Manifest V3 Service Worker and popup UI" });
    if (hasExtensionManifest || allDeps.has("@types/chrome")) {
      addUnique(extItems, { name: "Extension Local Storage", icon: "indexeddb", role: "chrome.storage.local & offscreen audio" });
    }
  }

  // External 3rd-party API services
  const externalItems = [];
  if (allDeps.has("stripe") || allDeps.has("@stripe/stripe-js") || hasPrd(/\bstripe\b/)) {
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
  if (allDeps.has("@trpc/server") || allDeps.has("@trpc/client") || hasPrd(/\btrpc\b/)) addUnique(apiItems, { name: "tRPC", icon: "trpc", role: "End-to-end type-safe API" });
  if (allDeps.has("graphql") || allDeps.has("@apollo/server") || hasPrd(/\bgraphql\b/)) addUnique(apiItems, { name: "GraphQL", icon: "graphql", role: "Typed query & mutation schema" });
  if (allDeps.has("@tanstack/react-query") || hasPrd(/\btanstack\s*query\b|\breact-query\b/)) {
    const rqMaj = readMajorVersion(pkgs, "@tanstack/react-query");
    addUnique(apiItems, { name: rqMaj ? `TanStack Query v${rqMaj}` : "TanStack Query", icon: "query", role: "Client data sync & cache" });
  }
  if (allDeps.has("openapi-typescript") || cargoText.includes("utoipa") || hasPrd(/\bopenapi\b|\brest\s+(?:api|json)\b/)) addUnique(apiItems, { name: "REST OpenAPI", icon: "api", role: "Standardized endpoint contract" });
  if (allDeps.has("openapi-typescript")) addUnique(apiItems, { name: "openapi-typescript", icon: "typescript", role: "Generates typed client from OpenAPI spec" });
  if (hasPrd(/\binertia(?:\.?js)?\b/)) addUnique(apiItems, { name: "Inertia Bridge", icon: "laravel", role: "Direct server-to-client props & form sync" });
  if (hasPrd(/\bserver\s+actions\b/)) addUnique(apiItems, { name: "Server Actions", icon: "nextjs", role: "Typed UI-to-server mutations" });
  if (allDeps.has("@supabase/supabase-js") || hasPrd(/\bsupabase\b/)) addUnique(apiItems, { name: "Supabase SDK / PostgREST", icon: "supabase", role: "Managed Auth, API & realtime client" });
  if (allDeps.has("firebase") || allDeps.has("firebase-admin") || hasPrd(/\bfirebase\b/)) addUnique(apiItems, { name: "Firebase SDK", icon: "firebase", role: "Managed client SDK & realtime sync" });
  if (apiItems.length === 0) addUnique(apiItems, { name: "REST JSON API", icon: "api", role: "Structured JSON endpoint contract" });

  // Auth & Security items
  const authItems = [];
  if (allDeps.has("better-auth") || hasPrd(/\bbetter[\s-]auth\b/)) addUnique(authItems, { name: "Better Auth", icon: "auth", role: "Modern TypeScript session & OAuth framework" });
  if (allDeps.has("lucia") || hasPrd(/\blucia(?:\s+auth)?\b/)) addUnique(authItems, { name: "Lucia Auth", icon: "auth", role: "Lightweight server session auth" });
  if (hasPrd(/\bjwt\b/)) addUnique(authItems, { name: "JWT & Refresh Tokens", icon: "auth", role: "Stateless signed API bearer tokens" });
  if (cargoText.includes("argon2") || pyText.includes("argon2") || allDeps.has("argon2") || hasPrd(/\bargon2(?:id)?\b/)) addUnique(authItems, { name: "Argon2id Hash", icon: "auth", role: "Secure password hashing" });
  if (hasPrd(/\bhttponly\b|\bsession\b|\brbac\b|\bauth/) || allDeps.has("better-auth") || allDeps.has("lucia")) {
    addUnique(authItems, { name: "HttpOnly Cookie & RBAC", icon: "auth", role: "Session & role access protection" });
  }
  if (allDeps.has("zod") || hasPrd(/\bzod\b/)) addUnique(authItems, { name: "Zod Validation", icon: "zod", role: "Input schema guard" });
  if (pyText.includes("pydantic") || hasPrd(/\bpydantic\b/)) addUnique(authItems, { name: "Pydantic Validation", icon: "python", role: "Typed Python schema checks" });
  if (cargoText.includes("serde") || hasPrd(/\bserde\b/)) addUnique(authItems, { name: "Serde Validation", icon: "rust", role: "Typed Rust serialization & schema checks" });
  if (hasPrd(/\bcsrf\b/)) addUnique(authItems, { name: "CSRF Guard", icon: "auth", role: "Cross-site request forgery protection" });
  if (authItems.length === 0) addUnique(authItems, { name: "Input & Auth Guard", icon: "auth", role: "Data validation and access security" });

  // Backend items
  const beItems = [];
  if (cargoText.includes("axum") || hasPrd(/\baxum\b/)) {
    const axumVer = readCargoVersion(cargos, "axum");
    addUnique(beItems, { name: axumVer ? `Rust + Axum ${axumVer}` : "Rust + Axum", icon: "axum", role: "High-performance safe API server" });
  }
  else if (cargos.length > 0 || hasPrd(/\brust\b/)) addUnique(beItems, { name: "Rust", icon: "rust", role: "Memory-efficient backend runtime" });
  if (cargoText.includes("tokio") || hasPrd(/\btokio\b/)) addUnique(beItems, { name: "Tokio Async", icon: "tokio", role: "Concurrent connection handling" });
  if (pyText.includes("fastapi") || hasPrd(/\bfastapi\b/)) addUnique(beItems, { name: "Python + FastAPI", icon: "python", role: "Typed async Python REST API" });
  else if (pyText.includes("django") || hasPrd(/\bdjango\b/)) addUnique(beItems, { name: "Python + Django", icon: "python", role: "Batteries-included Python web framework" });
  else if (pyText.includes("flask") || hasPrd(/\bflask\b/)) addUnique(beItems, { name: "Python + Flask", icon: "python", role: "Lightweight Python HTTP server" });
  else if (pyManifests.length > 0) addUnique(beItems, { name: "Python", icon: "python", role: "Python application backend" });
  if (goText.includes("gin-gonic/gin") || hasPrd(/\bgo\s*(?:\+|\/)?\s*gin\b/)) addUnique(beItems, { name: "Go + Gin", icon: "go", role: "Fast Go HTTP router and middleware" });
  else if (goText.includes("gofiber/fiber") || hasPrd(/\bgofiber\b|\bgo\s*(?:\+|\/)?\s*fiber\b/)) addUnique(beItems, { name: "Go + Fiber", icon: "go", role: "High-throughput Go web server" });
  else if (goText.includes("labstack/echo") || hasPrd(/\bgo\s*(?:\+|\/)?\s*echo\b/)) addUnique(beItems, { name: "Go + Echo", icon: "go", role: "Minimalist Go API framework" });
  else if (goText.includes("go-chi/chi") || hasPrd(/\bgo\s*(?:\+|\/)?\s*chi\b/)) addUnique(beItems, { name: "Go + Chi", icon: "go", role: "Composable Go HTTP router" });
  else if (goMods.length > 0 || hasPrd(/\bgolang\b/)) addUnique(beItems, { name: "Go", icon: "go", role: "Compiled concurrent backend runtime" });
  if (javaText.includes("spring-boot") || hasPrd(/\bspring\s+boot\b/)) addUnique(beItems, { name: "Spring Boot", icon: "java", role: "Enterprise Java/Kotlin backend" });
  else if (javaManifests.length > 0) addUnique(beItems, { name: "Java / JVM", icon: "java", role: "JVM backend application" });
  if (allDeps.has("hono") || hasPrd(/\bhono\b/)) addUnique(beItems, { name: "Hono Server", icon: "hono", role: "Ultra-fast edge & Node API" });
  if (allDeps.has("fastify") || hasPrd(/\bfastify\b/)) addUnique(beItems, { name: "Fastify", icon: "fastify", role: "Low-overhead Node web server" });
  if (allDeps.has("@nestjs/core") || hasPrd(/\bnestjs\b/)) addUnique(beItems, { name: "NestJS", icon: "nestjs", role: "Modular enterprise Node architecture" });
  if (allDeps.has("express") || hasPrd(/\bexpress(?:\.?js)?\b/)) addUnique(beItems, { name: "Node + Express", icon: "express", role: "HTTP middleware & routing" });
  if (hasPrd(/\bnext\.?js\s+(?:route\s+handlers|api\s+routes|backend)\b/)) addUnique(beItems, { name: "Next.js Route Handlers", icon: "nextjs", role: "Integrated Next.js server endpoints" });
  if (compText.includes("laravel") || hasPrd(/\blaravel\b/)) addUnique(beItems, { name: "Laravel PHP", icon: "laravel", role: "Fullstack PHP MVC & artisan" });
  if (existsSync(join(paths.root, "bun.lockb")) || existsSync(join(paths.root, "bun.lock")) || hasPrd(/\bbun\b/)) {
    addUnique(beItems, { name: "Bun Runtime", icon: "bun", role: "High-speed JS/TS runtime" });
  }

  // Database items
  const dbItems = [];
  const hasPostgres = !isExplicitNoDb && (eng.includes("postgres") || cargoText.includes("postgres") || goText.includes("pgx") || pyText.includes("psycopg") || allDeps.has("pg") || allDeps.has("postgres") || hasPrd(/\bpostgresql\b|\bpostgres\b/) || allDeps.has("@supabase/supabase-js"));
  const hasMysql = !isExplicitNoDb && (eng.includes("mysql") || eng.includes("mariadb") || allDeps.has("mysql2") || hasPrd(/\bmysql\b|\bmariadb\b/));
  const hasSqlite = !isExplicitNoDb && (eng.includes("sqlite") || allDeps.has("better-sqlite3") || allDeps.has("@libsql/client") || hasPrd(/\bsqlite\b|\blibsql\b/));
  const hasMongo = !isExplicitNoDb && (eng.includes("mongo") || allDeps.has("mongodb") || allDeps.has("mongoose") || hasPrd(/\bmongodb\b/));
  if (hasPostgres) {
    const pgMatch = /postgresql\s*(\d+)/i.exec(String(erdData?.engine || ""));
    addUnique(dbItems, { name: pgMatch ? `PostgreSQL ${pgMatch[1]}` : "PostgreSQL", icon: "postgres", role: "Primary high-integrity RDBMS" });
  }
  else if (hasMysql) addUnique(dbItems, { name: "MySQL / MariaDB", icon: "mysql", role: "Server relational database" });
  else if (hasSqlite) addUnique(dbItems, { name: "SQLite / LibSQL", icon: "sqlite", role: "Embedded relational database" });
  else if (hasMongo) addUnique(dbItems, { name: "MongoDB", icon: "mongodb", role: "Document database store" });
  if (cargoText.includes("sqlx") || hasPrd(/\bsqlx\b/)) {
    const sqlxVer = readCargoVersion(cargos, "sqlx");
    addUnique(dbItems, { name: sqlxVer ? `SQLx ${sqlxVer}` : "SQLx Queries", icon: "sqlx", role: "Compile-time verified SQL" });
  }
  if (pyText.includes("sqlalchemy") || pyText.includes("alembic") || hasPrd(/\bsqlalchemy\b|\balembic\b/)) addUnique(dbItems, { name: "SQLAlchemy / Alembic", icon: "python", role: "Python ORM & migrations" });
  if (goText.includes("gorm.io/gorm") || goText.includes("jackc/pgx") || hasPrd(/\bgorm\b|\bpgx\b/)) addUnique(dbItems, { name: goText.includes("gorm.io/gorm") || hasPrd(/\bgorm\b/) ? "GORM" : "pgx SQL", icon: "go", role: "Go database driver & ORM" });
  if (javaText.includes("hibernate") || javaText.includes("spring-boot-starter-data-jpa") || hasPrd(/\bhibernate\b/)) addUnique(dbItems, { name: "Hibernate / JPA", icon: "java", role: "JVM relational persistence" });
  if (allDeps.has("drizzle-orm") || hasPrd(/\bdrizzle(?:\s+orm)?\b/)) addUnique(dbItems, { name: "Drizzle ORM", icon: "drizzle", role: "TypeScript schema & queries" });
  if (allDeps.has("prisma") || allDeps.has("@prisma/client") || hasPrd(/\bprisma(?:\s+orm)?\b/)) addUnique(dbItems, { name: "Prisma ORM", icon: "prisma", role: "Migrations & database client" });

  // Cache / Queue & Object Storage (optional extra topology nodes!)
  const cacheItems = [];
  if (allDeps.has("redis") || allDeps.has("ioredis") || allDeps.has("bullmq") || cargoText.includes("redis") || hasPrd(/\bredis\b/)) {
    addUnique(cacheItems, { name: "Redis Cache / Queue", icon: "redis", role: "In-memory cache & background jobs" });
  }
  const storageItems = [];
  if (allDeps.has("@aws-sdk/client-s3") || allDeps.has("minio") || hasPrd(/\bcloudflare\s+r2\b|\bs3\s+bucket\b|\bobject\s+storage\b|\bminio\b/)) {
    addUnique(storageItems, { name: "S3 / R2 Object Storage", icon: "s3", role: "Media uploads & binary buckets" });
  }

  // Edge & Ingress items (sits at entry point before API/Backend)
  const ingressItems = [];
  const hasCloudflareTunnel = hasPrd(/\bcloudflare\s+tunnel\b/);
  if (hasCloudflareTunnel) {
    addUnique(ingressItems, { name: "Cloudflare Tunnel", icon: "cloudflare", role: "Zero-trust TLS ingress tunnel" });
  }
  if (hasPrd(/\bnginx\b|\bcaddy\b/)) {
    addUnique(ingressItems, {
      name: hasPrd(/\bcaddy\b/) ? "Caddy Reverse Proxy" : "Nginx Reverse Proxy",
      icon: "docker",
      role: "HTTPS edge reverse proxy & TLS termination",
    });
  }

  // Testing & Deploy items (foundation band, not runtime arrow)
  const opsItems = [];
  if (allDeps.has("vitest") || hasPrd(/\bvitest\b/)) addUnique(opsItems, { name: "Vitest", icon: "vitest", role: "Automated unit & domain tests" });
  if (allDeps.has("@playwright/test") || allDeps.has("playwright") || hasPrd(/\bplaywright\b/)) addUnique(opsItems, { name: "Playwright", icon: "playwright", role: "End-to-end browser tests" });
  if (cargos.length > 0 || hasPrd(/\bcargo\s+test\b/)) addUnique(opsItems, { name: "Cargo Test", icon: "rust", role: "Rust integration & unit tests" });
  if (pyText.includes("pytest") || hasPrd(/\bpytest\b/)) addUnique(opsItems, { name: "Pytest", icon: "python", role: "Automated Python test suite" });
  if (goMods.length > 0 || hasPrd(/\bgo\s+test\b/)) addUnique(opsItems, { name: "Go Test", icon: "go", role: "Standard Go unit & race checks" });
  if (pubText.includes("flutter_test") || pubText.includes("flutter") || hasPrd(/\bflutter\s+test\b/)) addUnique(opsItems, { name: "Flutter Test", icon: "flutter", role: "Widget & integration tests" });
  if (hasPrd(/\bk6\b/)) addUnique(opsItems, { name: "k6 Load Test", icon: "k6", role: "Server load resilience tests" });
  if (hasPrd(/\bagent-browser\b/)) addUnique(opsItems, { name: "Browser QA", icon: "chrome", role: "Interactive browser verification" });
  const hasDeployDir = existsSync(join(paths.root, "deploy")) || existsSync(join(paths.root, "Dockerfile")) || existsSync(join(paths.root, "docker-compose.yml"));
  if (hasDeployDir || hasPrd(/\bdocker\b/)) addUnique(opsItems, { name: "Docker & Proxy", icon: "docker", role: "Containers & HTTPS reverse proxy" });
  if (hasPrd(/\bcoolify\b|\bdokploy\b/)) addUnique(opsItems, { name: "Coolify / Dokploy", icon: "docker", role: "Self-hosted PaaS container deployment" });
  if (hasPrd(/\bhomelab\b|\bproxmox\b|\btailscale\b/)) addUnique(opsItems, { name: "Homelab / Self-Hosted", icon: "docker", role: "Local server hosting with secure tunnel" });
  if (hasPrd(/\bvps\b/)) addUnique(opsItems, { name: "Linux VPS Hosting", icon: "docker", role: "Dedicated virtual server infrastructure" });
  if (existsSync(join(paths.root, "vercel.json")) || hasPrd(/\bvercel\b/)) addUnique(opsItems, { name: "Vercel Deploy", icon: "vercel", role: "Managed edge & serverless hosting" });
  if (existsSync(join(paths.root, ".github", "workflows")) || hasPrd(/\bgithub\s+actions\b/)) addUnique(opsItems, { name: "GitHub Actions", icon: "github", role: "Automated CI/CD checks" });
  if (hasPrd(/\bcloudflare\b/) && !hasCloudflareTunnel) addUnique(opsItems, { name: "Cloudflare", icon: "cloudflare", role: "CDN & DNS protection" });
  if (hasPrd(/\brailway\b/)) addUnique(opsItems, { name: "Railway Deploy", icon: "default", role: "Managed container & Postgres hosting" });
  if (hasPrd(/\bfly\.io\b/)) addUnique(opsItems, { name: "Fly.io Deploy", icon: "default", role: "Global edge micro-VM hosting" });
  if (hasPrd(/\bcpanel\b|\bshared\s+hosting\b/)) addUnique(opsItems, { name: "Shared Hosting / cPanel", icon: "default", role: "Classic PHP & MySQL web hosting" });
  if (opsItems.length === 0) addUnique(opsItems, { name: "Automated QA & Build", icon: "vitest", role: "Test verification & release package" });

  // Determine dynamic topology from detected architecture
  const hasSupabase = allDeps.has("@supabase/supabase-js") || hasPrd(/\bsupabase\b/);
  const hasFirebase = allDeps.has("firebase") || allDeps.has("firebase-admin") || hasPrd(/\bfirebase\b/);
  const hasBaas = hasSupabase || hasFirebase;
  const hasCustomBackend = beItems.length > 0;
  const hasRemoteDb = hasPostgres || hasMysql || hasMongo;
  const hasWebFrontend = feItems.length > 0;
  const hasLocalOnlySignals = allDeps.has("@types/chrome") || hasExtensionManifest || hasPrd(/\bextension\b|\bindexeddb\b/) || hasSqlite;
  const hasSeparateSpa = allDeps.has("react") || allDeps.has("vue") || allDeps.has("nuxt") || allDeps.has("svelte") || allDeps.has("next");
  const isLaravelOrDjango = compText.includes("laravel") || pyText.includes("django") || hasPrd(/\blaravel\b/);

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
      summary: "Local-first architecture without a remote backend server: UI communicates directly with background workers and local storage, backed by a testing and release foundation.",
      layers: [
        { id: "frontend", title: "Extension / Local UI", subtitle: "On-Device Screen", accent: "#38bdf8", col: 1, row: 1, description: "Renders interactive views directly inside the user's browser or local app window.", items: localFe },
        { id: "auth", title: "App & Background Logic", subtitle: "Local Worker", accent: "#f59e0b", col: 2, row: 1, description: "Runs validation, permissions, and offline sync rules without external server latency.", items: authItems },
        { id: "database", title: "Local Storage", subtitle: "On-Device Data", accent: "#10b981", col: 3, row: 1, description: "Persists settings and user records offline in IndexedDB, SQLite, or extension storage.", items: localDb },
        { id: "deploy-testing", title: "Testing & Release", subtitle: "Package & Store", accent: "#f43f5e", band: "foundation", col: 1, row: 1, description: "Verifies behavior with automated tests and packages the build for distribution.", items: opsItems },
      ],
      connections: [
        { from: "frontend", to: "auth", label: "Trigger Worker", description: "UI dispatches validated actions to background scripts." },
        { from: "auth", to: "database", label: "Read / Persist", description: "App logic saves state safely in local storage." },
      ],
    };
  }

  if ((allDeps.has("astro") || hasPrd(/\bastro\b/)) && !hasCustomBackend && !hasBaas && !hasRemoteDb && !hasLocalOnlySignals) {
    return {
      updatedAt: nowIso(),
      source: "auto-detected",
      topology: "static-site",
      summary: "Content & edge-static architecture optimized for instant page loads, backed by an automated build and CDN foundation.",
      layers: [
        { id: "frontend", title: "Static Frontend", subtitle: "Pre-rendered UI", accent: "#38bdf8", col: 1, row: 1, description: "Builds clean, zero-bloat HTML pages at build time for instant load speed.", items: feItems },
        { id: "api", title: "Content & Assets", subtitle: "Markdown / CMS", accent: "#a855f7", col: 2, row: 1, description: "Supplies structured page content, schemas, and media assets during build.", items: apiItems },
        { id: "deploy-testing", title: "CDN & Deploy", subtitle: "Edge Hosting", accent: "#f43f5e", band: "foundation", col: 1, row: 1, description: "Runs build checks and publishes assets globally to edge CDN nodes.", items: opsItems },
      ],
      connections: [
        { from: "api", to: "frontend", label: "Hydrate Content", description: "Content collections compile directly into static routes." },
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
      summary: "BaaS architecture: client connects directly to managed Auth, API, and cloud Database, supported by a CI and edge-hosting foundation.",
      layers: [
        { id: "frontend", title: "Client UI", subtitle: "Web / Mobile", accent: "#38bdf8", col: 1, row: 1, description: "Interactive client application calling managed cloud SDKs directly.", items: feItems },
        { id: "api", title: "BaaS Auth & API", subtitle: "Managed Gate", accent: "#a855f7", col: 2, row: 1, description: "Handles authentication tokens, row-level access policies, and realtime channels.", items: [...apiItems, ...authItems] },
        { id: "database", title: "Managed DB & Storage", subtitle: "Cloud Persistence", accent: "#10b981", col: 3, row: 1, description: "Stores application tables and user files with row-level security enforcement.", items: baasDb },
        { id: "deploy-testing", title: "Testing & Edge Deploy", subtitle: "CI & Hosting", accent: "#f43f5e", band: "foundation", col: 1, row: 1, description: "Automates quality verification and ships the frontend to managed edge hosting.", items: opsItems },
      ],
      connections: [
        { from: "frontend", to: "api", label: "Auth & RPC", description: "Client authenticates and sends queries via BaaS SDK." },
        { from: "api", to: "database", label: "RLS Query", description: "Row-level security rules guard every database operation." },
      ],
    };
  }

  if (isLaravelOrDjango && !hasSeparateSpa) {
    const monoDb = dbItems.length ? dbItems : [{ name: "PostgreSQL / MySQL", icon: "postgres", role: "Relational database" }];
    const layers = [
      { id: "frontend", title: "Server Views / UI", subtitle: "Templates & CSS", accent: "#38bdf8", col: 1, row: 1, description: "Server-rendered pages and progressive enhancements served directly to browsers.", items: feItems },
      { id: "backend", title: "Monolith App & Auth", subtitle: "Controllers & Security", accent: "#6366f1", col: 2, row: 1, description: "Unified server handling routing, CSRF/session auth, and core business logic.", items: [...beItems, ...authItems] },
      { id: "database", title: "Database", subtitle: "RDBMS Storage", accent: "#10b981", col: 3, row: 1, description: "Relational tables managed through framework ORM migrations.", items: monoDb },
      { id: "deploy-testing", title: "Testing & Deploy", subtitle: "CI, Containers & Host", accent: "#f43f5e", band: "foundation", col: 1, row: 1, description: "Runs integration suites and deploys the monolith safely.", items: opsItems },
    ];
    const connections = [
      { from: "frontend", to: "backend", label: "Form / Request", description: "Server routes handle form posts and page loads." },
      { from: "backend", to: "database", label: "ORM Query", description: "Monolith models read and commit relational rows." },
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
  if (dbItems.length === 0) {
    if (isExplicitNoDb) {
      addUnique(dbItems, { name: "No Database (Stateless)", icon: "default", role: "Intentionally runs without a database server" });
    } else {
      addUnique(dbItems, { name: erdData?.engine && !isDefaultTemplateErd ? erdData.engine : "PostgreSQL", icon: "postgres", role: "Structured relational database" });
    }
  }

  const splitMobile = hasWebFrontend && mobileItems.length > 0;
  const splitExtension = extItems.length > 0;
  const finalFeItems = [...feItems];
  if (!splitMobile) {
    for (const mi of mobileItems) addUnique(finalFeItems, mi);
  }
  if (finalFeItems.length === 0) addUnique(finalFeItems, { name: "HTML / JavaScript UI", icon: "javascript", role: "Application user interface" });

  const hasIngress = ingressItems.length > 0;
  const colBase = hasIngress ? 3 : 2;

  const layers = [
    { id: "frontend", title: "Frontend", subtitle: splitMobile ? "Web PWA & Screens" : "User Screens", accent: "#38bdf8", col: 1, row: 1, description: "Renders responsive screens, interactive forms, and client state for end users.", items: finalFeItems },
  ];
  if (hasIngress) {
    layers.push({
      id: "ingress",
      title: "Edge & Ingress",
      subtitle: "Tunnel & TLS",
      accent: "#06b6d4",
      col: 2,
      row: 1,
      description: "Terminates HTTPS traffic and exposes services securely before requests reach the API.",
      items: ingressItems,
    });
  }
  layers.push(
    { id: "api", title: "API Layer", subtitle: "Data Bridge", accent: "#a855f7", col: colBase, row: 1, description: "Connects clients to backend handlers with typed request/response contracts.", items: apiItems },
    { id: "auth", title: "Auth & Security Gate", subtitle: "Session & RBAC", accent: "#f59e0b", col: colBase + 1, row: 1, description: "Verifies user sessions, enforces RBAC permissions, and validates incoming inputs before business logic.", items: authItems },
    { id: "backend", title: "Backend", subtitle: "Server Brain", accent: "#6366f1", col: colBase + 2, row: 1, description: "Executes core business rules, role authorization, and database transactions.", items: beItems },
    { id: "database", title: "Database", subtitle: "RDBMS Storage", accent: "#10b981", col: colBase + 3, row: 1, description: "Stores permanent relational data with strict foreign-key integrity.", items: dbItems },
    { id: "deploy-testing", title: "Testing & Deploy", subtitle: "CI, Containers & Host", accent: "#f43f5e", band: "foundation", col: 1, row: 1, description: "Cross-cutting foundation for automated tests, containers, backups, and production hosting.", items: opsItems },
  );

  const connections = hasIngress
    ? [
        { from: "frontend", to: "ingress", label: "HTTPS Request", description: "Client sends encrypted traffic through the edge tunnel or reverse proxy." },
        { from: "ingress", to: "api", label: "Forward API", description: "Ingress forwards verified traffic to the API contract." },
      ]
    : [
        { from: "frontend", to: "api", label: "HTTP / API", description: "Frontend requests and sends data through the API contract." },
      ];
  connections.push(
    { from: "api", to: "auth", label: "Verify Auth", description: "API passes request context through session, RBAC, and input guards." },
    { from: "auth", to: "backend", label: "Authorized", description: "Validated and authorized requests execute backend business logic." },
    { from: "backend", to: "database", label: "SQL Query", description: "Backend reads and writes transactional database records." },
  );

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
      col: colBase + 2,
      row: 2,
      description: "Provides external schedule, payment, map, or AI endpoints with local offline fallbacks when unavailable.",
      items: externalItems,
    });
    connections.push({ from: "api", to: "external-api", label: "External API", description: "Client data layer syncs external public feeds alongside offline fallbacks." });
  }
  if (cacheItems.length) {
    layers.push({ id: "cache", title: "Cache & Queue", subtitle: "In-Memory Speed", accent: "#ef4444", col: colBase + 3, row: 2, description: "Accelerates hot reads, rate limits, and asynchronous worker queues.", items: cacheItems });
    connections.push({ from: "backend", to: "cache", label: "Cache / Job", description: "Backend offloads queues and caches frequent queries." });
  }
  if (storageItems.length) {
    layers.push({ id: "storage", title: "Object Storage", subtitle: "Media Buckets", accent: "#ea580c", col: colBase + 3, row: cacheItems.length ? 3 : 2, description: "Stores uploaded files, documents, and images outside app servers.", items: storageItems });
    connections.push({ from: "backend", to: "storage", label: "Presigned URL", description: "Backend issues signed links for media uploads and downloads." });
  }

  const topology = splitMobile || splitExtension ? "fullstack-monorepo" : "fullstack-server";
  return {
    updatedAt: nowIso(),
    source: "auto-detected",
    topology,
    summary:
      topology === "fullstack-monorepo"
        ? `Multi-client C4 runtime flow (${layers.length} nodes) separating request pipelines from the CI, container, and hosting foundation band.`
        : `Client-server C4 runtime flow (${layers.length} nodes) with sequential API -> Auth Gate -> Backend pipeline and a dedicated foundation band.`,
    layers,
    connections,
  };
}

/**
 * Inspects, force-detects, or syncs .studio/techstack.json from manifests, erd.json, and PRD.md.
 */
export function cmdTechStack(paths, flags, helpers = {}, positional = []) {
  const subcmd = String(positional[0] || "").trim().toLowerCase();

  if (subcmd === "scaffold") {
    cmdScaffold(paths, flags, helpers);
    return;
  }

  if (subcmd === "templates" || flags.templates) {
    const out = {
      stacks: STACK_TEMPLATES.map(({ id, name, summary, ormKind }) => ({ id, name, summary, ormKind })),
      databases: Object.values(DB_ENGINES).map(({ id, label, dockerImage, role }) => ({ id, label, dockerImage, role })),
    };
    if (flags.json) {
      console.log(formatJsonOutput(out));
      return;
    }
    printVisualCard("MODULAR TECH STACK TEMPLATES", "5 Stacks x 4 Databases (+ unrestricted custom 7-layer mode)", [
      "Stacks:",
      ...out.stacks.map((s) => `  - ${s.id}: ${s.name}`),
      "Databases:",
      ...out.databases.map((d) => `  - ${d.id}: ${d.label}${d.dockerImage ? ` (${d.dockerImage})` : ""}`),
      "Apply: node studio.mjs techstack apply-template --stack <id> --db <id>",
    ]);
    return;
  }

  if (subcmd === "apply-template") {
    const stackId = typeof flags.stack === "string" ? flags.stack : "";
    const dbId = typeof flags.db === "string" ? flags.db : "mariadb";
    if (!stackId) {
      failExit("Usage: node studio.mjs techstack apply-template --stack <nextjs-fullstack|tanstack-monorepo|mobile-monorepo|rust-hybrid|rust-pure> --db <mariadb|postgresql|sqlite|none>");
    }
    const tplResult = buildTemplateTechStack(stackId, dbId);
    writeFileSync(paths.techstackJson, JSON.stringify(tplResult, null, 2) + "\n", "utf8");
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput(tplResult));
      return;
    }
    printVisualCard("TECH STACK TEMPLATE APPLIED", `${tplResult.templateId} + ${tplResult.databaseEngine}`, [
      `Nodes    : ${tplResult.layers.length} layers · ${tplResult.connections.length} connections`,
      `Saved To : ${paths.dirName}/techstack.json`,
      `Next     : Log ADRs (adr add), set ERD engine, and revise PRD Ch. 6`,
    ]);
    return;
  }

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
    console.log(formatJsonOutput(result));
    return;
  }

  const headerTitle = flags.sync ? "TECH STACK SYNCED" : flags.detect ? "TECH STACK DETECTED" : "TECH STACK STATUS";
  const layerSummary = result.layers.map((l) => `${l.title} (${(l.items || []).map((i) => i.name).join(", ")})`);
  printVisualCard(headerTitle, `Topology: ${result.topology || "custom"} (${result.source})`, [
    `Nodes    : ${result.layers.length} layers · ${(result.connections || []).length} connections`,
    ...layerSummary.slice(0, 8),
  ]);
}
