import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { getPaths } from "../skills/fullstack-studio/scripts/lib/common.mjs";
import { setPrototypeApproval } from "../skills/fullstack-studio/scripts/lib/design.mjs";
import { loadDesignPages } from "../skills/fullstack-studio/scripts/lib/design-loader.mjs";
import { detectErdFromCode } from "../skills/fullstack-studio/scripts/lib/erd.mjs";
import { auditFreshness, auditStaged } from "../skills/fullstack-studio/scripts/lib/audit.mjs";
import { verifyPluginIntegrity } from "../skills/fullstack-studio/scripts/lib/doctor-setup.mjs";
import { scaffoldProject } from "../skills/fullstack-studio/scripts/lib/scaffold.mjs";

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(TEST_DIR, "..");
const STUDIO_CLI = join(REPO_ROOT, "skills", "fullstack-studio", "scripts", "studio.mjs");
const STUDIO_BIN = join(REPO_ROOT, "scripts", "studio-bin.mjs");
const INSTALL_CLI = join(REPO_ROOT, "scripts", "install.mjs");

function makeTempDir(prefix) {
  return mkdtempSync(join(tmpdir(), `${prefix}-`));
}

function runNode(scriptPath, args, cwd, env = process.env) {
  const res = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    env,
    encoding: "utf8",
  });
  return res;
}

