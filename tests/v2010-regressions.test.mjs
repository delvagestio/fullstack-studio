import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = join(REPO_ROOT, "skills", "fullstack-studio");
const STUDIO_SCRIPT = join(SKILL_DIR, "scripts", "studio.mjs");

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

function extractBoardData(htmlPath) {
  const html = readFileSync(htmlPath, "utf8");
  const m = /<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, "Could not locate embedded studio-data JSON in board.html");
  return JSON.parse(m[1].replace(/<\\\//g, "</"));
}

function httpGet(url) {
  return new Promise((resolveReq, rejectReq) => {
    const req = http.get(url, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        resolveReq({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks),
        });
      });
    });
    req.on("error", rejectReq);
  });
}

test("v2.0.10 doctor detects FigCraft MCP in JSON and TOML and downgrades Stitch recommendation", () => {
  const dir = makeTempDir("studio-v2010-doctor");
  try {
    const jsonCfg = join(dir, "mcp_config.json");
    writeFileSync(
      jsonCfg,
      JSON.stringify({
        mcpServers: {
          figcraft: {
            command: "figcraft-mcp",
            args: ["--stdio"],
          },
        },
      }),
      "utf8",
    );
    const jsonReport = JSON.parse(runStudio(dir, ["doctor", "--mcp-file", jsonCfg, "--json"]));
    assert.equal(jsonReport.figcraftMcp.configured, true);
    assert.equal(jsonReport.stitchMcp.configured, false);
    const stitchRec = jsonReport.recommendations.find((r) => r.id === "stitch-mcp");
    assert.ok(stitchRec, "Expected optional stitch-mcp recommendation");
    assert.equal(stitchRec.priority, "optional");

    const tomlCfg = join(dir, "config.toml");
    writeFileSync(
      tomlCfg,
      '[mcp_servers.figcraft]\ncommand = "figcraft-mcp"\n',
      "utf8",
    );
    const tomlReport = JSON.parse(runStudio(dir, ["doctor", "--mcp-file", tomlCfg, "--json"]));
    assert.equal(tomlReport.figcraftMcp.configured, true);
    assert.equal(tomlReport.recommendations.find((r) => r.id === "stitch-mcp")?.priority, "optional");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.10 init --design-provider and design --provider persist and validate provider", () => {
  const dir = makeTempDir("studio-v2010-provider");
  try {
    runStudioExpectFail(dir, ["init", "--name", "BadProv", "--design-provider", "photoshop", "--compact"]);
    runStudio(dir, ["init", "--name", "FigApp", "--design-provider", "figcraft", "--compact"]);
    const tasks1 = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    assert.equal(tasks1.designProvider, "figcraft");

    for (const prov of ["stitch", "manual", "auto", "figcraft"]) {
      const res = JSON.parse(runStudio(dir, ["design", "--provider", prov, "--json"]));
      assert.equal(res.ok, true);
      assert.equal(res.designProvider, prov);
      const saved = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
      assert.equal(saved.designProvider, prov);
    }

    runStudioExpectFail(dir, ["design", "--provider", "invalid-tool", "--compact"]);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.10 unified FigCraft, missing export detection, and Hybrid Stitch+FigCraft sync", () => {
  const dir = makeTempDir("studio-v2010-sync");
  try {
    runStudio(dir, ["init", "--name", "HybridApp", "--design-provider", "figcraft", "--compact"]);
    const figDir = join(dir, ".figcraft");
    const figDesigns = join(figDir, "designs");
    mkdirSync(figDesigns, { recursive: true });
    writeFileSync(join(figDir, "app.figcraft"), "mock-figcraft-doc", "utf8");
    writeFileSync(
      join(figDir, "metadata.json"),
      JSON.stringify({
        documentPath: ".figcraft/app.figcraft",
        auditScore: 96,
        screens: [
          {
            id: "dashboard",
            title: "Dashboard Screen",
            frameId: "10:1",
            deviceType: "DESKTOP",
            width: 1280,
            height: 800,
            file: "dashboard.png",
          },
        ],
      }),
      "utf8",
    );
    // Tiny valid 1x1 PNG
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    writeFileSync(join(figDesigns, "dashboard.png"), tinyPng);

    runStudio(dir, ["board", "--compact"]);
    const dataFc = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(dataFc.designMeta.provider, "figcraft");
    assert.equal(dataFc.designMeta.figcraftFile, ".figcraft/app.figcraft");
    assert.equal(dataFc.designPages.length, 1);
    assert.equal(dataFc.designPages[0].provider, "figcraft");
    assert.equal(dataFc.designPages[0].nodeLink, "figcraft://node/10:1");
    assert.equal(dataFc.designPages[0].imagePath, "../.figcraft/designs/dashboard.png");
    assert.equal(dataFc.designSync.status, "synced");
    assert.equal(dataFc.designSync.figcraftCount, 1);

    // Delete exported PNG -> missing_downloads
    rmSync(join(figDesigns, "dashboard.png"));
    runStudio(dir, ["board", "--compact"]);
    const dataMissing = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(dataMissing.designSync.status, "missing_downloads");
    assert.equal(dataMissing.designSync.missingScreens.length, 1);
    assert.equal(dataMissing.designSync.missingScreens[0].provider, "figcraft");
    const gate2bErr = runStudioExpectFail(dir, ["gate", "--stage", "2b", "--strict", "--compact"]);
    assert.ok(gate2bErr.includes("missing on disk") || gate2bErr.includes("GATE BLOCKED"));

    // Restore FigCraft PNG and add Stitch screen -> hybrid
    writeFileSync(join(figDesigns, "dashboard.png"), tinyPng);
    const stitchDesigns = join(dir, ".stitch", "designs");
    mkdirSync(stitchDesigns, { recursive: true });
    writeFileSync(join(stitchDesigns, "login.html"), "<!doctype html><html><body>Login</body></html>", "utf8");
    writeFileSync(
      join(dir, ".stitch", "metadata.json"),
      JSON.stringify({
        projectId: "proj-1",
        screens: [{ id: "login", title: "Login Screen", deviceType: "MOBILE", width: 390, height: 844 }],
      }),
      "utf8",
    );
    runStudio(dir, ["board", "--compact"]);
    const dataHybrid = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(dataHybrid.designMeta.provider, "hybrid");
    assert.equal(dataHybrid.designPages.length, 2);
    assert.equal(dataHybrid.designSync.figcraftCount, 1);
    assert.equal(dataHybrid.designSync.stitchCount, 1);
    assert.equal(dataHybrid.designSync.status, "synced");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.10 watch server serves /.figcraft/designs/* and blocks path traversal", async () => {
  const dir = makeTempDir("studio-v2010-watch");
  const port = 4300 + Math.floor(Math.random() * 500);
  let child = null;
  try {
    runStudio(dir, ["init", "--name", "WatchFigApp", "--design-provider", "figcraft", "--compact"]);
    const figDesigns = join(dir, ".figcraft", "designs");
    const evilDir = join(dir, ".figcraft", "designs-evil");
    mkdirSync(figDesigns, { recursive: true });
    mkdirSync(evilDir, { recursive: true });
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    writeFileSync(join(figDesigns, "dashboard.png"), tinyPng);
    writeFileSync(join(evilDir, "secret.txt"), "TOP_SECRET", "utf8");

    child = spawn(process.execPath, [STUDIO_SCRIPT, "watch", "--port", String(port)], {
      cwd: dir,
      env: { ...process.env, FULLSTACK_STUDIO_NO_OPEN: "1" },
      stdio: "ignore",
    });

    let healthy = false;
    for (let i = 0; i < 40; i++) {
      try {
        const h = await httpGet(`http://127.0.0.1:${port}/api/health`);
        if (h.statusCode === 200) {
          healthy = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(healthy, "Watch server failed to become healthy");

    const okRes = await httpGet(`http://127.0.0.1:${port}/.figcraft/designs/dashboard.png`);
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.headers["content-type"], "image/png");

    const travRes = await httpGet(`http://127.0.0.1:${port}/.figcraft/designs/%2e%2e/designs-evil/secret.txt`);
    assert.equal(travRes.statusCode, 404);

    const badUriRes = await httpGet(`http://127.0.0.1:${port}/.figcraft/designs/%E0%A4%A`);
    assert.equal(badUriRes.statusCode, 400);
  } finally {
    try {
      runStudio(dir, ["stop", "--compact"]);
    } catch {}
    if (child && !child.killed) {
      try { child.kill(); } catch {}
    }
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.10 token budget guardrails remain satisfied after FigCraft integration", () => {
  const rulesText = readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8");
  const skillText = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
  const readmeText = readFileSync(join(REPO_ROOT, "README.md"), "utf8");
  assert.ok(rulesText.length <= 1400, `rules/AGENTS.md too large (${rulesText.length})`);
  assert.ok(skillText.length <= 5800, `SKILL.md too large (${skillText.length})`);
  assert.ok(readmeText.length <= 16000, `README.md too large (${readmeText.length})`);
  assert.ok(existsSync(join(REPO_ROOT, "skills", "fullstack-studio", "resources", "dependencies.json")));
});
