import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseFlags } from "../skills/fullstack-studio/scripts/lib/common.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");
const HOOK_SCRIPT = join(SKILL_DIR, "scripts", "auto-watch-hook.mjs");
const INSTALL_SCRIPT = join(REPO_ROOT, "scripts", "install.mjs");

function makeTempDir(prefix) {
  const dir = join(tmpdir(), `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runStudio(cwd, args, envExtra = {}) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    env: { ...process.env, ...envExtra },
    encoding: "utf8",
  });
}

function runStudioExpectFail(cwd, args, envExtra = {}) {
  try {
    runStudio(cwd, args, envExtra);
  } catch (err) {
    return String(err.stderr || err.stdout || err.message || "");
  }
  throw new Error(`Expected studio.mjs ${args.join(" ")} to fail, but it succeeded.`);
}

function httpRequest(url, options = {}) {
  return new Promise((done, reject) => {
    const target = new URL(url);
    const req = http.request({
      hostname: target.hostname,
      port: Number(target.port),
      path: `${target.pathname}${target.search}`,
      method: options.method || "GET",
      headers: options.headers || {},
    }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d) => { body += d; });
      res.on("end", () => done({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

function getAvailablePort() {
  return new Promise((done, reject) => {
    const srv = http.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 4199;
      srv.close(() => done(port));
    });
    srv.on("error", reject);
  });
}

test("Fullstack Studio core CLI lifecycle, board.html hardening, and security checks", async () => {
  const testDir = makeTempDir("studio-core");
  try {
    runStudio(testDir, ["init", "--name", "Demo Store"]);
    const studioOut = join(testDir, ".studio");

    for (const f of ["PRD.md", "tasks.json", "techstack.json", "erd.json", "ERD.md", "lessons.json", "LESSONS.md", "ROADMAP.md", "BOARD.md", "board.html"]) {
      assert.ok(existsSync(join(studioOut, f)), `Missing initialized file: ${f}`);
    }
    // Clean new-project init must NOT seed sample techstack layers or ERD tables unless --with-samples is passed
    const cleanTs = JSON.parse(readFileSync(join(studioOut, "techstack.json"), "utf8"));
    const cleanErd = JSON.parse(readFileSync(join(studioOut, "erd.json"), "utf8"));
    assert.equal(cleanTs.layers.length, 0, "Clean init must scaffold empty techstack layers");
    assert.equal(cleanErd.tables.length, 0, "Clean init must scaffold empty erd tables");
    for (const forbidden of ["flow.json", "FLOW.md"]) {
      assert.ok(!existsSync(join(studioOut, forbidden)), `Forbidden file should not exist: ${forbidden}`);
    }

    copyFileSync(join(SKILL_DIR, "resources", "techstack-schema.json"), join(studioOut, "techstack.json"));
    copyFileSync(join(SKILL_DIR, "resources", "erd-schema.json"), join(studioOut, "erd.json"));
    copyFileSync(join(SKILL_DIR, "resources", "tasks-schema.json"), join(studioOut, "tasks.json"));
    mkdirSync(join(testDir, ".stitch", "designs"), { recursive: true });
    writeFileSync(join(testDir, ".stitch", "designs", "screen-1.html"), "<!doctype html><html><body><h1>Demo Screen</h1></body></html>", "utf8");
    writeFileSync(join(testDir, ".stitch", "metadata.json"), JSON.stringify({
      projectId: "p-1",
      projectUrl: "javascript:alert(1)",
      screens: [{ id: "screen-1", title: "Login", deviceType: "MOBILE", width: 390, height: 844 }],
    }), "utf8");

    runStudio(testDir, ["validate"]);
    runStudio(testDir, ["roadmap"]);
    runStudio(testDir, ["start", "authentication/stitch-login-design"]);
    runStudio(testDir, ["fail", "authentication/stitch-login-design", "Simulated initial error"]);
    runStudio(testDir, ["retry", "authentication/stitch-login-design", "--note", "Fixed schema and retried"]);
    runStudio(testDir, ["complete", "authentication/stitch-login-design", "--note", "OK after retry"]);
    runStudio(testDir, [
      "lesson", "add",
      "--phase", "1",
      "--category", "mistake",
      "--summary", "Always test automatic retry on failure",
      "--action", "Run retry back to In Progress and fix root cause",
      "--scope", "global",
      "--synced",
    ]);
    runStudio(testDir, ["status"]);
    runStudio(testDir, ["board"]);

    const html = readFileSync(join(studioOut, "board.html"), "utf8");
    for (const marker of [
      "view-roadmap", "view-workflow", "view-techstack", "view-erd", "view-kanban", "view-design",
      "roadmapAutoAlign", "workflowAutoAlign", "techStackAutoAlign", "erdAutoAlign", "techFlowMove", "wire-flow",
      "erd-wire-flow", "brand-logo-svg", "brandLogoBtn", "brand-title-row", "fs-layer-top", "computeErdClusters",
      "VIEW_KEY", "key-pk\">PK</span> Primary Key",
      "wf-node", "flow-node", "wfRunFlowBtn", "setAttribute(\"sandbox\", \"allow-scripts\")", "safeHttpUrl",
      "kCardMove", "sidebarExpandBtn", "sidebarRail", "renderSidebarRail", "icon-only", "subagentMonitor", "liveStatusBtn", "EventSource", "/api/events",
      "prd-toc", "prd-note-btn", "prd-inline-note-editor", "prd-version-bar", "prd-ver-select", "prdVersionSelect", "prdVersions", "appVersion", "doc-hl", "countPrdMatches",
      "design-sync-banner", "design-filter-bar", "design-swatches", "design-toc",
      "designModalPrev", "designModalNext", "design-note-btn", "countDesignMatches",
      "roadmap-matrix", "rm-phase-card", "rm-cell-empty", "rev-chip", "selectedRoadmapStatus",
      "drawerFeatPrd", "countRoadmapMatches", "countWorkflowMatches", "countTechStackMatches",
      "swarm-arena", "swarm-core-btn", "swarm-agent-node", "crewCoordinator", "crew-roster-grid", "renderCrewCharacterSvg", "rbot-svg", "rbotBob", "drawCrewBeams",
      "erdSqlBtn", "erdFilter", "filterWorker", "filterKind", "countErdMatches", "countKanbanMatches",
      "<main class=\"main\" id=\"mainContent\"", "<h1 class=\"brand-title\"", "skip-link", ":focus-visible",
      "aria-live=\"polite\"", "pointerdown", "touch-action: none", "sidebarBackdrop",
      "motionToggleBtn", "sidebar-motion-btn", "sidebar-top-actions", "detailLensBtn", "helpBtn", "sseErrorBanner", "draftNotesMap",
      "cssEscapeAttr", "table-scroll", "search-active-banner", "mergeWorkspaceNotes", "/api/notes", "indexProgress",
      "sidebarTocTree", "toc-tree", "sidebar-bottom-panel", "renderSidebarToc",
      "Project Contents", "Codebase Wiki", "Kanban Sub-tasks", "Deploy Tasks",
      "radial-gradient(circle, var(--canvas-dot)", "#1b1b22",
    ]) {
      assert.ok(html.includes(marker), `board.html missing required marker: ${marker}`);
    }
    assert.ok(!html.includes("allow-same-origin"), "board.html iframe sandbox must NOT include allow-same-origin");
    assert.ok(!html.includes(">App v"), "PRD version bar must not render redundant App v badge");
    assert.ok(!html.includes("prd-version-pills"), "PRD version selector must use compact dropdown instead of pill buttons");
    for (const removed of [
      "view-sdlc", "view-flow", "view-review", "sdlcModeSwitch", "flowCols", "reviewContainer",
      "erd-col-desc", "erd-card-foot", ".worker-card {", "crewFloat", "crewBlink",
      "kDoingPulse", "liveBeacon", "border-left-width: 4px",
      "canvas-hint", "ts-source-badge", "sidebarFoot", "Synced locally from",
      "loaded automatically from the", "more recently than",
      "PRD Completeness Check", "layer-badges", "Live Sync Ready", "File-Lock Guard Ready", "active specialists",
    ]) {
      assert.ok(!html.includes(removed), `board.html still contains removed marker: ${removed}`);
    }
    const htmlWithoutJson = html.replace(/<script id="studio-data" type="application\/json">[\s\S]*?<\/script>/, "");
    assert.ok(!htmlWithoutJson.includes("n8n-style"), "board.html UI template must not contain cloned n8n-style phrasing");
    assert.ok(!htmlWithoutJson.includes("\u2014") && !htmlWithoutJson.includes("&mdash;"), "board.html UI template must not contain em-dash characters");

    const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
    const mainScript = scripts.find((m) => !m[0].includes('type="application/json"'));
    assert.ok(mainScript, "Missing inline main <script> in board.html");
    const extractedJs = join(testDir, "extracted-board-check.mjs");
    writeFileSync(extractedJs, mainScript[1], "utf8");
    execFileSync(process.execPath, ["--check", extractedJs], { encoding: "utf8" });

    // Parallel batch + file-collision guard
    const tasksFile = join(studioOut, "tasks.json");
    const tData = JSON.parse(readFileSync(tasksFile, "utf8"));
    tData.tasks.push(
      { ref: "authentication/parallel-worker-a", title: "Parallel A", feature: "authentication", phase: 1, layer: "frontend", position: 2, status: "todo", files: ["src/a.tsx"], acceptanceCriteria: ["A"], log: [] },
      { ref: "authentication/parallel-worker-b", title: "Parallel B", feature: "authentication", phase: 1, layer: "frontend", position: 3, status: "todo", files: ["src/b.tsx"], acceptanceCriteria: ["B"], log: [] },
      { ref: "authentication/parallel-worker-conflict", title: "Conflict C", feature: "authentication", phase: 1, layer: "frontend", position: 4, status: "todo", files: ["src/b.tsx"], acceptanceCriteria: ["C"], log: [] },
    );
    writeFileSync(tasksFile, JSON.stringify(tData, null, 2) + "\n", "utf8");

    const batchJson = JSON.parse(runStudio(testDir, ["next", "--parallel", "--json"]));
    const batchRefs = (batchJson.batch || []).map((t) => t.ref);
    assert.ok(batchRefs.includes("authentication/parallel-worker-a"));
    assert.ok(batchRefs.includes("authentication/parallel-worker-b"));
    assert.ok(!batchRefs.includes("authentication/parallel-worker-conflict"));

    runStudio(testDir, ["start", "authentication/parallel-worker-a", "--parallel", "--agent", "worker-1"]);
    const parallelHtml = readFileSync(join(studioOut, "board.html"), "utf8");
    assert.ok(parallelHtml.includes("worker-1"));
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Watch server health, SSE updates, traversal/malformed URL defenses, and stop command", async () => {
  const testDir = makeTempDir("studio-watch");
  let child = null;
  try {
    runStudio(testDir, ["init", "--name", "Watch Demo"]);
    mkdirSync(join(testDir, ".stitch", "designs"), { recursive: true });
    mkdirSync(join(testDir, ".stitch", "designs-evil"), { recursive: true });
    writeFileSync(join(testDir, ".stitch", "designs", "ok.html"), "<h1>OK</h1>", "utf8");
    writeFileSync(join(testDir, ".stitch", "designs-evil", "secret.txt"), "TOP_SECRET", "utf8");

    const watchPort = await getAvailablePort();
    child = spawn(process.execPath, [STUDIO_SCRIPT, "watch", "--port", String(watchPort)], {
      cwd: testDir,
      stdio: ["ignore", "pipe", "pipe"],
    });

    await new Promise((done, reject) => {
      const timer = setTimeout(() => reject(new Error("Watch startup timeout")), 6000);
      child.stdout.on("data", (chunk) => {
        if (String(chunk).includes("LIVE WATCH SERVER")) {
          clearTimeout(timer);
          done();
        }
      });
    });

    const healthRes = await httpRequest(`http://127.0.0.1:${watchPort}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = JSON.parse(healthRes.body);
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.shutdownToken, undefined);

    const statusRunning = JSON.parse(runStudio(testDir, ["watch", "--status", "--json"]));
    assert.equal(statusRunning.running, true);
    assert.equal(statusRunning.port, watchPort);

    // Security: malformed URI sequence must return 400 and keep server alive
    const badUriRes = await httpRequest(`http://127.0.0.1:${watchPort}/.stitch/designs/%E0%A4%A`);
    assert.equal(badUriRes.status, 400);

    // Security: sibling prefix directory traversal must return 404
    const traversalRes = await httpRequest(`http://127.0.0.1:${watchPort}/.stitch/designs/%2e%2e/designs-evil/secret.txt`);
    assert.equal(traversalRes.status, 404);

    // Valid design file must return 200 with sandbox CSP + security headers
    const validRes = await httpRequest(`http://127.0.0.1:${watchPort}/.stitch/designs/ok.html`);
    assert.equal(validRes.status, 200);
    assert.ok(String(validRes.headers["content-security-policy"] || "").includes("sandbox allow-scripts"));
    assert.equal(validRes.headers["x-content-type-options"], "nosniff");

    // Security: invalid Host header must return 403
    const badHostRes = await new Promise((done, reject) => {
      const req = http.request({
        hostname: "127.0.0.1",
        port: watchPort,
        path: "/api/health",
        method: "GET",
        headers: { Host: "evil.example:4173" },
      }, (res) => {
        res.resume();
        done(res.statusCode);
      });
      req.on("error", reject);
      req.end();
    });
    assert.equal(badHostRes, 403);

    // Two-way Live Watch notes API (`POST /api/notes` -> `.studio/notes.json` -> `studio.mjs notes --json`)
    const postNoteRes = await new Promise((done, reject) => {
      const bodyStr = JSON.stringify({ key: "prd:sec-overview", label: "PRD Overview", text: "Clarify KPI metric targets" });
      const req = http.request({
        hostname: "127.0.0.1",
        port: watchPort,
        path: "/api/notes",
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(bodyStr) },
      }, (res) => {
        let b = "";
        res.on("data", (c) => { b += c; });
        res.on("end", () => done({ status: res.statusCode, body: JSON.parse(b) }));
      });
      req.on("error", reject);
      req.write(bodyStr);
      req.end();
    });
    assert.equal(postNoteRes.status, 200);
    assert.equal(postNoteRes.body.ok, true);
    assert.equal(postNoteRes.body.count, 1);
    const cliNotes = JSON.parse(runStudio(testDir, ["notes", "--json"]));
    assert.equal(cliNotes.total, 1);
    assert.equal(cliNotes.entries["prd:sec-overview"].text, "Clarify KPI metric targets");

    // SSE real-time push
    await new Promise((done, reject) => {
      const timeout = setTimeout(() => reject(new Error("SSE timeout")), 6000);
      const req = http.get(`http://127.0.0.1:${watchPort}/api/events`, (res) => {
        let buf = "";
        let triggered = false;
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          buf += chunk;
          if (!triggered && buf.includes("event: connected")) {
            triggered = true;
            runStudio(testDir, ["init", "--name", "Watch Demo Updated", "--force"]);
          }
          if (buf.includes("event: state")) {
            clearTimeout(timeout);
            req.destroy();
            done();
          }
        });
      });
      req.on("error", (err) => {
        if (err.code !== "ECONNRESET") reject(err);
      });
    });

    // Stop cleanly via CLI stop command
    const stopOut = JSON.parse(runStudio(testDir, ["stop", "--json"]));
    assert.equal(stopOut.status, "stopped");
    assert.equal(stopOut.stopped, true);
    assert.ok(!existsSync(join(testDir, ".studio", ".watch.json")), ".watch.json should be removed on stop");

    const statusAfterStop = JSON.parse(runStudio(testDir, ["watch", "--status", "--json"]));
    assert.equal(statusAfterStop.running, false);
  } finally {
    if (child && !child.killed) {
      try { child.kill(); } catch {}
    }
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Multi-platform plugins, hooks, stale lock recovery, and SKILL.md boundaries", async () => {
  const testDir = makeTempDir("studio-hooks");
  const lockPath = join(testDir, ".studio", ".watch.json");
  const hookEnv = { ...process.env, FULLSTACK_STUDIO_NO_OPEN: "1" };

  try {
    const skillMd = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
    const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skillMd);
    assert.ok(fmMatch && fmMatch[1].includes("name: fullstack-studio") && fmMatch[1].includes("[Fullstack Studio]") && fmMatch[1].includes("Do not use for"));

    const pkgJson = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8"));
    assert.equal(pkgJson.bin?.["fullstack-studio"], "./scripts/install.mjs");

    const agManifest = JSON.parse(readFileSync(join(REPO_ROOT, "plugin.json"), "utf8"));
    assert.equal(agManifest.name, "fullstack-studio");
    assert.equal(agManifest.version, pkgJson.version);
    assert.equal(agManifest.logo, "assets/logo.svg");

    const rulesText = readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8");
    assert.ok(!rulesText.startsWith("---"), "Antigravity rules/AGENTS.md must not start with YAML frontmatter");

    const claudeManifest = JSON.parse(readFileSync(join(REPO_ROOT, ".claude-plugin", "plugin.json"), "utf8"));
    assert.equal(claudeManifest.name, "fullstack-studio");
    assert.equal(claudeManifest.version, pkgJson.version);
    assert.equal(claudeManifest.hooks, "./hooks/claude-hooks.json");
    assert.ok(!existsSync(join(REPO_ROOT, "hooks", "hooks.json")), "hooks/hooks.json must not coexist with Antigravity root hooks.json");

    const claudeHooks = JSON.parse(readFileSync(join(REPO_ROOT, "hooks", "claude-hooks.json"), "utf8"));
    assert.ok(claudeHooks.hooks.SessionStart[0].hooks[0].command.includes("${CLAUDE_PLUGIN_ROOT}"));

    const codexManifest = JSON.parse(readFileSync(join(REPO_ROOT, ".codex-plugin", "plugin.json"), "utf8"));
    assert.equal(codexManifest.version, pkgJson.version);
    assert.equal(codexManifest.extensions?.["com.openai"]?.hooks, "./hooks/codex-hooks.json");

    const cursorManifest = JSON.parse(readFileSync(join(REPO_ROOT, ".cursor-plugin", "plugin.json"), "utf8"));
    assert.equal(cursorManifest.version, pkgJson.version);

    const codexMarketplace = JSON.parse(readFileSync(join(REPO_ROOT, ".agents", "plugins", "marketplace.json"), "utf8"));
    assert.equal(codexMarketplace.plugins?.[0]?.name, "fullstack-studio");

    const codexHooks = JSON.parse(readFileSync(join(REPO_ROOT, "hooks", "codex-hooks.json"), "utf8"));
    assert.ok(codexHooks.hooks.SessionStart[0].hooks[0].command.includes("${CODEX_PLUGIN_ROOT}"));

    const cursorHooks = JSON.parse(readFileSync(join(REPO_ROOT, "hooks", "cursor-hooks.json"), "utf8"));
    assert.equal(cursorHooks.version, 1);
    assert.ok(cursorHooks.hooks.sessionStart[0].command.includes("${CURSOR_PLUGIN_ROOT}"));

    runStudio(testDir, ["init", "--name", "Hook Demo"]);

    // Simulate stale .watch.json (pointing to dead/invalid port) and ensure auto-watch-hook recovers cleanly
    writeFileSync(lockPath, JSON.stringify({
      pid: process.pid,
      port: 59999,
      url: "http://127.0.0.1:59999",
      root: testDir,
    }), "utf8");

    const hookOut1 = JSON.parse(execFileSync(process.execPath, [HOOK_SCRIPT], {
      input: JSON.stringify({ workspacePaths: [testDir], cwd: testDir }),
      env: hookEnv,
      encoding: "utf8",
    }));
    const md1 = hookOut1?.injectSteps?.[0]?.systemMessage?.metadata?.user_markdown || "";
    assert.ok(md1.includes("http://127.0.0.1:"), `Expected fresh watch URL after stale lock recovery, got: ${JSON.stringify(hookOut1)}`);

    const activeLock = JSON.parse(readFileSync(lockPath, "utf8"));
    assert.notEqual(activeLock.port, 59999);

    // Second invocation on Claude/Codex/Cursor reuses healthy server without spawning duplicate
    const claudeOut = JSON.parse(execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "claude"], {
      input: JSON.stringify({ cwd: testDir, hook_event_name: "SessionStart", session_id: "s1" }),
      env: hookEnv,
      encoding: "utf8",
    }));
    assert.ok(claudeOut.systemMessage.includes("already running"));
    assert.equal(claudeOut.hookSpecificOutput?.hookEventName, "SessionStart");
    assert.ok(claudeOut.hookSpecificOutput?.additionalContext?.includes("already running"));

    // CLAUDE_PROJECT_DIR env fallback when hook input JSON is empty
    const claudeEnvFallbackOut = JSON.parse(execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "claude"], {
      input: "{}",
      env: { ...hookEnv, CLAUDE_PROJECT_DIR: testDir },
      encoding: "utf8",
    }));
    assert.ok(claudeEnvFallbackOut.hookSpecificOutput?.additionalContext?.includes("already running"));

    const cursorOut = JSON.parse(execFileSync(process.execPath, [HOOK_SCRIPT, "--platform", "cursor"], {
      input: JSON.stringify({ workspace_roots: [testDir], hook_event_name: "sessionStart" }),
      env: hookEnv,
      encoding: "utf8",
    }));
    assert.ok(cursorOut.additional_context.includes("already running"));

    runStudio(testDir, ["stop"]);
  } finally {
    if (existsSync(lockPath)) {
      try {
        const leftover = JSON.parse(readFileSync(lockPath, "utf8"));
        if (leftover?.pid && leftover.pid !== process.pid) process.kill(leftover.pid);
      } catch {}
    }
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Dependency doctor false-positive guard and setup across Antigravity, Cursor, Claude, and Codex", () => {
  const testDir = makeTempDir("studio-doctor");
  try {
    const tmpHook = join(testDir, "hooks-test.json");
    writeFileSync(tmpHook, JSON.stringify({ "other-hook": { SessionStart: [{ type: "command", command: "echo ok", timeout: 2 }] } }), "utf8");
    const hookInstall = JSON.parse(runStudio(testDir, ["setup", "--hooks-file", tmpHook, "--json"]));
    assert.equal(hookInstall.action, "installed");
    const hookRemove = JSON.parse(runStudio(testDir, ["setup", "--remove", "--hooks-file", tmpHook, "--json"]));
    assert.equal(hookRemove.action, "removed");
    assert.ok(JSON.parse(readFileSync(tmpHook, "utf8"))["other-hook"]);

    // False positive guard: STITCH_API_KEY env var alone must NOT mark Stitch MCP configured in editor files
    const emptyMcp = join(testDir, "empty-mcp.json");
    writeFileSync(emptyMcp, JSON.stringify({ mcpServers: {} }), "utf8");
    const docEnvOnly = JSON.parse(runStudio(testDir, ["doctor", "--mcp-file", emptyMcp, "--json"], { STITCH_API_KEY: "dummy-env-only" }));
    assert.equal(docEnvOnly.stitchMcp.configured, false);
    assert.equal(docEnvOnly.stitchMcp.envKeyPresent, true);

    // Claude target setup & doctor detection
    const claudeFile = join(testDir, "claude.json");
    writeFileSync(claudeFile, JSON.stringify({ theme: "dark", mcpServers: { other: { url: "https://example.invalid" } } }), "utf8");
    const claudeSetupRaw = runStudio(testDir, ["setup", "--with-stitch", "--stitch-target", "claude", "--mcp-file", claudeFile, "--json"], { STITCH_API_KEY: "dummy-claude-secret" });
    assert.ok(!claudeSetupRaw.includes("dummy-claude-secret"), "Claude setup leaked API key to stdout");
    const claudeSaved = JSON.parse(readFileSync(claudeFile, "utf8"));
    assert.equal(claudeSaved.theme, "dark");
    assert.ok(claudeSaved.mcpServers.other);
    assert.equal(claudeSaved.mcpServers.stitch.type, "http");
    assert.equal(claudeSaved.mcpServers.stitch.headers["X-Goog-Api-Key"], "dummy-claude-secret");

    const claudeDoc = JSON.parse(runStudio(testDir, ["doctor", "--mcp-file", claudeFile, "--json"]));
    assert.equal(claudeDoc.stitchMcp.configured, true);

    // Codex TOML target setup & doctor detection
    const codexFile = join(testDir, "config.toml");
    writeFileSync(codexFile, 'model = "gpt-5.4"\n\n[mcp_servers.other]\nurl = "https://example.invalid"\n', "utf8");
    const codexSetupRaw = runStudio(testDir, ["setup", "--with-stitch", "--stitch-target", "codex", "--mcp-file", codexFile, "--json"], { STITCH_API_KEY: "dummy-codex-secret" });
    assert.ok(!codexSetupRaw.includes("dummy-codex-secret"), "Codex setup leaked API key to stdout");
    const codexSaved = readFileSync(codexFile, "utf8");
    assert.ok(codexSaved.includes('model = "gpt-5.4"'));
    assert.ok(codexSaved.includes("[mcp_servers.other]"));
    assert.ok(codexSaved.includes("[mcp_servers.stitch]"));
    assert.ok(codexSaved.includes("https://stitch.googleapis.com/mcp"));

    const codexDoc = JSON.parse(runStudio(testDir, ["doctor", "--mcp-file", codexFile, "--json"]));
    assert.equal(codexDoc.stitchMcp.configured, true);

    // Cursor target setup (no invalid type:"remote") & Codex --use-env-ref
    const cursorMcpFile = join(testDir, "cursor-mcp.json");
    writeFileSync(cursorMcpFile, JSON.stringify({ mcpServers: { existing: { url: "https://example.invalid" } } }), "utf8");
    const cursorSetupRaw = runStudio(testDir, ["setup", "--with-stitch", "--stitch-target", "cursor", "--mcp-file", cursorMcpFile, "--json"], { STITCH_API_KEY: "dummy-cursor-secret" });
    assert.ok(!cursorSetupRaw.includes("dummy-cursor-secret"), "Cursor setup leaked API key to stdout");
    const cursorSaved = JSON.parse(readFileSync(cursorMcpFile, "utf8"));
    assert.equal(cursorSaved.mcpServers.stitch.url, "https://stitch.googleapis.com/mcp");
    assert.ok(!Object.prototype.hasOwnProperty.call(cursorSaved.mcpServers.stitch, "type"), "Cursor MCP config must not emit invalid type: remote");

    const codexEnvFile = join(testDir, "codex-env.toml");
    writeFileSync(codexEnvFile, 'model = "gpt-5.4"\n', "utf8");
    const codexEnvRes = JSON.parse(runStudio(testDir, ["setup", "--with-stitch", "--stitch-target", "codex", "--use-env-ref", "--mcp-file", codexEnvFile, "--json"]));
    assert.equal(codexEnvRes.stitchResult.status, "installed");
    const codexEnvSaved = readFileSync(codexEnvFile, "utf8");
    assert.ok(codexEnvSaved.includes("[mcp_servers.stitch.env_http_headers]"));
    assert.ok(codexEnvSaved.includes('"X-Goog-Api-Key" = "STITCH_API_KEY"'));

    // Cross-agent --hook-target setup & clean --remove (Claude, Cursor, Codex)
    const claudeSettingsFile = join(testDir, "claude-settings.json");
    writeFileSync(claudeSettingsFile, JSON.stringify({ theme: "dark", hooks: { SessionStart: [{ matcher: "other", hooks: [{ type: "command", command: "echo hi" }] }] } }), "utf8");
    const claudeHookAdd = JSON.parse(runStudio(testDir, ["setup", "--hook-target", "claude", "--hooks-file", claudeSettingsFile, "--json"]));
    assert.equal(claudeHookAdd.action, "installed");
    assert.equal(JSON.parse(readFileSync(claudeSettingsFile, "utf8")).hooks.SessionStart.length, 2);
    runStudio(testDir, ["setup", "--hook-target", "claude", "--remove", "--hooks-file", claudeSettingsFile, "--json"]);
    assert.equal(JSON.parse(readFileSync(claudeSettingsFile, "utf8")).hooks.SessionStart.length, 1);

    const cursorHooksFile = join(testDir, "cursor-hooks.json");
    const cursorHookAdd = JSON.parse(runStudio(testDir, ["setup", "--hook-target", "cursor", "--hooks-file", cursorHooksFile, "--json"]));
    assert.equal(cursorHookAdd.action, "installed");
    assert.equal(JSON.parse(readFileSync(cursorHooksFile, "utf8")).version, 1);

    const codexHooksFile = join(testDir, "codex-hooks.json");
    const codexHookAdd = JSON.parse(runStudio(testDir, ["setup", "--hook-target", "codex", "--hooks-file", codexHooksFile, "--json"]));
    assert.equal(codexHookAdd.action, "installed");
    assert.equal(JSON.parse(readFileSync(codexHooksFile, "utf8")).hooks.SessionStart[0].matcher, "startup");

    // anti-slop dry-run (verifies global non-interactive flags)
    const antislopDry = JSON.parse(runStudio(testDir, ["setup", "--with-antislop", "--json"], { FULLSTACK_STUDIO_DRY_RUN: "1" }));
    assert.equal(antislopDry.antiSlopResult.status, "dry_run");
    assert.ok(antislopDry.antiSlopResult.command.includes("-g -y"));

    // parseFlags boolean flag must not swallow positional task ref
    const parsedFlagsCheck = parseFlags(["--parallel", "T-001", "--agent", "worker-a"]);
    assert.equal(parsedFlagsCheck.flags.parallel, true);
    assert.deepEqual(parsedFlagsCheck.positional, ["T-001"]);
    assert.equal(parsedFlagsCheck.flags.agent, "worker-a");
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Tech stack auto-detection supports Python, Go, and Flutter manifests", () => {
  const testDir = makeTempDir("studio-stacks");
  try {
    runStudio(testDir, ["init", "--name", "Polyglot App"]);
    rmSync(join(testDir, ".studio", "techstack.json"), { force: true });

    writeFileSync(join(testDir, "pyproject.toml"), '[project]\ndependencies = ["fastapi", "sqlalchemy", "pytest"]\n', "utf8");
    writeFileSync(join(testDir, "go.mod"), "module example.com/app\nrequire github.com/gin-gonic/gin v1.10.0\n", "utf8");
    writeFileSync(join(testDir, "pubspec.yaml"), "dependencies:\n  flutter:\n    sdk: flutter\n", "utf8");

    runStudio(testDir, ["board"]);
    const html = readFileSync(join(testDir, ".studio", "board.html"), "utf8");
    const jsonMatch = /<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
    assert.ok(jsonMatch);
    const data = JSON.parse(jsonMatch[1].replace(/<\\\//g, "</"));
    const allItems = data.techStack.layers.flatMap((l) => l.items.map((i) => i.name));
    assert.ok(allItems.includes("Flutter"), `Expected Flutter in ${JSON.stringify(allItems)}`);
    assert.ok(allItems.includes("Python + FastAPI"), `Expected Python + FastAPI in ${JSON.stringify(allItems)}`);
    assert.ok(allItems.includes("Go + Gin"), `Expected Go + Gin in ${JSON.stringify(allItems)}`);
    assert.ok(allItems.includes("Pytest"), `Expected Pytest in ${JSON.stringify(allItems)}`);
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Dynamic Tech Stack topologies, real versions, techstack CLI, and Feature x Phase matrix ROADMAP.md", () => {
  // 1. Local-first extension topology + real React version reading
  const extDir = makeTempDir("studio-topo-ext");
  try {
    runStudio(extDir, ["init", "--name", "Ext Tool"]);
    writeFileSync(join(extDir, "package.json"), JSON.stringify({
      dependencies: { react: "^18.3.1" },
      devDependencies: { "@types/chrome": "^0.0.270" },
    }), "utf8");
    const extDet = JSON.parse(runStudio(extDir, ["techstack", "--detect", "--json"]));
    assert.equal(extDet.topology, "local-first");
    assert.equal(extDet.source, "auto-detected");
    assert.equal(extDet.layers.length, 4);
    assert.ok(extDet.layers[0].items.some((i) => i.name === "React 18"));
  } finally {
    rmSync(extDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }

  // 2. Static-site Astro topology
  const astroDir = makeTempDir("studio-topo-astro");
  try {
    runStudio(astroDir, ["init", "--name", "Landing Astro"]);
    writeFileSync(join(astroDir, "package.json"), JSON.stringify({ dependencies: { astro: "^5.1.0" } }), "utf8");
    const astroDet = JSON.parse(runStudio(astroDir, ["techstack", "--detect", "--json"]));
    assert.equal(astroDet.topology, "static-site");
    assert.equal(astroDet.layers.length, 3);
  } finally {
    rmSync(astroDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }

  // 3. BaaS serverless Supabase topology
  const baasDir = makeTempDir("studio-topo-baas");
  try {
    runStudio(baasDir, ["init", "--name", "Supabase App"]);
    writeFileSync(join(baasDir, "package.json"), JSON.stringify({ dependencies: { next: "^15.1.0", "@supabase/supabase-js": "^2.45.0" } }), "utf8");
    const baasDet = JSON.parse(runStudio(baasDir, ["techstack", "--detect", "--json"]));
    assert.equal(baasDet.topology, "baas-serverless");
    assert.equal(baasDet.layers.length, 4);
  } finally {
    rmSync(baasDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }

  // 4. Fullstack server with Redis Cache & S3 Object Storage (8 nodes) + techstack --sync + Feature x Phase Matrix
  const srvDir = makeTempDir("studio-topo-srv");
  try {
    runStudio(srvDir, ["init", "--name", "Matrix Commerce"]);
    writeFileSync(join(srvDir, "package.json"), JSON.stringify({
      dependencies: { react: "^18.2.0", hono: "^4.6.0", redis: "^4.7.0", "@aws-sdk/client-s3": "^3.700.0" },
    }), "utf8");
    runStudio(srvDir, ["techstack", "--sync"]);
    const synced = JSON.parse(readFileSync(join(srvDir, ".studio", "techstack.json"), "utf8"));
    assert.equal(synced.topology, "fullstack-server");
    assert.equal(synced.layers.length, 8);
    const items = synced.layers.flatMap((l) => l.items.map((i) => i.name));
    assert.ok(items.includes("React 18"));
    assert.ok(items.includes("Hono Server"));
    assert.ok(items.includes("Redis Cache / Queue"));
    assert.ok(items.includes("S3 / R2 Object Storage"));

    // Create a cross-phase feature matrix scenario (Feature A in Phase 1 & 2; Feature B in Phase 1 & 3)
    const tasksPath = join(srvDir, ".studio", "tasks.json");
    const tData = JSON.parse(readFileSync(tasksPath, "utf8"));
    tData.features = [
      { id: "feat-a", name: "Feature A", phase: 1, subFeatures: ["Sub A1", "Sub A2"] },
      { id: "feat-b", name: "Feature B", phase: 1, subFeatures: ["Sub B1"] },
    ];
    tData.tasks = [
      { ref: "feat-a/init", title: "A Initial", feature: "feat-a", phase: 1, layer: "frontend", position: 1, status: "done", kind: "feature", acceptanceCriteria: ["OK"], log: [] },
      { ref: "feat-a/rev", title: "A Revision", feature: "feat-a", phase: 2, layer: "frontend", position: 1, status: "doing", kind: "revision", acceptanceCriteria: ["OK"], log: [] },
      { ref: "feat-b/init", title: "B Initial", feature: "feat-b", phase: 1, layer: "backend", position: 1, status: "done", kind: "feature", acceptanceCriteria: ["OK"], log: [] },
      { ref: "feat-b/p3", title: "B Phase 3", feature: "feat-b", phase: 3, layer: "backend", position: 1, status: "todo", kind: "feature", acceptanceCriteria: ["OK"], log: [] },
    ];
    writeFileSync(tasksPath, JSON.stringify(tData, null, 2) + "\n", "utf8");
    runStudio(srvDir, ["roadmap"]);
    const roadmapMd = readFileSync(join(srvDir, ".studio", "ROADMAP.md"), "utf8");
    assert.ok(roadmapMd.includes("## Epic x Milestone Matrix"));
    assert.ok(roadmapMd.includes("| Feature A | 1/1 | 0/1 [Rev] | - |"));
    assert.ok(roadmapMd.includes("| Feature B | 1/1 | - | 0/1 |"));
  } finally {
    rmSync(srvDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }

  // 5. Fullstack multi-client monorepo (Web PWA + Capacitor Mobile + Chrome Extension + External API)
  const monoRepoDir = makeTempDir("studio-topo-monorepo");
  try {
    runStudio(monoRepoDir, ["init", "--name", "Monorepo Suite"]);
    mkdirSync(join(monoRepoDir, "apps", "web"), { recursive: true });
    mkdirSync(join(monoRepoDir, "apps", "browser-extension"), { recursive: true });
    mkdirSync(join(monoRepoDir, "apps", "api"), { recursive: true });
    writeFileSync(join(monoRepoDir, "apps", "web", "package.json"), JSON.stringify({
      dependencies: {
        react: "^19.0.0",
        "@capacitor/core": "^9.1.1",
        "@capacitor/local-notifications": "^9.0.0",
        stripe: "^17.0.0",
      },
      devDependencies: { vite: "^6.2.0", "openapi-typescript": "^7.13.0" },
    }), "utf8");
    writeFileSync(join(monoRepoDir, "apps", "browser-extension", "package.json"), JSON.stringify({
      dependencies: { react: "^19.0.0" },
      devDependencies: { "@types/chrome": "^0.3.10" },
    }), "utf8");
    writeFileSync(join(monoRepoDir, "apps", "api", "Cargo.toml"), '[package]\nname = "api"\n\n[dependencies]\naxum = "0.8"\ntokio = "1"\nsqlx = { version = "0.8" }\n', "utf8");

    const monoDet = JSON.parse(runStudio(monoRepoDir, ["techstack", "--detect", "--json"]));
    assert.equal(monoDet.topology, "fullstack-monorepo");
    assert.equal(monoDet.source, "auto-detected");
    const layerIds = monoDet.layers.map((l) => l.id);
    assert.ok(layerIds.includes("frontend"));
    assert.ok(layerIds.includes("mobile"));
    assert.ok(layerIds.includes("extension"));
    assert.ok(layerIds.includes("external-api"));
    const feNames = monoDet.layers.find((l) => l.id === "frontend").items.map((i) => i.name);
    assert.ok(!feNames.some((n) => n.includes("Capacitor") || n.includes("Chrome Extension")));
    assert.ok(monoDet.connections.some((c) => c.from === "mobile" && c.to === "api"));
    assert.ok(monoDet.connections.some((c) => c.from === "extension" && c.to === "external-api"));
  } finally {
    rmSync(monoRepoDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("7-chapter PRD audit, app-synced PRD versions, tracked revisions, and Stage 1.6 Anti-Slop DESIGN.md workflow", () => {
  const testDir = makeTempDir("studio-prd-design");
  try {
    writeFileSync(join(testDir, "package.json"), JSON.stringify({ name: "merchant-hub", version: "1.2.1" }), "utf8");
    runStudio(testDir, ["init", "--name", "Merchant Hub"]);
    const outline = JSON.parse(runStudio(testDir, ["prd", "--outline", "--json"]));
    assert.equal(outline.length, 7, "init must scaffold exactly 7 PRD chapters");

    const ver1Info = JSON.parse(runStudio(testDir, ["prd", "--versions", "--json"]));
    assert.equal(ver1Info.appVersion, "1.2.1");
    assert.equal(ver1Info.total, 1);
    assert.equal(ver1Info.versions[0].versionNumber, 1);
    assert.equal(ver1Info.versions[0].appVersion, "1.2.1");
    assert.equal(ver1Info.versions[0].label, "Version 1.2.1");

    const draftCheck = JSON.parse(runStudio(testDir, ["prd", "--check", "--json"]));
    assert.equal(draftCheck.ok, true);
    assert.equal(draftCheck.ready, false);
    assert.ok(draftCheck.placeholders.length > 0);
    assert.throws(() => runStudio(testDir, ["prd", "--check", "--strict"]));

    const revisions = [
      ["1", "- **Background & Business Opportunity:** Multi-branch merchants currently reconcile inventory on error-prone spreadsheets.\n- **Problem Statement:** Merchants lose stock accuracy across warehouse branches.\n- **Proposed Solution:** Unified real-time inventory ledger with role-based audits.\n- **Target Impact & Measurable KPIs:** Reduce stockout rate below 2% within 60 days.\n- **Glossary (Key Terms):** SKU = Stock Keeping Unit; PO = Purchase Order."],
      ["2", "- **Primary User Segments:** Warehouse Staff, Branch Managers.\n- **Admin & Operations Roles:** Super Admin, Finance Auditor.\n- **Roles & Permissions Matrix:** Only Branch Managers can approve stock write-offs."],
      ["3", "- **In-Scope MVP Deliverables:** Inbound receiving, SKU ledger, low-stock alerts.\n- **Core Business Rules & Compliance:** Negative inventory counts are blocked server-side.\n- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-currency accounting and automated customs filing are deferred to Phase 2.\n- **Assumptions, Constraints & Dependencies:** Barcode scanners send USB HID keyboard input; supplier webhooks are out of scope.\n- **Open Questions:**\n  - [x] `[OQ-1]` Confirm ledger audit retention window with compliance (7 years confirmed)."],
      ["4", "### Feature 1: Inbound Receiving (`inbound-receiving`) — Phase 1\n- **Goal:** Record supplier shipments accurately against purchase orders.\n- **User Flow (Step-by-Step Scenario):**\n  1. Staff scans barcode.\n  2. System verifies PO quantity and saves stock ledger.\n- **Edge Cases & Error Handling:**\n  - Rejects duplicate invoice numbers.\n- **Data / API Contract:** `POST /api/inbound` returns HTTP 201 with ledger ID.\n- **Acceptance Criteria:**\n  - [ ] `F1-AC1` Duplicate invoice submits return HTTP 409\n  - [ ] `F1-AC2` Valid receipt increments SKU stock atomically"],
      ["5", "- **Brand Atmosphere & Visual Direction:** Editorial daylight slate interface with crisp operational typography.\n- **Anti-Slop Design Guardrails (`DESIGN.md`):** Zero purple neon gradients, zero #000000 black, strict 4.5:1 WCAG contrast.\n- **Core Screens to Prototype in Stitch:** Login, Warehouse Dashboard, Inbound Receiving Form."],
      ["6", "- **Frontend:** Vite + React + TypeScript.\n- **Backend:** Node.js + Hono REST API.\n- **Database & ORM:** PostgreSQL + Drizzle ORM.\n- **Backend API Layer:** Versioned REST JSON with Zod schemas.\n- **Frontend & Backend Integration:** TanStack Query + typed fetch client.\n- **Testing & QA Strategy:** Node test runner + Playwright smoke suite.\n- **Deploy & Hosting:** Docker Compose on Linux VPS.\n- **Main Data Entities & Relations:** users, warehouses, skus, inbound_receipts.\n- **Authentication, Privacy & External Integrations:** HttpOnly session cookies and Argon2id hashes.\n- **Non-Functional Requirements (Measurable):**\n  - Performance: p95 inbound API response under 250ms for 1,000 SKUs.\n  - Security & Privacy: Argon2id password hashes, TLS 1.3 transport, zero PII in application logs.\n  - Availability & Reliability: 99.5% monthly uptime with automated daily database backups.\n  - Accessibility: WCAG 2.1 AA contrast >= 4.5:1 across all operator forms."],
      ["7", "- **Phase Rollout Plan:** Phase 1 covers auth, SKU catalog, and inbound receiving.\n- **Verification & Launch Readiness Criteria:** All lint, typecheck, and smoke tests pass.\n- **Key Risks & Mitigations:** Offline warehouse scans queued in IndexedDB with idempotency keys."],
    ];
    for (const [secId, body] of revisions) {
      runStudio(testDir, ["prd", "--revise", secId, "--content", body, "--note", `Completed chapter ${secId}`]);
    }
    writeFileSync(join(testDir, "package.json"), JSON.stringify({ name: "merchant-hub", version: "1.2.2" }), "utf8");
    runStudio(testDir, ["prd", "--add-section", "Audit Trail Addendum", "--content", "- Retain immutable stock ledger events for 5 years."]);

    const readyCheck = JSON.parse(runStudio(testDir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(readyCheck.ok, true);
    assert.equal(readyCheck.ready, true);
    assert.equal(readyCheck.score, 100);
    assert.equal(readyCheck.advisories.length, 0);
    assert.equal(readyCheck.sectionCount, 8);

    const hist = JSON.parse(runStudio(testDir, ["prd", "--history", "--json"]));
    assert.equal(hist.entries.length, 8);

    const verAllInfo = JSON.parse(runStudio(testDir, ["prd", "--versions", "--json"]));
    assert.equal(verAllInfo.appVersion, "1.2.2");
    assert.equal(verAllInfo.total, 9);
    assert.equal(verAllInfo.versions[0].versionNumber, 1);
    assert.equal(verAllInfo.versions[0].appVersion, "1.2.1");
    assert.equal(verAllInfo.versions[8].versionNumber, 9);
    assert.equal(verAllInfo.versions[8].appVersion, "1.2.2");
    assert.equal(verAllInfo.versions[8].label, "Version 1.2.2");

    runStudio(testDir, ["board"]);
    const prdBoardJson = JSON.parse(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(join(testDir, ".studio", "board.html"), "utf8"))[1].replace(/<\\\//g, "</"));
    assert.equal(prdBoardJson.appVersion, "1.2.2");
    assert.equal(prdBoardJson.prdVersions.length, 9);
    assert.equal(prdBoardJson.prdVersions[8].markdown, prdBoardJson.prdMarkdown);

    // DESIGN.md scaffolding & anti-slop validation
    runStudio(testDir, ["design", "--init"]);
    assert.ok(existsSync(join(testDir, "DESIGN.md")));
    const designDraft = JSON.parse(runStudio(testDir, ["design", "--check", "--json"]));
    assert.equal(designDraft.ready, false);
    assert.ok(designDraft.placeholders.length > 0);
    assert.throws(() => runStudio(testDir, ["design", "--check", "--strict"]));

    // Inject anti-slop violations (#000000, Elevate, em-dash UI copy) and verify audit catches them
    const badDesign = [
      "# Design System: Merchant Hub",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Reduce warehouse check-in errors with crisp scan confirmation.",
      "- **Product Personality & Mood:** Crisp operational cockpit.",
      "- **Visual References (Likes):** Linear for high-signal tables.",
      "- **Anti-References (Dislikes):** Avoid cluttered rainbow widget grids.",
      "- **Device & Real-World Context:** Desktop warehouse kiosks and handheld tablet carts in bright lighting.",
      "- **Default Theme Mode:** Light default mode with clear slate dividers.",
      "- **Calibrated Taste Dials:** Density 7, Variance 3, Motion 2.",
      "## 2. Color Palette & Functional Roles",
      "- **Pure Ink** (`#000000`): Primary ink (WCAG AA 4.5:1)",
      "- **Canvas** (`#F8FAFC`): Background",
      "- **Surface** (`#FFFFFF`): Card fill",
      "- **Accent** (`#0F766E`): Primary buttons",
      "## 3. Typography Rules",
      "- **Display & Headings:** Geist Sans",
      "## 4. Component Stylings & Interactive States",
      "- Tactile push buttons, skeletal loaders, inline errors.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Collapse below 768px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform/opacity and respect prefers-reduced-motion.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- No neon gradients or fake metrics.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- **CTA:** \"Ship faster — today\" (`DESKTOP`).",
      "- Elevate operations dashboard (`DESKTOP`).",
    ].join("\n");
    writeFileSync(join(testDir, "DESIGN.md"), badDesign, "utf8");
    let slopAudit = null;
    try {
      runStudio(testDir, ["design", "--check", "--json"]);
      assert.fail("Expected design --check to exit 1 when anti-slop errors exist");
    } catch (err) {
      slopAudit = JSON.parse(String(err.stdout || "{}"));
    }
    assert.equal(slopAudit.ok, false);
    assert.ok(slopAudit.slopViolations.some((v) => v.id === "pure-black"));
    assert.ok(slopAudit.slopViolations.some((v) => v.id === "em-dash-ui-copy"));
    assert.ok(slopAudit.slopViolations.some((v) => v.id === "copy-cliche"));

    // Mathematical WCAG AA contrast failure check (#94A3B8 light slate ink on #F8FAFC canvas -> ~2.45:1 < 4.5:1)
    const lowContrastDesign = badDesign
      .replace("#000000", "#94A3B8")
      .replace("\"Ship faster — today\"", "\"Ship faster, today\"")
      .replace("Elevate operations dashboard", "Warehouse Inbound Dashboard");
    writeFileSync(join(testDir, "DESIGN.md"), lowContrastDesign, "utf8");
    let contrastAudit = null;
    try {
      runStudio(testDir, ["design", "--check", "--json"]);
      assert.fail("Expected design --check to exit 1 when primary ink fails WCAG AA contrast");
    } catch (err) {
      contrastAudit = JSON.parse(String(err.stdout || "{}"));
    }
    assert.equal(contrastAudit.ok, false);
    assert.ok(contrastAudit.contrastChecks.some((c) => c.isPrimaryPair && !c.passesAA));

    // Fix contrast cleanly and verify strict pass + outline + tracked design --revise + history
    const cleanDesign = lowContrastDesign.replace("#94A3B8", "#0F172A");
    writeFileSync(join(testDir, "DESIGN.md"), cleanDesign, "utf8");
    const cleanAudit = JSON.parse(runStudio(testDir, ["design", "--check", "--strict", "--json"]));
    assert.equal(cleanAudit.ok, true);
    assert.equal(cleanAudit.ready, true);
    assert.equal(cleanAudit.score, 100);
    assert.ok(cleanAudit.palette.length >= 4);
    assert.ok(cleanAudit.contrastChecks.some((c) => c.passesAA && c.ratio >= 10));

    const designOutline = JSON.parse(runStudio(testDir, ["design", "--outline", "--json"]));
    assert.equal(designOutline.length, 8);
    const designSec2 = JSON.parse(runStudio(testDir, ["design", "--section", "2", "--json"]));
    assert.ok(designSec2.content.includes("#0F766E"));
    runStudio(testDir, ["design", "--revise", "6", "--content", "- Animate transform and opacity only; respect prefers-reduced-motion.", "--note", "Clarified reduced motion rule"]);
    const designHist = JSON.parse(runStudio(testDir, ["design", "--history", "--json"]));
    assert.equal(designHist.entries.length, 1);

    // Stitch sync status detection: missing_downloads -> synced
    mkdirSync(join(testDir, ".stitch", "designs"), { recursive: true });
    writeFileSync(join(testDir, ".stitch", "metadata.json"), JSON.stringify({
      projectId: "p-sync",
      screens: [{ id: "scr-missing", title: "Missing Screen", deviceType: "DESKTOP", width: 1280, height: 800 }],
    }), "utf8");
    runStudio(testDir, ["board"]);
    let htmlData = JSON.parse(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(join(testDir, ".studio", "board.html"), "utf8"))[1].replace(/<\\\//g, "</"));
    assert.equal(htmlData.designSync.status, "missing_downloads");
    assert.equal(htmlData.designSync.missingScreens.length, 1);

    writeFileSync(join(testDir, ".stitch", "designs", "scr-missing.html"), "<h1>Synced Screen</h1>", "utf8");
    runStudio(testDir, ["board"]);
    htmlData = JSON.parse(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(join(testDir, ".studio", "board.html"), "utf8"))[1].replace(/<\\\//g, "</"));
    assert.equal(htmlData.designSync.missingScreens.length, 0);
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("ERD audit (--check/--strict), SQL DDL export, and Studio Swarm parallel lock + 7 non-overlapping specialist roles", async () => {
  const testDir = makeTempDir("studio-erd-crew");
  try {
    runStudio(testDir, ["init", "--name", "Crew & ERD App"]);
    const studioOut = join(testDir, ".studio");
    copyFileSync(join(SKILL_DIR, "resources", "erd-schema.json"), join(studioOut, "erd.json"));

    // 1. Valid sample erd.json check & SQL export across Postgres, MySQL, SQLite
    const erdOk = JSON.parse(runStudio(testDir, ["erd", "--check", "--strict", "--json"]));
    assert.equal(erdOk.ready, true);
    assert.equal(erdOk.errors.length, 0);
    assert.equal(erdOk.warnings.length, 0);

    const pgSql = runStudio(testDir, ["erd", "--export-sql", "--dialect", "postgres"]);
    assert.ok(pgSql.includes('CREATE TABLE "orders"') && pgSql.includes("CREATE INDEX") && pgSql.includes("ON DELETE CASCADE"));
    const mysqlSql = runStudio(testDir, ["erd", "--export-sql", "--dialect", "mysql"]);
    assert.ok(mysqlSql.includes("ENGINE=InnoDB") && mysqlSql.includes("CHAR(36)") && mysqlSql.includes("DATETIME"));
    const sqliteSql = runStudio(testDir, ["erd", "--export-sql", "--dialect", "sqlite"]);
    assert.ok(sqliteSql.includes("PRIMARY KEY") && sqliteSql.includes("TEXT"));

    // 2. Broken ERD: missing PK + dangling FK must fail `erd --check --strict`
    writeFileSync(join(studioOut, "erd.json"), JSON.stringify({
      engine: "PostgreSQL",
      engineReason: "Test schema",
      tables: [
        {
          id: "logs",
          name: "logs",
          columns: [{ name: "user_id", type: "uuid", fk: "ghost_users.id", comment: "Dangling ref" }],
        },
      ],
      relations: [],
    }, null, 2), "utf8");
    let badErd = null;
    try {
      runStudio(testDir, ["erd", "--check", "--strict", "--json"]);
      assert.fail("Expected erd --check to exit 1 for dangling FK & missing PK");
    } catch (err) {
      badErd = JSON.parse(String(err.stdout || "{}"));
    }
    assert.equal(badErd.ready, false);
    assert.ok(badErd.errors.some((e) => e.includes("Primary Key")));
    assert.ok(badErd.errors.some((e) => e.includes("ghost_users")));

    // 3. Workers 7 non-overlapping specialist catalog + legacy alias normalization check
    const rolesInfo = JSON.parse(runStudio(testDir, ["workers", "--roles", "--json"]));
    assert.equal(rolesInfo.coordinator.id, "coordinator");
    assert.equal(rolesInfo.roles.length, 7);
    for (const id of ["frontend", "mobile", "backend", "data", "ai-ml", "qa", "devops"]) {
      const roleObj = rolesInfo.roles.find((r) => r.id === id);
      assert.ok(roleObj, `Missing specialist role: ${id}`);
      assert.ok(roleObj.color && roleObj.lightColor, `Specialist role ${id} must define both color and lightColor`);
    }
    assert.ok(rolesInfo.coordinator.color && rolesInfo.coordinator.lightColor, "Coordinator must define both color and lightColor");

    // 4. Unspecified files[] guard + exclusive lock + collision guard + role inference
    const tasksPath = join(studioOut, "tasks.json");
    writeFileSync(tasksPath, JSON.stringify({
      version: 2,
      project: "Crew App",
      features: [{ id: "core", name: "Core Feature", phase: 1, subFeatures: ["UI", "Data"] }],
      tasks: [
        { ref: "core/u1", title: "Unspecified UI task A", feature: "core", phase: 1, layer: "frontend", position: 1, status: "todo", acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/u2", title: "Unspecified UI task B", feature: "core", phase: 1, layer: "frontend", position: 2, status: "todo", acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/dbt-pipe", title: "Build dbt warehouse transformation pipeline", feature: "core", phase: 1, layer: "frontend", position: 3, status: "todo", files: ["models/mart.sql"], acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/bi-exec", title: "Build Looker BI executive dashboard KPI report", feature: "core", phase: 1, layer: "frontend", position: 4, status: "todo", files: ["dashboards/kpi.lkml"], acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/ml-emb", title: "Deploy PyTorch RAG embedding inference", feature: "core", phase: 1, layer: "frontend", position: 5, status: "todo", files: ["ml/embed.py"], acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/mob-ios", title: "Flutter iOS & Android biometric screen", feature: "core", phase: 1, layer: "frontend", position: 6, status: "todo", files: ["mobile/auth.dart"], acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/conflict", title: "Modify mart SQL again", feature: "core", phase: 1, layer: "frontend", position: 7, status: "todo", files: ["models/mart.sql"], acceptanceCriteria: ["Done"], log: [] },
        { ref: "core/db-mig", title: "Run exclusive database schema migration", feature: "core", phase: 2, layer: "backend", exclusive: true, position: 1, status: "todo", files: ["src/db/mig.sql"], acceptanceCriteria: ["Done"], log: [] },
      ],
    }, null, 2), "utf8");

    const guardedBatch = JSON.parse(runStudio(testDir, ["next", "--parallel", "--max", "6", "--json"]));
    const guardedRefs = guardedBatch.batch.map((t) => t.ref);
    assert.ok(guardedRefs.includes("core/u1"), "First unspecified task may run");
    assert.ok(!guardedRefs.includes("core/u2"), "Second unspecified task must be held back without --allow-unspecified-files");
    assert.ok(guardedRefs.includes("core/dbt-pipe") && guardedRefs.includes("core/bi-exec") && guardedRefs.includes("core/ml-emb"));
    assert.ok(!guardedRefs.includes("core/conflict"), "File collision task must be excluded");
    assert.ok((guardedBatch.warnings || []).length >= 1);

    const roleByRef = Object.fromEntries((guardedBatch.dispatchPlan || []).map((p) => [p.ref, p.role]));
    assert.equal(roleByRef["core/dbt-pipe"], "data");
    assert.equal(roleByRef["core/bi-exec"], "data");
    assert.equal(roleByRef["core/ml-emb"], "ai-ml");
    assert.equal(roleByRef["core/mob-ios"], "mobile");

    const overrideBatch = JSON.parse(runStudio(testDir, ["next", "--parallel", "--max", "6", "--allow-unspecified-files", "--json"]));
    assert.ok(overrideBatch.batch.map((t) => t.ref).includes("core/u2"));

    runStudio(testDir, ["start", "core/dbt-pipe", "--parallel", "--agent", "data-1", "--role", "analytics"]);
    assert.throws(() => runStudio(testDir, ["start", "core/conflict", "--parallel", "--agent", "data-2"]), /collision|conflict/i);

    const workersOut = JSON.parse(runStudio(testDir, ["workers", "--json"]));
    assert.equal(workersOut.active.length, 1);
    assert.equal(workersOut.active[0].role, "data");
    assert.equal(workersOut.active[0].assignedTo, "data-1");
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Universal 1-command installer (scripts/install.mjs) installs all detected agents hermetically without leaking secrets", () => {
  const fakeHome = makeTempDir("studio-universal-install");
  try {
    mkdirSync(join(fakeHome, ".gemini", "config"), { recursive: true });
    mkdirSync(join(fakeHome, ".claude"), { recursive: true });
    mkdirSync(join(fakeHome, ".codex"), { recursive: true });
    mkdirSync(join(fakeHome, ".cursor"), { recursive: true });

    const outRaw = execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", fakeHome, "--agent", "auto", "--json"], {
      env: {
        ...process.env,
        FULLSTACK_STUDIO_DRY_RUN: "1",
        STITCH_API_KEY: "dummy-install-secret",
      },
      encoding: "utf8",
    });
    assert.ok(!outRaw.includes("dummy-install-secret"), "Installer output must never echo STITCH_API_KEY");
    const payload = JSON.parse(outRaw);
    assert.deepEqual(payload.targets.sort(), ["antigravity", "claude", "codex", "cursor"]);
    assert.equal(payload.antiSlop.status, "dry_run");

    // Verify all 4 plugin directories and Codex/Claude companion registrations
    const liveRunRaw = execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", fakeHome, "--agent", "auto", "--no-antislop", "--json"], {
      env: {
        ...process.env,
        STITCH_API_KEY: "dummy-install-secret",
      },
      encoding: "utf8",
    });
    assert.ok(!liveRunRaw.includes("dummy-install-secret"), "Installer output must never leak STITCH_API_KEY");
    const livePayload = JSON.parse(liveRunRaw);
    assert.equal(livePayload.stitchMcp.length, 4);

    assert.ok(existsSync(join(fakeHome, ".gemini", "config", "plugins", "fullstack-studio", "plugin.json")));
    assert.ok(!existsSync(join(fakeHome, ".gemini", "config", "plugins", "fullstack-studio", "hooks", "hooks.json")));
    assert.ok(existsSync(join(fakeHome, ".cursor", "plugins", "local", "fullstack-studio", ".cursor-plugin", "plugin.json")));
    assert.ok(existsSync(join(fakeHome, ".codex", "plugins", "fullstack-studio", ".codex-plugin", "plugin.json")));
    assert.ok(existsSync(join(fakeHome, ".agents", "skills", "fullstack-studio", "SKILL.md")));
    assert.ok(existsSync(join(fakeHome, ".claude", "plugins", "local", "fullstack-studio", ".claude-plugin", "plugin.json")));
    assert.ok(existsSync(join(fakeHome, ".claude", "skills", "fullstack-studio", "SKILL.md")));

    const codexMarket = JSON.parse(readFileSync(join(fakeHome, ".agents", "plugins", "marketplace.json"), "utf8"));
    const codexEntry = codexMarket.plugins.find((p) => p.name === "fullstack-studio");
    assert.ok(codexEntry);
    assert.equal(codexEntry.source?.source, "local");
    assert.equal(codexEntry.source?.path, "./.codex/plugins/fullstack-studio");
    assert.equal(codexEntry.policy?.installation, "AVAILABLE");
    assert.equal(codexEntry.policy?.authentication, "ON_USE");
    assert.equal(codexEntry.category, "Productivity");

    const claudeSettings = JSON.parse(readFileSync(join(fakeHome, ".claude", "settings.json"), "utf8"));
    assert.ok(claudeSettings.hooks?.SessionStart?.some((e) => JSON.stringify(e).includes("auto-watch-hook.mjs")));

    const codexHooks = JSON.parse(readFileSync(join(fakeHome, ".codex", "hooks.json"), "utf8"));
    assert.ok(codexHooks.hooks?.SessionStart?.some((e) => JSON.stringify(e).includes("auto-watch-hook.mjs")));

    assert.ok(existsSync(join(fakeHome, ".gemini", "config", "mcp_config.json")));
    assert.ok(existsSync(join(fakeHome, ".cursor", "mcp.json")));
    assert.ok(existsSync(join(fakeHome, ".claude.json")));
    assert.ok(existsSync(join(fakeHome, ".codex", "config.toml")));
  } finally {
    rmSync(fakeHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Workflow Wave 1 & 2: secret index guard, Stitch object map, fenced PRD, contrast/DDL fixes, CLI CRUD, and stage gates", () => {
  const testDir = makeTempDir("studio-wave12");
  try {
    runStudio(testDir, ["init", "--name", "Wave Workflow App"]);
    const studioOut = join(testDir, ".studio");

    // 1. Hardened secret skipping in index
    mkdirSync(join(testDir, "src"), { recursive: true });
    mkdirSync(join(testDir, ".aws"), { recursive: true });
    writeFileSync(join(testDir, "src", "server.ts"), "export const ok = true;\n", "utf8");
    writeFileSync(join(testDir, ".ENV"), "SECRET=1\n", "utf8");
    writeFileSync(join(testDir, ".npmrc"), "//registry/:_authToken=secret\n", "utf8");
    writeFileSync(join(testDir, "id_rsa"), "PRIVATE KEY\n", "utf8");
    writeFileSync(join(testDir, "gcp-service-account.json"), '{"private_key":"secret"}', "utf8");
    writeFileSync(join(testDir, "terraform.tfstate"), '{"resources":[]}', "utf8");
    writeFileSync(join(testDir, ".aws", "credentials"), "[default]\n", "utf8");

    const indexed = JSON.parse(runStudio(testDir, ["index", "--json"]));
    assert.deepEqual(indexed.files.map((f) => f.path), ["src/server.ts"]);
    writeFileSync(join(studioOut, "summaries.json"), JSON.stringify({ "src/server.ts": { sha256: indexed.files[0].sha256, summary: "Main server entry module." } }), "utf8");
    const statusProg = JSON.parse(runStudio(testDir, ["status", "--json"]));
    assert.equal(statusProg.indexProgress.pendingFiles, 1);
    assert.equal(statusProg.indexProgress.summarizedFiles, 1);
    assert.equal(statusProg.indexProgress.coveragePct, 100);

    // 2. CLI CRUD: feature add, task add, erd add-table, erd add-relation
    const featRes = JSON.parse(runStudio(testDir, ["feature", "add", "--id", "billing", "--name", "Billing Engine", "--phase", "1", "--sub", "Invoices|Webhooks", "--json"]));
    assert.equal(featRes.feature.id, "billing");
    runStudio(testDir, ["task", "add", "--ref", "billing/invoice-ui", "--title", "Build invoice table UI", "--layer", "frontend", "--files", "src/invoices.tsx", "--json"]);
    runStudio(testDir, ["task", "add", "--ref", "billing/invoice-api", "--title", "Build invoice API", "--layer", "backend", "--files", "src/api.ts", "--json"]);

    // Composite PK + child before parent + table.id FK resolution + SQLite serial mapping
    runStudio(testDir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "Transactional billing ledger with composite keys"]);
    runStudio(testDir, ["erd", "add-table", "--id", "order_items", "--name", "order_items", "--cols", "order_id:uuid:pk:fk=orders_tbl.id,item_id:serial:pk", "--comment", "Order line items"]);
    runStudio(testDir, ["erd", "add-table", "--id", "orders_tbl", "--name", "orders_tbl", "--cols", "id:uuid:pk,code:text:unique", "--comment", "Orders parent"]);
    runStudio(testDir, ["erd", "add-relation", "--from", "orders_tbl", "--to", "order_items", "--to-col", "order_id", "--cardinality", "1:N", "--on-delete", "CASCADE"]);
    const ddlOut = runStudio(testDir, ["erd", "--export-sql", "--dialect", "sqlite"]);
    assert.ok(ddlOut.indexOf('CREATE TABLE "orders_tbl"') < ddlOut.indexOf('CREATE TABLE "order_items"'), "Parent table must appear before child table in DDL");
    assert.ok(ddlOut.includes('PRIMARY KEY ("order_id", "item_id")'), "Composite PK must emit table-level PRIMARY KEY");
    assert.ok(ddlOut.includes('"item_id" INTEGER'), "SQLite serial must map to INTEGER");

    // 3. Fenced code block in PRD must NOT split chapters + Design Ink contrast classification
    writeFileSync(join(studioOut, "PRD.md"), [
      "# PRD — Wave Workflow App",
      "## 1. Executive Summary & Business Goals",
      "- Billing Engine automates monthly B2B invoices and cuts billing delay below 24h.",
      "```markdown",
      "## Fake Heading Inside Code Fence",
      "```",
      "## 2. Target Users, Personas & Roles",
      "- Finance ops and workspace admins manage invoice approval workflows.",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-currency FX ledger deferred.",
      "## 4. Functional Requirements & User Flows",
      "- Billing Engine workflow: admin issues invoice, system exports PDF.",
      "- [ ] Issue and verify invoice totals atomically",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- Clean ledger dashboard prototype in Stitch.",
      "## 6. Technical Architecture, Data Model & Security",
      "- Next.js UI + PostgreSQL database + Argon2id sessions.",
      "## 7. Release Milestones, Testing & Risks",
      "- Gate check before production deployment.",
    ].join("\n"), "utf8");
    const prdParsed = JSON.parse(runStudio(testDir, ["prd", "--outline", "--json"]));
    assert.equal(prdParsed.length, 7, "Fenced code block ## heading must NOT split PRD chapters");
    const prdCheckRes = JSON.parse(runStudio(testDir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(prdCheckRes.checks.featureAlignment, true);

    writeFileSync(join(testDir, "DESIGN.md"), [
      "# Design System: Wave Workflow App",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Speed up invoice review accuracy.",
      "- **Target Persona Fit:** Finance operations team.",
      "- **Product Personality & Mood:** Calm ledger slate.",
      "- **Visual References (Likes):** Stripe Dashboard table alignment and crisp badges.",
      "- **Anti-References (Dislikes):** Heavy neon glassmorphism and floating gradient blobs.",
      "- **Device & Real-World Context:** Desktop monitors for daily finance approval desk work.",
      "- **Default Theme Mode:** Light default workspace with dark header contrast.",
      "- **Calibrated Taste Dials:** Density 7, Variance 3, Motion 2.",
      "## 2. Color Palette & Functional Roles",
      "- **Canvas** (`#F8FAFC`): Primary page surface",
      "- **Elevated Surface** (`#FFFFFF`): Card surface",
      "- **Primary Ink** (`#0F172A`): High-contrast primary copy against Canvas and Card surfaces",
      "- **Muted Steel** (`#475569`): Secondary labels",
      "- **Accent Teal** (`#0F766E`): Primary CTA accent",
      "## 3. Typography Rules",
      "- Geist Sans 14px body with tabular-nums on financial totals.",
      "## 4. Component Stylings & Interactive States",
      "- Crisp 1px borders, skeletal loading placeholders, inline validation errors.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Responsive collapse under 768px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform and opacity only, honoring prefers-reduced-motion.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- Zero pure black surfaces and zero neon gradients.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- Billing Ledger (`DESKTOP`): main invoice approval table.",
    ].join("\n"), "utf8");
    const designCheckRes = JSON.parse(runStudio(testDir, ["design", "--check", "--strict", "--json"]));
    assert.equal(designCheckRes.ready, true);
    assert.ok(designCheckRes.contrastChecks.some((c) => c.fgName === "Primary Ink" && c.passesAA), "Primary Ink must be classified as foreground even when role mentions Canvas/Card");

    // 4. Stitch object-map metadata + subdirectory screen detection
    mkdirSync(join(testDir, ".stitch", "designs", "billing"), { recursive: true });
    writeFileSync(join(testDir, ".stitch", "designs", "billing", "scr-bill.html"), "<html><body>Billing &amp; Ledger</body></html>", "utf8");
    writeFileSync(join(testDir, ".stitch", "metadata.json"), JSON.stringify({
      projectId: "proj-obj",
      screens: {
        "scr-bill": { title: "Billing Screen", deviceType: "DESKTOP", width: 1440, height: 900 },
      },
    }), "utf8");
    runStudio(testDir, ["adr", "add", "--title", "Use Next.js + PostgreSQL", "--decision", "Run Next.js UI with PostgreSQL transactional ledger."]);
    runStudio(testDir, ["techstack", "--sync"]);
    mkdirSync(join(testDir, "docs"), { recursive: true });
    writeFileSync(join(testDir, "docs", "feature-map.md"), "# Feature Map\n- Billing Engine -> invoices\n", "utf8");
    writeFileSync(join(testDir, "docs", "prompt-guide.md"), "# Prompt Guide\n- Stage 1 approved for Wave Workflow App.\n", "utf8");
    writeFileSync(join(testDir, "AGENTS.md"), "# AGENTS.md\n- npm test && npm run build\n", "utf8");
    runStudio(testDir, ["signoff", "--stage", "1", "--note", "Wave workflow approved"]);
    runStudio(testDir, ["board"]);

    // 5. Stage gate checker: 2a & 2b should PASS, 3 should WAIT on unfinished frontend task
    const gateReport = JSON.parse(runStudio(testDir, ["gate", "--json"]));
    assert.equal(gateReport.gates.find((g) => g.id === "2a").ready, true);
    assert.equal(gateReport.gates.find((g) => g.id === "2b").ready, true);
    assert.equal(gateReport.gates.find((g) => g.id === "3").ready, false);

    // 6. Enforce unspecified files[] lock between concurrent workers when not allowed
    runStudio(testDir, ["task", "add", "--ref", "billing/unspec-a", "--title", "Unspec A", "--layer", "frontend"]);
    runStudio(testDir, ["task", "add", "--ref", "billing/unspec-b", "--title", "Unspec B", "--layer", "frontend"]);
    runStudio(testDir, ["start", "billing/unspec-a", "--parallel", "--agent", "fe-1"]);
    assert.throws(() => runStudio(testDir, ["start", "billing/unspec-b", "--parallel", "--agent", "fe-2"]), /unspecified/i);
  } finally {
    rmSync(testDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("New vs Existing project mode detection, ERD/Design reverse-engineering, and no-UI/backend-only gates", () => {
  const newDir = makeTempDir("studio-mode-new");
  const existingDir = makeTempDir("studio-mode-existing");
  const apiDir = makeTempDir("studio-mode-api");
  try {
    // 1. Greenfield empty folder -> auto-detects projectType: "new", hasUi: true
    runStudio(newDir, ["init", "--name", "Fresh App"]);
    const newStatus = JSON.parse(runStudio(newDir, ["status", "--json"]));
    assert.equal(newStatus.projectType, "new");
    assert.equal(newStatus.hasUi, true);

    // 2. Brownfield existing repo with Prisma + SQL + Drizzle + globals.css
    mkdirSync(join(existingDir, "prisma"), { recursive: true });
    mkdirSync(join(existingDir, "migrations"), { recursive: true });
    mkdirSync(join(existingDir, "src", "db"), { recursive: true });
    mkdirSync(join(existingDir, "src", "app"), { recursive: true });

    writeFileSync(join(existingDir, "prisma", "schema.prisma"), [
      'datasource db { provider = "postgresql" }',
      "model User {",
      "  id    String @id",
      "  email String @unique",
      "}",
      "model Order {",
      "  id     String @id",
      "  userId String",
      "  user   User @relation(fields: [userId], references: [id], onDelete: Cascade)",
      "}",
    ].join("\n"), "utf8");

    writeFileSync(join(existingDir, "migrations", "001_audit.sql"), [
      "CREATE TABLE audit_logs (",
      '  "id" uuid PRIMARY KEY,',
      '  "actor_id" uuid REFERENCES "User" ("id") ON DELETE SET NULL',
      ");",
    ].join("\n"), "utf8");

    writeFileSync(join(existingDir, "src", "db", "schema.ts"), [
      'const usersRef = pgTable("User", { id: uuid("id").primaryKey() });',
      'export const sessions = pgTable("sessions", {',
      '  id: uuid("id").primaryKey(),',
      '  userId: uuid("user_id").notNull().references(() => usersRef.id, { onDelete: "cascade" }),',
      "});",
    ].join("\n"), "utf8");

    writeFileSync(join(existingDir, "src", "app", "globals.css"), [
      ":root {",
      "  --canvas-bg: #F8FAFC;",
      "  --primary-ink: #0F172A;",
      "  --accent-brand: #0F766E;",
      '  --font-sans: "Plus Jakarta Sans", sans-serif;',
      "}",
    ].join("\n"), "utf8");

    runStudio(existingDir, ["init", "--name", "Brownfield SaaS"]);
    const exStatus = JSON.parse(runStudio(existingDir, ["status", "--json"]));
    assert.equal(exStatus.projectType, "existing");
    assert.equal(exStatus.hasUi, true);

    // ERD reverse detection & sync across Prisma, SQL, and Drizzle
    const erdDetected = JSON.parse(runStudio(existingDir, ["erd", "--detect", "--json"]));
    assert.equal(erdDetected.engine, "PostgreSQL");
    const tblNames = erdDetected.tables.map((t) => t.name);
    assert.ok(tblNames.includes("User") && tblNames.includes("Order") && tblNames.includes("audit_logs") && tblNames.includes("sessions"));
    assert.ok(erdDetected.relations.some((r) => r.from === "User" && r.to === "Order" && r.onDelete === "CASCADE"));

    runStudio(existingDir, ["erd", "--sync", "--json"]);
    const syncedErdCheck = JSON.parse(runStudio(existingDir, ["erd", "--check", "--strict", "--json"]));
    assert.equal(syncedErdCheck.ready, true);

    // Design token reverse detection + enriched design --init
    const desDetected = JSON.parse(runStudio(existingDir, ["design", "--detect", "--json"]));
    assert.ok(desDetected.colors.some((c) => c.hex === "#0F766E"));
    assert.ok(desDetected.fonts.includes("Plus Jakarta Sans"));
    runStudio(existingDir, ["design", "--init"]);
    const generatedDesign = readFileSync(join(existingDir, "DESIGN.md"), "utf8");
    assert.ok(generatedDesign.includes("#0F766E") && generatedDesign.includes("Plus Jakarta Sans"));

    // Existing project stage gate requires wiki + >=50% summaries + ADR + techstack + Vibe Pack + signoff before Stage 2A
    runStudio(existingDir, ["feature", "add", "--id", "api-fix", "--name", "API Fix", "--phase", "1", "--sub", "Invoice API Patch"]);
    runStudio(existingDir, ["task", "add", "--ref", "api-fix/endpoint", "--title", "Patch endpoint", "--layer", "backend", "--files", "src/api.ts"]);
    runStudio(existingDir, ["adr", "add", "--title", "Keep Express + Drizzle", "--decision", "Extend existing Express endpoints cleanly."]);
    mkdirSync(join(existingDir, "docs"), { recursive: true });
    writeFileSync(join(existingDir, "docs", "feature-map.md"), "# Feature Map\n- API Fix -> Order\n", "utf8");
    writeFileSync(join(existingDir, "docs", "prompt-guide.md"), "# Prompt Guide\n- Brownfield SaaS guide.\n", "utf8");
    writeFileSync(join(existingDir, "AGENTS.md"), "# AGENTS.md\n- Stack: Express + PostgreSQL\n- Verify: npm test\n", "utf8");
    runStudio(existingDir, ["signoff", "--stage", "1", "--note", "Brownfield plan signed off"]);
    writeFileSync(join(existingDir, ".studio", "PRD.md"), [
      "# PRD — Brownfield SaaS",
      "## 1. Executive Summary & Business Goals",
      "- API Fix improves invoice endpoint latency under heavy load.",
      "## 2. Target Users, Personas & Roles",
      "- Warehouse managers and finance operators.",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** UI redesign out of scope.",
      "## 4. Functional Requirements & User Flows",
      "- API Fix processes POST /api/invoices cleanly.",
      "- [ ] Latency under 120ms p95",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- Preserves existing theme.",
      "## 6. Technical Architecture, Data Model & Security",
      "- Node.js + PostgreSQL + Drizzle ORM.",
      "## 7. Release Milestones, Testing & Risks",
      "- Run baseline regression suite before and after fix.",
    ].join("\n"), "utf8");

    const blockedGate = JSON.parse(runStudio(existingDir, ["gate", "--stage", "2a", "--json"]));
    assert.equal(blockedGate.targetGate.ready, false);
    assert.ok(blockedGate.targetGate.blockers.some((b) => b.includes("wiki")));

    // Once wiki + >=50% summaries + techstack exist: --skip-ui bypasses unfinished DESIGN.md, and removing DESIGN.md auto-bypasses backend-only existing projects
    runStudio(existingDir, ["techstack", "--sync"]);
    writeFileSync(join(existingDir, ".studio", "wiki", "01-overview.md"), "# Repo Overview\nExpress + PostgreSQL\n", "utf8");
    const exIdx = JSON.parse(runStudio(existingDir, ["index", "--json"]));
    assert.ok(exIdx.files.length >= 4);
    writeFileSync(join(existingDir, ".studio", "summaries.json"), JSON.stringify({
      [exIdx.files[0].path]: { summary: "First schema file." },
    }), "utf8");
    const underHalfGate = JSON.parse(runStudio(existingDir, ["gate", "--stage", "2a", "--skip-ui", "--json"]));
    assert.equal(underHalfGate.targetGate.ready, false);
    assert.ok(underHalfGate.targetGate.blockers.some((b) => b.includes("50%")));

    const halfSummaries = {};
    for (const f of exIdx.files.slice(0, Math.ceil(exIdx.files.length * 0.5) + 1)) {
      halfSummaries[f.path] = { summary: `Module summary for ${f.path}.` };
    }
    writeFileSync(join(existingDir, ".studio", "summaries.json"), JSON.stringify(halfSummaries), "utf8");
    const skipUiGate = JSON.parse(runStudio(existingDir, ["gate", "--skip-ui", "--json"]));
    assert.equal(skipUiGate.needsUiDesign, false);
    assert.equal(skipUiGate.gates.find((g) => g.id === "2a").ready, true);
    assert.equal(skipUiGate.gates.find((g) => g.id === "2b").ready, true);

    rmSync(join(existingDir, "DESIGN.md"), { force: true });
    const passedGate = JSON.parse(runStudio(existingDir, ["gate", "--json"]));
    assert.equal(passedGate.needsUiDesign, false);
    assert.equal(passedGate.gates.find((g) => g.id === "2a").ready, true);
    assert.equal(passedGate.gates.find((g) => g.id === "2b").ready, true);

    // 3. Explicit --no-ui API/CLI service project skips DESIGN.md & Stitch gates
    runStudio(apiDir, ["init", "--name", "Worker CLI", "--no-ui"]);
    runStudio(apiDir, ["erd", "set-engine", "--engine", "None", "--reason", "Stateless CLI worker without persistent relational database"]);
    runStudio(apiDir, ["feature", "add", "--id", "cli", "--name", "Worker CLI", "--phase", "1", "--sub", "CLI Job Runner"]);
    runStudio(apiDir, ["task", "add", "--ref", "cli/run", "--title", "Run CLI job", "--layer", "backend", "--files", "src/cli.ts"]);
    writeFileSync(join(apiDir, ".studio", "PRD.md"), readFileSync(join(existingDir, ".studio", "PRD.md"), "utf8").replace(/API Fix/g, "Worker CLI"), "utf8");
    runStudio(apiDir, ["adr", "add", "--title", "Stateless Worker", "--decision", "Use Node.js CLI worker without persistent DB."]);
    runStudio(apiDir, ["techstack", "--sync"]);
    mkdirSync(join(apiDir, "docs"), { recursive: true });
    writeFileSync(join(apiDir, "docs", "feature-map.md"), "# Feature Map\n- Worker CLI runner\n", "utf8");
    writeFileSync(join(apiDir, "docs", "prompt-guide.md"), "# Prompt Guide\n- Worker CLI guide.\n", "utf8");
    writeFileSync(join(apiDir, "AGENTS.md"), "# AGENTS.md\n- Stack: Node.js CLI worker\n- Verify: npm test\n", "utf8");
    runStudio(apiDir, ["signoff", "--stage", "1", "--note", "API/CLI Stage 1 approved"]);
    const apiGate = JSON.parse(runStudio(apiDir, ["gate", "--json"]));
    assert.equal(apiGate.hasUi, false);
    assert.equal(apiGate.needsUiDesign, false);
    assert.equal(apiGate.gates.find((g) => g.id === "2a").ready, true);
    assert.equal(apiGate.gates.find((g) => g.id === "2b").ready, true);
  } finally {
    rmSync(newDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(existingDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(apiDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Industry-standard terminology (epic, story, subtask, adr, context), DoD test gate, and unified canvas UI", () => {
  const dir = makeTempDir("studio-v15");
  try {
    runStudio(dir, ["init", "--name", "Acme Billing"]);

    // 1. Epic, User Story with Acceptance Criteria, Sprint 0 Foundation, and Feature Sub-task
    const epicRes = JSON.parse(runStudio(dir, [
      "epic", "add", "--id", "billing", "--name", "Subscription Billing", "--milestone", "1", "--json",
    ]));
    assert.equal(epicRes.epic.id, "billing");

    const storyRes = JSON.parse(runStudio(dir, [
      "story", "add",
      "--epic", "billing",
      "--title", "Upgrade Subscription Plan",
      "--as", "workspace admin",
      "--want", "upgrade to the Pro plan with a card",
      "--so", "unlock higher usage quotas immediately",
      "--ac", "Checkout validates card|Webhook updates subscription status",
      "--json",
    ]));
    assert.ok(storyRes.story.userStory.includes("As a workspace admin, I want upgrade to the Pro plan"));
    assert.equal(storyRes.story.acceptanceCriteria.length, 2);

    const foundationRes = JSON.parse(runStudio(dir, [
      "subtask", "add",
      "--ref", "billing/setup-ci",
      "--title", "Configure lint and unit test CI pipeline",
      "--epic", "billing",
      "--milestone", "1",
      "--layer", "infra",
      "--kind", "foundation",
      "--files", ".github/workflows/ci.yml",
      "--json",
    ]));
    assert.equal(foundationRes.subtask.kind, "foundation");

    const codeSubtaskRes = JSON.parse(runStudio(dir, [
      "subtask", "add",
      "--ref", "billing/checkout-api",
      "--title", "Implement POST /api/billing/upgrade handler",
      "--epic", "billing",
      "--story", "Upgrade Subscription Plan",
      "--milestone", "1",
      "--layer", "backend",
      "--files", "src/routes/billing.ts,tests/billing.test.ts",
      "--ac", "Valid request upgrades plan|Invalid plan ID returns 400",
      "--json",
    ]));
    assert.equal(codeSubtaskRes.subtask.story, "Upgrade Subscription Plan");

    // 2. Architecture Decision Records (adr --init & adr add)
    const adrInit = JSON.parse(runStudio(dir, ["adr", "--init", "--json"]));
    assert.ok(adrInit.count >= 1);
    const adrAdd = JSON.parse(runStudio(dir, [
      "adr", "add",
      "--title", "Use PostgreSQL for billing ledger",
      "--context", "Financial invoices require ACID transactions and foreign-key integrity.",
      "--decision", "Standardize on PostgreSQL with Drizzle ORM.",
      "--consequences", "Strong consistency; requires managed Postgres in production.",
      "--json",
    ]));
    assert.equal(adrAdd.adr.id, "ADR-002");
    assert.ok(existsSync(join(dir, ".studio", "ADR.md")));

    // 3. Fresh-session Context Pack generation
    const ctxRes = JSON.parse(runStudio(dir, ["context", "billing/checkout-api", "--json"]));
    assert.ok(existsSync(ctxRes.outPath));
    assert.ok(ctxRes.markdown.includes("As a workspace admin, I want upgrade to the Pro plan"));
    assert.ok(ctxRes.markdown.includes("Checkout validates card"));
    assert.ok(ctxRes.markdown.includes("ADR-002"));
    assert.ok(ctxRes.markdown.includes("Mandatory Definition of Done"));

    // 4. DoD enforcement on complete for code layers vs non-code layers & --skip-tests bypass
    runStudio(dir, ["start", "billing/setup-ci"]);
    runStudio(dir, ["complete", "billing/setup-ci", "--note", "CI workflow added"]);

    runStudio(dir, ["start", "billing/checkout-api"]);
    const blockedComplete = runStudioExpectFail(dir, ["complete", "billing/checkout-api"]);
    assert.ok(blockedComplete.includes("Definition of Done requires unit/integration test verification"));

    runStudio(dir, [
      "complete", "billing/checkout-api",
      "--test-cmd", "node -e \"console.log('4/4 billing checkout unit tests pass')\"",
      "--test-proof", "4/4 billing checkout unit tests pass",
    ]);

    runStudio(dir, [
      "subtask", "add",
      "--ref", "billing/billing-page",
      "--title", "Build billing settings UI",
      "--layer", "frontend",
      "--files", "src/pages/Billing.tsx",
    ]);
    runStudio(dir, ["start", "billing/billing-page"]);
    runStudio(dir, [
      "complete", "billing/billing-page",
      "--skip-tests", "--skip-reason", "Static layout verified alongside E2E suite in Stage 5",
    ]);

    const taskDetail = JSON.parse(runStudio(dir, ["get", "billing/checkout-api", "--json"]));
    assert.equal(taskDetail.testProof.proof, "4/4 billing checkout unit tests pass");
    assert.equal(taskDetail.testProof.source, "cli-executed");
    assert.equal(taskDetail.testProof.exitCode, 0);

    // 5. Render board.html & verify unified canvas palette, zero n8n strings, ADR viewer, and standard labels
    runStudio(dir, ["board"]);
    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.equal(/\bn8n\b/i.test(html), false, "board.html must not contain visible or internal 'n8n' strings");
    assert.ok(html.includes("--bg: #1b1b22;") && html.includes("--accent: #ff6d5a;"));
    assert.ok(html.includes("All Milestones") && html.includes("All Epics"));
    assert.ok(html.includes("ADR Decisions") && html.includes("ADR-002"));
    assert.ok(html.includes(">Architecture</button>") && html.includes("Kanban Sub-tasks"));
    assert.ok(html.includes(".kanban-scroll") && html.includes(".doc-scroll") && html.includes("background-image: radial-gradient"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v1.5.1 Option A PRD quality checks: legacy compat, Open Questions strict gate, measurable NFRs, vague ACs, and Context Pack Ch 3/6", () => {
  const dir = makeTempDir("studio-prd-opt-a");
  try {
    runStudio(dir, ["init", "--name", "LedgerOps", "--no-ui"]);
    runStudio(dir, ["epic", "add", "--id", "invoices", "--name", "Invoice Ledger", "--milestone", "1", "--stories", "Invoice API"]);
    runStudio(dir, ["subtask", "add", "--ref", "invoices/create-api", "--title", "Create invoice API", "--layer", "backend", "--files", "src/api/invoices.ts"]);
    runStudio(dir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "Invoice ledger requires strict ACID relational integrity"]);
    runStudio(dir, ["erd", "add-table", "--name", "invoices", "--cols", "id:uuid:pk,total_cents:int", "--comment", "Customer invoices"]);
    runStudio(dir, ["erd", "add-table", "--name", "payments", "--cols", "id:uuid:pk,invoice_id:uuid:fk->invoices.id", "--comment", "Invoice payments"]);
    runStudio(dir, ["erd", "add-relation", "--from", "invoices", "--to", "payments", "--to-col", "invoice_id", "--cardinality", "1:N", "--comment", "Each invoice has many payments"]);
    runStudio(dir, ["adr", "add", "--title", "PostgreSQL Ledger", "--decision", "Use PostgreSQL + Drizzle ORM for ACID ledger integrity."]);
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs", "feature-map.md"), "# Feature Map\n- Invoice Ledger -> invoices, payments\n", "utf8");
    writeFileSync(join(dir, "docs", "prompt-guide.md"), "# Prompt Guide\n- LedgerOps prompt flow.\n", "utf8");
    writeFileSync(join(dir, "AGENTS.md"), "# AGENTS.md\n- Stack: Node.js + PostgreSQL + Drizzle\n- Verify: npm test && npm run build\n", "utf8");
    runStudio(dir, ["signoff", "--stage", "1", "--note", "LedgerOps planning signed off"]);

    // 1. Legacy 7-chapter PRD without new sub-sections stays ready:true (--strict passes) with score < 100 + advisories
    const legacyPrd = [
      "# PRD — LedgerOps",
      "## 1. Executive Summary & Business Goals",
      "- Invoice Ledger automates B2B invoice billing and reconciliation.",
      "## 2. Target Users, Personas & Roles",
      "- Finance admins and auditors manage invoice approvals.",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-currency FX conversion deferred.",
      "## 4. Functional Requirements & User Flows",
      "- Invoice Ledger creates POST /api/invoices records.",
      "- [ ] Duplicate invoice ID returns HTTP 409",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- Clean operational layout.",
      "## 6. Technical Architecture, Data Model & Security",
      "- Node.js REST API + PostgreSQL with Drizzle ORM.",
      "## 7. Release Milestones, Testing & Risks",
      "- Gate tests run before release.",
    ].join("\n");
    writeFileSync(join(dir, ".studio", "PRD.md"), legacyPrd, "utf8");
    runStudio(dir, ["techstack", "--sync"]);

    const legacyCheck = JSON.parse(runStudio(dir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(legacyCheck.ok, true);
    assert.equal(legacyCheck.ready, true);
    assert.ok(legacyCheck.score < 100, `Legacy bare PRD should score below 100, got ${legacyCheck.score}`);
    assert.ok(legacyCheck.advisories.length >= 3, "Legacy PRD should surface non-blocking advisories");
    const legacyGate = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--strict", "--json"]));
    assert.equal(legacyGate.targetGate.ready, true);

    // 2. Unresolved Open Question in Ch.3 must NOT count as Ch.4 AC, must trigger warning, and fail --strict + gate 2a
    const openQuestionPrd = [
      "# PRD — LedgerOps",
      "## 1. Executive Summary & Business Goals",
      "- **Background & Business Opportunity:** Manual billing delays monthly close by 5 days across teams.",
      "- **Problem Statement:** Invoice Ledger eliminates manual billing spreadsheet errors.",
      "- **Glossary (Key Terms):** VAT = Value Added Tax.",
      "## 2. Target Users, Personas & Roles",
      "- Finance admins and auditors manage invoice approvals.",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-currency FX conversion deferred.",
      "- **Assumptions, Constraints & Dependencies:** Depends on Postgres 16 and internal SSO.",
      "- **Open Questions:**",
      "  - [ ] [OQ-1] Confirm tax rounding rule (Owner: Finance)",
      "## 4. Functional Requirements & User Flows",
      "- Invoice Ledger exposes POST /api/invoices.",
      "- **Acceptance Criteria:**",
      "  - [ ] `F1-AC1` Submitting a valid invoice returns HTTP 201",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- API-only service without UI screens.",
      "## 6. Technical Architecture, Data Model & Security",
      "- **Backend:** Node.js + Hono + PostgreSQL.",
      "- **Non-Functional Requirements (Measurable):**",
      "  - Performance: p95 POST /api/invoices under 200ms.",
      "## 7. Release Milestones, Testing & Risks",
      "- Gate tests run before release.",
    ].join("\n");
    writeFileSync(join(dir, ".studio", "PRD.md"), openQuestionPrd, "utf8");

    const oqCheckFailOut = runStudioExpectFail(dir, ["prd", "--check", "--strict", "--json"]);
    const oqReport = JSON.parse(oqCheckFailOut);
    assert.equal(oqReport.ready, false);
    assert.equal(oqReport.unresolvedOpenQuestions.length, 1);
    assert.equal(oqReport.checks.hasOpenQuestionsResolved, false);
    assert.equal(oqReport.sections.find((s) => s.slug.includes("scope")).openQuestionCount, 1);
    assert.ok(runStudioExpectFail(dir, ["gate", "--stage", "2a", "--strict", "--json"]).includes("Open Question"));

    // 3. Unmeasurable NFR sub-section in Ch.6 must FAIL --strict
    const unmeasurableNfrPrd = openQuestionPrd
      .replace("  - [ ] [OQ-1] Confirm tax rounding rule (Owner: Finance)", "  - [x] [OQ-1] Tax rounding rule confirmed (half-up).")
      .replace("  - Performance: p95 POST /api/invoices under 200ms.", "  - Performance: System should feel very smooth without lag.");
    writeFileSync(join(dir, ".studio", "PRD.md"), unmeasurableNfrPrd, "utf8");

    const nfrFailOut = runStudioExpectFail(dir, ["prd", "--check", "--strict", "--json"]);
    const nfrReport = JSON.parse(nfrFailOut);
    assert.equal(nfrReport.ready, false);
    assert.equal(nfrReport.checks.hasNonFunctionalRequirements, true);
    assert.equal(nfrReport.checks.hasMeasurableNfrs, false);

    // 4. Vague Acceptance Criteria in Ch.4 populates vagueCriteria + advisory + score < 100 without breaking --strict
    const vagueAcPrd = openQuestionPrd
      .replace("  - [ ] [OQ-1] Confirm tax rounding rule (Owner: Finance)", "  - [x] [OQ-1] Tax rounding rule confirmed (half-up).")
      .replace("  - [ ] `F1-AC1` Submitting a valid invoice returns HTTP 201", "  - [ ] `F1-AC1` Invoice search must be fast and intuitive");
    writeFileSync(join(dir, ".studio", "PRD.md"), vagueAcPrd, "utf8");

    const vagueReport = JSON.parse(runStudio(dir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(vagueReport.ready, true);
    assert.equal(vagueReport.vagueCriteria.length, 1);
    assert.deepEqual(vagueReport.vagueCriteria[0].terms, ["fast", "intuitive"]);
    assert.equal(vagueReport.checks.hasNoVagueCriteria, false);
    assert.ok(vagueReport.score < 100);
    assert.ok(vagueReport.advisories.some((a) => a.includes("vague acceptance")));

    // 5. Full rigorous PRD reaches score === 100, advisories === [], and context pack captures Ch 3 & Ch 6
    const cleanFullPrd = openQuestionPrd
      .replace("  - [ ] [OQ-1] Confirm tax rounding rule (Owner: Finance)", "  - [x] [OQ-1] Tax rounding rule confirmed (half-up).");
    writeFileSync(join(dir, ".studio", "PRD.md"), cleanFullPrd, "utf8");

    const perfectReport = JSON.parse(runStudio(dir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(perfectReport.ready, true);
    assert.equal(perfectReport.score, 100);
    assert.equal(perfectReport.advisories.length, 0);

    const ctxPack = JSON.parse(runStudio(dir, ["context", "invoices/create-api", "--json"]));
    assert.ok(ctxPack.markdown.includes("Explicit Non-Goals"), "Context pack must include Ch.3 Scope/Assumptions");
    assert.ok(ctxPack.markdown.includes("Non-Functional Requirements (Measurable)"), "Context pack must include Ch.6 NFRs");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v1.5.2 Stage 1 Planning overhaul: Phases 1A-1D docs alignment, DESIGN.md scaffold/interview checks, and Gate 2A advisories", () => {
  const dir = makeTempDir("studio-stage1-v152");
  try {
    runStudio(dir, ["init", "--name", "FieldOps"]);
    runStudio(dir, ["epic", "add", "--id", "dispatch", "--name", "Field Dispatch", "--milestone", "1", "--stories", "Assign field job"]);
    runStudio(dir, ["subtask", "add", "--ref", "dispatch/job-list", "--title", "Build job list", "--layer", "frontend", "--files", "src/Jobs.tsx"]);

    const prd = [
      "# PRD — FieldOps",
      "## 1. Executive Summary & Business Goals",
      "- **Background & Business Opportunity:** Field crews lose work orders on paper sheets every shift.",
      "- **Problem Statement:** Dispatchers cannot verify arrival times in real time across 40 vans.",
      "- **Proposed Solution:** Dispatch hub with mobile job cards and offline sync.",
      "- **Target Impact & Measurable KPIs:** Cut dispatch missed SLA rate below 3% within 90 days.",
      "- **Glossary (Key Terms):** SLA = Service Level Agreement.",
      "## 2. Target Users, Personas & Roles",
      "- Dispatch coordinator (desktop) and field technician (mobile).",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Automated payroll invoicing deferred.",
      "- **Assumptions, Constraints & Dependencies:** Technicians use Android 13 phones in sunlight.",
      "- **Open Questions:**",
      "  - [x] `[OQ-1]` Offline sync interval confirmed at 60 seconds.",
      "## 4. Functional Requirements & User Flows",
      "### Feature 1: Field Dispatch (`dispatch`) — Phase 1",
      "- **Goal:** Assign and track van jobs cleanly.",
      "- **Acceptance Criteria:**",
      "  - [ ] `F1-AC1` Submitting a valid job updates queue under 300ms",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- High-contrast daylight ledger workspace for Desktop Dispatch and Mobile Crew screens.",
      "## 6. Technical Architecture, Data Model & Security",
      "- **Non-Functional Requirements (Measurable):**",
      "  - Performance: p95 job dispatch API under 250ms and WCAG 2.1 AA contrast >= 4.5:1.",
      "## 7. Release Milestones, Testing & Risks",
      "- All tests and Gate 2A pass before Stitch prototyping.",
    ].join("\n");
    writeFileSync(join(dir, ".studio", "PRD.md"), prd, "utf8");
    runStudio(dir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "Dispatch work orders require transactional relational storage"]);
    runStudio(dir, ["erd", "add-table", "--name", "jobs", "--cols", "id:uuid:pk,title:text", "--comment", "Dispatch work orders"]);

    // 1. design --init scaffolds new Section 1 fields and placeholder Section 8 screen line
    runStudio(dir, ["design", "--init"]);
    const initDesignMd = readFileSync(join(dir, "DESIGN.md"), "utf8");
    assert.ok(initDesignMd.includes("Visual References (Likes)"));
    assert.ok(initDesignMd.includes("Anti-References (Dislikes)"));
    assert.ok(initDesignMd.includes("Device & Real-World Context"));
    assert.ok(initDesignMd.includes("Theme Mode (Optional)"));
    assert.ok(initDesignMd.includes("(define primary user goal, first-glance metric, main CTA, and loading/empty/error states)"));
    assert.throws(() => runStudio(dir, ["design", "--check", "--strict"]));

    // 2. Generic auto-generated Section 8 screen text FAILS design --check --strict
    const genericDesignMd = [
      "# Design System: FieldOps",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Help dispatchers verify field arrivals without delay.",
      "- **Visual References (Likes):** Linear list density with high-contrast status pills.",
      "- **Anti-References (Dislikes):** Avoid dark neon gradients and floating glass cards.",
      "## 2. Color Palette & Functional Roles",
      "- **Canvas Background** (`#FAFAF9`): Daylight stone background",
      "- **Elevated Card** (`#FFFFFF`): Job card container",
      "- **Primary Ink** (`#111827`): Main text (WCAG AA contrast >= 4.5:1)",
      "- **Accent Amber** (`#B45309`): Primary assign button",
      "## 3. Typography Rules",
      "- Plus Jakarta Sans 14px body.",
      "## 4. Component Stylings & Interactive States",
      "- Crisp 1px borders, skeletal loaders, inline validation errors.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Single column below 768px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform/opacity only and respect prefers-reduced-motion.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- Zero pure black surfaces and zero neon gradients.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- **Feature 1: Field Dispatch**: Target `DESKTOP` / `MOBILE`, clear primary CTA, business outcome check, and loading/empty/error states",
    ].join("\n");
    writeFileSync(join(dir, "DESIGN.md"), genericDesignMd, "utf8");
    const genericFailOut = runStudioExpectFail(dir, ["design", "--check", "--strict", "--json"]);
    const genericReport = JSON.parse(genericFailOut);
    assert.equal(genericReport.ready, false);
    assert.ok(genericReport.warnings.some((w) => w.includes("generic auto-generated screen text")));

    // 3. Unconfirmed default template palette + missing Theme Mode / Device Context / Taste Dials / Visual References FAILS design --check --strict
    const legacyPaletteDesignMd = [
      "# Design System: FieldOps",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Help dispatchers verify field arrivals cleanly with measurable daily KPIs.",
      "## 2. Color Palette & Functional Roles",
      "- **Canvas Background** (`#F8FAFC`): Primary surface",
      "- **Elevated Card Surface** (`#FFFFFF`): Card fill",
      "- **Primary Ink** (`#0F172A`): High-contrast ink (WCAG AA >= 4.5:1)",
      "- **Muted Steel** (`#475569`): Muted caption text",
      "- **Hairline Border** (`#E2E8F0`): Divider line",
      "- **Accent Teal** (`#0F766E`): Primary CTA button",
      "## 3. Typography Rules",
      "- Plus Jakarta Sans 14px body.",
      "## 4. Component Stylings & Interactive States",
      "- Crisp 1px borders and skeletal loading states.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Collapse below 768px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform and opacity only.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- Zero pure black surfaces.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- **Dispatch Board (`DESKTOP`)**: First-glance overdue van count; primary CTA Assign Van; loading skeleton and retry states.",
    ].join("\n");
    writeFileSync(join(dir, "DESIGN.md"), legacyPaletteDesignMd, "utf8");
    const legacyDesignReport = JSON.parse(runStudioExpectFail(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(legacyDesignReport.ready, false);
    assert.equal(legacyDesignReport.checks.hasVisualReferences, false);
    assert.equal(legacyDesignReport.checks.hasDefaultThemeMode, false);
    assert.equal(legacyDesignReport.checks.hasTasteDials, false);
    assert.equal(legacyDesignReport.checks.usesDefaultTemplatePalette, true);
    assert.ok(legacyDesignReport.warnings.length >= 3);

    // Confirming interview fields + (user-approved) on palette passes design --check --strict
    const approvedDefaultDesignMd = legacyPaletteDesignMd
      .replace(
        "- **Business & Conversion Goal:** Help dispatchers verify field arrivals cleanly with measurable daily KPIs.",
        [
          "- **Business & Conversion Goal:** Help dispatchers verify field arrivals cleanly with measurable daily KPIs.",
          "- **Visual References (Likes):** Linear dispatch lists for crisp priority scanning.",
          "- **Anti-References (Dislikes):** Avoid heavy dark gradients and rainbow tags.",
          "- **Device & Real-World Context:** Office desktop and outdoor daylight tablets.",
          "- **Default Theme Mode:** Light default with subtle surface contrast.",
          "- **Calibrated Taste Dials:** Density 7, Variance 4, Motion 2.",
        ].join("\n"),
      )
      .replace("## 2. Color Palette & Functional Roles", "## 2. Color Palette & Functional Roles\n- Palette confirmed (user-approved) after interview.");
    writeFileSync(join(dir, "DESIGN.md"), approvedDefaultDesignMd, "utf8");
    const approvedDesignReport = JSON.parse(runStudio(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(approvedDesignReport.ready, true);
    assert.equal(approvedDesignReport.score, 100);

    // 4. Gate 2A BLOCKS when techstack.json is empty, ADR missing, or signoff missing (Vibe Pack is advisory on standard) -> then passes when completed
    const gateWithMissing = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--json"]));
    assert.equal(gateWithMissing.targetGate.ready, false);
    assert.ok(gateWithMissing.targetGate.blockers.some((b) => b.includes("techstack --sync")));
    assert.ok(gateWithMissing.targetGate.advisory.some((a) => a.includes("Vibe Pack")));
    assert.ok(gateWithMissing.targetGate.blockers.some((b) => b.includes("adr add")));
    assert.ok(gateWithMissing.targetGate.blockers.some((b) => b.includes("signoff --stage 1")));

    writeFileSync(join(dir, ".studio", "techstack.json"), JSON.stringify({
      updatedAt: "2026-12-16T00:00:00Z",
      summary: "React + Node",
      layers: [{ name: "Frontend", summary: "React", tools: [{ name: "React", version: "19", role: "UI" }] }],
      connections: [],
    }), "utf8");
    runStudio(dir, ["adr", "add", "--title", "React + PostgreSQL Dispatch Stack", "--decision", "Use React SPA with Node API and PostgreSQL."]);
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs", "feature-map.md"), "# Feature Map\n- Field Dispatch -> jobs\n", "utf8");
    writeFileSync(join(dir, "docs", "prompt-guide.md"), "# Prompt Guide\n- FieldOps workflow.\n", "utf8");
    writeFileSync(join(dir, "AGENTS.md"), "# AGENTS.md\n- Stack: Node.js + PostgreSQL + Drizzle\n- Verify: npm test && npm run build\n", "utf8");
    runStudio(dir, ["signoff", "--stage", "1", "--note", "FieldOps Stage 1 approved"]);

    const gateResolved = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--strict", "--json"]));
    assert.equal(gateResolved.targetGate.ready, true);

    // 5. Stage 1 Planning guide order & Prompt Guide alignment assertions (modular hub + phase files)
    const stage1Hub = readFileSync(join(SKILL_DIR, "references", "stage-1-planning.md"), "utf8");
    const stage1A = readFileSync(join(SKILL_DIR, "references", "stage-1a-discovery.md"), "utf8");
    const stage1B = readFileSync(join(SKILL_DIR, "references", "stage-1b-architecture.md"), "utf8");
    const stage1C = readFileSync(join(SKILL_DIR, "references", "stage-1c-design.md"), "utf8");
    const stage1D = readFileSync(join(SKILL_DIR, "references", "stage-1d-backlog.md"), "utf8");
    assert.ok(stage1Hub.includes("Phase 1A") && stage1Hub.includes("Phase 1B") && stage1Hub.includes("Phase 1C") && stage1Hub.includes("Phase 1D"));
    assert.ok(stage1A.includes("5 Mandatory Clusters") && stage1C.includes("4-Cluster Intensive Design Interview"));
    assert.ok(stage1B.includes("Auth & Validation"));
    assert.ok(stage1D.includes("gate --stage 2a --strict"), "gate --stage 2a --strict must appear in Phase 1D after Phase 1C DESIGN.md creation");

    const promptTpl = readFileSync(join(SKILL_DIR, "resources", "prompt-guide-template.md"), "utf8");
    assert.equal(/write DESIGN\.md first/i.test(promptTpl), false, "Stage 2A prompt guide must not tell the agent to draft DESIGN.md from scratch");
    assert.ok(promptTpl.includes("Stage 1 planning and DESIGN.md are approved"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v1.5.3 Phase 1B overhaul: strict ERD engine/empty/relation checks, FK auto-sync, ADR supersede/baseline gate, PRD techstack detection, and per-stack board UI", () => {
  const dir = makeTempDir("studio-phase1b-v153");
  try {
    runStudio(dir, ["init", "--name", "Homelab Ops", "--no-ui"]);

    // 1. Fresh init ERD ("Not chosen yet", 0 tables) must FAIL erd --check --strict & gate 2a
    const initErdErr = JSON.parse(runStudioExpectFail(dir, ["erd", "--check", "--strict", "--json"]));
    assert.equal(initErdErr.ready, false);
    assert.ok(initErdErr.errors.some((e) => e.includes("not chosen yet")));
    assert.ok(initErdErr.errors.some((e) => e.includes("No tables defined")));

    // 2. Database-free app (`erd set-engine --engine None --reason ...`) passes strict ERD check with 0 tables
    runStudio(dir, ["erd", "set-engine", "--engine", "None", "--reason", "Static brand site with no persistent user database"]);
    const noneErdOk = JSON.parse(runStudio(dir, ["erd", "--check", "--strict", "--json"]));
    assert.equal(noneErdOk.ready, true);
    assert.equal(noneErdOk.errors.length, 0);
    assert.equal(noneErdOk.warnings.length, 0);

    // 3. Switch back to PostgreSQL -> add-table + add-relation auto-syncs fk/onDelete onto child column
    runStudio(dir, ["erd", "set-engine", "--engine", "PostgreSQL", "--reason", "PostgreSQL pairs cleanly with Drizzle ORM and Docker VPS hosting"]);
    runStudio(dir, ["erd", "add-table", "--name", "nodes", "--cols", "id:uuid:pk,hostname:text:unique", "--comment", "Homelab server nodes"]);
    runStudio(dir, ["erd", "add-table", "--name", "services", "--cols", "id:uuid:pk,node_id:uuid,title:text", "--comment", "Docker services running per node"]);
    runStudio(dir, ["erd", "add-relation", "--from", "nodes", "--to", "services", "--to-col", "node_id", "--cardinality", "1:N", "--on-delete", "CASCADE", "--comment", "Each node hosts many services"]);

    const syncedErdJson = JSON.parse(readFileSync(join(dir, ".studio", "erd.json"), "utf8"));
    const nodeFkCol = syncedErdJson.tables.find((t) => t.name === "services").columns.find((c) => c.name === "node_id");
    assert.equal(nodeFkCol.fk, "nodes.id");
    assert.equal(nodeFkCol.onDelete, "CASCADE");
    const relErdOk = JSON.parse(runStudio(dir, ["erd", "--check", "--strict", "--json"]));
    assert.equal(relErdOk.ready, true);
    assert.equal(relErdOk.warnings.length, 0);

    // Unsynced relation lacking comment must fail --strict
    syncedErdJson.relations[0].comment = "";
    delete syncedErdJson.tables[1].columns[1].fk;
    writeFileSync(join(dir, ".studio", "erd.json"), JSON.stringify(syncedErdJson, null, 2), "utf8");
    const warnErd = JSON.parse(runStudioExpectFail(dir, ["erd", "--check", "--strict", "--json"]));
    assert.ok(warnErd.warnings.some((w) => w.includes("no plain-language 'comment'")));
    assert.ok(warnErd.warnings.some((w) => w.includes("not mirrored on column")));

    // Restore clean ERD via add-relation
    runStudio(dir, ["erd", "add-relation", "--from", "nodes", "--to", "services", "--to-col", "node_id", "--cardinality", "1:N", "--on-delete", "CASCADE", "--comment", "Each node hosts many services"]);

    // 4. ADR baseline gate & adr supersede
    runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core Stack", "--milestone", "1", "--stories", "Node Status API"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/api", "--title", "Add API", "--layer", "backend", "--files", "src/api.ts"]);
    runStudio(dir, ["adr", "--init"]);
    const gateOnlyDefaultAdr = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--json"]));
    assert.ok(gateOnlyDefaultAdr.targetGate.blockers.some((b) => b.includes("default baseline template")));

    runStudio(dir, ["adr", "add", "--title", "Host on Homelab Docker with Cloudflare Tunnel", "--decision", "Run Hono + PostgreSQL in Docker Compose on local mini PC."]);
    const gateWithRealAdr = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--json"]));
    assert.equal(gateWithRealAdr.targetGate.blockers.some((b) => b.includes("default baseline template")), false);

    const supersedeRes = JSON.parse(runStudio(dir, ["adr", "supersede", "--id", "ADR-001", "--by", "ADR-002", "--json"]));
    assert.equal(supersedeRes.status, "Superseded by ADR-002");
    assert.ok(readFileSync(join(dir, ".studio", "ADR.md"), "utf8").includes("Superseded by ADR-002"));

    // 5. PRD-driven Tech Stack detection (zero package.json) + no MyQuran leak + per-stack board UI
    const prdWithCh6 = [
      "# PRD — Homelab Ops",
      "## 1. Executive Summary & Business Goals",
      "- Monitor Homelab Docker containers from any browser cleanly.",
      "## 2. Target Users, Personas & Roles",
      "- Self-hoster admin.",
      "## 3. Scope, Business Rules & Non-Goals",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Multi-tenant billing deferred.",
      "## 4. Functional Requirements & User Flows",
      "- List nodes and container health.",
      "- [ ] GET /api/nodes returns HTTP 200 within 150ms",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- Clean diagnostic table view.",
      "## 6. Technical Architecture, Data Model & Security",
      "- **Frontend:** Next.js + Tailwind CSS + TypeScript.",
      "- **Backend:** Node.js + Hono API server.",
      "- **Database & ORM:** PostgreSQL + Drizzle ORM + Redis cache.",
      "- **API & Integration:** REST OpenAPI + TanStack Query.",
      "- **Auth & Validation:** Better Auth + HttpOnly session + Zod.",
      "- **Testing & Hosting:** Vitest + Playwright; Homelab Docker + Cloudflare Tunnel.",
      "- **Non-Functional Requirements (Measurable):**",
      "  - Performance: p95 GET /api/nodes under 150ms.",
      "## 7. Release Milestones, Testing & Risks",
      "- Automated smoke suite before release.",
    ].join("\n");
    writeFileSync(join(dir, ".studio", "PRD.md"), prdWithCh6, "utf8");
    runStudio(dir, ["techstack", "--sync"]);

    const tsSynced = JSON.parse(readFileSync(join(dir, ".studio", "techstack.json"), "utf8"));
    const tsNames = tsSynced.layers.flatMap((l) => l.items.map((i) => i.name));
    assert.ok(tsNames.includes("Next.js") && tsNames.includes("Hono Server") && tsNames.includes("Drizzle ORM"));
    assert.ok(tsNames.includes("Better Auth") && tsNames.includes("Homelab / Self-Hosted"));
    assert.equal(tsNames.some((n) => /myquran|kemenag/i.test(n)), false);

    runStudio(dir, ["board"]);
    const boardHtml = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.ok(boardHtml.includes("wf-stack-list") && boardHtml.includes("wf-stack-role"));

    // 6. Phase 1B docs assert layer-by-layer consultation & Hosting options & Ch.6 before techstack --sync
    const stage1BDoc = readFileSync(join(SKILL_DIR, "references", "stage-1b-architecture.md"), "utf8");
    const presetsDoc = readFileSync(join(SKILL_DIR, "resources", "techstack-presets.md"), "utf8");
    assert.ok(stage1BDoc.includes("Architecture & Data Summary Confirmation"));
    assert.ok(stage1BDoc.includes("Homelab") && stage1BDoc.includes("VPS + Docker") && stage1BDoc.includes("Managed PaaS"));
    assert.ok(stage1BDoc.includes("2. **Sync PRD Chapter 6 First:**") && stage1BDoc.includes("3. **Per-Stack Architecture Map"));
    assert.ok(stage1BDoc.indexOf("2. **Sync PRD Chapter 6 First:**") < stage1BDoc.indexOf("3. **Per-Stack Architecture Map"));
    assert.ok(presetsDoc.includes("Step-by-Step 7-Layer Interactive Consultation Guide"));
    assert.equal(presetsDoc.includes("PRD Stage 1.3"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Stage 1 comprehensive gaps fix: Non-Goals sub-block, --no-ui PRD Ch.5, OKLCH/HSL tokens, dual-theme contrast, vibepack, context DESIGN excerpt & signoff", () => {
  const dir = makeTempDir("studio-stage1-gaps");
  try {
    // 1. Existing GEMINI.md respected by vibepack --init; Tailwind v4 OKLCH + shadcn HSL + rgb() detected in packages/ui
    mkdirSync(join(dir, "packages", "ui", "src", "styles"), { recursive: true });
    writeFileSync(join(dir, "GEMINI.md"), "# GEMINI.md\nCustom locked Gemini rules for Stage 1 verification.\n", "utf8");
    writeFileSync(join(dir, "packages", "ui", "src", "styles", "globals.css"), [
      "@theme {",
      '  --font-sans: "Instrument Sans", sans-serif;',
      "  --color-accent: oklch(0.55 0.14 185);",
      "}",
      ":root {",
      "  --canvas-bg: 210 40% 98%;",
      "  --primary-ink: rgb(15, 23, 42);",
      "}",
    ].join("\n"), "utf8");

    runStudio(dir, ["init", "--name", "AuditStack"]);
    const initErd = JSON.parse(readFileSync(join(dir, ".studio", "erd.json"), "utf8"));
    assert.ok(initErd.engineReason.includes("Phase 1B"), "erd.json must reference Phase 1B instead of stale Stage 1/3");

    const detectedTokens = JSON.parse(runStudio(dir, ["design", "--detect", "--json"]));
    assert.ok(detectedTokens.fonts.includes("Instrument Sans"));
    assert.ok(detectedTokens.colors.some((c) => c.name === "Color Accent"), "OKLCH token must be converted and detected");
    assert.ok(detectedTokens.colors.some((c) => c.name === "Canvas Bg"), "Bare shadcn HSL triple must be converted and detected");
    assert.ok(detectedTokens.colors.some((c) => c.hex === "#0F172A"), "rgb() token must be converted and detected");

    // 2. Empty Non-Goals bullet inside a long Chapter 3 must FAIL checks.hasNonGoals & prd --check --strict
    const emptyNonGoalsPrd = [
      "# PRD — AuditStack",
      "## 1. Executive Summary & Business Goals",
      "- **Background & Business Opportunity:** Teams track compliance manually across disconnected sheets.",
      "- **Problem Statement:** AuditStack unifies audit evidence tracking for mid-size compliance teams.",
      "## 2. Target Users, Personas & Roles",
      "- Internal auditors and engineering leads.",
      "## 3. Scope, Business Rules & Non-Goals",
      "### Subheading Outside Ch4 Should Not Pollute Design Screens",
      "- **In-Scope MVP Deliverables:** Controls library, evidence upload, quarterly sign-off, and automated exports.",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):**",
      "- **Assumptions, Constraints & Dependencies:** PostgreSQL 16 required.",
      "## 4. Functional Requirements & User Flows",
      "### Feature 1: Evidence Vault (`evidence-vault`) — Milestone 1",
      "- Collect audit evidence files cleanly.",
      "- **Acceptance Criteria:**",
      "  - [ ] `F1-AC1` Uploading PDF stores SHA-256 checksum under 250ms",
      "## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)",
      "- Calm editorial evidence desk layout.",
      "## 6. Technical Architecture, Data Model & Security",
      "- **Non-Functional Requirements (Measurable):**",
      "  - Performance: p95 upload API under 300ms.",
      "## 7. Release Milestones, Testing & Risks",
      "- Verified before release.",
    ].join("\n");
    writeFileSync(join(dir, ".studio", "PRD.md"), emptyNonGoalsPrd, "utf8");
    const emptyNgAudit = JSON.parse(runStudioExpectFail(dir, ["prd", "--check", "--strict", "--json"]));
    assert.equal(emptyNgAudit.checks.hasNonGoals, false, "Empty Explicit Non-Goals bullet must fail even when Chapter 3 has long In-Scope text");

    // Fix Non-Goals cleanly and verify design --init only pulls Chapter 4 ### headings
    const validPrd = emptyNonGoalsPrd.replace(
      "- **Explicit Non-Goals (Out of Scope for This Cycle):**",
      "- **Explicit Non-Goals (Out of Scope for This Cycle):** Automated SOC2 auditor billing deferred.",
    );
    writeFileSync(join(dir, ".studio", "PRD.md"), validPrd, "utf8");
    runStudio(dir, ["prd", "--check", "--strict", "--json"]);
    runStudio(dir, ["design", "--init"]);
    const initDesign = readFileSync(join(dir, "DESIGN.md"), "utf8");
    assert.ok(initDesign.includes("Feature 1: Evidence Vault"), "Ch.4 feature heading must appear in Section 8");
    assert.equal(initDesign.includes("Subheading Outside Ch4"), false, "Non-Ch.4 ### subheadings must NOT appear in Section 8");

    // 3. Dual-theme contrast (Light + Dark backgrounds/inks together) passes; low-contrast Accent button warns
    const dualThemeDesign = [
      "# Design System: AuditStack",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Speed up quarterly evidence collection accuracy.",
      "- **Visual References (Likes):** Vanta and Linear clean compliance ledgers.",
      "- **Anti-References (Dislikes):** Avoid dark purple neon dashboards.",
      "- **Device & Real-World Context:** Desktop audit consoles across daylight and dim offices.",
      "- **Default Theme Mode:** System toggle supporting Light and Dark surfaces cleanly.",
      "- **Calibrated Taste Dials:** Density 7, Variance 3, Motion 2.",
      "## 2. Color Palette & Functional Roles",
      "- **Light Canvas** (`#F8FAFC`): Light theme canvas background",
      "- **Light Primary Ink** (`#0F172A`): Primary text on light canvas (WCAG AA >= 4.5:1 contrast)",
      "- **Dark Canvas** (`#0B1120`): Dark theme canvas background",
      "- **Dark Primary Ink** (`#F1F5F9`): Primary text on dark canvas (WCAG AA >= 4.5:1 contrast)",
      "- **Brand Accent** (`#0F766E`): Primary CTA button",
      "## 3. Typography Rules",
      "- **Display & Headings:** Instrument Sans semi-bold",
      "- **Body Copy:** Instrument Sans 15px, line-height 1.55",
      "## 4. Component Stylings & Interactive States",
      "- Crisp 1px borders, skeletal loaders, inline validation errors.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Single column below 768px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform and opacity only; honor prefers-reduced-motion.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- Zero pure black #000000 surfaces.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- **Evidence Vault (`DESKTOP`)**: First-glance open requests count; primary CTA Upload Evidence; loading/empty/error states.",
    ].join("\n");
    writeFileSync(join(dir, "DESIGN.md"), dualThemeDesign, "utf8");
    const dualReport = JSON.parse(runStudio(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(dualReport.ready, true, "Dual-theme palette must match Light ink -> Light bg and Dark ink -> Dark bg without false contrast errors");

    const lowAccentDesign = dualThemeDesign.replace("#0F766E", "#6366F1");
    writeFileSync(join(dir, "DESIGN.md"), lowAccentDesign, "utf8");
    const lowAccentReport = JSON.parse(runStudioExpectFail(dir, ["design", "--check", "--strict", "--json"]));
    assert.ok(lowAccentReport.warnings.some((w) => w.includes("accent") && w.includes("contrast")), "Low-contrast accent CTA must trigger warning");

    writeFileSync(join(dir, "DESIGN.md"), dualThemeDesign, "utf8");
    const secTypo = JSON.parse(runStudio(dir, ["design", "--section", "typography", "--json"]));
    assert.ok(secTypo.content.includes("Instrument Sans"));

    // Screenshot/URL inspiration reference + omitted Theme Mode (optional) must still pass --strict at score 100
    const noThemeToggleDesign = dualThemeDesign
      .replace(
        "- **Visual References (Likes):** Vanta and Linear clean compliance ledgers.",
        "- **Reference Screenshot / URL:** https://example.com/audit-ref (layout inspiration only, emerald palette customized to user request).",
      )
      .replace("- **Default Theme Mode:** System toggle supporting Light and Dark surfaces cleanly.\n", "");
    writeFileSync(join(dir, "DESIGN.md"), noThemeToggleDesign, "utf8");
    const noThemeReport = JSON.parse(runStudio(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(noThemeReport.ready, true, "Omitting optional Theme Mode must still pass strict check");
    assert.equal(noThemeReport.score, 100);
    assert.ok(noThemeReport.advisories.some((a) => a.includes("Optional: Section 1 does not specify a Theme Mode")));

    const singleFixedThemeDesign = noThemeToggleDesign.replace(
      "- **Calibrated Taste Dials:**",
      "- **Theme Mode (Optional):** Single fixed theme without switcher.\n- **Calibrated Taste Dials:**",
    );
    writeFileSync(join(dir, "DESIGN.md"), singleFixedThemeDesign, "utf8");
    const singleThemeReport = JSON.parse(runStudio(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(singleThemeReport.checks.hasDefaultThemeMode, true);
    assert.equal(singleThemeReport.ready, true);

    writeFileSync(join(dir, "DESIGN.md"), dualThemeDesign, "utf8");

    // 4. Vibe Pack init respects GEMINI.md, checks placeholders, Context Pack carries DESIGN spec, and Gate 2A requires backlog quality + signoff
    runStudio(dir, ["vibepack", "--init"]);
    assert.equal(existsSync(join(dir, "AGENTS.md")), false, "vibepack --init must NOT create AGENTS.md when GEMINI.md exists");
    assert.ok(existsSync(join(dir, "docs", "feature-map.md")));
    assert.ok(existsSync(join(dir, "docs", "prompt-guide.md")));
    assert.throws(() => runStudio(dir, ["vibepack", "--check", "--strict"]), "Unfilled docs/feature-map.md must fail vibepack --check --strict");

    writeFileSync(join(dir, "docs", "feature-map.md"), "# Feature Map — AuditStack\n- Evidence Vault -> evidence_files\n- External: None\n", "utf8");
    const vpReady = JSON.parse(runStudio(dir, ["vibepack", "--check", "--strict", "--json"]));
    assert.equal(vpReady.ready, true);
    assert.equal(vpReady.contractFile, "GEMINI.md");

    runStudio(dir, ["epic", "add", "--id", "vault", "--name", "Evidence Vault", "--milestone", "1", "--stories", "Upload Evidence"]);
    runStudio(dir, ["subtask", "add", "--ref", "vault/ui", "--title", "Build Evidence Upload UI", "--story", "Upload Evidence", "--layer", "frontend", "--files", "src/Vault.tsx", "--ac", "F1-AC1 stores SHA-256 under 250ms"]);
    const ctxOut = JSON.parse(runStudio(dir, ["context", "vault/ui", "--json"]));
    assert.ok(ctxOut.markdown.includes("Design System & Screen Spec (DESIGN.md)"), "Frontend context pack must include DESIGN.md tokens and screens");
    assert.ok(ctxOut.markdown.includes("#0F766E") && ctxOut.markdown.includes("Instrument Sans"));

    runStudio(dir, ["erd", "set-engine", "--engine", "None", "--reason", "Local file staging only during prototype"]);
    runStudio(dir, ["adr", "add", "--title", "AuditStack Core", "--decision", "Vite + React frontend"]);
    runStudio(dir, ["techstack", "--sync"]);
    writeFileSync(join(dir, ".studio", "wiki", "01-overview.md"), "# Overview\nAuditStack UI.\n", "utf8");
    const idxOut = JSON.parse(runStudio(dir, ["index", "--json"]));
    const allSums = Object.fromEntries(idxOut.files.map((f) => [f.path, { summary: `Summary for ${f.path}.` }]));
    writeFileSync(join(dir, ".studio", "summaries.json"), JSON.stringify(allSums), "utf8");

    // Unknown story in tasks.json fails validateData
    const tasksRaw = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    tasksRaw.tasks[0].story = "NonExistentStory";
    writeFileSync(join(dir, ".studio", "tasks.json"), JSON.stringify(tasksRaw, null, 2), "utf8");
    assert.throws(() => runStudio(dir, ["validate"]), "validate must reject unknown story reference");
    tasksRaw.tasks[0].story = "Upload Evidence";
    writeFileSync(join(dir, ".studio", "tasks.json"), JSON.stringify(tasksRaw, null, 2), "utf8");

    // Gate 2A fails before signoff, passes right after signoff
    assert.throws(() => runStudio(dir, ["gate", "--stage", "2a", "--strict"]), "Gate 2A must block until signoff --stage 1 is recorded");
    runStudio(dir, ["signoff", "--stage", "1", "--note", "User approved Phases 1A-1D"]);
    const finalGate = JSON.parse(runStudio(dir, ["gate", "--stage", "2a", "--strict", "--json"]));
    assert.equal(finalGate.targetGate.ready, true);

    // 5. --no-ui PRD with concise N/A Chapter 5 scores 100 on prd --check --strict & English summary alignment
    const apiPrd = validPrd.replace("- Calm editorial evidence desk layout.", "- N/A");
    const apiDir = makeTempDir("studio-stage1-noui");
    try {
      runStudio(apiDir, ["init", "--name", "AuditStack API", "--no-ui"]);
      writeFileSync(join(apiDir, ".studio", "PRD.md"), apiPrd, "utf8");
      const apiPrdAudit = JSON.parse(runStudio(apiDir, ["prd", "--check", "--strict", "--json"]));
      assert.equal(apiPrdAudit.checks.hasVisualDesign, true);
      assert.equal(apiPrdAudit.score, 100);
    } finally {
      rmSync(apiDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }

    const stage1ADoc = readFileSync(join(SKILL_DIR, "references", "stage-1a-discovery.md"), "utf8");
    const stage1CDoc = readFileSync(join(SKILL_DIR, "references", "stage-1c-design.md"), "utf8");
    const stage1DDoc = readFileSync(join(SKILL_DIR, "references", "stage-1d-backlog.md"), "utf8");
    assert.ok(stage1ADoc.includes("English") && !stage1ADoc.includes("in the user's language"));
    assert.ok(stage1DDoc.includes("vibepack --init") && stage1DDoc.includes("signoff --stage 1"));
    assert.ok(stage1CDoc.includes("local image or screenshot") && stage1CDoc.includes("public website URL"));
    assert.ok(stage1CDoc.includes("Theme Mode (Optional)") && stage1CDoc.includes("Light + Dark + System"));
    assert.ok(stage1CDoc.includes("design-consultation-guide.md") && stage1CDoc.includes("UI Component Library & Icon Set"));
    const designTplDoc = readFileSync(join(SKILL_DIR, "resources", "design-md-template.md"), "utf8");
    assert.ok(designTplDoc.includes("Theme Mode (Optional)") && designTplDoc.includes("never copied 1:1") && designTplDoc.includes("UI Library & Icon Set"));
    const designConsultDoc = readFileSync(join(SKILL_DIR, "resources", "design-consultation-guide.md"), "utf8");
    assert.ok(designConsultDoc.includes("Plain-Language Taste Dials") && designConsultDoc.includes("Warm Editorial Stone") && designConsultDoc.includes("Midnight Console"));
    assert.ok(designConsultDoc.includes("shadcn/ui") && designConsultDoc.includes("Lucide") && designConsultDoc.includes("Phosphor") && designConsultDoc.includes("Tabler"));

    // 6. board.html includes live theme preview specimen grid & dark mood starter passes strict contrast check
    runStudio(dir, ["board"]);
    const previewBoardHtml = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.ok(previewBoardHtml.includes("design-live-preview-grid") && previewBoardHtml.includes("Light Mode Preview") && previewBoardHtml.includes("Dark Mode Preview"));

    // 7. Board UI overhaul: 5 top tabs (Roadmap, Workflow, Architecture, ERD, Kanban), inline borderless live status,
    // blueprint.md n8n Workflow parsing, and Swarm arena hiding idle specialists
    const navSliceMatch = previewBoardHtml.match(/<nav class="segmented" id="mainSwitch"[\s\S]*?<\/nav>/);
    assert.ok(navSliceMatch, "mainSwitch nav must exist");
    const navHtml = navSliceMatch[0];
    for (const keptTab of ["data-view=\"roadmap\"", "data-view=\"workflow\"", "data-view=\"techstack\"", "data-view=\"erd\"", "data-view=\"kanban\""]) {
      assert.ok(navHtml.includes(keptTab), `Top bar missing expected tab ${keptTab}`);
    }
    for (const removedTab of ["data-view=\"prd\"", "data-view=\"design\"", "data-view=\"wiki\""]) {
      assert.ok(!navHtml.includes(removedTab), `Top bar must NOT display ${removedTab}`);
    }
    assert.ok(previewBoardHtml.includes("data-nav=\"prd\"") && previewBoardHtml.includes("data-nav=\"design\"") && previewBoardHtml.includes("data-nav=\"wiki\""), "Project Contents sidebar must still link PRD, Design, and Wiki");
    assert.ok(/<div class="brand-title-row">[\s\S]*?id="projectTitle"[\s\S]*?id="liveStatusBtn"[\s\S]*?<\/div>/.test(previewBoardHtml), "liveStatusBtn must sit inline beside projectTitle inside brand-title-row");

    // Parse blueprint.md with multiple Mermaid flowcharts (subgraphs, decisions, databases, external dashed links)
    writeFileSync(join(dir, "blueprint.md"), [
      "# App Blueprint — AuditStack",
      "",
      "## Main Intake Workflow",
      "```mermaid",
      "flowchart LR",
      "  subgraph Client",
      "    U([User Upload]) --> G{Valid SHA-256?}",
      "  end",
      "  G -->|Yes| API[Save Metadata]",
      "  G -->|No| ERR([Show Validation Error])",
      "  API --> DB[(PostgreSQL Vault)]",
      "  API -.->|async| WH[Webhook Notifier]",
      "```",
      "",
      "## Audit Export Flow",
      "```mermaid",
      "flowchart TD",
      "  A[Auditor Trigger] --> B[Generate PDF Bundle] --> C([Download Ready])",
      "```",
    ].join("\n"), "utf8");
    runStudio(dir, ["board"]);
    const wfBoardHtml = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    const dataMatch = wfBoardHtml.match(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(dataMatch, "studio-data JSON payload must exist in board.html");
    const embeddedData = JSON.parse(dataMatch[1]);
    assert.equal(embeddedData.workflowData.sourceFile, "blueprint.md");
    assert.equal(embeddedData.workflowData.flows.length, 2);
    assert.equal(embeddedData.workflowData.flows[0].title, "Main Intake Workflow");
    assert.ok(embeddedData.workflowData.flows[0].nodes.some((n) => n.id === "G" && n.kind === "decision" && n.group === "Client"));
    assert.ok(embeddedData.workflowData.flows[0].nodes.some((n) => n.id === "DB" && n.kind === "database"));
    assert.ok(embeddedData.workflowData.flows[0].edges.some((e) => e.from === "API" && e.to === "WH" && e.style === "dashed" && e.label === "async"));
    assert.ok(wfBoardHtml.includes("Show specialists ONLY when there is active doing work!"), "Board script must guard specialists behind active doing work");
    assert.ok(wfBoardHtml.includes("swarm-core-btn") && !wfBoardHtml.includes("crew-standby"), "Idle specialist standby strip must be removed in favor of Swarm Coordinator Core");

    const darkMoodDesign = [
      "# Design System: AuditStack Dark",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- **Business & Conversion Goal:** Help engineers spot failing jobs under dim server-room lighting.",
      "- **Visual References (Likes):** Linear dark operations console for fast log scanning.",
      "- **Anti-References (Dislikes):** Avoid pure #000000 black or glowing purple shadows.",
      "- **Device & Real-World Context:** Desktop monitors in dark operations centers.",
      "- **Theme Mode (Optional):** Dark only.",
      "- **Calibrated Taste Dials:** Density 8, Variance 2, Motion 2.",
      "## 2. Color Palette & Functional Roles",
      "- **Canvas Background** (`#0B1120`): Midnight dark canvas",
      "- **Elevated Card Surface** (`#111827`): Elevated panel container",
      "- **Primary Ink** (`#F1F5F9`): High-contrast primary copy (WCAG AA >= 4.5:1)",
      "- **Muted Steel** (`#94A3B8`): Secondary caption ink",
      "- **Hairline Border** (`#1E293B`): Structural 1px divider",
      "- **Accent Teal** (`#14B8A6`): Primary CTA button",
      "## 3. Typography Rules",
      "- **Display & Headings:** Instrument Sans",
      "## 4. Component Stylings & Interactive States",
      "- **UI Library & Icon Set:** shadcn/ui + Radix + Tabler Icons.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Responsive collapse below 768px with 44px tap targets.",
      "## 6. Motion & Micro-Interactions",
      "- Animate transform/opacity and honor prefers-reduced-motion.",
      "## 7. Anti-Slop Guardrails (Never-Do Rules)",
      "- No pure #000000 surfaces and no neon gradients.",
      "## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)",
      "- **Ops Console (`DESKTOP`)**: First-glance error counter, primary CTA Acknowledge Alert, skeletal loading/empty/error states.",
    ].join("\n");
    writeFileSync(join(dir, "DESIGN.md"), darkMoodDesign, "utf8");
    const darkReport = JSON.parse(runStudio(dir, ["design", "--check", "--strict", "--json"]));
    assert.equal(darkReport.ready, true);
    assert.equal(darkReport.score, 100);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("Detects and embeds docs/DESIGN.md when root and .studio DESIGN.md are absent", () => {
  const dir = makeTempDir("studio-docs-design");
  try {
    runStudio(dir, ["init", "--name", "DocsDesignApp"]);
    mkdirSync(join(dir, "docs"), { recursive: true });
    const docsDesign = [
      "# Docs Design System",
      "## 1. Visual Theme, Atmosphere & Business Purpose",
      "- Clear operational clarity on light paper canvas.",
      "## 2. Color Palette & Functional Roles",
      "- Canvas #F8F8F4, Surface #FFFFFF, Primary Ink #242621, Accent #855D18.",
      "## 3. Typography Rules",
      "- DM Sans with 14px body.",
      "## 4. Component Stylings & Interactive States",
      "- 1px borders and visible focus rings.",
      "## 5. Layout, Rhythm & Mobile Responsiveness",
      "- Collapse columns below 900px with 44px touch targets.",
      "## 6. Motion & Micro-Interactions",
      "- 150ms hover transitions honoring prefers-reduced-motion.",
      "## 7. Content & Layout Guardrails",
      "- No pure #000000 backgrounds.",
      "## 8. Core Screen Inventory & Business Flows",
      "- Overview workspace and approval drawer.",
    ].join("\n");
    writeFileSync(join(dir, "docs", "DESIGN.md"), docsDesign, "utf8");

    const report = JSON.parse(runStudio(dir, ["design", "--check", "--json"]));
    assert.ok(report.path && report.path.endsWith(join("docs", "DESIGN.md")));
    assert.equal(report.sectionCount, 8);
    assert.ok(report.score > 0);

    runStudio(dir, ["board"]);
    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    const dataMatch = html.match(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(dataMatch, "studio-data JSON payload must exist in board.html");
    const payload = JSON.parse(dataMatch[1]);
    assert.ok(payload.designMd.includes("# Docs Design System"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0 Phase 1: Scope Guard, CR-xx approval unblocking, and consistency/waiver audits", () => {
  const dir = makeTempDir("studio-v2-phase1");
  try {
    runStudio(dir, ["init", "--name", "Scope Guard App", "--no-ui"]);
    runStudio(dir, ["scope", "--init", "--add-readonly", "prisma/schema.prisma", "--add-in-scope", "Core billing API"]);
    runStudio(dir, ["epic", "add", "--id", "billing", "--name", "Billing Core", "--milestone", "1"]);
    runStudio(dir, [
      "subtask", "add", "--ref", "billing/schema-edit", "--title", "Edit Prisma schema",
      "--layer", "backend", "--files", "prisma/schema.prisma",
    ]);

    const blockedStart = runStudioExpectFail(dir, ["start", "billing/schema-edit"]);
    assert.ok(blockedStart.includes("Scope Guard blocked"), "start must block read-only file edits");

    runStudio(dir, [
      "cr", "add", "--title", "Unlock billing schema", "--reason", "Approved billing entity change",
      "--paths", "prisma/schema.prisma", "--approve", "--by", "owner",
    ]);
    runStudio(dir, ["start", "billing/schema-edit"]);
    const statusAfterStart = JSON.parse(runStudio(dir, ["status", "--json"]));
    assert.equal(statusAfterStart.counts.doing, 1);

    const prdPath = join(dir, ".studio", "PRD.md");
    const fakeSecret = "sk-" + "testkey1234567890abcdef";
    const dirtyPrd = [
      "# Comprehensive PRD — Scope Guard App",
      "## 1. Executive Summary & Business Goals",
      "- **Goal:** Billing",
      "## 2. Target Users, Personas & Roles",
      "- Admin",
      "## 3. Scope, Business Rules & Non-Goals",
      "- [NEEDS CLARIFICATION: Confirm retention window for invoices]",
      "- [Fill: Add non-goals]",
      `- Broken link: [Missing](./non-existent-doc.md)`,
      `- Key leak: ${fakeSecret}`,
      "## 4. Functional Requirements & User Flows",
      "- `F1-AC1` Create invoice",
      "## 5. UX Direction & Visual Design",
      "- N/A — no web UI",
      "## 6. Technical Architecture, Data Model & Security",
      "- Performance: p95 < 200ms",
      "## 7. Release Milestones, Testing & Risks",
      "- Milestone 1",
    ].join("\n");
    writeFileSync(prdPath, dirtyPrd, "utf8");

    const failedAuditOut = runStudioExpectFail(dir, ["audit", "--consistency", "--strict", "--json"]);
    const failedAudit = JSON.parse(failedAuditOut);
    assert.equal(failedAudit.ok, false);
    assert.equal(failedAudit.consistency.openClarifications.length, 1);
    assert.equal(failedAudit.consistency.fillPlaceholders.length, 1);
    assert.equal(failedAudit.consistency.brokenLinks.length, 1);
    assert.equal(failedAudit.consistency.secretLeaks.length, 1);

    // Resolve fill placeholder, broken link, secret leak; waive the clarification via checklist --waive
    const cleanExceptWaived = dirtyPrd
      .replace("- [Fill: Add non-goals]", "- Non-goals: No multi-currency in v1")
      .replace("- Broken link: [Missing](./non-existent-doc.md)", "- Valid link: [PRD](./PRD.md)")
      .replace(`- Key leak: ${fakeSecret}`, "- Secrets stored in vault");
    writeFileSync(prdPath, cleanExceptWaived, "utf8");

    runStudio(dir, ["checklist", "--init"]);
    runStudio(dir, [
      "checklist", "--waive", "--marker", "Confirm retention window for invoices",
      "--reason", "Legal defaults to 7 years", "--by", "owner",
    ]);
    const passedAudit = JSON.parse(runStudio(dir, ["audit", "--consistency", "--strict", "--json"]));
    assert.equal(passedAudit.ok, true);
    assert.equal(passedAudit.consistency.openClarifications.length, 0);
    assert.equal(passedAudit.consistency.waivedCount, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0 Phase 2: Checklists (auto-NA --no-ui), converge CT-xx tasks, Gate 6 & Post-Deploy Gate 6B", () => {
  const dir = makeTempDir("studio-v2-phase2");
  try {
    runStudio(dir, ["init", "--name", "Ops Gate App", "--no-ui"]);
    const initGov = JSON.parse(runStudio(dir, ["checklist", "--init", "--json"]));
    assert.equal(initGov.summary.webLaunch.na, 20, "WL-01..WL-20 must auto-mark N/A on --no-ui");
    assert.equal(initGov.summary.webLaunch.ready, true);
    assert.equal(initGov.summary.postDeploy.na, 1, "PD-05 must auto-mark N/A on --no-ui");

    runStudio(dir, ["epic", "add", "--id", "api", "--name", "API Service", "--milestone", "1"]);
    runStudio(dir, [
      "subtask", "add", "--ref", "api/health", "--title", "Health endpoint",
      "--layer", "backend", "--files", "src/health.js",
    ]);
    runStudio(dir, ["start", "api/health"]);
    runStudio(dir, ["complete", "api/health", "--test-proof", "Unit test passed"]);
    writeFileSync(join(dir, "README.md"), "# Ops Gate App\n", "utf8");

    // src/health.js does not exist on disk yet -> audit --converge --create-tasks must append CT-01
    const convergeFail = JSON.parse(runStudioExpectFail(dir, ["audit", "--converge", "--create-tasks", "--strict", "--json"]));
    assert.equal(convergeFail.ok, false);
    assert.equal(convergeFail.converge.gaps[0].code, "MISSING_FILE");
    assert.equal(convergeFail.createdTasks.length, 1);
    assert.ok(convergeFail.createdTasks[0].ref.endsWith("/ct-01"));

    // Create missing file and complete CT-01
    mkdirSync(join(dir, "src"), { recursive: true });
    writeFileSync(join(dir, "src", "health.js"), "export const ok = true;\n", "utf8");
    runStudio(dir, ["start", convergeFail.createdTasks[0].ref]);
    runStudio(dir, ["complete", convergeFail.createdTasks[0].ref, "--test-proof", "src/health.js verified"]);

    // Gate 6 must block until Pre-Deploy checklists pass
    runStudioExpectFail(dir, ["gate", "--stage", "6", "--strict"]);
    runStudio(dir, ["checklist", "--pass", "all-pre-deploy", "--evidence", "Hardened & secret scan clean"]);

    const gate6 = JSON.parse(runStudio(dir, ["gate", "--stage", "6", "--strict", "--json"]));
    assert.equal(gate6.targetGate.ready, true);

    // Post-Deploy Gate 6B blocks until PD-01..PD-04 pass (PD-05 already N/A)
    runStudioExpectFail(dir, ["gate", "--stage", "post-deploy", "--strict"]);
    runStudio(dir, ["checklist", "--pass", "PD-01,PD-02,PD-03,PD-04", "--evidence", "Restore drill 0 errors & live alerts verified"]);

    const gate6b = JSON.parse(runStudio(dir, ["gate", "--stage", "6b", "--strict", "--json"]));
    assert.equal(gate6b.targetGate.id, "post-deploy");
    assert.equal(gate6b.targetGate.ready, true);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0 Phase 3: Enterprise init profile, docs/specs/ validation, and board.html views", () => {
  const dir = makeTempDir("studio-v2-phase3");
  try {
    runStudio(dir, ["init", "--name", "Enterprise FinTech", "--profile", "enterprise"]);
    const studioDir = join(dir, ".studio");
    assert.ok(existsSync(join(studioDir, "scope.json")));
    assert.ok(existsSync(join(studioDir, "governance.json")));
    assert.ok(existsSync(join(studioDir, "handoff.json")));
    assert.ok(existsSync(join(dir, "docs", "specs", "00-index.md")));
    assert.ok(existsSync(join(dir, "docs", "specs", "01-brd.md")));
    assert.ok(existsSync(join(dir, "docs", "specs", "08-drp.md")));

    // Unfilled templates must fail specs --check --strict
    runStudioExpectFail(dir, ["specs", "--check", "--strict"]);

    // Customize all 8 specs cleanly (including SAD & DRP required domain anchors)
    const specBodies = {
      "01-brd.md": "# 01-brd.md — Enterprise FinTech\n\n## Overview\nVerified BRD goals with measurable ROI targets and executive ownership.\n",
      "02-srs.md": "# 02-srs.md — Enterprise FinTech\n\n## Overview\nVerified SRS functional and non-functional targets with RBAC boundaries.\n",
      "03-sad.md": "# 03-sad.md — Enterprise FinTech\n\n## Security & Architecture\nVerified STRIDE threat model, MFA enforcement, and 3-2-1-1-0 immutable backup architecture.\n",
      "04-api-spec.md": "# 04-api-spec.md — Enterprise FinTech\n\n## API Contract\nVerified REST OpenAPI contract, RBAC matrix, and uniform error envelope.\n",
      "05-test-plan.md": "# 05-test-plan.md — Enterprise FinTech\n\n## Test Plan\nVerified unit, integration, browser E2E, and security regression scope.\n",
      "06-deployment-plan.md": "# 06-deployment-plan.md — Enterprise FinTech\n\n## Deployment Plan\nVerified CI/CD build, secret scanning, rollout, and zero-downtime rollback steps.\n",
      "07-operations-runbook.md": "# 07-operations-runbook.md — Enterprise FinTech\n\n## Runbook\nVerified health probes, alert thresholds, and incident response playbooks.\n",
      "08-drp.md": "# 08-drp.md — Enterprise FinTech\n\n## Recovery Objectives\nVerified RTO <= 1 hour, RPO <= 15 minutes, and separated immutable backup restore steps.\n",
    };
    for (const [f, body] of Object.entries(specBodies)) {
      writeFileSync(join(dir, "docs", "specs", f), body, "utf8");
    }

    const specsRes = JSON.parse(runStudio(dir, ["specs", "--sync-index", "--check", "--strict", "--json"]));
    assert.equal(specsRes.ready, true);
    assert.equal(specsRes.completedDocs, 8);

    runStudio(dir, ["board"]);
    const html = readFileSync(join(studioDir, "board.html"), "utf8");
    assert.ok(html.includes("Governance &amp; Scope"));
    assert.ok(html.includes("Enterprise Specs"));
    assert.ok(html.includes("cntGovernance"));
    assert.ok(html.includes("cntSpecs"));

    const dataMatch = html.match(/<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(dataMatch);
    const payload = JSON.parse(dataMatch[1]);
    assert.equal(payload.docProfile, "enterprise");
    assert.ok(payload.scopeMd.includes("Scope Contract"));
    assert.ok(payload.governanceMd.includes("WL-01"));
    assert.ok(payload.handoffMd.includes("H-001"));
    assert.equal(payload.enterpriseSpecs.docs.length, 9);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0 Phase 4: Offline handoffs, secret rejection, Context Pack injection, and brownfield protection", () => {
  const dir = makeTempDir("studio-v2-phase4");
  try {
    mkdirSync(join(dir, "docs", "design"), { recursive: true });
    writeFileSync(join(dir, "docs", "design", "brand.md"), "# Brand\n", "utf8");
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "existing-app", version: "1.0.0" }), "utf8");

    runStudio(dir, ["init", "--name", "Existing App", "--mode", "existing", "--protect-existing"]);
    const scopeReport = JSON.parse(runStudio(dir, ["scope", "--show", "--json"]));
    assert.ok(scopeReport.scope.readOnlyPaths.includes("docs/design"), "brownfield --protect-existing must protect docs/design");

    // Handoff must reject pasted secrets
    const leakedToken = "ghp_" + "1234567890abcdefghij1234567890";
    const rejected = runStudioExpectFail(dir, [
      "handoff", "add", "--summary", `Used token ${leakedToken}`, "--next", "Continue auth",
    ]);
    assert.ok(rejected.includes("secret"), "handoff add must reject leaked secrets");

    runStudio(dir, [
      "handoff", "add", "--stage", "Stage 3 Backend",
      "--summary", "Implemented invoice API and passed unit tests.",
      "--decisions", "Selected PostgreSQL with Drizzle ORM.",
      "--risks", "Rate limiter thresholds pending load test.",
      "--next", "Wire frontend checkout flow in Stage 4.",
    ]);
    const handoffLatest = JSON.parse(runStudio(dir, ["handoff", "--latest", "--json"]));
    assert.equal(handoffLatest.latest.id, "H-001");

    runStudio(dir, ["epic", "add", "--id", "checkout", "--name", "Checkout", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "checkout/ui", "--title", "Build checkout UI", "--layer", "frontend", "--files", "src/checkout.tsx"]);
    const ctxOut = JSON.parse(runStudio(dir, ["context", "checkout/ui", "--json"]));
    assert.ok(ctxOut.markdown.includes("Scope Guard & Boundaries"), "Context Pack must include Scope Guard");
    assert.ok(ctxOut.markdown.includes("docs/design"), "Context Pack must list read-only paths");
    assert.ok(ctxOut.markdown.includes("Latest Session Handoff (H-001)"), "Context Pack must include latest handoff");
    assert.ok(ctxOut.markdown.includes("Wire frontend checkout flow in Stage 4."), "Context Pack must include next step");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.1: Fence/git-env/anchor audits, reviewer-owned RQ-01..RQ-06 enforcement, and Discovery 1A compliance/shortcut", () => {
  const dir = makeTempDir("studio-v201-polish");
  try {
    runStudio(dir, ["init", "--name", "V201 Governance App", "--profile", "enterprise", "--no-ui"]);

    // 1. Enterprise specs domain anchors (03-sad.md & 08-drp.md)
    const baseCleanDocs = {
      "01-brd.md": "# BRD — V201 App\n\n## Goals\nClear business objectives, executive sponsor, budget constraints, and measurable ROI metrics verified.",
      "02-srs.md": "# SRS — V201 App\n\n## Requirements\nDetailed functional rules, RBAC permissions, and non-functional p95 latency criteria verified.",
      "03-sad.md": "# SAD — V201 App\n\n## Overview\nService boundaries, trust zones, and data isolation policies documented clearly without security anchor keywords yet.",
      "04-api-spec.md": "# API Spec — V201 App\n\n## Endpoints\nJSON contract, bearer token rules, error envelope, and rate limiting matrix defined cleanly.",
      "05-test-plan.md": "# Test Plan — V201 App\n\n## Coverage\nAutomated unit, integration, and regression verification suite with strict test-proof rules.",
      "06-deployment-plan.md": "# Deploy Plan — V201 App\n\n## Rollout\nContainer deployment, CI/CD checks, secret scan, and staged rollback procedures.",
      "07-operations-runbook.md": "# Runbook — V201 App\n\n## Monitoring\nHealth checks, alert escalation thresholds, key rotation, and log triage procedures.",
      "08-drp.md": "# DRP — V201 App\n\n## Continuity\nOffsite encrypted database snapshots and restore verification drill without recovery objective metrics yet.",
    };
    for (const [file, content] of Object.entries(baseCleanDocs)) {
      writeFileSync(join(dir, "docs", "specs", file), `${content}\n`, "utf8");
    }

    const anchorFail = JSON.parse(runStudioExpectFail(dir, ["specs", "--check", "--strict", "--json"]));
    assert.equal(anchorFail.ready, false);
    assert.equal(anchorFail.missingAnchors.length, 2);
    assert.ok(anchorFail.errors.some((e) => e.includes("STRIDE") && e.includes("3-2-1-1-0") && e.includes("MFA")));
    assert.ok(anchorFail.errors.some((e) => e.includes("RTO") && e.includes("RPO")));

    writeFileSync(join(dir, "docs", "specs", "03-sad.md"), "# SAD — V201 App\n\n## Security\nUses STRIDE threat model, MFA enforcement on admin sessions, and 3-2-1-1-0 immutable offsite backups.\n", "utf8");
    writeFileSync(join(dir, "docs", "specs", "08-drp.md"), "# DRP — V201 App\n\n## Continuity\nRecovery target RTO <= 1 hour and RPO <= 15 minutes with verified zero-error restore drills.\n", "utf8");
    const anchorPass = JSON.parse(runStudio(dir, ["specs", "--check", "--strict", "--json"]));
    assert.equal(anchorPass.ready, true);
    assert.equal(anchorPass.missingAnchors.length, 0);

    // 2. Unclosed Markdown fence in PRD must fail audit --consistency --strict
    const prdPath = join(dir, ".studio", "PRD.md");
    const fencedPrd = [
      "# PRD — V201 Governance App",
      "## 1. Executive Summary & Business Goals",
      "- Compliance target ready.",
      "```ts",
      "const unclosed = true;",
    ].join("\n");
    writeFileSync(prdPath, fencedPrd, "utf8");
    const fenceFail = JSON.parse(runStudioExpectFail(dir, ["audit", "--consistency", "--strict", "--json"]));
    assert.equal(fenceFail.consistency.unclosedFences.length, 1);

    writeFileSync(prdPath, `${fencedPrd}\n\`\`\`\n`, "utf8");
    const fencePass = JSON.parse(runStudio(dir, ["audit", "--consistency", "--strict", "--json"]));
    assert.equal(fencePass.consistency.unclosedFences.length, 0);

    // 3. Git .env tracking + missing .gitignore rule must fail consistency, security & converge audits
    execFileSync("git", ["init"], { cwd: dir, stdio: "ignore" });
    writeFileSync(join(dir, ".env"), "LOCAL_MODE=development\n", "utf8");
    writeFileSync(join(dir, ".env.example"), "LOCAL_MODE=development\n", "utf8");
    writeFileSync(join(dir, "README.md"), "# V201 App\n", "utf8");
    execFileSync("git", ["add", "-f", ".env"], { cwd: dir, stdio: "ignore" });

    const trackedFail = JSON.parse(runStudioExpectFail(dir, ["audit", "--all", "--strict", "--json"]));
    assert.ok(trackedFail.consistency.trackedEnvFiles.includes(".env"));
    assert.equal(trackedFail.security.ok, false);
    assert.ok(trackedFail.converge.gaps.some((g) => g.code === "TRACKED_ENV_FILE"));
    assert.ok(trackedFail.converge.gaps.some((g) => g.code === "GITIGNORE_MISSING_ENV"));

    execFileSync("git", ["rm", "--cached", ".env"], { cwd: dir, stdio: "ignore" });
    writeFileSync(join(dir, ".gitignore"), "node_modules/\n.env\n", "utf8");
    const hygienePass = JSON.parse(runStudio(dir, ["audit", "--all", "--strict", "--json"]));
    assert.equal(hygienePass.ok, true);
    assert.equal(hygienePass.security.trackedEnvFiles.length, 0);
    assert.equal(hygienePass.security.missingEnvGitignore, false);

    // 4. Reviewer-owned RQ-01..RQ-06 blocks missing/AI --reviewer and accepts human --reviewer
    const missingReviewerErr = runStudioExpectFail(dir, [
      "checklist", "--pass", "RQ-01", "--evidence", "All objectives mapped",
    ]);
    assert.ok(missingReviewerErr.includes("reviewer-owned"));

    const aiReviewerErr = runStudioExpectFail(dir, [
      "checklist", "--pass", "all-rq", "--reviewer", "claude", "--evidence", "Self check",
    ]);
    assert.ok(aiReviewerErr.includes("cannot be self-approved by AI"));

    const humanPass = JSON.parse(runStudio(dir, [
      "checklist", "--pass", "all-rq", "--reviewer", "Budi Santoso", "--evidence", "Reviewed PRD and AC IDs with product owner", "--json",
    ]));
    assert.equal(humanPass.summary.requirementsQuality.passed, 6);
    assert.equal(humanPass.summary.requirementsQuality.ready, true);
    assert.equal(humanPass.governance.requirementsQuality[0].reviewedBy, "Budi Santoso");
    const govMd = readFileSync(join(dir, ".studio", "GOVERNANCE.md"), "utf8");
    assert.ok(govMd.includes("Owner: human-reviewer") && govMd.includes("Reviewer: Budi Santoso"));

    // 5. Stage 1 Discovery compliance, web conversion, multi-harness fallback & quick-default shortcut
    const stage1HubDoc = readFileSync(join(SKILL_DIR, "references", "stage-1-planning.md"), "utf8");
    const stage1DiscDoc = readFileSync(join(SKILL_DIR, "references", "stage-1a-discovery.md"), "utf8");
    assert.ok(!stage1DiscDoc.includes("in the user's language"));
    assert.ok(stage1DiscDoc.includes("UU PDP") && stage1DiscDoc.includes("GDPR") && stage1DiscDoc.includes("PCI-DSS"));
    assert.ok(stage1HubDoc.includes("default untuk sisanya") && stage1HubDoc.includes("AskUserQuestion"));

    // 6. Audit fix checks: 7 specialist roles help text, watch governance/specs coverage, and Antigravity plugin Supermemory detection
    const cliHelp = runStudio(dir, ["--help"]);
    assert.ok(cliHelp.includes("list all 7 specialist roles") && !cliHelp.includes("12 specialist roles"));
    const watchSrc = readFileSync(join(SKILL_DIR, "scripts", "lib", "watch.mjs"), "utf8");
    assert.ok(watchSrc.includes('"governance.json"') && watchSrc.includes('"scope.json"') && watchSrc.includes('"handoff.json"') && watchSrc.includes("ensureDynamicWatchers"));
    const smHome = makeTempDir("studio-doctor-supermemory");
    try {
      mkdirSync(join(smHome, ".gemini", "config", "plugins", "supermemory"), { recursive: true });
      writeFileSync(
        join(smHome, ".gemini", "config", "plugins", "supermemory", "mcp_config.json"),
        JSON.stringify({ mcpServers: { supermemory: { serverUrl: "https://mcp.supermemory.invalid/mcp" } } }),
        "utf8",
      );
      const dryInstall = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", smHome, "--agent", "antigravity", "--dry-run", "--json"], { encoding: "utf8" }));
      assert.equal(dryInstall.optionalCompanions.supermemory.configured, true);
      assert.ok(dryInstall.optionalCompanions.supermemory.sources.includes("antigravity-plugin"));
    } finally {
      rmSync(smHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