test("v2.5 SHA-256 content-hash prototype approval detects post-approval HTML edits", () => {
  const dir = makeTempDir("studio-sha256-approval");
  try {
    const r = runNode(STUDIO_CLI, ["init", "--name", "HashApp", "--compact"], dir);
    assert.equal(r.status, 0, r.stderr);
    const paths = getPaths(dir);
    mkdirSync(paths.prototypesDir, { recursive: true });
    const htmlPath = join(paths.prototypesDir, "home.html");
    writeFileSync(htmlPath, "<!doctype html><html><body><h1>Home v1</h1></body></html>\n", "utf8");

    const approved = setPrototypeApproval(paths, "home", true);
    assert.equal(approved.approved, true);
    assert.match(String(approved.approvedHash || ""), /^[a-f0-9]{64}$/);

    const firstLoad = loadDesignPages(paths, "canvas");
    const screen1 = firstLoad.designPages.find((p) => p.id === "home");
    assert.ok(screen1, "Expected home prototype screen");
    assert.equal(screen1.approved, true);
    assert.equal(screen1.staleApproval, false);

    // Mutate HTML after approval -> staleApproval flips true, approved becomes false
    writeFileSync(htmlPath, "<!doctype html><html><body><h1>Home v2 modified</h1></body></html>\n", "utf8");
    const secondLoad = loadDesignPages(paths, "canvas");
    const screen2 = secondLoad.designPages.find((p) => p.id === "home");
    assert.equal(screen2.approved, false);
    assert.equal(screen2.staleApproval, true);
    assert.notEqual(screen2.currentHash, screen2.approvedHash);

    // Re-approving updates hash and clears staleApproval
    const reapproved = setPrototypeApproval(paths, "home", true);
    assert.notEqual(reapproved.approvedHash, approved.approvedHash);
    const thirdLoad = loadDesignPages(paths, "canvas");
    const screen3 = thirdLoad.designPages.find((p) => p.id === "home");
    assert.equal(screen3.approved, true);
    assert.equal(screen3.staleApproval, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 Multi-stack ERD detection parses Rust SQLx, Django, SQLAlchemy, and Laravel migrations", () => {
  const dir = makeTempDir("studio-erd-multistack");
  try {
    mkdirSync(join(dir, "migrations"), { recursive: true });
    mkdirSync(join(dir, "backend"), { recursive: true });
    mkdirSync(join(dir, "database", "migrations"), { recursive: true });

    writeFileSync(
      join(dir, "Cargo.toml"),
      `[package]\nname = "demo"\n[dependencies]\nsqlx = { version = "0.8", features = ["runtime-tokio", "mysql"] }\n`,
      "utf8",
    );
    writeFileSync(
      join(dir, "migrations", "001_init.sql"),
      `CREATE TABLE tenants (id CHAR(36) PRIMARY KEY, name VARCHAR(120) NOT NULL UNIQUE);\n`,
      "utf8",
    );
    writeFileSync(
      join(dir, "backend", "models.py"),
      [
        "class Organization(models.Model):",
        "    title = models.CharField(max_length=100)",
        "",
        "class Member(models.Model):",
        "    org = models.ForeignKey(Organization, on_delete=models.CASCADE)",
        "    email = models.CharField(max_length=255, unique=True)",
      ].join("\n"),
      "utf8",
    );
    writeFileSync(
      join(dir, "backend", "models_sa.py"),
      [
        "class Invoice:",
        '    __tablename__ = "invoices"',
        "    id = Column(Integer, primary_key=True)",
        '    member_id = Column(Integer, ForeignKey("member.id"), nullable=False)',
      ].join("\n"),
      "utf8",
    );
    writeFileSync(
      join(dir, "database", "migrations", "2026_01_01_create_orders_table.php"),
      [
        "<?php",
        "Schema::create('orders', function (Blueprint $table) {",
        "    $table->id();",
        "    $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();",
        "    $table->string('code')->unique();",
        "});",
      ].join("\n"),
      "utf8",
    );

    const detected = detectErdFromCode(getPaths(dir));
    assert.equal(detected.engine, "MySQL / MariaDB");
    const names = new Set(detected.tables.map((t) => t.name));
    assert.ok(names.has("tenants"), "Should detect SQLx SQL table");
    assert.ok(names.has("organization"), "Should detect Django table");
    assert.ok(names.has("member"), "Should detect Django table with FK");
    assert.ok(names.has("invoices"), "Should detect SQLAlchemy table");
    assert.ok(names.has("orders"), "Should detect Laravel migration table");
    assert.ok(detected.relations.some((r) => r.from === "organization" && r.to === "member"));
    assert.ok(detected.relations.some((r) => r.from === "member" && r.to === "invoices"));
    assert.ok(detected.relations.some((r) => r.from === "tenants" && r.to === "orders"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 scaffold generates runnable 5x4 starter files idempotently and syncs techstack.json", () => {
  const dirRust = makeTempDir("studio-scaffold-rust");
  const dirNext = makeTempDir("studio-scaffold-next");
  try {
    runNode(STUDIO_CLI, ["init", "--name", "RustPos", "--compact"], dirRust);
    const rustRes = scaffoldProject(getPaths(dirRust), { stack: "rust-hybrid", db: "mariadb", name: "RustPos" });
    assert.equal(rustRes.ok, true);
    assert.equal(rustRes.techstackSynced, true);
    assert.ok(existsSync(join(dirRust, "Cargo.toml")));
    assert.ok(existsSync(join(dirRust, "src", "main.rs")));
    assert.ok(existsSync(join(dirRust, "src", "auth.rs")));
    assert.ok(existsSync(join(dirRust, "migrations", "0001_init.sql")));
    assert.ok(existsSync(join(dirRust, "scripts", "seed-dev.sql")));
    assert.ok(existsSync(join(dirRust, "web", "package.json")));
    assert.ok(existsSync(join(dirRust, "docker-compose.yml")));
    assert.match(readFileSync(join(dirRust, "docker-compose.yml"), "utf8"), /mariadb:11/);
    assert.match(readFileSync(join(dirRust, ".env.example"), "utf8"), /change-me-local-dev-only/);
    const tsJson = JSON.parse(readFileSync(join(dirRust, ".studio", "techstack.json"), "utf8"));
    assert.equal(tsJson.templateId, "rust-hybrid");

    // Second run without --force skips existing files
    const secondRun = scaffoldProject(getPaths(dirRust), { stack: "rust-hybrid", db: "mariadb", name: "RustPos" });
    assert.equal(secondRun.created.length, 0);
    assert.ok(secondRun.skipped.length >= 6);

    const nextRes = scaffoldProject(getPaths(dirNext), { stack: "nextjs-fullstack", db: "postgresql", name: "NextApp" });
    assert.equal(nextRes.ok, true);
    assert.ok(existsSync(join(dirNext, "package.json")));
    assert.ok(existsSync(join(dirNext, "src", "db", "schema.ts")));
    assert.ok(existsSync(join(dirNext, "scripts", "seed-dev.mjs")));
    assert.match(readFileSync(join(dirNext, "src", "db", "schema.ts"), "utf8"), /pgTable/);
    assert.match(readFileSync(join(dirNext, "scripts", "seed-dev.mjs"), "utf8"), /NODE_ENV === "production"/);
  } finally {
    rmSync(dirRust, { recursive: true, force: true });
    rmSync(dirNext, { recursive: true, force: true });
  }
});

test("v2.5 studio-bin.mjs and installer fstudio shim + --uninstall preserve sibling hooks", () => {
  const helpRes = runNode(STUDIO_BIN, ["--help"], REPO_ROOT);
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /scaffold --stack/);

  const home = makeTempDir("studio-install-home");
  try {
    mkdirSync(join(home, ".gemini", "config"), { recursive: true });
    const hookFile = join(home, ".gemini", "config", "hooks.json");
    writeFileSync(hookFile, JSON.stringify({
      hooks: { SessionStart: [{ matcher: ".*", hooks: [{ type: "command", command: "echo user-sibling-hook" }] }] },
    }, null, 2), "utf8");

    const inst = runNode(INSTALL_CLI, ["--home", home, "--agent", "antigravity", "--no-antislop", "--no-stitch", "--json"], REPO_ROOT);
    assert.equal(inst.status, 0, inst.stderr);
    const instJson = JSON.parse(inst.stdout);
    assert.equal(instJson.cliShim.status, "installed");
    assert.ok(existsSync(join(home, ".local", "bin", "fstudio")));
    assert.ok(existsSync(join(home, ".gemini", "config", "plugins", "fullstack-studio")));

    const uninst = runNode(INSTALL_CLI, ["--home", home, "--agent", "antigravity", "--uninstall", "--json"], REPO_ROOT);
    assert.equal(uninst.status, 0, uninst.stderr);
    const uninstJson = JSON.parse(uninst.stdout);
    assert.equal(uninstJson.uninstall, true);
    assert.equal(existsSync(join(home, ".gemini", "config", "plugins", "fullstack-studio")), false);
    assert.equal(existsSync(join(home, ".local", "bin", "fstudio")), false);

    // Sibling user hook remains untouched
    const hooksAfter = readFileSync(hookFile, "utf8");
    assert.match(hooksAfter, /user-sibling-hook/);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("v2.5 Automated board.html UI syntax, Quick Search, Copy Prompts, and stale-approval smoke test", () => {
  const dir = makeTempDir("studio-board-smoke");
  try {
    assert.equal(runNode(STUDIO_CLI, ["init", "--name", "SmokeApp", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["epic", "add", "--id", "orders", "--name", "Orders", "--milestone", "1", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["subtask", "add", "--ref", "orders/api", "--title", "Create order API", "--layer", "backend", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["erd", "set-engine", "--engine", "MariaDB", "--reason", "VPS friendly", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["erd", "add-table", "--name", "orders", "--comment", "Customer orders", "--cols", "id:varchar:pk,total:decimal", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["adr", "add", "--title", "Use MariaDB", "--decision", "MariaDB 11", "--compact"], dir).status, 0);

    const paths = getPaths(dir);
    mkdirSync(paths.prototypesDir, { recursive: true });
    writeFileSync(join(paths.prototypesDir, "dashboard.html"), "<html><body>Dashboard v1</body></html>", "utf8");
    setPrototypeApproval(paths, "dashboard", true);
    writeFileSync(join(paths.prototypesDir, "checkout.html"), "<html><body>Checkout v1</body></html>", "utf8");
    setPrototypeApproval(paths, "checkout", true);
    writeFileSync(join(paths.prototypesDir, "checkout.html"), "<html><body>Checkout v2 edited</body></html>", "utf8");

    assert.equal(runNode(STUDIO_CLI, ["board", "--compact"], dir).status, 0);
    const html = readFileSync(paths.boardHtml, "utf8");

    // Verify required interactive controls exist
    assert.match(html, /id="quickSearchTriggerBtn"/);
    assert.match(html, /id="quickSearchBackdrop"/);
    assert.match(html, /id="copyBuildPromptBtn"/);
    assert.match(html, /id="copyTestPromptBtn"/);
    assert.match(html, /id="copyDesignPromptBtn"/);
    assert.match(html, /Changed · Re-approve/);
    assert.match(html, /"staleApproval":true/);

    // Extract embedded JSON payload + inline <script> and evaluate inside an isolated VM
    const dataMatch = /<script\b[^>]*id="studio-data"[^>]*>([\s\S]*?)<\/script>/i.exec(html);
    const embeddedDataJson = dataMatch ? dataMatch[1] : "{}";
    const scriptMatches = [...html.matchAll(/<script\b(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scriptMatches.length >= 1, "Expected inline script block in board.html");
    const scriptCode = scriptMatches[scriptMatches.length - 1][1];
    assert.doesNotThrow(() => new vm.Script(scriptCode, { filename: "board.inline.js" }));

    const noop = () => {};
    const makeEl = (textContent = "") => ({
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      dataset: {},
      style: {},
      value: "",
      innerHTML: "",
      textContent,
      setAttribute: noop,
      getAttribute: () => null,
      removeAttribute: noop,
      hasAttribute: () => false,
      addEventListener: noop,
      querySelector: () => null,
      querySelectorAll: () => [],
      focus: noop,
      select: noop,
    });
    const sandbox = {
      console,
      window: { innerWidth: 1280, addEventListener: noop, location: { protocol: "http:" }, matchMedia: () => ({ matches: false, addEventListener: noop }) },
      document: {
        documentElement: { setAttribute: noop, getAttribute: () => "dark" },
        getElementById: (id) => id === "studio-data" ? makeEl(embeddedDataJson) : makeEl(),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: noop,
        activeElement: null,
      },
      localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
      setTimeout: () => 0,
      clearTimeout: noop,
      setInterval: () => 0,
      clearInterval: noop,
      requestAnimationFrame: (fn) => fn(),
      fetch: async () => ({ ok: false, json: async () => ({}) }),
      EventSource: function () { this.close = noop; this.addEventListener = noop; },
      URL,
      navigator: {},
      HTMLElement: function () {},
    };
    const ctx = vm.createContext(sandbox);
    // Evaluate definitions without crashing on boot()
    vm.runInContext(scriptCode.replace(/\bboot\(\);\s*$/, ""), ctx);

    const qsHits = vm.runInContext('queryStudioIndex("order")', ctx);
    assert.ok(qsHits.some((h) => h.type === "Epic"), "Quick search should match Epics");
    assert.ok(qsHits.some((h) => h.type === "Task"), "Quick search should match Tasks");
    assert.ok(qsHits.some((h) => h.type === "ERD"), "Quick search should match ERD tables");

    const screenHits = vm.runInContext('queryStudioIndex("checkout")', ctx);
    assert.ok(screenHits.some((h) => h.type === "Screen" && h.sub.includes("Changed")), "Quick search should surface stale screen status");

    const designPrompt = vm.runInContext("buildDesignCanvasPrompt()", ctx);
    assert.match(designPrompt, /1-Anchor-Screen-First/);
    assert.match(designPrompt, /Screen 1/);

    const testPrompt = vm.runInContext("buildAutomatedTestPrompt()", ctx);
    assert.match(testPrompt, /mobile viewport/i);
    assert.match(testPrompt, /demo account/i);
    assert.match(testPrompt, /0\.0\.0\.0/);

    const buildPrompt = vm.runInContext("buildUniversalAgentPrompt(null)", ctx);
    assert.match(buildPrompt, /60-70%/);
    assert.match(buildPrompt, /handoff add/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 All plugin manifests align with Studio Prototype Canvas and token budgets stay green", () => {
  for (const rel of ["plugin.json", ".claude-plugin/plugin.json", ".codex-plugin/plugin.json", ".cursor-plugin/plugin.json"]) {
    const manifest = JSON.parse(readFileSync(join(REPO_ROOT, rel), "utf8"));
    assert.match(manifest.description, /Studio Prototype Canvas/);
    assert.match(manifest.description, /Quick Search/);
  }
  const checks = [
    ["rules/AGENTS.md", 1400],
    ["cursor-rules/fullstack-studio.mdc", 1500],
    ["skills/fullstack-studio/SKILL.md", 5800],
    ["skills/fullstack-studio/references/stage-1c-design.md", 6800],
    ["skills/fullstack-studio/references/stage-build.md", 6000],
    ["skills/fullstack-studio/references/stage-verify-release.md", 5500],
    ["README.md", 16000],
  ];
  for (const [rel, max] of checks) {
    const len = readFileSync(join(REPO_ROOT, rel), "utf8").length;
    assert.ok(len <= max, `${rel} exceeded budget: ${len} > ${max}`);
  }
});

function gitRun(cwd, args) {
  return spawnSync("git", args, { cwd, encoding: "utf8" });
}

test("v2.5 audit --staged blocks .env, secrets, read-only scope violations, and optional AI attribution", () => {
  const dir = makeTempDir("studio-audit-staged");
  try {
    assert.equal(runNode(STUDIO_CLI, ["init", "--name", "GuardApp", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["scope", "--init", "--compact"], dir).status, 0);
    assert.equal(runNode(STUDIO_CLI, ["scope", "--add-readonly", "prisma/schema.prisma", "--compact"], dir).status, 0);

    assert.equal(gitRun(dir, ["init"]).status, 0);
    assert.equal(gitRun(dir, ["config", "user.name", "Tester"]).status, 0);
    assert.equal(gitRun(dir, ["config", "user.email", "tester@example.com"]).status, 0);

    mkdirSync(join(dir, "prisma"), { recursive: true });
    writeFileSync(join(dir, ".env"), "APP_MODE=local\n", "utf8");
    writeFileSync(join(dir, "prisma", "schema.prisma"), "// locked\n", "utf8");
    const fakeTok = ["ghp", "1234567890abcdef1234567890abcdef1234"].join("_");
    writeFileSync(join(dir, "app.js"), `const token = "${fakeTok}";\n`, "utf8");
    assert.equal(gitRun(dir, ["add", ".env", "prisma/schema.prisma", "app.js"]).status, 0);

    const res = auditStaged(getPaths(dir), { noAiAttribution: false });
    assert.equal(res.ok, false);
    assert.ok(res.forbiddenFiles.some((f) => f.file === ".env"));
    assert.ok(res.scopeViolations.some((v) => v.file === "prisma/schema.prisma"));
    assert.ok(res.secretHits.some((s) => s.file === "app.js"));

    // Clean stage + commit with AI attribution trailer
    gitRun(dir, ["reset"]);
    writeFileSync(join(dir, "clean.js"), "export const ok = true;\n", "utf8");
    assert.equal(gitRun(dir, ["add", "clean.js"]).status, 0);
    assert.equal(gitRun(dir, ["commit", "-m", "feat: add clean\n\nCo-Authored-By: Claude <noreply@anthropic.com>"]).status, 0);
    assert.equal(auditStaged(getPaths(dir), { noAiAttribution: false }).ok, true);
    const strictAttr = auditStaged(getPaths(dir), { noAiAttribution: true });
    assert.equal(strictAttr.ok, false);
    assert.ok(strictAttr.attributionHits.length >= 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 audit --freshness detects stale .studio state relative to newer source commit", () => {
  const dir = makeTempDir("studio-audit-freshness");
  try {
    assert.equal(runNode(STUDIO_CLI, ["init", "--name", "FreshApp", "--compact"], dir).status, 0);
    assert.equal(gitRun(dir, ["init"]).status, 0);
    assert.equal(gitRun(dir, ["config", "user.name", "Tester"]).status, 0);
    assert.equal(gitRun(dir, ["config", "user.email", "tester@example.com"]).status, 0);
    writeFileSync(join(dir, "index.js"), "console.log(1);\n", "utf8");
    assert.equal(gitRun(dir, ["add", "index.js"]).status, 0);
    // Commit with timestamp safely in the future (> 300s newer than .studio/)
    const futureEnv = {
      ...process.env,
      GIT_AUTHOR_DATE: "2099-01-01T00:00:00Z",
      GIT_COMMITTER_DATE: "2099-01-01T00:00:00Z",
    };
    assert.equal(spawnSync("git", ["commit", "-m", "feat: source ahead"], { cwd: dir, env: futureEnv, encoding: "utf8" }).status, 0);

    const staleRes = auditFreshness(getPaths(dir));
    assert.equal(staleRes.stale, true);
    assert.equal(staleRes.ok, false);
    assert.match(staleRes.recommendation, /workflow scan/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 verifyPluginIntegrity validates MANIFEST.sha256 and detects modified plugin files", () => {
  const rootCheck = verifyPluginIntegrity(REPO_ROOT);
  assert.equal(rootCheck.checked, true);
  assert.equal(rootCheck.ok, true, `Modified: ${rootCheck.modified.join(", ")} Missing: ${rootCheck.missing.join(", ")}`);
  assert.ok(rootCheck.totalFiles >= 20);

  const tmpPlugin = makeTempDir("studio-integrity-tamper");
  try {
    writeFileSync(join(tmpPlugin, "a.txt"), "hello\n", "utf8");
    const manifestLine = readFileSync(join(REPO_ROOT, "MANIFEST.sha256"), "utf8").split(/\r?\n/)[0];
    const [hash, rel] = manifestLine.split(/\s+/);
    const full = join(tmpPlugin, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(join(tmpPlugin, "MANIFEST.sha256"), `${hash}  ${rel}\n`, "utf8");
    writeFileSync(full, "tampered-content\n", "utf8");
    const bad = verifyPluginIntegrity(tmpPlugin);
    assert.equal(bad.ok, false);
    assert.deepEqual(bad.modified, [rel]);
  } finally {
    rmSync(tmpPlugin, { recursive: true, force: true });
  }
});

test("v2.5 init --scenario upgrade records scenario cleanly in .studio/tasks.json", () => {
  const dir = makeTempDir("studio-init-scenario");
  try {
    const r = runNode(STUDIO_CLI, ["init", "--name", "UpgradeApp", "--scenario", "upgrade", "--compact"], dir);
    assert.equal(r.status, 0, r.stderr);
    const tasks = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    assert.equal(tasks.scenario, "upgrade");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("v2.5 INSTALL-FOR-AGENTS.md and SKILL.md working modes are present", () => {
  const installGuide = readFileSync(join(REPO_ROOT, "INSTALL-FOR-AGENTS.md"), "utf8");
  assert.match(installGuide, /approves the plan/i);
  assert.match(installGuide, /--verify-integrity/);
  const skill = readFileSync(join(REPO_ROOT, "skills", "fullstack-studio", "SKILL.md"), "utf8");
  assert.match(skill, /Working Modes/);
  assert.match(skill, /Discussion/);
  assert.match(skill, /Analysis Only/);
  assert.match(skill, /Execution/);
  assert.match(skill, /Autopilot/);
});
