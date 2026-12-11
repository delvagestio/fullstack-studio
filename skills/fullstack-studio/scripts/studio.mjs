#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, watch, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderStudioHtml } from "./render-studio-ui.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const RESOURCES_DIR = join(SCRIPT_DIR, "..", "resources");

const STUDIO_DIR = ".studio";
const LEGACY_KANBAN_DIR = ".kanban";
const PRD_FILE = "PRD.md";
const TASKS_FILE = "tasks.json";
const BOARD_FILE = "BOARD.md";
const ROADMAP_FILE = "ROADMAP.md";
const TECHSTACK_JSON_FILE = "techstack.json";
const ERD_JSON_FILE = "erd.json";
const ERD_MD_FILE = "ERD.md";
const LESSONS_JSON_FILE = "lessons.json";
const LESSONS_MD_FILE = "LESSONS.md";
const BOARD_HTML_FILE = "board.html";
const PENDING_FILE = "pending.json";
const SUMMARIES_FILE = "summaries.json";
const WIKI_DIR = "wiki";

const LAYER_ORDER = ["prototype", "frontend", "backend", "integration", "testing", "deploy", "infra"];
const VALID_STATUSES = new Set(["todo", "doing", "done", "failed"]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".studio", ".kanban",
  ".next", ".nuxt", ".svelte-kit", ".astro", ".turbo", ".vercel",
  "dist", "build", "out", "coverage", "target", "vendor", "__pycache__", ".venv", "venv",
]);

const SKIP_EXTS = new Set([
  ".pem", ".key", ".p12", ".pfx", ".crt", ".der",
  ".sqlite", ".sqlite3", ".db", ".db-shm", ".db-wal", ".dump",
  ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".bmp", ".svg",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".pdf", ".zip", ".tar", ".gz", ".7z", ".rar",
  ".mp3", ".mp4", ".mov", ".avi", ".webm", ".exe", ".dll", ".so", ".dylib", ".lock",
]);

const SKIP_EXACT_NAMES = new Set([
  "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "composer.lock", "Cargo.lock",
]);

function nowIso() {
  return new Date().toISOString();
}

function getPaths(cwd = process.cwd(), preferInit = false) {
  const root = resolve(cwd);
  const studioDir = join(root, STUDIO_DIR);
  const legacyDir = join(root, LEGACY_KANBAN_DIR);
  const activeName = (!preferInit && !existsSync(studioDir) && existsSync(legacyDir)) ? LEGACY_KANBAN_DIR : STUDIO_DIR;
  const dir = join(root, activeName);
  return {
    root,
    dirName: activeName,
    dir,
    prd: join(dir, PRD_FILE),
    docsPrd: join(root, "docs", PRD_FILE),
    tasks: join(dir, TASKS_FILE),
    board: join(dir, BOARD_FILE),
    roadmap: join(dir, ROADMAP_FILE),
    techstackJson: join(dir, TECHSTACK_JSON_FILE),
    erdJson: join(dir, ERD_JSON_FILE),
    erdMd: join(dir, ERD_MD_FILE),
    lessonsJson: join(dir, LESSONS_JSON_FILE),
    lessonsMd: join(dir, LESSONS_MD_FILE),
    boardHtml: join(dir, BOARD_HTML_FILE),
    pending: join(dir, PENDING_FILE),
    summaries: join(dir, SUMMARIES_FILE),
    wiki: join(dir, WIKI_DIR),
    designMdRoot: join(root, "DESIGN.md"),
    designMdStudio: join(dir, "DESIGN.md"),
    stitchMeta: join(root, ".stitch", "metadata.json"),
    stitchDesigns: join(root, ".stitch", "designs"),
  };
}

