import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync, writeSync } from "node:fs";
import http from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SCRIPT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const RESOURCES_DIR = join(SCRIPT_DIR, "..", "resources");

export const STUDIO_DIR = ".studio";
export const LEGACY_KANBAN_DIR = ".kanban";
export const PRD_FILE = "PRD.md";
export const PRD_REVISIONS_FILE = "prd-revisions.json";
export const PRD_VERSIONS_FILE = "prd-versions.json";
export const DESIGN_REVISIONS_FILE = "design-revisions.json";
export const TASKS_FILE = "tasks.json";
export const BOARD_FILE = "BOARD.md";
export const ROADMAP_FILE = "ROADMAP.md";
export const TECHSTACK_JSON_FILE = "techstack.json";
export const WORKFLOW_JSON_FILE = "workflow.json";
export const ERD_JSON_FILE = "erd.json";
export const ERD_MD_FILE = "ERD.md";
export const LESSONS_JSON_FILE = "lessons.json";
export const LESSONS_MD_FILE = "LESSONS.md";
export const NOTES_FILE = "notes.json";
export const ADR_DIR = "adr";
export const ADR_MD_FILE = "ADR.md";
export const CONTEXT_DIR = "context";
export const BOARD_HTML_FILE = "board.html";
export const PENDING_FILE = "pending.json";
export const SUMMARIES_FILE = "summaries.json";
export const WIKI_DIR = "wiki";
export const SCOPE_JSON_FILE = "scope.json";
export const SCOPE_MD_FILE = "SCOPE.md";
export const GOVERNANCE_JSON_FILE = "governance.json";
export const GOVERNANCE_MD_FILE = "GOVERNANCE.md";
export const HANDOFF_JSON_FILE = "handoff.json";
export const HANDOFF_MD_FILE = "HANDOFF.md";
export const REVIEWS_JSON_FILE = "reviews.json";
export const REVIEWS_MD_FILE = "REVIEWS.md";
export const SPECS_DIR = "specs";

export const LAYER_ORDER = ["prototype", "frontend", "backend", "integration", "testing", "deploy", "infra"];
export const VALID_STATUSES = new Set(["todo", "doing", "done", "failed"]);

export const SKIP_DIRS = new Set([
  "node_modules", ".git", ".studio", ".kanban",
  ".aws", ".ssh", ".gnupg", ".kube",
  ".next", ".nuxt", ".svelte-kit", ".astro", ".turbo", ".vercel",
  "dist", "build", "out", "coverage", "target", "vendor", "__pycache__", ".venv", "venv",
]);

export const SKIP_EXTS = new Set([
  ".pem", ".key", ".p12", ".pfx", ".crt", ".der",
  ".sqlite", ".sqlite3", ".db", ".db-shm", ".db-wal", ".dump",
  ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".bmp", ".svg",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".pdf", ".zip", ".tar", ".gz", ".7z", ".rar",
  ".mp3", ".mp4", ".mov", ".avi", ".webm", ".exe", ".dll", ".so", ".dylib", ".lock",
]);

export const SKIP_EXACT_NAMES = new Set([
  "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "composer.lock", "Cargo.lock",
]);

let cachedPluginVersion = null;

export function getPluginVersion() {
  if (cachedPluginVersion) return cachedPluginVersion;
  try {
    const pkgPath = resolve(SCRIPT_DIR, "..", "..", "..", "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8").replace(/^\uFEFF/, ""));
    if (typeof pkg?.version === "string" && pkg.version.trim()) {
      cachedPluginVersion = pkg.version.trim();
      return cachedPluginVersion;
    }
  } catch {}
  cachedPluginVersion = "0.0.0";
  return cachedPluginVersion;
}

export function nowIso() {
  return new Date().toISOString();
}

