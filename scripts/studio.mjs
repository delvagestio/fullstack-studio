#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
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
    failExit(`File ${paths.dirName}/${TASKS_FILE} belum ada. Jalankan "init" terlebih dahulu.`);
  }
  try {
    const raw = readFileSync(paths.tasks, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(raw);
  } catch (err) {
    failExit(`Gagal parse ${paths.dirName}/${TASKS_FILE}: ${err.message}`);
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
  if (allDeps.has("next")) addUnique(feItems, { name: "Next.js", icon: "nextjs", role: "Framework React fullstack" });
  if (allDeps.has("react")) addUnique(feItems, { name: "React 19", icon: "react", role: "Antarmuka komponen interaktif" });
  if (allDeps.has("vite")) addUnique(feItems, { name: "Vite", icon: "vite", role: "Bundler cepat pengembangan & produksi" });
  if (allDeps.has("tailwindcss") || allDeps.has("@tailwindcss/vite")) addUnique(feItems, { name: "Tailwind CSS", icon: "tailwind", role: "Desain responsif & tema adaptif" });
  if (allDeps.has("typescript")) addUnique(feItems, { name: "TypeScript", icon: "typescript", role: "Validasi tipe data antarmuka" });
  if (allDeps.has("vite-plugin-pwa") || prdLower.includes("pwa")) addUnique(feItems, { name: "PWA Offline", icon: "pwa", role: "Cache offline & instalasi web" });
  if (allDeps.has("@capacitor/core")) addUnique(feItems, { name: "Capacitor Android", icon: "android", role: "Pembungkus APK Android native" });
  if (allDeps.has("@types/chrome") || prdLower.includes("extension")) addUnique(feItems, { name: "Chrome Extension", icon: "chrome", role: "Popup & background ekstensi" });
  if (prdLower.includes("indexeddb")) addUnique(feItems, { name: "IndexedDB", icon: "indexeddb", role: "Penyimpanan lokal perangkat" });
  if (feItems.length === 0) addUnique(feItems, { name: "HTML / JavaScript UI", icon: "javascript", role: "Antarmuka pengguna aplikasi" });

  const apiItems = [];
  if (allDeps.has("@tanstack/react-query")) addUnique(apiItems, { name: "TanStack Query", icon: "query", role: "Sinkronisasi data klien & cache" });
  if (allDeps.has("openapi-typescript") || cargoText.includes("utoipa") || prdLower.includes("openapi")) addUnique(apiItems, { name: "REST OpenAPI", icon: "api", role: "Kontrak endpoint terstandar" });
  if (apiItems.length === 0) addUnique(apiItems, { name: "REST JSON API", icon: "api", role: "Pertukaran data terstruktur" });

  const authItems = [];
  if (cargoText.includes("argon2") || prdLower.includes("argon2")) addUnique(authItems, { name: "Argon2id Hash", icon: "auth", role: "Pengacakan password standar aman" });
  if (prdLower.includes("httponly") || prdLower.includes("session") || prdLower.includes("rbac") || prdLower.includes("auth")) {
    addUnique(authItems, { name: "HttpOnly Cookie & RBAC", icon: "auth", role: "Pelindung sesi & hak akses" });
  }
  if (allDeps.has("zod") || prdLower.includes("zod")) addUnique(authItems, { name: "Zod Validation", icon: "zod", role: "Penyaring input tidak valid" });
  if (prdLower.includes("csrf")) addUnique(authItems, { name: "CSRF Guard", icon: "auth", role: "Penolak permintaan lintas situs palsu" });
  if (authItems.length === 0) addUnique(authItems, { name: "Input & Auth Guard", icon: "auth", role: "Validasi data dan keamanan akses" });

  const beItems = [];
  if (cargoText.includes("axum")) addUnique(beItems, { name: "Rust + Axum", icon: "axum", role: "API server performa tinggi & aman" });
  else if (cargos.length > 0) addUnique(beItems, { name: "Rust", icon: "rust", role: "Runtime backend hemat memori" });
  if (cargoText.includes("tokio")) addUnique(beItems, { name: "Tokio Async", icon: "tokio", role: "Penanganan koneksi paralel" });
  if (allDeps.has("express")) addUnique(beItems, { name: "Node + Express", icon: "express", role: "Middleware & routing HTTP" });
  if (allDeps.has("hono")) addUnique(beItems, { name: "Hono Server", icon: "nodejs", role: "API ringan ultra cepat" });
  if (compText.includes("laravel")) addUnique(beItems, { name: "Laravel PHP", icon: "laravel", role: "Backend MVC & artisan" });
  if (beItems.length === 0 && pkgs.length > 0) addUnique(beItems, { name: "Node.js", icon: "nodejs", role: "Runtime server & skrip aplikasi" });
  if (beItems.length === 0) addUnique(beItems, { name: "Local / Serverless", icon: "nodejs", role: "Logika aplikasi" });

  const dbItems = [];
  const eng = String(erdData?.engine || "").toLowerCase();
  if (eng.includes("postgres") || cargoText.includes("postgres") || prdLower.includes("postgresql")) {
    addUnique(dbItems, { name: "PostgreSQL", icon: "postgres", role: "RDBMS utama berkeutuhan tinggi" });
  } else if (eng.includes("mysql") || eng.includes("mariadb") || prdLower.includes("mysql")) {
    addUnique(dbItems, { name: "MySQL / MariaDB", icon: "mysql", role: "Basis data relasional server" });
  } else if (eng.includes("sqlite") || prdLower.includes("sqlite")) {
    addUnique(dbItems, { name: "SQLite", icon: "sqlite", role: "Basis data relasional satu berkas" });
  }
  if (cargoText.includes("sqlx")) addUnique(dbItems, { name: "SQLx Queries", icon: "sqlx", role: "Query SQL terverifikasi compile-time" });
  if (allDeps.has("drizzle-orm")) addUnique(dbItems, { name: "Drizzle ORM", icon: "drizzle", role: "Skema & query TypeScript" });
  if (allDeps.has("prisma") || allDeps.has("@prisma/client")) addUnique(dbItems, { name: "Prisma ORM", icon: "prisma", role: "Migrasi & akses basis data" });
  if (dbItems.length === 0) addUnique(dbItems, { name: erdData?.engine || "RDBMS", icon: "postgres", role: "Penyimpanan data terstruktur" });

  const opsItems = [];
  if (allDeps.has("vitest")) addUnique(opsItems, { name: "Vitest", icon: "vitest", role: "Uji unit & logika domain otomatis" });
  if (cargos.length > 0) addUnique(opsItems, { name: "Cargo Test", icon: "rust", role: "Uji integrasi & keamanan backend" });
  if (prdLower.includes("k6")) addUnique(opsItems, { name: "k6 Load Test", icon: "k6", role: "Uji ketahanan beban server" });
  if (allDeps.has("playwright") || prdLower.includes("agent-browser")) addUnique(opsItems, { name: "Browser QA", icon: "chrome", role: "Uji antarmuka nyata di peramban" });
  const hasDeployDir = existsSync(join(paths.root, "deploy")) || existsSync(join(paths.root, "Dockerfile")) || existsSync(join(paths.root, "docker-compose.yml"));
  if (hasDeployDir || prdLower.includes("docker")) addUnique(opsItems, { name: "Docker & Proxy", icon: "docker", role: "Kontainer & HTTPS server" });
  if (existsSync(join(paths.root, ".github", "workflows")) || prdLower.includes("github actions")) addUnique(opsItems, { name: "GitHub Actions", icon: "github", role: "Build & CI/CD otomatis" });
  if (prdLower.includes("cloudflare")) addUnique(opsItems, { name: "Cloudflare", icon: "cloudflare", role: "Terowongan & proteksi TLS" });
  if (opsItems.length === 0) addUnique(opsItems, { name: "Automated QA & Build", icon: "vitest", role: "Verifikasi uji & paket rilis" });

  return {
    updatedAt: nowIso(),
    summary: "Alur kerja arsitektur Tech Stack bergaya node n8n yang menjelaskan cara Frontend, API Layer, Auth, Backend, Database, dan Deploy saling bekerja bersama.",
    layers: [
      { id: "frontend", title: "Frontend", subtitle: "Layar Pengguna", accent: "#38bdf8", col: 1, row: 1, description: "Menampilkan halaman, tombol, dan formulir di browser atau ponsel, sekaligus menyimpan cache offline agar tetap lancar dibuka.", items: feItems },
      { id: "api", title: "API Layer", subtitle: "Jembatan Data", accent: "#a855f7", col: 2, row: 1, description: "Menjadi kurir antara Frontend dan Backend melalui kontrak endpoint JSON sehingga pertukaran data konsisten dan terstruktur.", items: apiItems },
      { id: "auth", title: "Auth & Security Layer", subtitle: "Gerbang Keamanan", accent: "#f59e0b", col: 2, row: 2, description: "Memeriksa sesi masuk, mengacak kata sandi, dan menyaring input berbahaya sebelum permintaan menyentuh server atau database.", items: authItems },
      { id: "backend", title: "Backend", subtitle: "Otak Server", accent: "#6366f1", col: 3, row: 1, description: "Memproses seluruh aturan bisnis inti, otorisasi peran admin, dan mengorkestrasi pembacaan maupun penyimpanan data.", items: beItems },
      { id: "database", title: "Database", subtitle: "Gudang RDBMS", accent: "#10b981", col: 4, row: 1, description: "Menyimpan data permanen dalam tabel yang saling terhubung agar riwayat transaksi dan integritas data tetap terjaga.", items: dbItems },
      { id: "deploy-testing", title: "Testing & Deploy", subtitle: "Uji & Rilis Live", accent: "#f43f5e", col: 4, row: 2, description: "Menguji fitur otomatis, memeriksa ketahanan beban server, lalu mengemas aplikasi ke homeserver, cloud, atau APK.", items: opsItems },
    ],
    connections: [
      { from: "frontend", to: "api", label: "Kirim Request", description: "Frontend meminta dan mengirim data JSON ke jalur API." },
      { from: "frontend", to: "auth", label: "Bawa Sesi", description: "Setiap aksi sensitif melewati pemeriksaan sesi dan validasi input." },
      { from: "api", to: "backend", label: "Masuk Server", description: "Permintaan data dari API diteruskan ke logika Backend." },
      { from: "auth", to: "backend", label: "Lolos Izin", description: "Hanya permintaan terverifikasi yang diizinkan menjalankan aksi Backend." },
      { from: "backend", to: "database", label: "Query SQL", description: "Backend membaca dan menulis data persisten ke tabel database." },
      { from: "backend", to: "deploy-testing", label: "Uji & Rilis", description: "Seluruh sistem diuji otomatis dan dikemas menuju server live." },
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
      title: s.title || id || "Layar Desain",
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
  lines.push(`# Desain ERD & Pilihan RDBMS`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${ERD_JSON_FILE}\` | Visual interaktif: \`${paths.dirName}/${BOARD_HTML_FILE}\``);
  lines.push("");
  lines.push(`- **RDBMS Pilihan:** ${erdData.engine || "Belum dipilih"}`);
  if (erdData.engineReason) lines.push(`- **Alasan Pemilihan:** ${erdData.engineReason}`);
  lines.push("");
  lines.push("```mermaid");
  lines.push("erDiagram");
  const cardSymbol = (c) => {
    if (c === "1:1") return "||--||";
    if (c === "M:N") return "}o--o{";
    return "||--o{";
  };
  for (const r of relations) {
    lines.push(`    ${r.from} ${cardSymbol(r.cardinality)} ${r.to} : "${String(r.label || r.cardinality || "relasi").replace(/"/g, "'")}"`);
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
    lines.push(`### Tabel \`${t.name}\`${t.label ? ` — ${t.label}` : ""}`);
    if (t.comment) lines.push(t.comment);
    lines.push("");
    lines.push("| Kolom | Tipe | Kunci | Penjelasan |");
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
  lines.push(`# Catatan Review & Pembelajaran Mandiri AI`);
  lines.push("");
  lines.push(`> Auto-generated from \`${paths.dirName}/${LESSONS_JSON_FILE}\` | Total pelajaran: ${entries.length}`);
  lines.push("");
  if (entries.length === 0) {
    lines.push("Belum ada catatan pelajaran tersimpan. Setiap koreksi pengguna atau tinjauan fase akan dicatat otomatis di sini dan disinkronkan ke Supermemory.");
  } else {
    for (const e of entries) {
      lines.push(`### [Fase ${e.phase || 1}] ${e.summary}`);
      lines.push(`- **Kategori:** ${e.category || "preference"} | **Cakupan:** ${e.scope || "project"} | **Supermemory:** ${e.supermemorySynced ? "Tersinkron" : "Lokal"}`);
      if (e.trigger) lines.push(`- **Pemicu:** ${e.trigger}`);
      lines.push(`- **Perubahan Perilaku AI:** ${e.action}`);
      lines.push(`- **Dicatat:** ${e.createdAt || "-"}`);
      lines.push("");
    }
  }
  writeFileSync(paths.lessonsMd, lines.join("\n"), "utf8");
}

function writeAllOutputs(paths, data) {
  writeBoard(paths, data);
  writeRoadmap(paths, data);
  const extras = loadWorkspaceExtras(paths);
  writeErdMd(paths, extras.erdData);
  writeLessonsMd(paths, extras.lessonsData);
  writeFileSync(paths.boardHtml, renderStudioHtml(paths, data, extras), "utf8");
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
    return ["Root JSON harus berupa objek."];
  }
  if (!Array.isArray(data.features)) {
    errors.push("Field 'features' harus berupa array.");
  }
  if (!Array.isArray(data.tasks)) {
    errors.push("Field 'tasks' harus berupa array.");
    return errors;
  }

  const featureIds = new Set();
  for (const f of data.features ?? []) {
    if (!f?.id || !f?.name) {
      errors.push(`Feature harus memiliki 'id' dan 'name': ${JSON.stringify(f)}`);
    } else if (featureIds.has(f.id)) {
      errors.push(`Duplicate feature id: ${f.id}`);
    } else {
      featureIds.add(f.id);
    }
    if (f?.subFeatures !== undefined) {
      if (!Array.isArray(f.subFeatures) || f.subFeatures.some((s) => typeof s !== "string")) {
        errors.push(`Feature '${f?.id || "?"}' memiliki 'subFeatures' tidak valid (harus array string).`);
      }
    }
  }

  const refs = new Set();
  for (const t of data.tasks) {
    if (!t?.ref || typeof t.ref !== "string") {
      errors.push(`Task harus memiliki string 'ref': ${JSON.stringify(t)}`);
      continue;
    }
    if (refs.has(t.ref)) {
      errors.push(`Duplicate task ref: ${t.ref}`);
    }
    refs.add(t.ref);

    if (!t.title || typeof t.title !== "string") {
      errors.push(`Task ${t.ref} harus memiliki 'title'.`);
    }
    if (!t.feature || (featureIds.size > 0 && !featureIds.has(t.feature))) {
      errors.push(`Task ${t.ref} merujuk feature '${t.feature}' yang tidak terdaftar di 'features'.`);
    }
    if (typeof t.phase !== "number" || t.phase < 1) {
      errors.push(`Task ${t.ref} harus memiliki 'phase' >= 1.`);
    }
    if (!LAYER_ORDER.includes(t.layer)) {
      errors.push(`Task ${t.ref} memiliki layer tidak valid '${t.layer}' (gunakan: ${LAYER_ORDER.join(", ")}).`);
    }
    if (!VALID_STATUSES.has(t.status)) {
      errors.push(`Task ${t.ref} memiliki status tidak valid '${t.status}'.`);
    }
  }

  const taskMap = new Map(data.tasks.map((t) => [t.ref, t]));
  for (const t of data.tasks) {
    for (const dep of t.dependsOn ?? []) {
      if (!taskMap.has(dep)) {
        errors.push(`Task ${t.ref} bergantung pada '${dep}' yang tidak ditemukan.`);
      }
      if (dep === t.ref) {
        errors.push(`Task ${t.ref} tidak boleh bergantung pada dirinya sendiri.`);
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  function dfs(ref) {
    if (visiting.has(ref)) {
      errors.push(`Circular dependency terdeteksi pada task '${ref}'.`);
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
    lines.push("## Ringkasan Fitur");
    lines.push("");
    lines.push("| Fitur | Status | Progress |");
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
  lines.push(`# Roadmap Proyek — ${project}`);
  lines.push("");
  lines.push(`> Tersinkron otomatis dengan \`${paths.dirName}/${TASKS_FILE}\` | Visual interaktif: \`${paths.dirName}/${BOARD_HTML_FILE}\` | Updated: ${data.updatedAt || nowIso()}`);
  lines.push("");
  lines.push(`**Progress:** \`${renderProgressBar(doneCount, tasks.length)}\``);
  lines.push("");
  lines.push("## Peta Alur Roadmap");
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
    lines.push(`    ${fId}["${safeLabel(f.name)} (Fase ${f.phase ?? 1} · ${fd}/${ft.length})"]`);
    lines.push(`    ROOT --> ${fId}`);
    for (const t of ft) {
      const tId = `T_${safeNode(t.ref)}`;
      lines.push(`    ${tId}["${safeLabel(t.title)} [${t.status.toUpperCase()}]"]`);
      lines.push(`    ${fId} --> ${tId}`);
    }
  }
  lines.push("```");
  lines.push("");
  lines.push("## Rincian Fitur, Sub-Fitur, dan Tasks");
  lines.push("");

  for (const f of data.features ?? []) {
    const ft = tasks.filter((t) => t.feature === f.id);
    const fd = ft.filter((t) => t.status === "done").length;
    const fStatus = computeFeatureStatus(ft);
    lines.push(`### ${f.name} — Fase ${f.phase ?? 1} (${fStatus}, ${fd}/${ft.length} task)`);
    if (f.description) lines.push(`- **Deskripsi:** ${f.description}`);
    if ((f.subFeatures ?? []).length > 0) {
      lines.push("- **Sub-Fitur:**");
      for (const sf of f.subFeatures) lines.push(`  - ${sf}`);
    }
    lines.push("- **Tasks:**");
    if (ft.length === 0) {
      lines.push("  - *(Belum ada task)*");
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
    const prdTemplate = `# PRD Komprehensif — ${projectName}

## 1. Ringkasan & Tujuan Produk
- **Masalah Utama:** ...
- **Solusi yang Dibangun:** ...
- **Indikator Sukses:** ...

## 2. Target Pengguna & Peran (Roles)
- **Pengguna Utama:** ...
- **Admin / Owner:** ...

## 3. Keputusan 7 Lapis Tech Stack
- **Frontend:** ...
- **Backend:** ...
- **Database & ORM:** ...
- **Backend API Layer:** ...
- **Integrasi Frontend & Backend:** ...
- **Testing:** ...
- **Deploy & Hosting:** ...

## 4. Rancangan Visual & Prototipe (DESIGN.md -> Stitch)
- ...

## 5. Daftar Fitur & Skenario Lengkap
### Fitur 1: <Nama Fitur> (\`fitur-1\`)
- **Tujuan:** ...
- **Alur Pengguna:** ...
- **Kriteria Penerimaan:**
  - [ ] ...

## 6. Model Data & Keamanan Awal
- ...

## 7. Non-Goals (Di Luar Ruang Lingkup Saat Ini)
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
      engine: "Belum dipilih",
      engineReason: "Diskusikan pilihan RDBMS pada Tahap 1/3 sebelum membuat tabel.",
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

  printVisualCard("INIT", `Fullstack Studio siap di ${paths.dirName}/`, [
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

  printVisualCard("INDEX PASS 1", `Scan kode lokal selesai (${files.length} file)`, [
    `Pending ditulis ke : ${paths.dirName}/${PENDING_FILE}`,
    `Perlu ringkasan    : ${pending.length} (dilewati sama: ${unchanged})`,
    `Langkah berikut    : Tulis ringkasan Bahasa Indonesia ke ${paths.dirName}/${SUMMARIES_FILE}`,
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
    failExit(`PRD belum ditemukan di ${paths.dirName}/${PRD_FILE} atau docs/${PRD_FILE}.`);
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
      failExit(`Section '${flags.section}' tidak ditemukan. Cek dengan: prd --outline`);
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
    console.error(`✗ Validasi ${paths.dirName}/${TASKS_FILE} gagal:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  writeAllOutputs(paths, data);
  const todoCount = data.tasks.filter((t) => t.status === "todo").length;
  const doingCount = data.tasks.filter((t) => t.status === "doing").length;
  const doneCount = data.tasks.filter((t) => t.status === "done").length;
  const failedCount = data.tasks.filter((t) => t.status === "failed").length;
  printVisualCard("TASKS VALIDATED", `${data.features.length} fitur, ${data.tasks.length} task`, [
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
      reason = `Phase ${prev.phase} selesai -> masuk Phase ${runnable.phase}`;
    } else if (runnable.phase === prev.phase && runnable.layer !== prev.layer) {
      crossed = true;
      reason = `Layer ${prev.layer} (Phase ${prev.phase}) selesai -> masuk Layer ${runnable.layer}`;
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

function cmdNext(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json tidak valid:\n- ${errors.join("\n- ")}`);

  const result = computeNext(data, flags);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (result.done) {
    printVisualCard("ALL DONE", `Semua task selesai (${result.progress.completed}/${result.progress.total})`);
    return;
  }
  if (!result.task) {
    printVisualCard("BLOCKED", "Tidak ada task yang siap jalan", (result.blockedBy ?? []).map((b) => `${b.ref}: ${b.reason}`));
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
  if (!task) failExit(`Task '${ref}' tidak ditemukan di ${paths.dirName}/${TASKS_FILE}.`);
  return task;
}

function appendLog(task, action, note) {
  if (!Array.isArray(task.log)) task.log = [];
  task.log.push({ at: nowIso(), action, note: note || "" });
}

function cmdGet(paths, ref, flags) {
  if (!ref) failExit("Gunakan: studio.mjs get <ref>");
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
  if (!ref) failExit("Gunakan: studio.mjs start <ref>");
  const data = readTasks(paths);
  const active = (data.tasks ?? []).find((t) => t.status === "doing" && t.ref !== ref);
  if (active && !flags.force) {
    failExit(`Task '${active.ref}' masih berstatus 'doing'. Selesaikan atau fail dulu sebelum memulai task baru.`);
  }
  const task = findTask(paths, data, ref);
  if (task.status === "done") {
    failExit(`Task '${ref}' sudah 'done'. Gunakan 'reset' dulu bila ingin mengulang.`);
  }
  const missingDeps = unmetDependencies(data, task);
  if (missingDeps.length > 0 && !flags.force) {
    failExit(`Task '${ref}' terkunci — dependency belum done: ${missingDeps.join(", ")}`);
  }
  task.status = "doing";
  task.startedAt = task.startedAt || nowIso();
  appendLog(task, "start", "Task dimulai");
  saveTasks(paths, data);
  printVisualCard("IN PROGRESS", `${task.ref} — ${task.title}`, [
    `Phase ${task.phase} | Layer: ${task.layer} | Visual: ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdComplete(paths, ref, flags) {
  if (!ref) failExit("Gunakan: studio.mjs complete <ref> [--note \"...\"]");
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  task.status = "done";
  task.completedAt = nowIso();
  const note = typeof flags.note === "string" ? flags.note : "Task selesai diverifikasi";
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
  if (!ref || !reason) failExit('Gunakan: studio.mjs fail <ref> "<alasan>"');
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  task.status = "failed";
  appendLog(task, "fail", reason);
  saveTasks(paths, data);
  printVisualCard("TASK FAILED", `${task.ref} — ${task.title}`, [
    `Alasan: ${reason}`,
    `Retry : node studio.mjs retry "${task.ref}" --note "Perbaikan..."`,
  ]);
}

function cmdRetry(paths, ref, flags) {
  if (!ref) failExit('Gunakan: studio.mjs retry <ref> [--note "<perbaikan>"] [--force]');
  const data = readTasks(paths);
  const active = (data.tasks ?? []).find((t) => t.status === "doing" && t.ref !== ref);
  if (active && !flags.force) {
    failExit(`Task '${active.ref}' masih berstatus 'doing'. Selesaikan atau fail dulu sebelum retry.`);
  }
  const task = findTask(paths, data, ref);
  if (task.status === "done" && !flags.force) {
    failExit(`Task '${ref}' sudah 'done'. Gunakan --force bila benar-benar ingin mengulang.`);
  }
  const note = typeof flags.note === "string" ? flags.note : "Mengulangi task setelah perbaikan kendala";
  task.status = "doing";
  task.startedAt = nowIso();
  appendLog(task, "retry", note);
  saveTasks(paths, data);
  printVisualCard("RETRY IN PROGRESS", `${task.ref} — ${task.title}`, [
    `Perbaikan : ${note}`,
    `Visual    : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
}

function cmdReset(paths, ref, reason, flags) {
  if (!ref) failExit('Gunakan: studio.mjs reset <ref> ["<alasan>"] [--yes]');
  const data = readTasks(paths);
  const task = findTask(paths, data, ref);
  if (task.status === "done" && !flags.yes) {
    failExit(`Task '${ref}' sudah berstatus 'done'. Tambahkan --yes setelah pengguna mengonfirmasi reset.`);
  }
  task.status = "todo";
  appendLog(task, "reset", reason || "Dikembalikan ke todo");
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
    lines.push("State   : BLOCKED (cek task failed atau dependency)");
  }
  lines.push(`Roadmap : ${paths.dirName}/${ROADMAP_FILE}`);
  lines.push(`Boards  : ${paths.dirName}/${BOARD_FILE} & ${paths.dirName}/${BOARD_HTML_FILE}`);
  printVisualCard("STUDIO STATUS", data.project || basename(paths.root), lines);
}

function cmdRoadmap(paths, flags) {
  const data = readTasks(paths);
  const errors = validateData(data);
  if (errors.length > 0) failExit(`tasks.json tidak valid:\n- ${errors.join("\n- ")}`);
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

  printVisualCard("ROADMAP SYNCED", `${data.project || basename(paths.root)} (${summary.length} fitur)`, [
    `Markdown : ${paths.dirName}/${ROADMAP_FILE}`,
    `Visual   : ${paths.dirName}/${BOARD_HTML_FILE}`,
  ]);
  for (const s of summary) {
    console.log(`- [FASE ${s.phase}] ${s.name} (${s.status}) -> ${s.subFeatures.length} sub-fitur | ${s.tasksDone}/${s.tasksTotal} tasks`);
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
      failExit('Gunakan: studio.mjs lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--trigger "..."] [--synced]');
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
      `Kategori    : ${entry.category} (${entry.scope})`,
      `Tindakan AI : ${entry.action}`,
      `Supermemory : ${entry.supermemorySynced ? "Tersinkron" : "Lokal"}`,
      `Visual      : ${paths.dirName}/${BOARD_HTML_FILE}`,
    ]);
    return;
  }

  if (flags.json) {
    console.log(JSON.stringify(current, null, 2));
    return;
  }
  printVisualCard("LESSONS & AI SELF-IMPROVE", `${current.entries.length} catatan tersimpan`, [
    `File JSON : ${paths.dirName}/${LESSONS_JSON_FILE}`,
    `Markdown  : ${paths.dirName}/${LESSONS_MD_FILE}`,
  ]);
  for (const e of current.entries) {
    console.log(`- [Fase ${e.phase} · ${e.category}] ${e.summary} -> ${e.action}`);
  }
}

function printHelp() {
  console.log(`Fullstack Studio CLI (100% offline, zero-dependency)

Usage: node studio.mjs <command> [args] [options]

Commands:
  init [--name "App"] [--force]     Buat .studio/ (PRD, TechStack, ERD, Tasks, Roadmap, Board, Wiki)
  index [--if-changed] [--json]     Scan kode lokal tahap 1 ke .studio/pending.json (bebas rahasia)
  prd [--outline | --section <id>]  Baca PRD lengkap atau per bab agar hemat token
  roadmap [--json]                  Sinkronkan & tampilkan pohon Roadmap (ROADMAP.md + board.html)
  lesson add|list [options]         Catat pelajaran Self-Improve AI ke lessons.json + LESSONS.md
  validate                          Validasi tasks.json & render semua MD + board.html
  status [--json]                   Tampilkan visual status progres & task berikutnya
  next [--json] [--feature <id>]    Ambil SATU task berikutnya (phase -> layer -> feature -> pos)
  get <ref> [--json]                Tampilkan detail lengkap & log satu task
  start <ref> [--force]             Tandai task 'doing' & perbarui Roadmap + Board
  retry <ref> [--note "..."]        Ulangi task 'failed' menjadi 'doing' & catat perbaikan
  complete <ref> [--note "..."]     Tandai task 'done' & perbarui Roadmap + Board
  fail <ref> "<alasan>"             Tandai task 'failed' & perbarui Roadmap + Board
  reset <ref> ["alasan"] [--yes]    Kembalikan task ke 'todo' (--yes wajib bila done)
  board                             Render ulang ROADMAP.md, ERD.md, LESSONS.md, BOARD.md, board.html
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
  case "lesson":
    cmdLesson(paths, positional[0] || "list", flags);
    break;
  default:
    printHelp();
    if (cmd && cmd !== "--help" && cmd !== "-h") process.exit(1);
}