function failExit(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function readTasks(paths) {
  if (!existsSync(paths.tasks)) {
    failExit(`File ${paths.dirName}/${TASKS_FILE} does not exist yet. Run "init" first.`);
  }
  try {
    const raw = readFileSync(paths.tasks, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(raw);
  } catch (err) {
    failExit(`Failed to parse ${paths.dirName}/${TASKS_FILE}: ${err.message}`);
  }
}

function readOptionalJson(filePath, fallback) {
  if (!existsSync(filePath)) return fallback;
  try {
    const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function findDesignMdPath(paths) {
  const candidates = [paths.designMdRoot, paths.designMdStudio, join(paths.root, "apps", "web", "DESIGN.md")];
  const appsDir = join(paths.root, "apps");
  if (existsSync(appsDir)) {
    for (const d of readdirSync(appsDir, { withFileTypes: true })) {
      if (d.isDirectory()) candidates.push(join(appsDir, d.name, "DESIGN.md"));
    }
  }
  return candidates.find((p) => existsSync(p)) || null;
}

function collectManifestFiles(root) {
  const pkgs = [];
  const cargos = [];
  const candidates = [root];
  const appsDir = join(root, "apps");
  if (existsSync(appsDir)) {
    for (const d of readdirSync(appsDir, { withFileTypes: true })) {
      if (d.isDirectory()) candidates.push(join(appsDir, d.name));
    }
  }
  for (const dir of candidates) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath)) {
      const pkg = readOptionalJson(pkgPath, null);
      if (pkg) pkgs.push({ dir, pkg });
    }
    const cargoPath = join(dir, "Cargo.toml");
    if (existsSync(cargoPath)) {
      try {
        cargos.push({ dir, text: readFileSync(cargoPath, "utf8") });
      } catch {}
    }
  }
  const composer = readOptionalJson(join(root, "composer.json"), null);
  return { pkgs, cargos, composer };
}

function detectTechStack(paths, erdData, prdMarkdown) {
  const explicit = readOptionalJson(paths.techstackJson, null);
  if (explicit && Array.isArray(explicit.layers) && explicit.layers.length > 0) {
    return explicit;
  }

  const { pkgs, cargos, composer } = collectManifestFiles(paths.root);
  const allDeps = new Set();
  for (const { pkg } of pkgs) {
    for (const k of Object.keys(pkg.dependencies ?? {})) allDeps.add(k);
    for (const k of Object.keys(pkg.devDependencies ?? {})) allDeps.add(k);
  }
  const cargoText = cargos.map((c) => c.text.toLowerCase()).join("\n");
  const compText = JSON.stringify(composer || {}).toLowerCase();
  const prdLower = String(prdMarkdown || "").toLowerCase();
  const addUnique = (arr, item) => {
    if (!arr.some((x) => x.name === item.name)) arr.push(item);
  };

  const feItems = [];
  if (allDeps.has("next")) addUnique(feItems, { name: "Next.js", icon: "nextjs", role: "Fullstack React framework" });
  if (allDeps.has("react")) addUnique(feItems, { name: "React 19", icon: "react", role: "Interactive component UI" });
  if (allDeps.has("vite")) addUnique(feItems, { name: "Vite", icon: "vite", role: "Fast bundler for development & production" });
  if (allDeps.has("tailwindcss") || allDeps.has("@tailwindcss/vite")) addUnique(feItems, { name: "Tailwind CSS", icon: "tailwind", role: "Responsive design & adaptive themes" });
  if (allDeps.has("typescript")) addUnique(feItems, { name: "TypeScript", icon: "typescript", role: "UI type validation" });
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
  if (cargoText.includes("argon2") || prdLower.includes("argon2")) addUnique(authItems, { name: "Argon2id Hash", icon: "auth", role: "Secure standard password hashing" });
  if (prdLower.includes("httponly") || prdLower.includes("session") || prdLower.includes("rbac") || prdLower.includes("auth")) {
    addUnique(authItems, { name: "HttpOnly Cookie & RBAC", icon: "auth", role: "Session & access protection" });
  }
  if (allDeps.has("zod") || prdLower.includes("zod")) addUnique(authItems, { name: "Zod Validation", icon: "zod", role: "Invalid input filter" });
  if (prdLower.includes("csrf")) addUnique(authItems, { name: "CSRF Guard", icon: "auth", role: "Cross-site request forgery blocker" });
  if (authItems.length === 0) addUnique(authItems, { name: "Input & Auth Guard", icon: "auth", role: "Data validation and access security" });

  const beItems = [];
  if (cargoText.includes("axum")) addUnique(beItems, { name: "Rust + Axum", icon: "axum", role: "High-performance, safe API server" });
  else if (cargos.length > 0) addUnique(beItems, { name: "Rust", icon: "rust", role: "Memory-efficient backend runtime" });
  if (cargoText.includes("tokio")) addUnique(beItems, { name: "Tokio Async", icon: "tokio", role: "Concurrent connection handling" });
  if (allDeps.has("express")) addUnique(beItems, { name: "Node + Express", icon: "express", role: "HTTP middleware & routing" });
  if (allDeps.has("hono")) addUnique(beItems, { name: "Hono Server", icon: "nodejs", role: "Ultra-fast lightweight API" });
  if (compText.includes("laravel")) addUnique(beItems, { name: "Laravel PHP", icon: "laravel", role: "MVC backend & artisan" });
  if (beItems.length === 0 && pkgs.length > 0) addUnique(beItems, { name: "Node.js", icon: "nodejs", role: "Server runtime & app scripts" });
  if (beItems.length === 0) addUnique(beItems, { name: "Local / Serverless", icon: "nodejs", role: "Application logic" });

  const dbItems = [];
  const eng = String(erdData?.engine || "").toLowerCase();
  if (eng.includes("postgres") || cargoText.includes("postgres") || prdLower.includes("postgresql")) {
    addUnique(dbItems, { name: "PostgreSQL", icon: "postgres", role: "Primary high-integrity RDBMS" });
  } else if (eng.includes("mysql") || eng.includes("mariadb") || prdLower.includes("mysql")) {
    addUnique(dbItems, { name: "MySQL / MariaDB", icon: "mysql", role: "Server relational database" });
  } else if (eng.includes("sqlite") || prdLower.includes("sqlite")) {
    addUnique(dbItems, { name: "SQLite", icon: "sqlite", role: "Single-file relational database" });
  }
  if (cargoText.includes("sqlx")) addUnique(dbItems, { name: "SQLx Queries", icon: "sqlx", role: "Compile-time verified SQL queries" });
  if (allDeps.has("drizzle-orm")) addUnique(dbItems, { name: "Drizzle ORM", icon: "drizzle", role: "TypeScript schema & queries" });
  if (allDeps.has("prisma") || allDeps.has("@prisma/client")) addUnique(dbItems, { name: "Prisma ORM", icon: "prisma", role: "Migrations & database access" });
  if (dbItems.length === 0) addUnique(dbItems, { name: erdData?.engine || "RDBMS", icon: "postgres", role: "Structured data storage" });

  const opsItems = [];
  if (allDeps.has("vitest")) addUnique(opsItems, { name: "Vitest", icon: "vitest", role: "Automated unit & domain logic tests" });
  if (cargos.length > 0) addUnique(opsItems, { name: "Cargo Test", icon: "rust", role: "Backend integration & security tests" });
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

function loadDesignPages(paths) {
  const stitchMeta = readOptionalJson(paths.stitchMeta, null);
  const filesOnDisk = new Map();
  if (existsSync(paths.stitchDesigns)) {
    for (const f of readdirSync(paths.stitchDesigns, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!f.isFile()) continue;
      const ext = extname(f.name).toLowerCase();
      const base = basename(f.name, ext);
      if (!filesOnDisk.has(base)) filesOnDisk.set(base, {});
      const entry = filesOnDisk.get(base);
      const fullPath = join(paths.stitchDesigns, f.name);
      if (ext === ".html" || ext === ".htm") {
        entry.htmlFile = `.stitch/designs/${f.name}`;
        try {
          entry.html = readFileSync(fullPath, "utf8").replace(/^\uFEFF/, "");
        } catch {}
      } else if ([".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
        entry.imagePath = `../.stitch/designs/${f.name}`;
      }
    }
  }

  const pages = [];
  const usedKeys = new Set();
  const projectUrl = stitchMeta?.projectUrl || "";

  for (const s of stitchMeta?.screens ?? []) {
    const id = String(s.id || "");
    const disk = filesOnDisk.get(id) || filesOnDisk.get(basename(id)) || {};
    if (id) usedKeys.add(id);
    pages.push({
      id: id || `screen-${pages.length + 1}`,
      title: s.title || id || "Design Screen",
      deviceType: s.deviceType || "MOBILE",
      width: Number(s.width) || 390,
      height: Number(s.height) || 844,
      htmlFile: disk.htmlFile || "",
      html: disk.html || "",
      imagePath: disk.imagePath || "",
      projectUrl,
    });
  }

  for (const [base, disk] of filesOnDisk.entries()) {
    if (usedKeys.has(base)) continue;
    pages.push({
      id: base,
      title: base.replace(/[-_]+/g, " "),
      deviceType: "DESKTOP",
      width: 1280,
      height: 900,
      htmlFile: disk.htmlFile || "",
      html: disk.html || "",
      imagePath: disk.imagePath || "",
      projectUrl,
    });
  }

  return {
    designMeta: {
      projectId: stitchMeta?.projectId || "",
      projectUrl,
      designSystemName: stitchMeta?.designSystemName || "",
      status: stitchMeta?.status || "",
    },
    designPages: pages,
  };
}

function loadWorkspaceExtras(paths) {
  const prdPath = existsSync(paths.prd) ? paths.prd : (existsSync(paths.docsPrd) ? paths.docsPrd : null);
  const prdMarkdown = prdPath ? readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "") : "";

  const wikiPages = [];
  if (existsSync(paths.wiki)) {
    for (const f of readdirSync(paths.wiki, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (f.isFile() && f.name.toLowerCase().endsWith(".md")) {
        wikiPages.push({
          name: f.name,
          content: readFileSync(join(paths.wiki, f.name), "utf8").replace(/^\uFEFF/, ""),
        });
      }
    }
  }

  const designPath = findDesignMdPath(paths);
  const designMd = designPath ? readFileSync(designPath, "utf8").replace(/^\uFEFF/, "") : "";
  const { designMeta, designPages } = loadDesignPages(paths);

  const erdData = readOptionalJson(paths.erdJson, { engine: "", engineReason: "", tables: [], relations: [] });
  const lessonsData = readOptionalJson(paths.lessonsJson, { version: 1, entries: [] });
  const techStack = detectTechStack(paths, erdData, prdMarkdown);

  return { prdMarkdown, wikiPages, designMd, designMeta, designPages, erdData, lessonsData, techStack };
}

function writeErdMd(paths, erdData) {
  const tables = Array.isArray(erdData?.tables) ? erdData.tables : [];
  const relations = Array.isArray(erdData?.relations) ? erdData.relations : [];
  if (tables.length === 0 && !existsSync(paths.erdJson)) return;
  const lines = [];
  lines.push(`# ERD Design & RDBMS Choice`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${ERD_JSON_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\``);
  lines.push("");
  lines.push(`- **Chosen RDBMS:** ${erdData.engine || "Not chosen yet"}`);
  if (erdData.engineReason) lines.push(`- **Selection Reason:** ${erdData.engineReason}`);
  lines.push("");
  lines.push("```mermaid");
  lines.push("erDiagram");
  const cardSymbol = (c) => {
    if (c === "1:1") return "||--||";
    if (c === "M:N") return "}o--o{";
    return "||--o{";
  };
  for (const r of relations) {
    lines.push(`    ${r.from} ${cardSymbol(r.cardinality)} ${r.to} : "${String(r.label || r.cardinality || "relation").replace(/"/g, "'")}"`);
  }
  for (const t of tables) {
    lines.push(`    ${t.name} {`);
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? "FK" : c.unique ? "UK" : "";
      const cleanType = String(c.type || "text").replace(/\s+/g, "_");
      lines.push(`        ${cleanType} ${c.name}${key ? ` ${key}` : ""}`);
    }
    lines.push("    }");
  }
  lines.push("```");
  lines.push("");
  for (const t of tables) {
    lines.push(`### Table \`${t.name}\`${t.label ? ` — ${t.label}` : ""}`);
    if (t.comment) lines.push(t.comment);
    lines.push("");
    lines.push("| Column | Type | Key | Description |");
    lines.push("| --- | --- | --- | --- |");
    for (const c of t.columns ?? []) {
      const key = c.pk ? "PK" : c.fk ? `FK -> ${c.fk}` : c.unique ? "Unique" : "-";
      lines.push(`| \`${c.name}\` | \`${c.type}\` | ${key} | ${c.comment || "-"} |`);
    }
    lines.push("");
  }
  writeFileSync(paths.erdMd, lines.join("\n"), "utf8");
}

function writeLessonsMd(paths, lessonsData) {
  const entries = Array.isArray(lessonsData?.entries) ? lessonsData.entries : [];
  if (entries.length === 0 && !existsSync(paths.lessonsJson)) return;
  const lines = [];
  lines.push(`# AI Review Notes & Self-Learning`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${LESSONS_JSON_FILE}\` | Total lessons: ${entries.length}`);
  lines.push("");
  if (entries.length === 0) {
    lines.push("No lessons recorded yet. Every user correction or phase review is logged here automatically and synced to Supermemory.");
  } else {
    for (const e of entries) {
      lines.push(`### [Phase ${e.phase || 1}] ${e.summary}`);
      lines.push(`- **Category:** ${e.category || "preference"} | **Scope:** ${e.scope || "project"} | **Supermemory:** ${e.supermemorySynced ? "Synced" : "Local"}`);
      if (e.trigger) lines.push(`- **Trigger:** ${e.trigger}`);
      lines.push(`- **AI Behavior Change:** ${e.action}`);
      lines.push(`- **Recorded:** ${e.createdAt || "-"}`);
      lines.push("");
    }
  }
  writeFileSync(paths.lessonsMd, lines.join("\n"), "utf8");
}

function buildLivePayload(paths, data, extras) {
  return {
    project: data.project || basename(paths.root),
    dirName: paths.dirName,
    updatedAt: data.updatedAt || nowIso(),
    executionMode: data.executionMode || "checkpoint",
    features: Array.isArray(data.features) ? data.features : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    prdMarkdown: extras.prdMarkdown || "",
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    designMd: extras.designMd || "",
    designMeta: extras.designMeta || {},
    designPages: Array.isArray(extras.designPages) ? extras.designPages : [],
    erdData: extras.erdData && Array.isArray(extras.erdData.tables) ? extras.erdData : { engine: "", engineReason: "", tables: [], relations: [] },
    techStack: extras.techStack && Array.isArray(extras.techStack.layers) ? extras.techStack : { summary: "", layers: [], connections: [] },
  };
}

function writeAllOutputs(paths, data) {
  writeBoard(paths, data);
  writeRoadmap(paths, data);
  const extras = loadWorkspaceExtras(paths);
  writeErdMd(paths, extras.erdData);
  writeLessonsMd(paths, extras.lessonsData);
  writeFileSync(paths.boardHtml, renderStudioHtml(paths, data, extras), "utf8");
  return extras;
}

function saveTasks(paths, data) {
  data.updatedAt = nowIso();
  writeFileSync(paths.tasks, JSON.stringify(data, null, 2) + "\n", "utf8");
  writeAllOutputs(paths, data);
}

function layerRank(layer) {
  const idx = LAYER_ORDER.indexOf(layer);
  return idx === -1 ? 99 : idx;
}

function featureRank(data, featureId) {
  const list = Array.isArray(data.features) ? data.features : [];
  const idx = list.findIndex((f) => f.id === featureId);
  return idx === -1 ? 999 : idx;
}

function sortTasks(data, tasks) {
  return [...tasks].sort((a, b) => {
    const phaseDiff = (a.phase ?? 1) - (b.phase ?? 1);
    if (phaseDiff !== 0) return phaseDiff;
    const layerDiff = layerRank(a.layer) - layerRank(b.layer);
    if (layerDiff !== 0) return layerDiff;
    const featDiff = featureRank(data, a.feature) - featureRank(data, b.feature);
    if (featDiff !== 0) return featDiff;
    const posDiff = (a.position ?? 0) - (b.position ?? 0);
    if (posDiff !== 0) return posDiff;
    return String(a.ref).localeCompare(String(b.ref));
  });
}

function validateData(data) {
  const errors = [];
  if (!data || typeof data !== "object") {
    return ["Root JSON must be an object."];
  }
  if (!Array.isArray(data.features)) {
    errors.push("Field 'features' must be an array.");
  }
  if (!Array.isArray(data.tasks)) {
    errors.push("Field 'tasks' must be an array.");
    return errors;
  }

  const featureIds = new Set();
  for (const f of data.features ?? []) {
    if (!f?.id || !f?.name) {
      errors.push(`Feature must have 'id' and 'name': ${JSON.stringify(f)}`);
    } else if (featureIds.has(f.id)) {
      errors.push(`Duplicate feature id: ${f.id}`);
    } else {
      featureIds.add(f.id);
    }
    if (f?.subFeatures !== undefined) {
      if (!Array.isArray(f.subFeatures) || f.subFeatures.some((s) => typeof s !== "string")) {
        errors.push(`Feature '${f?.id || "?"}' has invalid 'subFeatures' (must be an array of strings).`);
      }
    }
  }

  const refs = new Set();
  for (const t of data.tasks) {
    if (!t?.ref || typeof t.ref !== "string") {
      errors.push(`Task must have a string 'ref': ${JSON.stringify(t)}`);
      continue;
    }
    if (refs.has(t.ref)) {
      errors.push(`Duplicate task ref: ${t.ref}`);
    }
    refs.add(t.ref);

    if (!t.title || typeof t.title !== "string") {
      errors.push(`Task ${t.ref} must have a 'title'.`);
    }
    if (!t.feature || (featureIds.size > 0 && !featureIds.has(t.feature))) {
      errors.push(`Task ${t.ref} references feature '${t.feature}' which is not listed in 'features'.`);
    }
    if (typeof t.phase !== "number" || t.phase < 1) {
      errors.push(`Task ${t.ref} must have 'phase' >= 1.`);
    }
    if (!LAYER_ORDER.includes(t.layer)) {
      errors.push(`Task ${t.ref} has invalid layer '${t.layer}' (use: ${LAYER_ORDER.join(", ")}).`);
    }
    if (!VALID_STATUSES.has(t.status)) {
      errors.push(`Task ${t.ref} has invalid status '${t.status}'.`);
    }
  }

  const taskMap = new Map(data.tasks.map((t) => [t.ref, t]));
  for (const t of data.tasks) {
    for (const dep of t.dependsOn ?? []) {
      if (!taskMap.has(dep)) {
        errors.push(`Task ${t.ref} depends on '${dep}' which was not found.`);
      }
      if (dep === t.ref) {
        errors.push(`Task ${t.ref} cannot depend on itself.`);
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  function dfs(ref) {
    if (visiting.has(ref)) {
      errors.push(`Circular dependency detected at task '${ref}'.`);
      return;
    }
    if (visited.has(ref)) return;
    visiting.add(ref);
    const t = taskMap.get(ref);
    for (const dep of t?.dependsOn ?? []) {
      if (taskMap.has(dep)) dfs(dep);
    }
    visiting.delete(ref);
    visited.add(ref);
  }
  for (const t of data.tasks) dfs(t.ref);

  return errors;
}

function unmetDependencies(data, task) {
  const doneRefs = new Set(data.tasks.filter((t) => t.status === "done").map((t) => t.ref));
  return (task.dependsOn ?? []).filter((dep) => !doneRefs.has(dep));
}

function renderProgressBar(done, total, width = 22) {
  if (total === 0) return `[${".".repeat(width)}] 0% (0/0)`;
  const filled = Math.round((done / total) * width);
  const pct = Math.round((done / total) * 100);
  return `[${"#".repeat(filled)}${".".repeat(width - filled)}] ${pct}% (${done}/${total})`;
}

function printVisualCard(badge, title, details = []) {
  const header = `[${badge}] ${title}`;
  const width = Math.min(92, Math.max(52, header.length + 4, ...details.map((d) => d.length + 4)));
  const border = "+-" + "-".repeat(width - 2) + "-+";
  console.log(border);
  console.log(`| ${header.slice(0, width - 2).padEnd(width - 2)} |`);
  for (const line of details) {
    console.log(`| ${line.slice(0, width - 2).padEnd(width - 2)} |`);
  }
  console.log(border);
}

function computeFeatureStatus(ft) {
  if (ft.length === 0) return "CREATED";
  if (ft.some((t) => t.status === "failed")) return "FAILED";
  if (ft.every((t) => t.status === "done")) return "DONE";
  if (ft.some((t) => t.status === "doing" || t.status === "done")) return "IN PROGRESS";
  return "CREATED";
}

function writeBoard(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const doingCount = tasks.filter((t) => t.status === "doing").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;
  const todoCount = tasks.filter((t) => t.status === "todo").length;

  const featureMap = new Map((data.features ?? []).map((f) => [f.id, f.name]));
  const lines = [];
  lines.push(`# Kanban Board — ${data.project || basename(paths.root)}`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${TASKS_FILE}\` | Roadmap: \`${paths.dirName}/${ROADMAP_FILE}\` | Visual UI: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, total)}\``);
  lines.push(`- **Created (To Do):** ${todoCount} | **In Progress:** ${doingCount} | **Done:** ${doneCount} | **Failed:** ${failedCount}`);
  lines.push("");

  if ((data.features ?? []).length > 0) {
    lines.push("## Feature Summary");
    lines.push("");
    lines.push("| Feature | Status | Progress |");
    lines.push("| --- | --- | --- |");
    for (const f of data.features) {
      const ft = tasks.filter((t) => t.feature === f.id);
      const fd = ft.filter((t) => t.status === "done").length;
      lines.push(`| ${f.name} (\`${f.id}\`) | ${computeFeatureStatus(ft)} | ${fd}/${ft.length} |`);
    }
    lines.push("");
  }

  const phases = [...new Set(tasks.map((t) => t.phase ?? 1))].sort((a, b) => a - b);
  for (const phase of phases) {
    const pt = tasks.filter((t) => (t.phase ?? 1) === phase);
    const pd = pt.filter((t) => t.status === "done").length;
    lines.push(`## Phase ${phase} (${pd}/${pt.length})`);
    lines.push("");
    for (const layer of LAYER_ORDER) {
      const lt = pt.filter((t) => t.layer === layer);
      if (lt.length === 0) continue;
      lines.push(`### Layer: ${layer}`);
      lines.push("");
      for (const t of lt) {
        const icon =
          t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        const fname = featureMap.get(t.feature) || t.feature;
        const deps = (t.dependsOn ?? []).length > 0 ? ` *(deps: ${t.dependsOn.join(", ")})*` : "";
        const statusTag =
          t.status === "doing" ? " `[IN PROGRESS]`" : t.status === "failed" ? " `[FAILED]`" : t.status === "done" ? " `[DONE]`" : "";
        lines.push(`- ${icon} \`${t.ref}\` — **${t.title}** (${fname})${deps}${statusTag}`);
      }
      lines.push("");
    }
  }

  writeFileSync(paths.board, lines.join("\n"), "utf8");
}

function writeRoadmap(paths, data) {
  const tasks = sortTasks(data, data.tasks ?? []);
  const project = data.project || basename(paths.root);
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const lines = [];
  lines.push(`# Project Roadmap — ${project}`);
  lines.push("");
  lines.push(`> Auto-synced with \`${paths.dirName}/${TASKS_FILE}\` | Interactive visual: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, tasks.length)}\``);
  lines.push("");
  lines.push("## Roadmap Flow Map");
  lines.push("");
  lines.push("```mermaid");
  lines.push("flowchart LR");
  const safeNode = (id) => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const safeLabel = (txt) => String(txt || "").replace(/"/g, "'");
  lines.push(`    ROOT["${safeLabel(project)}"]`);
  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fId = `F_${safeNode(f.id)}`;
    lines.push(`    ${fId}["${safeLabel(f.name)} (Phase ${f.phase ?? 1} · ${fd}/${ft.length})"]`);
    lines.push(`    ROOT --> ${fId}`);
    for (const t of ft) {
      const tId = `T_${safeNode(t.ref)}`;
      lines.push(`    ${tId}["${safeLabel(t.title)} [${t.status.toUpperCase()}]"]`);
      lines.push(`    ${fId} --> ${tId}`);
    }
  }
  lines.push("```");
  lines.push("");
  lines.push("## Feature Details, Sub-Features, and Tasks");
  lines.push("");

  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fStatus = computeFeatureStatus(ft);
    lines.push(`### ${f.name} — Phase ${f.phase ?? 1} (${fStatus}, ${fd}/${ft.length} tasks)`);
    if (f.description) lines.push(`- **Description:** ${f.description}`);
    if ((f.subFeatures ?? []).length > 0) {
      lines.push("- **Sub-Features:**");
      for (const sf of f.subFeatures) lines.push(`  - ${sf}`);
    }
    lines.push("- **Tasks:**");
    if (ft.length === 0) {
      lines.push("  - *(No tasks yet)*");
    } else {
      for (const t of ft) {
        const icon = t.status === "done" ? "[x]" : t.status === "doing" ? "[~]" : t.status === "failed" ? "[!]" : "[ ]";
        lines.push(`  - ${icon} \`${t.ref}\` — ${t.title} *(${t.layer})*`);
      }
    }
    lines.push("");
  }

  writeFileSync(paths.roadmap, lines.join("\n"), "utf8");
}

function parseFlags(args) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = args[i + 1];
        if (next && !next.startsWith("--")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function cmdInit(paths, flags) {
  const projectName = typeof flags.name === "string" ? flags.name : basename(paths.root);
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  if (!existsSync(paths.wiki)) mkdirSync(paths.wiki, { recursive: true });

  if (!existsSync(paths.prd) || flags.force) {
    const prdTemplate = `# Comprehensive PRD — ${projectName}

## 1. Product Summary & Goals
- **Core Problem:** ...
- **Solution Being Built:** ...
- **Success Indicators:** ...

## 2. Target Users & Roles
- **Primary User:** ...
- **Admin / Owner:** ...

## 3. 7-Layer Tech Stack Decisions
- **Frontend:** ...
- **Backend:** ...
- **Database & ORM:** ...
- **Backend API Layer:** ...
- **Frontend & Backend Integration:** ...
- **Testing:** ...
- **Deploy & Hosting:** ...

## 4. Visual Design & Prototype (DESIGN.md -> Stitch)
- ...

## 5. Feature List & Full Scenarios
### Feature 1: <Feature Name> (\`feature-1\`)
- **Goal:** ...
- **User Flow:** ...
- **Acceptance Criteria:**
  - [ ] ...

## 6. Data Model & Initial Security
- ...

## 7. Non-Goals (Out of Scope for Now)
- ...
`;
    writeFileSync(paths.prd, prdTemplate, "utf8");
  }

  if (!existsSync(paths.techstackJson) || flags.force) {
    const templateTs = readOptionalJson(join(RESOURCES_DIR, "techstack-schema.json"), { updatedAt: nowIso(), layers: [], connections: [] });
    templateTs.updatedAt = nowIso();
    writeFileSync(paths.techstackJson, JSON.stringify(templateTs, null, 2) + "\n", "utf8");
  }

  if (!existsSync(paths.erdJson) || flags.force) {
    const templateErd = readOptionalJson(join(RESOURCES_DIR, "erd-schema.json"), {
      updatedAt: nowIso(),
      engine: "Not chosen yet",
      engineReason: "Discuss the RDBMS choice in Stage 1/3 before creating tables.",
      tables: [],
      relations: [],
    });
    templateErd.updatedAt = nowIso();
    writeFileSync(paths.erdJson, JSON.stringify(templateErd, null, 2) + "\n", "utf8");
  }

  if (!existsSync(paths.lessonsJson) || flags.force) {
    writeFileSync(paths.lessonsJson, JSON.stringify({ version: 1, updatedAt: nowIso(), entries: [] }, null, 2) + "\n", "utf8");
  }

  if (!existsSync(paths.tasks) || flags.force) {
    const initial = {
      version: 2,
      project: projectName,
      executionMode: "checkpoint",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      lastCompleted: null,
      features: [],
      tasks: [],
    };
    saveTasks(paths, initial);
  } else {
    const existing = readTasks(paths);
    writeAllOutputs(paths, existing);
  }

  printVisualCard("INIT", `Fullstack Studio ready in ${paths.dirName}/`, [
    `PRD       : ${paths.dirName}/${PRD_FILE}`,
    `TechStack : ${paths.dirName}/${TECHSTACK_JSON_FILE}`,
    `ERD       : ${paths.dirName}/${ERD_JSON_FILE} & ${ERD_MD_FILE}`,
    `Tasks     : ${paths.dirName}/${TASKS_FILE}`,
    `Roadmap   : ${paths.dirName}/${ROADMAP_FILE}`,
    `Boards    : ${paths.dirName}/${BOARD_FILE} & ${BOARD_HTML_FILE}`,
    `Wiki      : ${paths.dirName}/${WIKI_DIR}/`,
  ]);
}

function shouldSkipFile(relPosix, name) {
  if (SKIP_EXACT_NAMES.has(name)) return true;
  if (name === ".env" || name.startsWith(".env.")) {
    if (name !== ".env.example") return true;
  }
  const ext = extname(name).toLowerCase();
  if (SKIP_EXTS.has(ext)) return true;
  if (relPosix.includes("/.git/") || relPosix.includes("/node_modules/")) return true;
  return false;
}

function collectFiles(rootDir, currentDir = rootDir, out = []) {
  const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      collectFiles(rootDir, join(currentDir, entry.name), out);
      continue;
    }
    if (!entry.isFile()) continue;
    const full = join(currentDir, entry.name);
    const rel = relative(rootDir, full).replace(/\\/g, "/");
    if (shouldSkipFile(rel, entry.name)) continue;
    const st = statSync(full);
    if (st.size > 1024 * 1024) continue;
    const buf = readFileSync(full);
    if (buf.includes(0)) continue;
    const sha256 = createHash("sha256").update(buf).digest("hex");
    const lines = buf.toString("utf8").split(/\r?\n/).length;
    out.push({ path: rel, size: st.size, lines, sha256 });
  }
  return out;
}

function cmdIndex(paths, flags) {
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  const files = collectFiles(paths.root);
  let prevSummaries = {};
  if (existsSync(paths.summaries)) {
    try {
      prevSummaries = JSON.parse(readFileSync(paths.summaries, "utf8").replace(/^\uFEFF/, ""));
    } catch {
      prevSummaries = {};
    }
  }

  const pending = [];
  let unchanged = 0;
  for (const f of files) {
    const prev = prevSummaries[f.path];
    const hasSummary = Boolean(prev && typeof prev.summary === "string" && prev.summary.length >= 10);
    const sameHash = Boolean(hasSummary && prev.sha256 === f.sha256);
    if (flags["if-changed"] && sameHash) {
      unchanged++;
      continue;
    }
    pending.push({
      ...f,
      status: hasSummary ? (sameHash ? "indexed" : "changed") : "new",
    });
  }

  const payload = {
    generatedAt: nowIso(),
    root: paths.root,
    totalScanned: files.length,
    unchangedSkipped: unchanged,
    pendingCount: pending.length,
    files: pending,
  };
  writeFileSync(paths.pending, JSON.stringify(payload, null, 2) + "\n", "utf8");

  if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  printVisualCard("INDEX PASS 1", `Local code scan complete (${files.length} files)`, [
    `Pending written to : ${paths.dirName}/${PENDING_FILE}`,
    `Needs summary     : ${pending.length} (skipped unchanged: ${unchanged})`,
    `Next step          : Write English summaries to ${paths.dirName}/${SUMMARIES_FILE}`,
  ]);
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parsePrdSections(raw) {
  const lines = raw.split(/\r?\n/);
  const sections = [];
  let current = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = /^##\s+(.+)$/.exec(line);
    if (m) {
      if (current) {
        current.endLine = i;
        current.content = lines.slice(current.startLine - 1, current.endLine).join("\n");
        sections.push(current);
      }
      const rawTitle = m[1].trim();
      const numMatch = /^(\d+)\.\s*(.+)$/.exec(rawTitle);
      const title = numMatch ? numMatch[2].trim() : rawTitle;
      current = {
        index: sections.length + 1,
        rawTitle,
        title,
        slug: slugify(title),
        startLine: i + 1,
        endLine: lines.length,
        content: "",
      };
    }
  }
  if (current) {
    current.endLine = lines.length;
    current.content = lines.slice(current.startLine - 1).join("\n");
    sections.push(current);
  }
  return sections;
}

function cmdPrd(paths, flags) {
  const prdPath = existsSync(paths.prd) ? paths.prd : (existsSync(paths.docsPrd) ? paths.docsPrd : null);
  if (!prdPath) {
    failExit(`PRD not found at ${paths.dirName}/${PRD_FILE} or docs/${PRD_FILE}.`);
  }
  const raw = readFileSync(prdPath, "utf8").replace(/^\uFEFF/, "");
  const sections = parsePrdSections(raw);

  if (flags.outline) {
    if (flags.json) {
      console.log(JSON.stringify(sections.map(({ content, ...meta }) => ({ ...meta, chars: content.length })), null, 2));
      return;
    }
    console.log(`PRD Outline (${prdPath}):`);
    for (const s of sections) {
      console.log(`  ${s.index}. ${s.rawTitle} [slug: ${s.slug}] (${s.content.length} chars, L${s.startLine}-${s.endLine})`);
    }
    return;
  }

  if (typeof flags.section === "string") {
    const picks = flags.section.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const matched = sections.filter((s) =>
      picks.some((p) => String(s.index) === p || s.slug === p || s.slug.includes(p)),
    );
    if (matched.length === 0) {
      failExit(`Section '${flags.section}' not found. Check with: prd --outline`);
    }
    for (const m of matched) {
      console.log(m.content);
      console.log("");
    }
    return;
  }

  console.log(raw);
}

function cmdValidate(paths) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) {
    console.error(`✗ Validation of ${paths.dirName}/${TASKS_FILE} failed:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  writeAllOutputs(paths, data);
  const todoCount = data.tasks.filter((t) => t.status === "todo").length;
  const doingCount = data.tasks.filter((t) => t.status === "doing").length;
  const doneCount = data.tasks.filter((t) => t.status === "done").length;
  const failedCount = data.tasks.filter((t) => t.status === "failed").length;
  printVisualCard("TASKS VALIDATED", `${data.features.length} features, ${data.tasks.length} tasks`, [
    `Created: ${todoCount} | In Progress: ${doingCount} | Done: ${doneCount} | Failed: ${failedCount}`,
    `Roadmap  : ${paths.dirName}/${ROADMAP_FILE}`,
    `Kanban   : ${paths.dirName}/${BOARD_FILE}`,
    `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function computeNext(data, flags) {
  const sorted = sortTasks(data, data.tasks ?? []);
  const total = sorted.length;
  const completed = sorted.filter((t) => t.status === "done").length;
  const maxPhase = sorted.reduce((m, t) => Math.max(m, t.phase ?? 1), 1);

  const active = sorted.find((t) => t.status === "doing") || null;
  if (active) {
    return {
      done: false,
      active: true,
      task: active,
      checkpoint: { crossed: false, reason: null },
      progress: {
        feature: active.feature,
        phase: { current: active.phase, total: maxPhase },
        layer: active.layer,
        completed,
        total,
        remainingInLayer: sorted.filter(
          (t) => t.phase === active.phase && t.layer === active.layer && t.status !== "done",
        ).length,
        remainingInPhase: sorted.filter((t) => t.phase === active.phase && t.status !== "done").length,
      },
    };
  }

  const featureFilter = typeof flags.feature === "string" ? flags.feature : null;
  const todoTasks = sorted.filter((t) => t.status === "todo" && (!featureFilter || t.feature === featureFilter));
  const runnable = todoTasks.find((t) => unmetDependencies(data, t).length === 0) || null;

  if (!runnable) {
    const failed = sorted.filter((t) => t.status === "failed");
    const blocked = todoTasks.filter((t) => unmetDependencies(data, t).length > 0);
    return {
      done: failed.length === 0 && blocked.length === 0 && (featureFilter ? todoTasks.length === 0 : completed === total),
      active: false,
      task: null,
      blockedBy: [
        ...failed.map((t) => ({ ref: t.ref, reason: "failed" })),
        ...blocked.map((t) => ({ ref: t.ref, reason: `waiting deps: ${unmetDependencies(data, t).join(", ")}` })),
      ],
      checkpoint: { crossed: false, reason: null },
      progress: { completed, total, phase: { current: maxPhase, total: maxPhase } },
    };
  }

  const prev = data.lastCompleted;
  let crossed = false;
  let reason = null;
  if (prev) {
    if (runnable.phase > prev.phase) {
      crossed = true;
      reason = `Phase ${prev.phase} complete -> entering Phase ${runnable.phase}`;
    } else if (runnable.phase === prev.phase && runnable.layer !== prev.layer) {
      crossed = true;
      reason = `Layer ${prev.layer} (Phase ${prev.phase}) complete -> entering Layer ${runnable.layer}`;
    }
  }

  return {
    done: false,
    active: false,
    task: runnable,
    checkpoint: {
      crossed,
      reason,
      previousPhase: prev?.phase ?? null,
      previousLayer: prev?.layer ?? null,
    },
    progress: {
      feature: runnable.feature,
      phase: { current: runnable.phase, total: maxPhase },
      layer: runnable.layer,
      completed,
      total,
      remainingInLayer: sorted.filter(
        (t) => t.phase === runnable.phase && t.layer === runnable.layer && t.status !== "done",
      ).length,
      remainingInPhase: sorted.filter((t) => t.phase === runnable.phase && t.status !== "done").length,
    },
  };
}

function computeNextParallel(data, flags) {
  const maxWorkers = Math.max(1, Math.min(8, Number(flags.max) || 4));
  const sorted = sortTasks(data, data.tasks ?? []);
  const total = sorted.length;
  const completed = sorted.filter((t) => t.status === "done").length;
  const maxPhase = sorted.reduce((m, t) => Math.max(m, t.phase ?? 1), 1);
  const featureFilter = typeof flags.feature === "string" ? flags.feature : null;

  const activeTasks = sorted.filter((t) => t.status === "doing");
  const todoTasks = sorted.filter((t) => t.status === "todo" && (!featureFilter || t.feature === featureFilter));
  const runnableAll = todoTasks.filter((t) => unmetDependencies(data, t).length === 0);

  if (activeTasks.length === 0 && runnableAll.length === 0) {
    const failed = sorted.filter((t) => t.status === "failed");
    const blocked = todoTasks.filter((t) => unmetDependencies(data, t).length > 0);
    return {
      done: failed.length === 0 && blocked.length === 0 && (featureFilter ? todoTasks.length === 0 : completed === total),
      parallel: true,
      maxWorkers,
      activeTasks: [],
      batch: [],
      remainingSlots: maxWorkers,
      blockedBy: [
        ...failed.map((t) => ({ ref: t.ref, reason: "failed" })),
        ...blocked.map((t) => ({ ref: t.ref, reason: `waiting deps: ${unmetDependencies(data, t).join(", ")}` })),
      ],
      checkpoint: { crossed: false, reason: null },
      progress: { completed, total, phase: { current: maxPhase, total: maxPhase } },
    };
  }

  const targetPhase = activeTasks.length > 0 ? (activeTasks[0].phase ?? 1) : (runnableAll[0].phase ?? 1);
  const targetLayer = activeTasks.length > 0 ? activeTasks[0].layer : runnableAll[0].layer;

  const usedFiles = new Set();
  for (const a of activeTasks) {
    if (Array.isArray(a.files)) {
      for (const f of a.files) usedFiles.add(String(f));
    }
  }

  const remainingSlots = Math.max(0, maxWorkers - activeTasks.length);
  const batch = [];
  for (const t of runnableAll) {
    if (batch.length >= remainingSlots) break;
    if ((t.phase ?? 1) !== targetPhase || t.layer !== targetLayer) continue;
    const tFiles = Array.isArray(t.files) ? t.files.map(String) : [];
    if (tFiles.some((f) => usedFiles.has(f))) continue;
    batch.push(t);
    for (const f of tFiles) usedFiles.add(f);
  }

  const prev = data.lastCompleted;
  let crossed = false;
  let reason = null;
  if (activeTasks.length === 0 && batch.length > 0 && prev) {
    if (targetPhase > prev.phase) {
      crossed = true;
      reason = `Phase ${prev.phase} complete -> entering Phase ${targetPhase}`;
    } else if (targetPhase === prev.phase && targetLayer !== prev.layer) {
      crossed = true;
      reason = `Layer ${prev.layer} (Phase ${prev.phase}) complete -> entering Layer ${targetLayer}`;
    }
  }

  return {
    done: false,
    parallel: true,
    maxWorkers,
    activeTasks,
    batch,
    remainingSlots,
    checkpoint: {
      crossed,
      reason,
      previousPhase: prev?.phase ?? null,
      previousLayer: prev?.layer ?? null,
    },
    progress: {
      phase: { current: targetPhase, total: maxPhase },
      layer: targetLayer,
      completed,
      total,
      remainingInLayer: sorted.filter((t) => (t.phase ?? 1) === targetPhase && t.layer === targetLayer && t.status !== "done").length,
      remainingInPhase: sorted.filter((t) => (t.phase ?? 1) === targetPhase && t.status !== "done").length,
    },
  };
}

function cmdNext(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json is invalid:\n- ${errors.join("\n- ")}`);

  if (flags.parallel) {
    const result = computeNextParallel(data, flags);
    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }
    if (result.done) {
      printVisualCard("ALL DONE", `All tasks complete (${result.progress.completed}/${result.progress.total})`);
      return;
    }
    if (result.activeTasks.length === 0 && result.batch.length === 0) {
      printVisualCard("BLOCKED", "No parallel batch is ready", (result.blockedBy ?? []).map((b) => `${b.ref}: ${b.reason}`));
      return;
    }
    const lines = [
      `Target   : Phase ${result.progress.phase.current} | Layer: ${result.progress.layer} | Max Workers: ${result.maxWorkers}`,
      `Progress : ${renderProgressBar(result.progress.completed, result.progress.total)}`,
      `Active   : ${result.activeTasks.length} running | Dispatchable now: ${result.batch.length}`,
    ];
    if (result.checkpoint.crossed) lines.unshift(`CHECKPOINT: ${result.checkpoint.reason}`);
    printVisualCard("PARALLEL BATCH", `${result.batch.length} ready, ${result.activeTasks.length} active`, lines);
    if (result.activeTasks.length > 0) {
      console.log("Currently Active Workers:");
      for (const a of result.activeTasks) {
        console.log(`  [~] ${a.ref} [${a.assignedTo || "worker"}] — ${a.title}`);
      }
    }
    if (result.batch.length > 0) {
      console.log("Dispatch Commands (independent tasks):");
      result.batch.forEach((t, idx) => {
        const agentSlug = `subagent-${result.activeTasks.length + idx + 1}`;
        console.log(`  - ${t.ref} — ${t.title}`);
        console.log(`    node studio.mjs start "${t.ref}" --parallel --agent "${agentSlug}"`);
      });
    }
    return;
  }

  const result = computeNext(data, flags);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (result.done) {
    printVisualCard("ALL DONE", `All tasks complete (${result.progress.completed}/${result.progress.total})`);
    return;
  }
  if (!result.task) {
    printVisualCard("BLOCKED", "No task is ready to run", (result.blockedBy ?? []).map((b) => `${b.ref}: ${b.reason}`));
    return;
  }
  const t = result.task;
  const lines = [
    `Title   : ${t.title}`,
    `Feature : ${t.feature} | Phase ${t.phase} | Layer: ${t.layer}`,
    `Progress: ${renderProgressBar(result.progress.completed, result.progress.total)}`,
  ];
  if (result.checkpoint.crossed) lines.unshift(`CHECKPOINT: ${result.checkpoint.reason}`);
  printVisualCard(result.active ? "IN PROGRESS" : "NEXT TASK", t.ref, lines);
  if ((t.acceptanceCriteria ?? []).length > 0) {
    console.log("Acceptance Criteria:");
    for (const ac of t.acceptanceCriteria) console.log(`  - ${ac}`);
  }
}

function findTask(paths, data, ref) {
  const task = (data.tasks ?? []).find((t) => t.ref === ref);
  if (!task) failExit(`Task '${ref}' not found in ${paths.dirName}/${TASKS_FILE}.`);
  return task;
}

function appendLog(task, action, note) {
  if (!Array.isArray(task.log)) task.log = [];
  task.log.push({ at: nowIso(), action, note: note || "" });
}

function cmdGet(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs get <ref>");
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  if (flags.json) {
    console.log(JSON.stringify(task, null, 2));
    return;
  }
  printVisualCard(task.status.toUpperCase(), `${task.ref} — ${task.title}`, [
    `Feature : ${task.feature} | Phase ${task.phase} | Layer: ${task.layer}`,
    ...(task.description ? [`Desc    : ${task.description}`] : []),
    ...((task.dependsOn ?? []).length > 0 ? [`Deps    : ${task.dependsOn.join(", ")}`] : []),
  ]);
  if ((task.acceptanceCriteria ?? []).length > 0) {
    console.log("Acceptance Criteria:");
    for (const ac of task.acceptanceCriteria) console.log(`  - ${ac}`);
  }
  if ((task.log ?? []).length > 0) {
    console.log("Log:");
    for (const entry of task.log) console.log(`  [${entry.at}] ${entry.action}: ${entry.note}`);
  }
}

function cmdStart(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs start <ref> [--parallel] [--agent \"<name>\"]");
  const data = readTasks(paths);
  const activeTasks = (data.tasks ?? []).filter((t) => t.status === "doing" && t.ref !== ref);
  if (activeTasks.length > 0 && !flags.force && !flags.parallel) {
    failExit(`Task '${activeTasks[0].ref}' is still 'doing'. Complete it, fail it, or pass --parallel / --force.`);
  }
  const task = findTask(paths, data, ref);
  if (task.status === "done") {
    failExit(`Task '${ref}' is already 'done'. Use 'reset' first to repeat it.`);
  }
  const missingDeps = unmetDependencies(data, task);
  if (missingDeps.length > 0 && !flags.force) {
    failExit(`Task '${ref}' is locked — dependencies not done yet: ${missingDeps.join(", ")}`);
  }
  const agentName = typeof flags.agent === "string" && flags.agent.trim()
    ? flags.agent.trim()
    : (flags.parallel ? `subagent-${activeTasks.length + 1}` : "main-agent");
  task.status = "doing";
  task.assignedTo = agentName;
  task.startedAt = nowIso();
  if (!Array.isArray(task.log)) task.log = [];
  task.log.push({ at: nowIso(), action: "start", note: `Task started by ${agentName}`, agent: agentName });
  saveTasks(paths, data);
  printVisualCard("IN PROGRESS", `${task.ref} — ${task.title}`, [
    `Worker : ${agentName} | Phase ${task.phase} | Layer: ${task.layer}`,
    `Visual : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdComplete(paths, ref, flags) {
  if (!ref) failExit("Usage: studio.mjs complete <ref> [--note \"...\"]");
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  task.status = "done";
  task.completedAt = nowIso();
  const note = typeof flags.note === "string" ? flags.note : "Task completed and verified";
  appendLog(task, "complete", note);
  data.lastCompleted = {
    ref: task.ref,
    phase: task.phase,
    layer: task.layer,
    feature: task.feature,
    at: task.completedAt,
  };
  saveTasks(paths, data);
  const doneCount = data.tasks.filter((t) => t.status === "done").length;
  printVisualCard("TASK DONE", `${task.ref} — ${task.title}`, [
    `Progress: ${renderProgressBar(doneCount, data.tasks.length)}`,
    `Note    : ${note}`,
  ]);
}

function cmdFail(paths, ref, reason) {
  if (!ref || !reason) failExit('Usage: studio.mjs fail <ref> "<reason>"');
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  task.status = "failed";
  appendLog(task, "fail", reason);
  saveTasks(paths, data);
  printVisualCard("TASK FAILED", `${task.ref} — ${task.title}`, [
    `Reason: ${reason}`,
    `Retry : node studio.mjs retry "${task.ref}" --note "Fix applied..."`,
  ]);
}

function cmdRetry(paths, ref, flags) {
  if (!ref) failExit('Usage: studio.mjs retry <ref> [--note "<fix>"] [--parallel] [--agent "<name>"] [--force]');
  const data = readTasks(paths);
  const activeTasks = (data.tasks ?? []).filter((t) => t.status === "doing" && t.ref !== ref);
  if (activeTasks.length > 0 && !flags.force && !flags.parallel) {
    failExit(`Task '${activeTasks[0].ref}' is still 'doing'. Complete or fail it before retrying, or pass --parallel.`);
  }
  const task = findTask(paths, data, ref);
  if (task.status === "done" && !flags.force) {
    failExit(`Task '${ref}' is already 'done'. Use --force if you really want to repeat it.`);
  }
  if (typeof flags.agent === "string" && flags.agent.trim()) {
    task.assignedTo = flags.agent.trim();
  }
  const note = typeof flags.note === "string" ? flags.note : "Retrying task after fixing the blocker";
  task.status = "doing";
  task.startedAt = nowIso();
  if (!Array.isArray(task.log)) task.log = [];
  task.log.push({ at: nowIso(), action: "retry", note, ...(task.assignedTo ? { agent: task.assignedTo } : {}) });
  saveTasks(paths, data);
  printVisualCard("RETRY IN PROGRESS", `${task.ref} — ${task.title}`, [
    `Worker : ${task.assignedTo || "main-agent"}`,
    `Fix    : ${note}`,
    `Visual : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdReset(paths, ref, reason, flags) {
  if (!ref) failExit('Usage: studio.mjs reset <ref> ["<reason>"] [--yes]');
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  if (task.status === "done" && !flags.yes) {
    failExit(`Task '${ref}' is already 'done'. Add --yes after the user confirms the reset.`);
  }
  task.status = "todo";
  delete task.assignedTo;
  delete task.startedAt;
  appendLog(task, "reset", reason || "Returned to todo");
  saveTasks(paths, data);
  printVisualCard("RESET TO CREATED", `${task.ref} — ${task.title}`);
}

function cmdStatus(paths, flags) {
  const data = readTasks(paths);
  const tasks = sortTasks(data, data.tasks ?? []);
  const counts = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === "done").length,
    doing: tasks.filter((t) => t.status === "doing").length,
    todo: tasks.filter((t) => t.status === "todo").length,
    failed: tasks.filter((t) => t.status === "failed").length,
  };
  const next = computeNext(data, {});

  if (flags.json) {
    console.log(JSON.stringify({ project: data.project, counts, next, roadmap: paths.roadmap, boardHtml: paths.boardHtml }, null, 2));
    return;
  }

  const lines = [
    `Progress: ${renderProgressBar(counts.done, counts.total)}`,
    `Created: ${counts.todo} | In Progress: ${counts.doing} | Done: ${counts.done} | Failed: ${counts.failed}`,
  ];
  if (next.done) {
    lines.push("State   : ALL DONE");
  } else if (next.active && next.task) {
    lines.push(`Active  : ${next.task.ref} (${next.task.title})`);
  } else if (next.task) {
    lines.push(`Next Up : ${next.task.ref} [Phase ${next.task.phase}/${next.task.layer}]`);
    if (next.checkpoint.crossed) lines.push(`Pause   : ${next.checkpoint.reason}`);
  } else {
    lines.push("State   : BLOCKED (check failed tasks or dependencies)");
  }
  lines.push(`Roadmap : ${paths.dirName}/${ROADMAP_FILE}`);
  lines.push(`Boards  : ${paths.dirName}/${BOARD_FILE} & ${paths.dirName}/${BOARD_HTML_FILE}`);
  printVisualCard("STUDIO STATUS", data.project || basename(paths.root), lines);
}

function cmdRoadmap(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json is invalid:\n- ${errors.join("\n- ")}`);
  writeAllOutputs(paths, data);

  const tasks = sortTasks(data, data.tasks ?? []);
  const summary = (data.features ?? []).map((f) => {
    const ft = tasks.filter((t) => t.feature === f.id);
    const done = ft.filter((t) => t.status === "done").length;
    return {
      id: f.id,
      name: f.name,
      phase: f.phase ?? 1,
      status: computeFeatureStatus(ft),
      subFeatures: f.subFeatures ?? [],
      tasksDone: done,
      tasksTotal: ft.length,
    };
  });

  if (flags.json) {
    console.log(JSON.stringify({ project: data.project, roadmapMd: paths.roadmap, boardHtml: paths.boardHtml, features: summary }, null, 2));
    return;
  }

  printVisualCard("ROADMAP SYNCED", `${data.project || basename(paths.root)} (${summary.length} features)`, [
    `Markdown : ${paths.dirName}/${ROADMAP_FILE}`,
    `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
  for (const s of summary) {
    console.log(`- [PHASE ${s.phase}] ${s.name} (${s.status}) -> ${s.subFeatures.length} sub-features | ${s.tasksDone}/${s.tasksTotal} tasks`);
  }
}

function cmdBoard(paths) {
  const data = readTasks(paths);
  writeAllOutputs(paths, data);
  printVisualCard("BOARD & ROADMAP UPDATED", `${paths.dirName}/${BOARD_FILE}`, [
    `Roadmap Markdown : ${paths.dirName}/${ROADMAP_FILE}`,
    `ERD Markdown     : ${paths.dirName}/${ERD_MD_FILE}`,
    `Interactive UI   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdLesson(paths, subcmd, flags) {
  if (!existsSync(paths.dir)) mkdirSync(paths.dir, { recursive: true });
  const current = readOptionalJson(paths.lessonsJson, { version: 1, updatedAt: nowIso(), entries: [] });
  if (!Array.isArray(current.entries)) current.entries = [];

  if (subcmd === "add") {
    const summary = typeof flags.summary === "string" ? flags.summary.trim() : "";
    const action = typeof flags.action === "string" ? flags.action.trim() : "";
    if (!summary || !action) {
      failExit('Usage: studio.mjs lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--trigger "..."] [--synced]');
    }
    const phaseNum = flags.phase ? Number(flags.phase) : 1;
    const entry = {
      id: `lesson-${Date.now()}`,
      phase: Number.isFinite(phaseNum) && phaseNum >= 1 ? phaseNum : 1,
      category: typeof flags.category === "string" ? flags.category : "preference",
      scope: flags.scope === "global" ? "global" : "project",
      trigger: typeof flags.trigger === "string" ? flags.trigger : "",
      summary,
      action,
      supermemorySynced: Boolean(flags.synced),
      createdAt: nowIso(),
    };
    current.entries.push(entry);
    current.updatedAt = nowIso();
    writeFileSync(paths.lessonsJson, JSON.stringify(current, null, 2) + "\n", "utf8");
    const taskData = existsSync(paths.tasks) ? readTasks(paths) : { project: basename(paths.root), features: [], tasks: [] };
    writeAllOutputs(paths, taskData);
    printVisualCard("LESSON LOGGED", entry.summary, [
      `Category    : ${entry.category} (${entry.scope})`,
      `AI Action   : ${entry.action}`,
      `Supermemory : ${entry.supermemorySynced ? "Synced" : "Local"}`,
      `Visual      : ${paths.dirName}/${BOARD_HTML_FILE}`,
    ]);
    return;
  }

  if (flags.json) {
    console.log(JSON.stringify(current, null, 2));
    return;
  }
  printVisualCard("LESSONS & AI SELF-IMPROVE", `${current.entries.length} notes saved`, [
    `File JSON : ${paths.dirName}/${LESSONS_JSON_FILE}`,
    `Markdown  : ${paths.dirName}/${LESSONS_MD_FILE}`,
  ]);
  for (const e of current.entries) {
    console.log(`- [Phase ${e.phase} · ${e.category}] ${e.summary} -> ${e.action}`);
  }
}

function mimeTypeForExt(ext) {
  const map = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
  };
  return map[ext] || "application/octet-stream";
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function openInDefaultBrowser(url) {
  if (process.env.FULLSTACK_STUDIO_NO_OPEN === "1") return;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}\/?$/.test(url)) return;
  try {
    if (process.platform === "win32") {
      spawn("cmd.exe", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    } else if (process.platform === "darwin") {
      spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
    }
  } catch {}
}

function cmdWatch(paths, flags) {
  readTasks(paths);
  const host = typeof flags.host === "string" ? flags.host : "127.0.0.1";
  const port = Math.max(1024, Math.min(65535, Number(flags.port) || 4173));
  const watchLockFile = join(paths.dir, ".watch.json");
  const existingWatch = readOptionalJson(watchLockFile, null);
  if (existingWatch && isPidAlive(existingWatch.pid) && existingWatch.url) {
    printVisualCard("LIVE WATCH ALREADY RUNNING", existingWatch.url, [
      `PID      : ${existingWatch.pid}`,
      `Status   : Reusing active watch server (skipped duplicate tab)`,
    ]);
    return;
  }
  const clients = new Set();
  const watchers = [];
  let debounceTimer = null;
  let lastDigest = "";

  const computeStateBundle = (syncOutputs = false) => {
    const data = readTasks(paths);
    const extras = syncOutputs ? writeAllOutputs(paths, data) : loadWorkspaceExtras(paths);
    const payload = buildLivePayload(paths, data, extras);
    const json = JSON.stringify(payload);
    return { data, extras, payload, json };
  };

  const broadcastState = () => {
    try {
      const { json } = computeStateBundle(true);
      const digest = createHash("sha1").update(json).digest("hex");
      if (digest === lastDigest) return;
      lastDigest = digest;
      const frame = `event: state\ndata: ${json}\n\n`;
      for (const res of clients) {
        try {
          res.write(frame);
        } catch {
          clients.delete(res);
        }
      }
    } catch {}
  };

  const WATCH_SOURCES = new Set(["tasks.json", "erd.json", "techstack.json", "lessons.json", "prd.md", "design.md"]);
  const isSourceEvent = (filename) => {
    if (!filename) return true;
    const norm = String(filename).replace(/\\/g, "/").toLowerCase();
    const base = basename(norm);
    if (WATCH_SOURCES.has(base)) return true;
    if (norm.startsWith("wiki/") || norm.includes("/wiki/")) return base.endsWith(".md");
    return false;
  };

  const scheduleBroadcast = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(broadcastState, 140);
  };

  const attachWatch = (dirPath, filterFn) => {
    if (!existsSync(dirPath)) return;
    const handler = (_eventType, filename) => {
      if (!filterFn || filterFn(filename)) scheduleBroadcast();
    };
    try {
      watchers.push(watch(dirPath, { recursive: true }, handler));
    } catch {
      watchers.push(watch(dirPath, handler));
    }
  };

  attachWatch(paths.dir, isSourceEvent);
  attachWatch(paths.stitchDesigns, null);
  attachWatch(join(paths.root, ".stitch"), (f) => !f || basename(String(f)).toLowerCase() === "metadata.json");

  const initial = computeStateBundle(true);
  lastDigest = createHash("sha1").update(initial.json).digest("hex");

  const server = createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath === "/" || reqPath === "/board.html") {
      try {
        const data = readTasks(paths);
        const extras = loadWorkspaceExtras(paths);
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(renderStudioHtml(paths, data, extras));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`Failed to render board: ${err.message}`);
      }
      return;
    }
    if (reqPath === "/api/state") {
      try {
        const { json } = computeStateBundle(false);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(json);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    if (reqPath === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
      });
      res.write(`event: connected\ndata: {"ok":true}\n\n`);
      clients.add(res);
      req.on("close", () => {
        clients.delete(res);
      });
      return;
    }
    if (reqPath.startsWith("/.stitch/designs/")) {
      const relAsset = decodeURIComponent(reqPath.slice("/.stitch/designs/".length));
      const baseDesigns = resolve(paths.stitchDesigns);
      const targetAsset = resolve(baseDesigns, relAsset);
      if (targetAsset.startsWith(baseDesigns) && existsSync(targetAsset) && statSync(targetAsset).isFile()) {
        res.writeHead(200, { "Content-Type": mimeTypeForExt(extname(targetAsset).toLowerCase()), "Cache-Control": "no-store" });
        res.end(readFileSync(targetAsset));
        return;
      }
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  const heartbeat = setInterval(() => {
    for (const c of clients) {
      try {
        c.write(": ping\n\n");
      } catch {
        clients.delete(c);
      }
    }
  }, 25000);

  const shutdown = () => {
    clearInterval(heartbeat);
    if (debounceTimer) clearTimeout(debounceTimer);
    for (const w of watchers) {
      try { w.close(); } catch {}
    }
    for (const c of clients) {
      try { c.end(); } catch {}
    }
    try {
      if (existsSync(watchLockFile)) unlinkSync(watchLockFile);
    } catch {}
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 300);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const explicitPort = flags.port !== undefined;
  const startListening = (attemptPort, attemptsLeft) => {
    const onError = (err) => {
      if (!explicitPort && err && err.code === "EADDRINUSE" && attemptsLeft > 0) {
        startListening(attemptPort + 1, attemptsLeft - 1);
        return;
      }
      failExit(`Watch server failed on ${host}:${attemptPort}: ${err.message}`);
    };
    server.once("error", onError);
    server.listen(attemptPort, host, () => {
      server.removeListener("error", onError);
      const addr = server.address();
      const activePort = typeof addr === "object" && addr ? addr.port : attemptPort;
      const activeUrl = `http://${host}:${activePort}`;
      try {
        writeFileSync(watchLockFile, JSON.stringify({ pid: process.pid, port: activePort, url: activeUrl, startedAt: nowIso() }, null, 2) + "\n", "utf8");
      } catch {}
      printVisualCard("LIVE WATCH SERVER", activeUrl, [
        `Watching : ${paths.dirName}/ + .stitch/designs/`,
        `Updates  : Real-time SSE (/api/events) -> zero manual refresh`,
        `Stop     : Press Ctrl+C`,
      ]);
      if (flags.open) {
        openInDefaultBrowser(activeUrl);
      }
    });
  };
  startListening(port, 20);
}

const ANTI_SLOP_SKILLS = [
  "antislop",
  "antislop-ui",
  "antislop-human",
  "antislop-layoutmobile",
  "antislop-copywriting",
  "antislop-code",
  "antislop-pixel",
];

function readJsonObjectSafe(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function inspectDependencies(options = {}) {
  const home = options.home || homedir();
  const mcpTargets = Array.isArray(options.mcpFiles) && options.mcpFiles.length > 0
    ? options.mcpFiles.map((p, idx) => ({ label: `custom-${idx + 1}`, path: resolve(p) }))
    : [
        { label: "antigravity", path: join(home, ".gemini", "config", "mcp_config.json") },
        { label: "cursor", path: join(home, ".cursor", "mcp.json") },
        { label: "claude", path: join(home, ".claude.json") },
      ];

  const stitchSources = [];
  for (const target of mcpTargets) {
    const data = readJsonObjectSafe(target.path);
    const servers = data && data.mcpServers && typeof data.mcpServers === "object" ? data.mcpServers : null;
    if (!servers) continue;
    for (const [serverName, cfg] of Object.entries(servers)) {
      const lowerName = serverName.toLowerCase();
      const urlText = String(cfg?.serverUrl || cfg?.url || "").toLowerCase();
      const hasStitchArg = Array.isArray(cfg?.args) && cfg.args.some((a) => String(a).toLowerCase().includes("stitch-mcp"));
      if (lowerName.includes("stitch") || urlText.includes("stitch.googleapis.com") || hasStitchArg) {
        if (!stitchSources.includes(target.label)) stitchSources.push(target.label);
      }
    }
  }
  if ((process.env.STITCH_API_KEY || "").trim()) {
    stitchSources.push("env:STITCH_API_KEY");
  }

  const skillRoots = Array.isArray(options.skillRoots) && options.skillRoots.length > 0
    ? options.skillRoots.map((p) => resolve(p))
    : [
        join(home, ".gemini", "config", "skills"),
        join(home, ".agents", "skills"),
        join(home, ".claude", "skills"),
        join(home, ".cursor", "skills"),
      ];

  const installedSet = new Set();
  const detectedRoots = [];
  for (const root of skillRoots) {
    if (!existsSync(root)) continue;
    let foundInRoot = false;
    for (const skillName of ANTI_SLOP_SKILLS) {
      const skillDir = join(root, skillName);
      if (existsSync(join(skillDir, "SKILL.md")) || existsSync(skillDir)) {
        installedSet.add(skillName);
        foundInRoot = true;
      }
    }
    if (foundInRoot && !detectedRoots.includes(root)) detectedRoots.push(root);
  }

  const installedSkills = ANTI_SLOP_SKILLS.filter((s) => installedSet.has(s));
  const missingSkills = ANTI_SLOP_SKILLS.filter((s) => !installedSet.has(s));

  const stitchMcp = {
    id: "stitch-mcp",
    name: "Google Stitch MCP",
    required: true,
    stage: "2A",
    configured: stitchSources.length > 0,
    sources: stitchSources,
    portalUrl: "https://stitch.withgoogle.com",
    endpoint: "https://stitch.googleapis.com/mcp",
    installCommand: "STITCH_API_KEY=your_key node studio.mjs setup --with-stitch",
  };

  const antiSlop = {
    id: "anti-slop",
    name: "anti-slop Companion Skills (miqdadbadjuber/anti-slop)",
    required: false,
    recommended: true,
    stage: "2B+",
    configured: installedSkills.length > 0,
    installedCount: installedSkills.length,
    totalCount: ANTI_SLOP_SKILLS.length,
    installedSkills,
    missingSkills,
    detectedRoots,
    repository: "https://github.com/miqdadbadjuber/anti-slop",
    installCommand: "npx skills add miqdadbadjuber/anti-slop",
    setupCommand: "node studio.mjs setup --with-antislop",
  };

  const recommendations = [];
  if (!stitchMcp.configured) {
    recommendations.push({
      id: "stitch-mcp",
      priority: "required",
      message: "Get an API key at https://stitch.withgoogle.com, set STITCH_API_KEY, and run setup --with-stitch.",
      command: stitchMcp.setupCommand || stitchMcp.installCommand,
    });
  }
  if (missingSkills.length > 0) {
    recommendations.push({
      id: "anti-slop",
      priority: "recommended",
      message: "Install miqdadbadjuber/anti-slop companion skills for anti-slop UI, accessibility, responsive layout, copy, and code checks.",
      command: antiSlop.installCommand,
    });
  }

  return {
    nodeVersion: process.versions.node,
    catalogPath: join(RESOURCES_DIR, "dependencies.json"),
    stitchMcp,
    antiSlop,
    recommendations,
  };
}

function cmdDoctor(flags) {
  const mcpFiles = typeof flags["mcp-file"] === "string" ? [flags["mcp-file"]] : undefined;
  const report = inspectDependencies({ mcpFiles });
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const lines = [
    `Node.js     : v${report.nodeVersion} (OK)`,
    `Stitch MCP  : ${report.stitchMcp.configured ? `Configured (${report.stitchMcp.sources.join(", ")})` : "Missing (Required for Stage 2A)"}`,
    `anti-slop   : ${report.antiSlop.installedCount}/${report.antiSlop.totalCount} skills installed${report.antiSlop.configured ? " (OK)" : " (Recommended for Stage 2B+)"}`,
    `Catalog     : ${report.catalogPath}`,
  ];
  printVisualCard("DEPENDENCY DOCTOR", "Fullstack Studio Environment Check", lines);
  if (report.recommendations.length > 0) {
    console.log("Recommended Setup Actions:");
    for (const rec of report.recommendations) {
      console.log(`  - [${rec.priority.toUpperCase()}] ${rec.id}: ${rec.message}`);
      console.log(`    Run: ${rec.command}`);
    }
  } else {
    console.log("All required and recommended resources are installed.");
  }
}

function installStitchMcpConfig(flags) {
  const targetKind = flags["stitch-target"] === "cursor" ? "cursor" : "antigravity";
  const mcpFile = typeof flags["mcp-file"] === "string"
    ? resolve(flags["mcp-file"])
    : (targetKind === "cursor"
      ? join(homedir(), ".cursor", "mcp.json")
      : join(homedir(), ".gemini", "config", "mcp_config.json"));

  const apiKey = (process.env.STITCH_API_KEY || "").trim();
  if (!apiKey) {
    return {
      status: "missing_api_key",
      target: targetKind,
      mcpFile,
      portalUrl: "https://stitch.withgoogle.com",
      message: "STITCH_API_KEY is not set. Create a key at https://stitch.withgoogle.com, set STITCH_API_KEY, and re-run setup --with-stitch.",
    };
  }

  let rootObj = {};
  if (existsSync(mcpFile)) {
    const raw = readFileSync(mcpFile, "utf8").replace(/^\uFEFF/, "").trim();
    if (raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        failExit(`Invalid JSON in ${mcpFile}: ${err.message}. Aborting without overwriting.`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        failExit(`Expected a JSON object in ${mcpFile}. Aborting without overwriting.`);
      }
      rootObj = parsed;
    }
  }

  if (!rootObj.mcpServers || typeof rootObj.mcpServers !== "object" || Array.isArray(rootObj.mcpServers)) {
    rootObj.mcpServers = {};
  }

  const serverKey = targetKind === "cursor" ? "stitch" : "StitchMCP";
  const existed = Object.prototype.hasOwnProperty.call(rootObj.mcpServers, serverKey);
  rootObj.mcpServers[serverKey] = targetKind === "cursor"
    ? {
        type: "remote",
        url: "https://stitch.googleapis.com/mcp",
        headers: { "X-Goog-Api-Key": apiKey },
      }
    : {
        serverUrl: "https://stitch.googleapis.com/mcp",
        headers: { "X-Goog-Api-Key": apiKey },
      };

  mkdirSync(dirname(mcpFile), { recursive: true });
  writeFileSync(mcpFile, JSON.stringify(rootObj, null, 2) + "\n", "utf8");

  return {
    status: existed ? "updated" : "installed",
    target: targetKind,
    serverKey,
    mcpFile,
    message: "Restart or reload MCP servers in your IDE to activate StitchMCP.",
  };
}

function installAntiSlopCompanion(flags) {
  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
  const npxArgs = ["--yes", "skills", "add", "miqdadbadjuber/anti-slop"];
  const displayCmd = "npx --yes skills add miqdadbadjuber/anti-slop";

  if (process.env.FULLSTACK_STUDIO_DRY_RUN === "1") {
    return {
      status: "dry_run",
      command: displayCmd,
      repository: "https://github.com/miqdadbadjuber/anti-slop",
    };
  }

  const res = spawnSync(npxBin, npxArgs, {
    stdio: flags.json ? "pipe" : "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) {
    failExit(`Failed to install miqdadbadjuber/anti-slop (exit ${res.status ?? "error"}). Run manually: npx skills add miqdadbadjuber/anti-slop`);
  }
  return {
    status: "installed",
    command: displayCmd,
    repository: "https://github.com/miqdadbadjuber/anti-slop",
  };
}

function setupAutoWatchHook(flags) {
  const hookKey = "fullstack-studio-auto-watch";
  const hooksFile = typeof flags["hooks-file"] === "string"
    ? resolve(flags["hooks-file"])
    : join(homedir(), ".gemini", "config", "hooks.json");
  const hookScriptAbs = resolve(SCRIPT_DIR, "auto-watch-hook.mjs");
  const rel = relative(dirname(hooksFile), hookScriptAbs);
  const useRelative = Boolean(rel) && !rel.startsWith("..") && !isAbsolute(rel);
  const command = useRelative
    ? `node ./${rel.replace(/\\/g, "/")}`
    : `node "${hookScriptAbs.replace(/\\/g, "/")}"`;

  let hooksObj = {};
  if (existsSync(hooksFile)) {
    const raw = readFileSync(hooksFile, "utf8").replace(/^\uFEFF/, "").trim();
    if (raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        failExit(`Invalid JSON in ${hooksFile}: ${err.message}. Aborting without overwriting.`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        failExit(`Expected a JSON object in ${hooksFile}. Aborting without overwriting.`);
      }
      hooksObj = parsed;
    }
  }

  if (flags.remove) {
    const hadKey = Object.prototype.hasOwnProperty.call(hooksObj, hookKey);
    let action = "not_found";
    if (hadKey) {
      delete hooksObj[hookKey];
      writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
      action = "removed";
    }
    return { action, hookKey, hooksFile };
  }

  const existed = Object.prototype.hasOwnProperty.call(hooksObj, hookKey);
  hooksObj[hookKey] = {
    SessionStart: [
      {
        type: "command",
        command,
        timeout: 8,
      },
    ],
  };
  mkdirSync(dirname(hooksFile), { recursive: true });
  writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
  return {
    action: existed ? "updated" : "installed",
    hookKey,
    hooksFile,
    command,
  };
}

function cmdSetup(flags) {
  const wantsHook = Boolean(flags.remove || flags["hooks-file"] || flags["with-hook"] || (!flags["with-stitch"] && !flags["with-antislop"]));
  const hookResult = wantsHook ? setupAutoWatchHook(flags) : null;
  const stitchResult = flags["with-stitch"] ? installStitchMcpConfig(flags) : null;
  const antiSlopResult = flags["with-antislop"] ? installAntiSlopCompanion(flags) : null;

  if (flags.remove && !flags["with-stitch"] && !flags["with-antislop"]) {
    if (flags.json) {
      console.log(JSON.stringify(hookResult, null, 2));
      return;
    }
    printVisualCard(
      hookResult.action === "removed" ? "HOOK REMOVED" : "HOOK NOT FOUND",
      hookResult.hooksFile,
      [
        hookResult.action === "removed"
          ? `Removed '${hookResult.hookKey}' while keeping all other hook entries intact.`
          : `No '${hookResult.hookKey}' entry was found in ${hookResult.hooksFile}.`,
      ],
    );
    return;
  }

  const dependencies = inspectDependencies({
    mcpFiles: typeof flags["mcp-file"] === "string" ? [flags["mcp-file"]] : undefined,
  });

  if (flags.json) {
    if (hookResult && !stitchResult && !antiSlopResult) {
      console.log(JSON.stringify({ ...hookResult, dependencies }, null, 2));
    } else {
      console.log(JSON.stringify({ hookResult, stitchResult, antiSlopResult, dependencies }, null, 2));
    }
    return;
  }

  if (hookResult) {
    printVisualCard("AUTO-WATCH HOOK READY", hookResult.hooksFile, [
      `Status  : ${hookResult.action === "updated" ? "Updated existing hook" : "Installed SessionStart hook"}`,
      `Command : ${hookResult.command}`,
      `Note    : All existing entries in hooks.json were preserved.`,
    ]);
  }
  if (stitchResult) {
    printVisualCard("STITCH MCP SETUP", stitchResult.mcpFile, [
      `Status  : ${stitchResult.status}`,
      `Message : ${stitchResult.message}`,
    ]);
  }
  if (antiSlopResult) {
    printVisualCard("ANTI-SLOP COMPANION", antiSlopResult.repository, [
      `Status  : ${antiSlopResult.status}`,
      `Command : ${antiSlopResult.command}`,
    ]);
  }
  if (dependencies.recommendations.length > 0) {
    console.log("Recommended Dependencies:");
    for (const rec of dependencies.recommendations) {
      console.log(`  - [${rec.priority.toUpperCase()}] ${rec.id}: ${rec.command}`);
    }
  }
}

function printHelp() {
  console.log(`Fullstack Studio CLI (100% offline, zero-dependency)

Usage: node studio.mjs <command> [args] [options]

Commands:
  init [--name "App"] [--force]     Create .studio/ (PRD, TechStack, ERD, Tasks, Roadmap, Board, Wiki)
  index [--if-changed] [--json]     Stage 1 local code scan into .studio/pending.json (secret-free)
  prd [--outline | --section <id>]  Read the full PRD or one section to save tokens
  roadmap [--json]                  Sync & show the Roadmap tree (ROADMAP.md + board.html)
  lesson add|list [options]         Log AI Self-Improve lessons to lessons.json + LESSONS.md
  validate                          Validate tasks.json & render all MD + board.html
  status [--json]                   Show visual progress status & the next task
  next [--parallel] [--max 4]       Get the next task or a parallel subagent batch
  get <ref> [--json]                Show full details & log of one task
  start <ref> [--parallel] [--agent] Mark task 'doing' (supports parallel subagents)
  retry <ref> [--note "..."]        Turn a 'failed' task back to 'doing' & log the fix
  complete <ref> [--note "..."]     Mark task 'done' & update Roadmap + Board
  fail <ref> "<reason>"             Mark task 'failed' & update Roadmap + Board
  reset <ref> ["reason"] [--yes]    Return task to 'todo' (--yes required if done)
  board                             Re-render ROADMAP.md, ERD.md, LESSONS.md, BOARD.md, board.html
  watch [--port 4173] [--open]      Start live localhost SSE server (--open launches browser)
  doctor [--json]                   Check Node.js, Google Stitch MCP, and anti-slop skills
  setup [--with-stitch] [--with-antislop] [--remove] [--hooks-file] [--json]
                                    Configure SessionStart hook, Stitch MCP, or anti-slop skills
`);
}

const [, , cmd, ...rest] = process.argv;
const { positional, flags } = parseFlags(rest);
const paths = getPaths(typeof flags.cwd === "string" ? flags.cwd : process.cwd(), cmd === "init");

switch (cmd) {
  case "init":
    cmdInit(paths, flags);
    break;
  case "index":
    cmdIndex(paths, flags);
    break;
  case "prd":
    cmdPrd(paths, flags);
    break;
  case "roadmap":
    cmdRoadmap(paths, flags);
    break;
  case "validate":
    cmdValidate(paths);
    break;
  case "status":
    cmdStatus(paths, flags);
    break;
  case "next":
    cmdNext(paths, flags);
    break;
  case "get":
    cmdGet(paths, positional[0], flags);
    break;
  case "start":
    cmdStart(paths, positional[0], flags);
    break;
  case "complete":
    cmdComplete(paths, positional[0], flags);
    break;
  case "fail":
    cmdFail(paths, positional[0], positional.slice(1).join(" "));
    break;
  case "retry":
    cmdRetry(paths, positional[0], flags);
    break;
  case "reset":
    cmdReset(paths, positional[0], positional.slice(1).join(" "), flags);
    break;
  case "board":
    cmdBoard(paths);
    break;
  case "watch":
    cmdWatch(paths, flags);
    break;
  case "lesson":
    cmdLesson(paths, positional[0] || "list", flags);
    break;
  case "setup":
    cmdSetup(flags);
    break;
  case "doctor":
    cmdDoctor(flags);
    break;
  default:
    printHelp();
    if (cmd && cmd !== "--help" && cmd !== "-h") process.exit(1);
}
