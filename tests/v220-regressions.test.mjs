import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");
const INSTALL_SCRIPT = join(REPO_ROOT, "scripts", "install.mjs");

function makeTempDir(prefix) {
  const dir = join(tmpdir(), `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runStudio(cwd, args) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("v2.2.0 techstack templates & apply-template support rust-hybrid + mariadb and nextjs + postgresql", () => {
  const dir = makeTempDir("studio-v220-stack");
  try {
    runStudio(dir, ["init", "--name", "StackApp", "--compact"]);
    const list = JSON.parse(runStudio(dir, ["techstack", "templates", "--json"]));
    assert.equal(list.stacks.length, 5);
    assert.ok(list.stacks.some((s) => s.id === "rust-hybrid"));
    assert.ok(list.stacks.some((s) => s.id === "rust-pure"));
    assert.ok(list.databases.some((d) => d.id === "mariadb"));

    const rustMaria = JSON.parse(runStudio(dir, ["techstack", "apply-template", "--stack", "rust-hybrid", "--db", "mariadb", "--json"]));
    assert.equal(rustMaria.templateId, "rust-hybrid");
    assert.equal(rustMaria.databaseEngine, "mariadb");
    assert.ok(rustMaria.layers.some((l) => l.id === "database" && l.items.some((i) => /MariaDB/i.test(i.name))));
    assert.ok(rustMaria.layers.some((l) => l.id === "backend" && l.items.some((i) => /Axum/i.test(i.name))));

    const nextPg = JSON.parse(runStudio(dir, ["techstack", "apply-template", "--stack", "nextjs-fullstack", "--db", "postgresql", "--json"]));
    assert.equal(nextPg.templateId, "nextjs-fullstack");
    assert.equal(nextPg.databaseEngine, "postgresql");
    assert.ok(nextPg.layers.some((l) => l.id === "database" && l.items.some((i) => /PostgreSQL/i.test(i.name))));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.2.0 prd --diff and Multi-Plan archive/new preserve history without deleting Plan 1", () => {
  const dir = makeTempDir("studio-v220-plan");
  try {
    runStudio(dir, ["init", "--name", "PlanApp", "--compact"]);
    runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core", "--compact"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/init", "--title", "Init", "--layer", "backend", "--compact"]);

    const diffBefore = JSON.parse(runStudio(dir, ["prd", "--diff", "--json"]));
    assert.equal(diffBefore.ok, true);

    const created = JSON.parse(runStudio(dir, ["plan", "new", "--name", "Phase 2 Expansion", "--json"]));
    assert.equal(created.ok, true);
    assert.equal(created.archived.planNumber, 1);
    assert.equal(created.active.planNumber, 2);
    assert.ok(existsSync(join(dir, ".studio", "plans", "plan-1", "PRD.md")));
    assert.ok(existsSync(join(dir, ".studio", "plans", "plan-1", "tasks.json")));

    const plans = JSON.parse(runStudio(dir, ["plan", "list", "--json"]));
    assert.equal(plans.active.planNumber, 2);
    assert.equal(plans.archived.length, 1);
    assert.equal(plans.archived[0].taskCount, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.2.0 Studio Prototype Canvas provider, tokens.css sync, approval, and board UI controls", () => {
  const dir = makeTempDir("studio-v220-canvas");
  try {
    runStudio(dir, ["init", "--name", "CanvasApp", "--design-provider", "canvas", "--compact"]);
    runStudio(dir, ["design", "--init", "--compact"]);

    const syncRes = JSON.parse(runStudio(dir, ["design", "--sync-tokens", "--json"]));
    assert.equal(syncRes.ok, true);
    assert.ok(existsSync(join(dir, ".studio", "prototypes", "tokens.css")));
    assert.ok(existsSync(join(dir, ".studio", "prototypes", "shell.css")));
    assert.ok(existsSync(join(dir, ".studio", "prototypes", "manifest.json")));

    writeFileSync(
      join(dir, ".studio", "prototypes", "dashboard.html"),
      '<!doctype html><html><head><link rel="stylesheet" href="tokens.css"></head><body><h1>Dashboard</h1></body></html>\n',
      "utf8",
    );
    const appRes = JSON.parse(runStudio(dir, ["design", "--approve-screen", "dashboard", "--json"]));
    assert.equal(appRes.ok, true);
    assert.equal(appRes.approved, true);

    runStudio(dir, ["design", "--provider", "foldline", "--compact"]);
    runStudio(dir, ["board", "--compact"]);

    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.ok(html.includes("proto-canvas-stage"));
    assert.ok(html.includes("proto-artboard"));
    assert.ok(html.includes("proto-artboard-label"));
    assert.ok(html.includes("protoCanvasStage"));
    assert.ok(html.includes("canvasZoomFitBtn"));
    assert.ok(html.includes("canvasAutoAlignBtn"));
    assert.ok(html.includes("proto-tool-dock"));
    assert.ok(html.includes("proto-minimap"));
    assert.ok(html.includes("togglePrdDiffBtn"));
    assert.ok(html.includes("togglePrdEditBtn"));
    assert.ok(html.includes("saveDesignTokensBtn"));
    assert.ok(html.includes("copyBuildPromptBtn"));
    assert.ok(html.includes("copyTaskPromptBtn"));
    assert.ok(html.includes("buildUniversalAgentPrompt"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.2.1 canvas provider prioritizes .studio/prototypes/ over .stitch/designs/ and injects tokens.css", () => {
  const dir = makeTempDir("studio-v221-dedupe");
  try {
    runStudio(dir, ["init", "--name", "DedupeApp", "--design-provider", "canvas", "--compact"]);
    runStudio(dir, ["design", "--init", "--compact"]);
    runStudio(dir, ["design", "--sync-tokens", "--compact"]);

    writeFileSync(
      join(dir, ".studio", "prototypes", "01-login.html"),
      "<!doctype html><html><head><title>Login</title></head><body><h1>Local Login</h1></body></html>\n",
      "utf8",
    );
    mkdirSync(join(dir, ".stitch", "designs"), { recursive: true });
    writeFileSync(
      join(dir, ".stitch", "designs", "index.json"),
      JSON.stringify({
        projectId: "p-1",
        screens: [{ id: "st-login", title: "Login", deviceType: "DESKTOP", htmlFile: ".stitch/designs/st-login.html" }],
      }, null, 2),
      "utf8",
    );
    writeFileSync(
      join(dir, ".stitch", "designs", "st-login.html"),
      "<!doctype html><html><head><title>Stitch Login</title></head><body><h1>Old Stitch</h1></body></html>\n",
      "utf8",
    );

    runStudio(dir, ["board", "--compact"]);
    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.ok(html.includes("data-studio-tokens"));
    assert.ok(html.includes("Local Login"));
    assert.equal(html.includes("Old Stitch"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.2.0 index --changed incremental scan and next phaseCheckpoint boundary", () => {
  const dir = makeTempDir("studio-v220-idx-cp");
  try {
    runStudio(dir, ["init", "--name", "CpApp", "--compact"]);
    mkdirSync(join(dir, "apps", "web"), { recursive: true });
    mkdirSync(join(dir, "packages", "shared"), { recursive: true });
    writeFileSync(join(dir, "apps", "web", "app.js"), "export const a = 1;\n", "utf8");
    writeFileSync(join(dir, "packages", "shared", "util.js"), "export const u = 2;\n", "utf8");

    const idx = JSON.parse(runStudio(dir, ["index", "--changed", "--json"]));
    assert.equal(idx.isMonorepo, true);
    assert.ok(idx.recommendedWikiPages.includes("03-package-overview.md"));

    runStudio(dir, ["epic", "add", "--id", "ui", "--name", "UI", "--compact"]);
    runStudio(dir, ["subtask", "add", "--ref", "ui/proto", "--title", "Proto", "--layer", "prototype", "--files", "p.html", "--compact"]);
    runStudio(dir, ["subtask", "add", "--ref", "ui/fe", "--title", "FE", "--layer", "frontend", "--files", "f.tsx", "--compact"]);
    runStudio(dir, ["start", "ui/proto", "--compact"]);
    runStudio(dir, ["complete", "ui/proto", "--test-proof", "Approved prototype", "--compact"]);

    const nextRes = JSON.parse(runStudio(dir, ["next", "--json"]));
    assert.equal(nextRes.task.ref, "ui/fe");
    assert.equal(nextRes.phaseCheckpoint.crossed, true);
    assert.equal(nextRes.phaseCheckpoint.requiresReview, true);
    assert.equal(nextRes.phaseCheckpoint.fromPhase, "prototype");
    assert.equal(nextRes.phaseCheckpoint.toPhase, "frontend");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.2.0 installer copyTree prunes stale files while preserving skipped directories", () => {
  const fakeHome = makeTempDir("studio-v220-home");
  try {
    const pluginDest = join(fakeHome, ".gemini", "config", "plugins", "fullstack-studio");
    mkdirSync(join(pluginDest, "skills", "fullstack-studio", "references"), { recursive: true });
    mkdirSync(join(pluginDest, ".studio"), { recursive: true });
    writeFileSync(join(pluginDest, "skills", "fullstack-studio", "references", "obsolete-removed.md"), "stale\n", "utf8");
    writeFileSync(join(pluginDest, ".studio", "keep.json"), "{}\n", "utf8");

    execFileSync(process.execPath, [INSTALL_SCRIPT, "--agent", "antigravity", "--home", fakeHome, "--no-antislop", "--no-stitch", "--json"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });

    assert.equal(existsSync(join(pluginDest, "skills", "fullstack-studio", "references", "obsolete-removed.md")), false);
    assert.equal(existsSync(join(pluginDest, ".studio", "keep.json")), true);
  } finally {
    rmSync(fakeHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