export function getPaths(cwd = process.cwd(), preferInit = false) {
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
    prdRevisions: join(dir, PRD_REVISIONS_FILE),
    prdVersions: join(dir, PRD_VERSIONS_FILE),
    docsPrd: join(root, "docs", PRD_FILE),
    tasks: join(dir, TASKS_FILE),
    board: join(dir, BOARD_FILE),
    roadmap: join(dir, ROADMAP_FILE),
    techstackJson: join(dir, TECHSTACK_JSON_FILE),
    workflowJson: join(dir, WORKFLOW_JSON_FILE),
    erdJson: join(dir, ERD_JSON_FILE),
    erdMd: join(dir, ERD_MD_FILE),
    lessonsJson: join(dir, LESSONS_JSON_FILE),
    lessonsMd: join(dir, LESSONS_MD_FILE),
    notes: join(dir, NOTES_FILE),
    adrDir: join(dir, ADR_DIR),
    adrMd: join(dir, ADR_MD_FILE),
    contextDir: join(dir, CONTEXT_DIR),
    boardHtml: join(dir, BOARD_HTML_FILE),
    pending: join(dir, PENDING_FILE),
    summaries: join(dir, SUMMARIES_FILE),
    wiki: join(dir, WIKI_DIR),
    designMdRoot: join(root, "DESIGN.md"),
    designMdStudio: join(dir, "DESIGN.md"),
    designMdDocs: join(root, "docs", "DESIGN.md"),
    designRevisions: join(dir, DESIGN_REVISIONS_FILE),
    stitchMeta: join(root, ".stitch", "metadata.json"),
    stitchDesigns: join(root, ".stitch", "designs"),
    figcraftDir: join(root, ".figcraft"),
    figcraftMeta: join(root, ".figcraft", "metadata.json"),
    figcraftDesigns: join(root, ".figcraft", "designs"),
    prototypesDir: join(dir, "prototypes"),
    prototypesManifest: join(dir, "prototypes", "manifest.json"),
    prototypesTokens: join(dir, "prototypes", "tokens.css"),
    prototypesShell: join(dir, "prototypes", "shell.css"),
    plansDir: join(dir, "plans"),
    scopeJson: join(dir, SCOPE_JSON_FILE),
    scopeMd: join(dir, SCOPE_MD_FILE),
    governanceJson: join(dir, GOVERNANCE_JSON_FILE),
    governanceMd: join(dir, GOVERNANCE_MD_FILE),
    handoffJson: join(dir, HANDOFF_JSON_FILE),
    handoffMd: join(dir, HANDOFF_MD_FILE),
    reviewsJson: join(dir, REVIEWS_JSON_FILE),
    reviewsMd: join(dir, REVIEWS_MD_FILE),
    specsDir: join(root, "docs", SPECS_DIR),
  };
}

const ACTIVE_PROCESS_LOCKS = new Set();

export function releaseHeldLocks() {
  for (const lockPath of [...ACTIVE_PROCESS_LOCKS]) {
    ACTIVE_PROCESS_LOCKS.delete(lockPath);
    try {
      if (existsSync(lockPath)) unlinkSync(lockPath);
    } catch {}
  }
}

process.once("exit", releaseHeldLocks);

const SLEEP_ARRAY = new Int32Array(new SharedArrayBuffer(4));

function sleepSync(ms) {
  Atomics.wait(SLEEP_ARRAY, 0, 0, Math.max(1, Math.floor(ms)));
}

export function failExit(msg) {
  releaseHeldLocks();
  console.error(`Error: ${msg}`);
  process.exit(1);
}

export function readTasks(paths) {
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

export function writeFileAtomic(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    writeFileSync(tmpPath, content, "utf8");
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        renameSync(tmpPath, filePath);
        return;
      } catch (err) {
        if ((err?.code === "EPERM" || err?.code === "EBUSY" || err?.code === "EACCES") && attempt < 4) {
          sleepSync(20 * (attempt + 1));
          continue;
        }
        break;
      }
    }
    writeFileSync(filePath, content, "utf8");
  } finally {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    } catch {}
  }
}

/**
 * Acquires an exclusive cross-process file lock around read-validate-mutate-save sections.
 */
