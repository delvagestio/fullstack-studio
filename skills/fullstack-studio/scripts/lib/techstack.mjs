import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { nowIso, readOptionalJson } from "./common.mjs";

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

  const candidates = [root];
  const appsDir = join(root, "apps");
  if (existsSync(appsDir)) {
    for (const d of readdirSync(appsDir, { withFileTypes: true })) {
      if (d.isDirectory()) candidates.push(join(appsDir, d.name));
    }
  }

  for (const dir of candidates) {
    const pkg = readOptionalJson(join(dir, "package.json"), null);
    if (pkg) pkgs.push({ dir, pkg });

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
  return { pkgs, cargos, pyManifests, goMods, pubspecs, javaManifests, composer };
}

export function detectTechStack(paths, erdData, prdMarkdown) {
  const explicit = readOptionalJson(paths.techstackJson, null);
  if (explicit && Array.isArray(explicit.layers) && explicit.layers.length > 0) {
    return explicit;
  }

  const { pkgs, cargos, pyManifests, goMods, pubspecs, javaManifests, composer } = collectManifestFiles(paths.root);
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

  const addUnique = (arr, item) => {
    if (!arr.some((x) => x.name === item.name)) arr.push(item);
  };

  const feItems = [];
  if (allDeps.has("next")) addUnique(feItems, { name: "Next.js", icon: "nextjs", role: "Fullstack React framework" });
  if (allDeps.has("react")) addUnique(feItems, { name: "React 19", icon: "react", role: "Interactive component UI" });
  if (allDeps.has("vue") || allDeps.has("nuxt")) addUnique(feItems, { name: allDeps.has("nuxt") ? "Nuxt / Vue" : "Vue.js", icon: "vite", role: "Reactive frontend UI framework" });
  if (allDeps.has("svelte") || allDeps.has("@sveltejs/kit")) addUnique(feItems, { name: "Svelte", icon: "vite", role: "Compiled reactive UI framework" });
  if (allDeps.has("astro")) addUnique(feItems, { name: "Astro", icon: "vite", role: "Content-focused web framework" });
  if (allDeps.has("vite")) addUnique(feItems, { name: "Vite", icon: "vite", role: "Fast bundler for development & production" });
  if (allDeps.has("tailwindcss") || allDeps.has("@tailwindcss/vite")) addUnique(feItems, { name: "Tailwind CSS", icon: "tailwind", role: "Responsive design & adaptive themes" });
  if (allDeps.has("typescript")) addUnique(feItems, { name: "TypeScript", icon: "typescript", role: "UI type validation" });
  if (pubText.includes("flutter")) addUnique(feItems, { name: "Flutter", icon: "flutter", role: "Cross-platform native mobile & web UI" });
  if (allDeps.has("vite-plugin-pwa") || prdLower.includes("pwa")) addUnique(feItems, { name: "PWA Offline", icon: "pwa", role: "Offline cache & web install" });
  if (allDeps.has("@capacitor/core")) addUnique(feItems, { name: "Capacitor Android", icon: "android", role: "Native Android APK wrapper" });
  if (allDeps.has("@types/chrome") || prdLower.includes("extension")) addUnique(feItems, { name: "Chrome Extension", icon: "chrome", role: "Extension popup & background" });
  if (prdLower.includes("indexeddb")) addUnique(feItems, { name: "IndexedDB", icon: "indexeddb", role: "On-device local storage" });
  if (feItems.length === 0) addUnique(feItems, { name: "HTML / JavaScript UI", icon: "javascript", role: "Application user interface" });

  const apiItems = [];
  if (allDeps.has("@tanstack/react-query")) addUnique(apiItems, { name: "TanStack Query", icon: "query", role: "Client data sync & cache" });
  if (allDeps.has("openapi-typescript") || cargoText.includes("utoipa") || prdLower.includes("openapi")) addUnique(apiItems, { name: "REST OpenAPI", icon: "api", role: "Standardized endpoint contract" });
  if (apiItems.length === 0) addUnique(apiItems, { name: "REST JSON API", icon: "api", role: "Structured data exchange" });

  const authItems = [];
  if (cargoText.includes("argon2") || pyText.includes("argon2") || prdLower.includes("argon2")) addUnique(authItems, { name: "Argon2id Hash", icon: "auth", role: "Secure standard password hashing" });
  if (prdLower.includes("httponly") || prdLower.includes("session") || prdLower.includes("rbac") || prdLower.includes("auth")) {
    addUnique(authItems, { name: "HttpOnly Cookie & RBAC", icon: "auth", role: "Session & access protection" });
  }
  if (allDeps.has("zod") || prdLower.includes("zod")) addUnique(authItems, { name: "Zod Validation", icon: "zod", role: "Invalid input filter" });
  if (pyText.includes("pydantic")) addUnique(authItems, { name: "Pydantic Validation", icon: "python", role: "Typed Python request schema checks" });
  if (prdLower.includes("csrf")) addUnique(authItems, { name: "CSRF Guard", icon: "auth", role: "Cross-site request forgery blocker" });
  if (authItems.length === 0) addUnique(authItems, { name: "Input & Auth Guard", icon: "auth", role: "Data validation and access security" });

  const beItems = [];
  if (cargoText.includes("axum")) addUnique(beItems, { name: "Rust + Axum", icon: "axum", role: "High-performance, safe API server" });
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
  if (allDeps.has("express")) addUnique(beItems, { name: "Node + Express", icon: "express", role: "HTTP middleware & routing" });
  if (allDeps.has("hono")) addUnique(beItems, { name: "Hono Server", icon: "nodejs", role: "Ultra-fast lightweight API" });
  if (compText.includes("laravel")) addUnique(beItems, { name: "Laravel PHP", icon: "laravel", role: "MVC backend & artisan" });
  if (beItems.length === 0 && pkgs.length > 0) addUnique(beItems, { name: "Node.js", icon: "nodejs", role: "Server runtime & app scripts" });
  if (beItems.length === 0) addUnique(beItems, { name: "Local / Serverless", icon: "nodejs", role: "Application logic" });

  const dbItems = [];
  const eng = String(erdData?.engine || "").toLowerCase();
  if (eng.includes("postgres") || cargoText.includes("postgres") || goText.includes("pgx") || pyText.includes("psycopg") || prdLower.includes("postgresql")) {
    addUnique(dbItems, { name: "PostgreSQL", icon: "postgres", role: "Primary high-integrity RDBMS" });
  } else if (eng.includes("mysql") || eng.includes("mariadb") || prdLower.includes("mysql")) {
    addUnique(dbItems, { name: "MySQL / MariaDB", icon: "mysql", role: "Server relational database" });
  } else if (eng.includes("sqlite") || prdLower.includes("sqlite")) {
    addUnique(dbItems, { name: "SQLite", icon: "sqlite", role: "Single-file relational database" });
  }
  if (cargoText.includes("sqlx")) addUnique(dbItems, { name: "SQLx Queries", icon: "sqlx", role: "Compile-time verified SQL queries" });
  if (pyText.includes("sqlalchemy") || pyText.includes("alembic")) addUnique(dbItems, { name: "SQLAlchemy / Alembic", icon: "python", role: "Python ORM & schema migrations" });
  if (goText.includes("gorm.io/gorm") || goText.includes("jackc/pgx")) addUnique(dbItems, { name: goText.includes("gorm.io/gorm") ? "GORM" : "pgx SQL", icon: "go", role: "Go database driver & ORM" });
  if (javaText.includes("hibernate") || javaText.includes("spring-boot-starter-data-jpa")) addUnique(dbItems, { name: "Hibernate / JPA", icon: "java", role: "JVM relational persistence" });
  if (allDeps.has("drizzle-orm")) addUnique(dbItems, { name: "Drizzle ORM", icon: "drizzle", role: "TypeScript schema & queries" });
  if (allDeps.has("prisma") || allDeps.has("@prisma/client")) addUnique(dbItems, { name: "Prisma ORM", icon: "prisma", role: "Migrations & database access" });
  if (dbItems.length === 0) addUnique(dbItems, { name: erdData?.engine || "RDBMS", icon: "postgres", role: "Structured data storage" });

  const opsItems = [];
  if (allDeps.has("vitest")) addUnique(opsItems, { name: "Vitest", icon: "vitest", role: "Automated unit & domain logic tests" });
  if (cargos.length > 0) addUnique(opsItems, { name: "Cargo Test", icon: "rust", role: "Backend integration & security tests" });
  if (pyText.includes("pytest")) addUnique(opsItems, { name: "Pytest", icon: "python", role: "Automated Python test suite" });
  if (goMods.length > 0) addUnique(opsItems, { name: "Go Test", icon: "go", role: "Standard Go unit & race checks" });
  if (pubText.includes("flutter_test") || pubText.includes("flutter")) addUnique(opsItems, { name: "Flutter Test", icon: "flutter", role: "Widget & integration tests" });
  if (prdLower.includes("k6")) addUnique(opsItems, { name: "k6 Load Test", icon: "k6", role: "Server load resilience tests" });
  if (allDeps.has("playwright") || prdLower.includes("agent-browser")) addUnique(opsItems, { name: "Browser QA", icon: "chrome", role: "Real UI tests in the browser" });
  const hasDeployDir = existsSync(join(paths.root, "deploy")) || existsSync(join(paths.root, "Dockerfile")) || existsSync(join(paths.root, "docker-compose.yml"));
  if (hasDeployDir || prdLower.includes("docker")) addUnique(opsItems, { name: "Docker & Proxy", icon: "docker", role: "Containers & HTTPS server" });
  if (existsSync(join(paths.root, ".github", "workflows")) || prdLower.includes("github actions")) addUnique(opsItems, { name: "GitHub Actions", icon: "github", role: "Automated build & CI/CD" });
  if (prdLower.includes("cloudflare")) addUnique(opsItems, { name: "Cloudflare", icon: "cloudflare", role: "Tunnel & TLS protection" });
  if (opsItems.length === 0) addUnique(opsItems, { name: "Automated QA & Build", icon: "vitest", role: "Test verification & release package" });

  return {
    updatedAt: nowIso(),
    summary: "n8n-style node workflow of the Tech Stack architecture, showing how Frontend, API Layer, Auth, Backend, Database, and Deploy work together.",
    layers: [
      { id: "frontend", title: "Frontend", subtitle: "User Screens", accent: "#38bdf8", col: 1, row: 1, description: "Renders pages, buttons, and forms in the browser or on a phone, and keeps an offline cache so the app opens smoothly.", items: feItems },
      { id: "api", title: "API Layer", subtitle: "Data Bridge", accent: "#a855f7", col: 2, row: 1, description: "Acts as the courier between Frontend and Backend through a JSON endpoint contract, keeping data exchange consistent and structured.", items: apiItems },
      { id: "auth", title: "Auth & Security Layer", subtitle: "Security Gate", accent: "#f59e0b", col: 2, row: 2, description: "Checks login sessions, hashes passwords, and filters harmful input before a request reaches the server or database.", items: authItems },
      { id: "backend", title: "Backend", subtitle: "Server Brain", accent: "#6366f1", col: 3, row: 1, description: "Runs all core business rules, admin role authorization, and orchestrates data reads and writes.", items: beItems },
      { id: "database", title: "Database", subtitle: "RDBMS Warehouse", accent: "#10b981", col: 4, row: 1, description: "Stores permanent data in linked tables so transaction history and data integrity stay intact.", items: dbItems },
      { id: "deploy-testing", title: "Testing & Deploy", subtitle: "Test & Go Live", accent: "#f43f5e", col: 4, row: 2, description: "Runs automated feature tests, checks server load resilience, then packages the app for a home server, cloud, or APK.", items: opsItems },
    ],
    connections: [
      { from: "frontend", to: "api", label: "Send Request", description: "Frontend requests and sends JSON data through the API route." },
      { from: "frontend", to: "auth", label: "Carry Session", description: "Every sensitive action passes session checks and input validation." },
      { from: "api", to: "backend", label: "Enter Server", description: "Data requests from the API are forwarded to the Backend logic." },
      { from: "auth", to: "backend", label: "Pass Permission", description: "Only verified requests may run Backend actions." },
      { from: "backend", to: "database", label: "Query SQL", description: "Backend reads and writes persistent data to database tables." },
      { from: "backend", to: "deploy-testing", label: "Test & Release", description: "The whole system is tested automatically and packaged for the live server." },
    ],
  };
}