export function withFileLock(lockPath, fn, options = {}) {
  const absLock = resolve(lockPath);
  if (ACTIVE_PROCESS_LOCKS.has(absLock)) {
    return fn();
  }

  const envTimeout = Number(process.env.FULLSTACK_STUDIO_LOCK_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(Number(options.timeoutMs))
    ? Number(options.timeoutMs)
    : (Number.isFinite(envTimeout) && envTimeout > 0 ? envTimeout : 15000);
  const staleMs = Number.isFinite(Number(options.staleMs)) ? Number(options.staleMs) : 30000;
  const deadline = Date.now() + timeoutMs;

  mkdirSync(dirname(absLock), { recursive: true });
  while (true) {
    try {
      const fd = openSync(absLock, "wx");
      try {
        writeSync(fd, JSON.stringify({ pid: process.pid, at: Date.now() }) + "\n");
      } finally {
        closeSync(fd);
      }
      ACTIVE_PROCESS_LOCKS.add(absLock);
      break;
    } catch (err) {
      if (err?.code === "EPERM" || err?.code === "EACCES" || err?.code === "EBUSY") {
        if (Date.now() >= deadline) {
          failExit(`Timed out waiting for lock ${absLock} after ${timeoutMs}ms (${err.code}).`);
        }
        sleepSync(20 + Math.floor(Math.random() * 25));
        continue;
      }
      if (err?.code !== "EEXIST") throw err;
      let clearedStale = false;
      try {
        const raw = readFileSync(absLock, "utf8");
        let meta = null;
        try { meta = JSON.parse(raw); } catch {}
        let mtimeMs = 0;
        try { mtimeMs = statSync(absLock).mtimeMs; } catch {}
        const ownerDead = Boolean(meta?.pid && !isPidAlive(Number(meta.pid)));
        const expired = mtimeMs > 0 && (Date.now() - mtimeMs > staleMs);
        if (ownerDead || expired) {
          unlinkSync(absLock);
          clearedStale = true;
        }
      } catch (inspectErr) {
        if (inspectErr?.code === "ENOENT") clearedStale = true;
      }
      if (clearedStale) continue;
      if (Date.now() >= deadline) {
        failExit(`Timed out waiting for lock ${absLock} after ${timeoutMs}ms.`);
      }
      sleepSync(15 + Math.floor(Math.random() * 25));
    }
  }

  try {
    return fn();
  } finally {
    ACTIVE_PROCESS_LOCKS.delete(absLock);
    try {
      if (existsSync(absLock)) unlinkSync(absLock);
    } catch {}
  }
}

/**
 * Acquires the exclusive workspace lock protecting .studio/tasks.json (and legacy .kanban/tasks.json).
 */
export function withTasksLock(paths, fn, options = {}) {
  return withFileLock(join(paths.dir, ".tasks.lock"), fn, options);
}

export function readOptionalJson(filePath, fallback) {
  if (!existsSync(filePath)) return fallback;
  try {
    const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    if (fallback && typeof fallback === "object" && !Array.isArray(fallback) && Array.isArray(parsed)) {
      return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function readTasksSafe(paths) {
  return paths?.tasks && existsSync(paths.tasks) ? readOptionalJson(paths.tasks, null) : null;
}

export function readJsonObjectSafe(filePath) {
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

const BOOLEAN_FLAGS = new Set([
  "json", "compact", "open", "stop", "remove", "strict", "parallel",
  "with-stitch", "with-antislop", "with-hook", "no-antislop", "no-stitch",
  "dry-run", "yes", "if-changed", "init", "studio", "outline", "check",
  "history", "versions", "detect", "sync", "roles",
  "allow-unspecified-files", "synced", "use-env-ref", "help", "all", "with-samples", "exclusive",
  "clear-all", "no-ui", "api-only", "skip-ui", "force", "skip-tests", "strict-dod",
  "show", "approve", "list", "consistency", "converge", "security", "traceability", "create-tasks",
  "latest", "protect-existing", "sync-index", "sync-from-specs", "waive", "reset-all", "reset",
  "skip-existing", "no-sync", "export-md", "readiness",
  "critical", "override-scope", "strict-scope", "technical-only", "files-unknown", "preview", "no-expiry",
  "diff", "changed", "sync-tokens", "templates",
  "staged", "freshness", "no-ai-attribution", "verify-integrity",
]);

export function sameResolvedPath(a, b) {
  if (!a || !b) return false;
  const ra = resolve(a);
  const rb = resolve(b);
  return process.platform === "win32" ? ra.toLowerCase() === rb.toLowerCase() : ra === rb;
}

export function parseFlags(args) {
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
        if (!BOOLEAN_FLAGS.has(key) && next && !next.startsWith("--")) {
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

export function renderProgressBar(done, total, width = 22) {
  if (total === 0) return `[${".".repeat(width)}] 0% (0/0)`;
  const filled = Math.round((done / total) * width);
  const pct = Math.round((done / total) * 100);
  return `[${"#".repeat(filled)}${".".repeat(width - filled)}] ${pct}% (${done}/${total})`;
}

let compactOutputMode = process.env.FULLSTACK_STUDIO_COMPACT === "1";

export function setCompactMode(enabled) {
  compactOutputMode = Boolean(enabled);
}

export function isCompactMode() {
  return compactOutputMode;
}

export function formatJsonOutput(value) {
  return compactOutputMode ? JSON.stringify(value) : JSON.stringify(value, null, 2);
}

export function printVisualCard(badge, title, details = []) {
  if (compactOutputMode) {
    const cleanDetails = (details || [])
      .map((d) => String(d ?? "").replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (cleanDetails.length === 0) {
      console.log(`[${badge}] ${title}`);
    } else if (cleanDetails.length <= 3) {
      console.log(`[${badge}] ${title} | ${cleanDetails.join(" | ")}`);
    } else {
      console.log(`[${badge}] ${title}`);
      for (const line of cleanDetails) {
        console.log(`  - ${line}`);
      }
    }
    return;
  }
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

export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  if (process.platform === "linux") {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const rparen = stat.lastIndexOf(")");
      if (rparen !== -1) {
        const stateChar = stat.slice(rparen + 2).trimStart().charAt(0);
        if (stateChar === "Z" || stateChar === "X" || stateChar === "x") {
          return false;
        }
      }
    } catch {
      return false;
    }
  }
  return true;
}

export async function verifyWatchHealth(lockData, expectedRoot, timeoutMs = 1200) {
  if (!lockData || !isPidAlive(lockData.pid) || !lockData.url) {
    return { alive: false, health: null, reason: "dead" };
  }
  const baseUrl = String(lockData.url).replace(/\/$/, "");
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(baseUrl)) {
    return { alive: false, health: null, reason: "invalid" };
  }
  const healthUrl = `${baseUrl}/api/health`;
  return new Promise((done) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done(result);
    };
    const req = http.get(healthUrl, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        finish({ alive: false, health: null, reason: "http_error" });
        return;
      }
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        raw += chunk;
        if (raw.length > 65536) {
          req.destroy();
          finish({ alive: false, health: null, reason: "http_error" });
        }
      });
      res.on("end", () => {
        try {
          const body = JSON.parse(raw);
          const pidMatches = body && body.ok === true && body.pid === lockData.pid;
          const rootMatches = !expectedRoot || (typeof body.root === "string" && sameResolvedPath(body.root, expectedRoot));
          if (pidMatches && rootMatches) {
            finish({ alive: true, health: body, reason: "ok" });
          } else {
            finish({ alive: false, health: null, reason: "mismatch" });
          }
        } catch {
          finish({ alive: false, health: null, reason: "parse_error" });
        }
      });
    });
    const timer = setTimeout(() => {
      req.destroy();
      finish({ alive: false, health: null, reason: "timeout" });
    }, timeoutMs);
    req.on("error", (err) => finish({
      alive: false,
      health: null,
      reason: err?.code === "ECONNREFUSED" ? "refused" : "http_error",
    }));
  });
}

const SECRET_LEAK_RULES = [
  { label: "OpenAI-style secret key", re: /\bsk-[A-Za-z0-9]{20,}\b/g },
  { label: "GitHub classic PAT", re: /\bghp_[A-Za-z0-9]{20,}\b/g },
  { label: "GitHub fine-grained PAT", re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { label: "Google API key", re: /\bAIza[0-9A-Za-z_-]{30,}\b/g },
  { label: "AWS access key ID", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { label: "Private key block", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { label: "Slack token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { label: "Hardcoded password literal", re: /\bpassword\s*[:=]\s*["']([^"'<>{}\s]{6,})["']/gi },
];

const SAFE_PLACEHOLDER_RE = /^(?:changeme|example|placeholder|sample|dummy|test[-_]?pass|your[_-]|xxx+|redacted|\*+)$/i;

/**
 * Scans text for accidentally pasted API keys, private keys, or hardcoded passwords.
 */
export function detectSecretLeaks(text, fileLabel = "") {
  const src = String(text || "");
  if (!src) return [];
  const findings = [];
  const lines = src.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SECRET_LEAK_RULES) {
      rule.re.lastIndex = 0;
      let match;
      while ((match = rule.re.exec(line)) !== null) {
        if (rule.label === "Hardcoded password literal") {
          const val = String(match[1] || "").trim();
          if (!val || SAFE_PLACEHOLDER_RE.test(val) || /^<.*>$/.test(val)) continue;
        }
        findings.push({
          file: fileLabel || "(text)",
          line: i + 1,
          rule: rule.label,
        });
        break;
      }
    }
  }
  return findings;
}

/**
 * Redacts potential secrets, tokens, and password literals before storing diagnostic summaries.
 */
export function redactSecretText(text) {
  let out = String(text || "");
  if (!out) return "";
  for (const rule of SECRET_LEAK_RULES) {
    rule.re.lastIndex = 0;
    if (rule.label === "Hardcoded password literal") {
      out = out.replace(rule.re, (full, val) => {
        const clean = String(val || "").trim();
        if (!clean || SAFE_PLACEHOLDER_RE.test(clean) || /^<.*>$/.test(clean)) return full;
        return full.replace(clean, "[REDACTED]");
      });
    } else {
      out = out.replace(rule.re, "[REDACTED_SECRET]");
    }
  }
  out = out.replace(/\b([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASS|API_KEY|PRIVATE_KEY)[A-Z0-9_]*)\s*=\s*([^\s"'`]+)/gi, "$1=[REDACTED]");
  return out;
}
