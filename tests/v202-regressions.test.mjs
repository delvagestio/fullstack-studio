import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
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

function spawnStudioAsync(cwd, args, envExtra = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [STUDIO_SCRIPT, ...args], {
      cwd,
      env: { ...process.env, ...envExtra },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
    });
    child.on("close", (code, signal) => {
      done({ code, signal, stdout, stderr });
    });
  });
}

function extractBoardPayload(boardHtmlPath) {
  const html = readFileSync(boardHtmlPath, "utf8");
  const m = /<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, "studio-data JSON payload must exist in board.html");
  return { html, payload: JSON.parse(m[1].replace(/<\\\//g, "</")) };
}

test("v2.0.2 Regression 1: Concurrent CLI locking prevents lost updates, blocks file collisions, and preserves .kanban compat", async () => {
  const dir = makeTempDir("studio-v202-concurrency");
  const legacyDir = makeTempDir("studio-v202-kanban-lock");
  try {
    runStudio(dir, ["init", "--name", "Concurrency Guard App", "--no-ui"]);
    runStudio(dir, ["epic", "add", "--id", "api", "--name", "API Services", "--milestone", "1"]);

    // 1. 4 concurrent `subtask add` CLI processes must all persist cleanly
    const addResults = await Promise.all([
      spawnStudioAsync(dir, ["subtask", "add", "--ref", "api/svc-a", "--title", "Service A", "--layer", "backend", "--files", "src/a.ts"]),
      spawnStudioAsync(dir, ["subtask", "add", "--ref", "api/svc-b", "--title", "Service B", "--layer", "backend", "--files", "src/b.ts"]),
      spawnStudioAsync(dir, ["subtask", "add", "--ref", "api/svc-c", "--title", "Service C", "--layer", "backend", "--files", "src/c.ts"]),
      spawnStudioAsync(dir, ["subtask", "add", "--ref", "api/svc-d", "--title", "Service D", "--layer", "backend", "--files", "src/d.ts"]),
    ]);
    assert.ok(addResults.every((r) => r.code === 0), `Expected all 4 concurrent subtask adds to exit 0: ${JSON.stringify(addResults)}`);

    // 2. 4 concurrent `start --parallel` CLI processes with disjoint files must all succeed and persist
    const startResults = await Promise.all([
      spawnStudioAsync(dir, ["start", "api/svc-a", "--parallel", "--agent", "worker-1", "--role", "backend"]),
      spawnStudioAsync(dir, ["start", "api/svc-b", "--parallel", "--agent", "worker-2", "--role", "backend"]),
      spawnStudioAsync(dir, ["start", "api/svc-c", "--parallel", "--agent", "worker-3", "--role", "backend"]),
      spawnStudioAsync(dir, ["start", "api/svc-d", "--parallel", "--agent", "worker-4", "--role", "backend"]),
    ]);
    assert.ok(startResults.every((r) => r.code === 0), `Expected all 4 concurrent starts to exit 0: ${JSON.stringify(startResults)}`);

    const saved = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    const doingRefs = saved.tasks.filter((t) => t.status === "doing").map((t) => t.ref).sort();
    assert.deepEqual(doingRefs, ["api/svc-a", "api/svc-b", "api/svc-c", "api/svc-d"]);

    const boardState = extractBoardPayload(join(dir, ".studio", "board.html"));
    const boardDoingRefs = boardState.payload.tasks.filter((t) => t.status === "doing").map((t) => t.ref).sort();
    assert.deepEqual(boardDoingRefs, ["api/svc-a", "api/svc-b", "api/svc-c", "api/svc-d"]);

    // 3. 2 concurrent `start --parallel` processes targeting the exact same file: only 1 may succeed
    runStudio(dir, ["subtask", "add", "--ref", "api/collide-1", "--title", "Collider 1", "--layer", "backend", "--files", "src/shared.ts"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/collide-2", "--title", "Collider 2", "--layer", "backend", "--files", "src/shared.ts"]);
    const race = await Promise.all([
      spawnStudioAsync(dir, ["start", "api/collide-1", "--parallel", "--agent", "race-1"]),
      spawnStudioAsync(dir, ["start", "api/collide-2", "--parallel", "--agent", "race-2"]),
    ]);
    const winners = race.filter((r) => r.code === 0);
    const losers = race.filter((r) => r.code !== 0);
    assert.equal(winners.length, 1, `Expected exactly 1 winner in concurrent file collision: ${JSON.stringify(race)}`);
    assert.equal(losers.length, 1, `Expected exactly 1 rejected loser in concurrent file collision: ${JSON.stringify(race)}`);
    assert.match(losers[0].stderr + losers[0].stdout, /collision|conflict/i);

    const afterRace = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    const collideDoing = afterRace.tasks.filter((t) => t.ref.startsWith("api/collide-") && t.status === "doing");
    assert.equal(collideDoing.length, 1);
    assert.equal(existsSync(join(dir, ".studio", ".tasks.lock")), false, "Lock file must be cleaned up after exit");

    // 4. Legacy .kanban/ directory compatibility under concurrent starts
    runStudio(legacyDir, ["init", "--name", "Legacy Kanban App", "--no-ui"]);
    renameSync(join(legacyDir, ".studio"), join(legacyDir, ".kanban"));
    runStudio(legacyDir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    runStudio(legacyDir, ["subtask", "add", "--ref", "core/k1", "--title", "K1", "--layer", "backend", "--files", "src/k1.js"]);
    runStudio(legacyDir, ["subtask", "add", "--ref", "core/k2", "--title", "K2", "--layer", "backend", "--files", "src/k2.js"]);
    const legacyRace = await Promise.all([
      spawnStudioAsync(legacyDir, ["start", "core/k1", "--parallel", "--agent", "leg-1"]),
      spawnStudioAsync(legacyDir, ["start", "core/k2", "--parallel", "--agent", "leg-2"]),
    ]);
    assert.ok(legacyRace.every((r) => r.code === 0));
    const legacySaved = JSON.parse(readFileSync(join(legacyDir, ".kanban", "tasks.json"), "utf8"));
    assert.equal(legacySaved.tasks.filter((t) => t.status === "doing").length, 2);
    assert.equal(existsSync(join(legacyDir, ".kanban", ".tasks.lock")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(legacyDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.2 Regression 2: Rejecting Change Requests restores protection across overlapping CRs and legacy scope.json", () => {
  const dir = makeTempDir("studio-v202-cr-reject");
  const legacyDir = makeTempDir("studio-v202-cr-legacy");
  try {
    runStudio(dir, ["init", "--name", "Scope Recovery App", "--no-ui"]);
    runStudio(dir, [
      "scope", "--init",
      "--add-readonly", "prisma/schema.prisma",
      "--add-allowed", "src",
    ]);
    runStudio(dir, ["epic", "add", "--id", "db", "--name", "Database", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "db/schema", "--title", "Modify schema", "--layer", "backend", "--files", "prisma/schema.prisma"]);
    runStudio(dir, ["subtask", "add", "--ref", "db/outside", "--title", "Modify config outside allowed", "--layer", "backend", "--files", "config/app.ts"]);

    // 1. Both readOnly and outside-allowed blocked initially for start
    assert.match(runStudioExpectFail(dir, ["start", "db/schema"]), /Scope Guard blocked task 'db\/schema'/);
    assert.match(runStudioExpectFail(dir, ["start", "db/outside"]), /Scope Guard blocked task 'db\/outside'/);

    // Prepare db/outside into failed state using --force so we can test retry lifecycle cleanly too
    runStudio(dir, ["start", "db/outside", "--force"]);
    runStudio(dir, ["fail", "db/outside", "Needs approved CR first"]);

    // 2. Overlapping CRs on prisma/schema.prisma: CR-01 (parent dir prisma) + CR-02 (prisma/schema.prisma)
    runStudio(dir, ["cr", "add", "--title", "Parent prisma dir unlock", "--reason", "Add table", "--paths", "prisma", "--approve", "--by", "owner"]);
    runStudio(dir, ["cr", "add", "--title", "Exact schema unlock", "--reason", "Add index", "--paths", "prisma/schema.prisma", "--approve", "--by", "owner"]);
    runStudio(dir, ["cr", "add", "--title", "Allow config update", "--reason", "Enable app cfg", "--paths", "config/app.ts", "--approve", "--by", "owner"]);

    // Base rules must remain intact in scope.json
    const scopeMid = JSON.parse(runStudio(dir, ["scope", "--show", "--json"])).scope;
    assert.ok(scopeMid.readOnlyPaths.includes("prisma/schema.prisma"));
    assert.deepEqual(scopeMid.allowedPaths, ["src"]);

    // Reject CR-01: overlapping CR-02 keeps prisma/schema.prisma unlocked
    runStudio(dir, ["cr", "reject", "--id", "CR-01", "--reason", "Superseded"]);
    runStudio(dir, ["start", "db/schema"]);
    runStudio(dir, ["fail", "db/schema", "Testing retry after second reject"]);

    // Reject CR-02 & CR-03: protection is restored for both start and retry
    runStudio(dir, ["cr", "reject", "--id", "CR-02", "--reason", "No longer approved"]);
    runStudio(dir, ["cr", "reject", "--id", "CR-03", "--reason", "No longer approved"]);

    assert.match(runStudioExpectFail(dir, ["retry", "db/schema"]), /Scope Guard blocked retry for 'db\/schema'/);
    assert.match(runStudioExpectFail(dir, ["retry", "db/outside"]), /Scope Guard blocked retry for 'db\/outside'/);
    runStudio(dir, ["reset", "db/schema", "Reset for start check"]);
    assert.match(runStudioExpectFail(dir, ["start", "db/schema"]), /Scope Guard blocked task 'db\/schema'/);

    // 3. Legacy scope.json (v1 where prior approval removed prisma from readOnlyPaths)
    mkdirSync(join(legacyDir, "prisma"), { recursive: true });
    writeFileSync(join(legacyDir, "prisma", "schema.prisma"), "model User { id String @id }\n", "utf8");
    runStudio(legacyDir, ["init", "--name", "Legacy Scope App", "--mode", "existing", "--no-ui"]);
    runStudio(legacyDir, ["epic", "add", "--id", "mig", "--name", "Migrations", "--milestone", "1"]);
    runStudio(legacyDir, ["subtask", "add", "--ref", "mig/brownfield", "--title", "Edit prisma", "--layer", "backend", "--files", "prisma/schema.prisma"]);
    runStudio(legacyDir, ["subtask", "add", "--ref", "mig/custom", "--title", "Edit custom path", "--layer", "backend", "--files", "config/custom.ts"]);

    // Seed legacy v1 scope.json simulating v2.0.1 destructive approval
    writeFileSync(join(legacyDir, ".studio", "scope.json"), JSON.stringify({
      version: 1,
      project: "Legacy Scope App",
      inScope: ["API"],
      outOfScope: [],
      nonGoals: [],
      allowedPaths: [],
      readOnlyPaths: [],
      forbiddenActions: ["Commit .env"],
      approvedDependencies: [],
      dataBoundaries: [],
      changeRequests: [
        { id: "CR-01", title: "Legacy prisma approval", reason: "Was unlocked in v2.0.1", paths: ["prisma"], status: "approved", approvedBy: "owner" },
        { id: "CR-02", title: "Legacy custom approval", reason: "Custom path erased in v2.0.1", paths: ["config/custom.ts"], status: "approved", approvedBy: "owner" },
      ],
    }, null, 2), "utf8");

    // Safe inference restores brownfield `prisma` readOnlyPaths and blocks start again
    const rejectCr1 = JSON.parse(runStudio(legacyDir, ["cr", "reject", "--id", "CR-01", "--reason", "Revoke legacy", "--json"]));
    assert.equal(rejectCr1.restoredRules.length, 1);
    assert.equal(rejectCr1.restoredRules[0].path, "prisma");
    assert.ok(rejectCr1.scope.readOnlyPaths.includes("prisma"));
    assert.match(runStudioExpectFail(legacyDir, ["start", "mig/brownfield"]), /Scope Guard blocked task 'mig\/brownfield'/);

    // Non-inferable legacy path produces clear diagnosis and remediation commands
    const rejectCr2 = JSON.parse(runStudio(legacyDir, ["cr", "reject", "--id", "CR-02", "--reason", "Revoke custom", "--json"]));
    assert.equal(rejectCr2.legacyDiagnostics.length, 1);
    assert.match(rejectCr2.legacyDiagnostics[0].reason, /scope\.json v1/i);
    assert.ok(rejectCr2.legacyDiagnostics[0].remediation.some((cmd) => cmd.includes('scope --add-readonly "config/custom.ts"')));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(legacyDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.2 Regression 3: Real --test-cmd execution, skip-reason enforcement, and board/data DoD distinction", () => {
  const dir = makeTempDir("studio-v202-dod-cmd");
  try {
    runStudio(dir, ["init", "--name", "Honest DoD App", "--no-ui"]);
    runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/exec-ok", "--title", "CLI pass", "--layer", "backend", "--files", "src/ok.ts"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/exec-fail", "--title", "CLI fail", "--layer", "backend", "--files", "src/fail.ts"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/exec-missing", "--title", "Missing exe", "--layer", "backend", "--files", "src/miss.ts"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/reported", "--title", "Reported proof", "--layer", "backend", "--files", "src/rep.ts"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/skipped", "--title", "Skipped tests", "--layer", "frontend", "--files", "src/skip.tsx"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/legacy", "--title", "Historical proof", "--layer", "backend", "--files", "src/leg.ts"]);

    // 1. Failing --test-cmd (exit code != 0) keeps task in previous 'doing' state
    runStudio(dir, ["start", "core/exec-fail"]);
    const failErr = runStudioExpectFail(dir, [
      "complete", "core/exec-fail",
      "--test-cmd", "node -e \"console.error('failing assertion detail'); process.exit(2)\"",
    ]);
    assert.match(failErr, /failed/i);
    assert.match(failErr, /failing assertion detail/);
    const stillDoingFail = JSON.parse(runStudio(dir, ["get", "core/exec-fail", "--json"]));
    assert.equal(stillDoingFail.status, "doing");
    assert.equal(stillDoingFail.testProof, undefined);

    // 2. Non-existent executable in --test-cmd keeps task 'doing' with helpful error
    runStudio(dir, ["reset", "core/exec-fail"]);
    runStudio(dir, ["start", "core/exec-missing"]);
    const missErr = runStudioExpectFail(dir, [
      "complete", "core/exec-missing",
      "--test-cmd", "nonexistent_studio_test_runner_xyz_999 --version",
    ]);
    assert.match(missErr, /failed/i);
    const stillDoingMiss = JSON.parse(runStudio(dir, ["get", "core/exec-missing", "--json"]));
    assert.equal(stillDoingMiss.status, "doing");
    assert.equal(stillDoingMiss.testProof, undefined);
    runStudio(dir, ["reset", "core/exec-missing"]);

    // 3. Passing --test-cmd marks task 'done' with cli-executed provenance
    runStudio(dir, ["start", "core/exec-ok"]);
    runStudio(dir, [
      "complete", "core/exec-ok",
      "--test-cmd", "node -e \"console.log('suite green')\"",
    ]);
    const okDetail = JSON.parse(runStudio(dir, ["get", "core/exec-ok", "--json"]));
    assert.equal(okDetail.status, "done");
    assert.equal(okDetail.testProof.source, "cli-executed");
    assert.equal(okDetail.testProof.verified, true);
    assert.equal(okDetail.testProof.exitCode, 0);
    assert.equal(typeof okDetail.testProof.durationMs, "number");

    // 4. --test-proof records reported verification without claiming CLI execution
    runStudio(dir, ["start", "core/reported"]);
    runStudio(dir, ["complete", "core/reported", "--test-proof", "Verified manually with postman suite"]);
    const repDetail = JSON.parse(runStudio(dir, ["get", "core/reported", "--json"]));
    assert.equal(repDetail.status, "done");
    assert.equal(repDetail.testProof.source, "reported");
    assert.equal(repDetail.testProof.verified, undefined);

    // 5. --skip-tests without --skip-reason must fail and preserve previous state
    runStudio(dir, ["start", "core/skipped"]);
    const skipMissingReason = runStudioExpectFail(dir, ["complete", "core/skipped", "--skip-tests"]);
    assert.match(skipMissingReason, /--skip-reason/);
    assert.equal(JSON.parse(runStudio(dir, ["get", "core/skipped", "--json"])).status, "doing");

    runStudio(dir, ["complete", "core/skipped", "--skip-tests", "--skip-reason", "Covered by Playwright Stage 5"]);
    const skippedDetail = JSON.parse(runStudio(dir, ["get", "core/skipped", "--json"]));
    assert.equal(skippedDetail.status, "done");
    assert.equal(skippedDetail.testsSkippedReason, "Covered by Playwright Stage 5");

    // 6. Historical pre-v2.0.2 testProof without `source` remains intact without retrofitting `source`/`verified`
    const tasksPath = join(dir, ".studio", "tasks.json");
    const rawTasks = JSON.parse(readFileSync(tasksPath, "utf8"));
    const legacyTask = rawTasks.tasks.find((t) => t.ref === "core/legacy");
    legacyTask.status = "done";
    legacyTask.completedAt = "2026-12-01T00:00:00.000Z";
    legacyTask.testProof = {
      cmd: "npm test",
      proof: "Old pre-v2.0.2 test proof",
      verifiedAt: "2026-12-01T00:00:00.000Z",
    };
    writeFileSync(tasksPath, JSON.stringify(rawTasks, null, 2) + "\n", "utf8");

    runStudio(dir, ["board"]);
    const legacyAfter = JSON.parse(runStudio(dir, ["get", "core/legacy", "--json"]));
    assert.equal(legacyAfter.testProof.source, undefined);
    assert.equal(legacyAfter.testProof.verified, undefined);

    const { html } = extractBoardPayload(join(dir, ".studio", "board.html"));
    assert.ok(html.includes("Tests Executed"));
    assert.ok(html.includes("Proof Reported"));
    assert.ok(html.includes("Legacy Proof"));
    assert.ok(html.includes("Tests Skipped"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.2 Regression 4: Codex marketplace manifest and installer upgrade preserve siblings and resolve relative ./ paths", () => {
  const fakeHome = makeTempDir("studio-v202-codex-mkt");
  try {
    // 1. Repository marketplace catalog uses official Codex format & resolves to valid manifest + skill
    const repoMktPath = join(REPO_ROOT, ".agents", "plugins", "marketplace.json");
    const repoMkt = JSON.parse(readFileSync(repoMktPath, "utf8"));
    const repoEntry = repoMkt.plugins.find((p) => p.name === "fullstack-studio");
    assert.ok(repoEntry);
    assert.equal(repoEntry.source?.source, "local");
    assert.equal(repoEntry.source?.path, "./");
    assert.ok(repoEntry.source.path.startsWith("./"));
    assert.equal(repoEntry.policy?.installation, "AVAILABLE");
    assert.equal(repoEntry.policy?.authentication, "ON_USE");
    assert.equal(repoEntry.category, "Productivity");

    const repoPluginRoot = resolve(dirname(repoMktPath), "..", "..", repoEntry.source.path);
    assert.ok(existsSync(join(repoPluginRoot, ".codex-plugin", "plugin.json")));
    assert.ok(existsSync(join(repoPluginRoot, "skills", "fullstack-studio", "SKILL.md")));

    // 2. User home upgrade: existing other-plugin & legacy fullstack-studio (absolute path + "allowed")
    mkdirSync(join(fakeHome, ".agents", "plugins"), { recursive: true });
    mkdirSync(join(fakeHome, ".codex"), { recursive: true });
    const homeMktFile = join(fakeHome, ".agents", "plugins", "marketplace.json");
    writeFileSync(homeMktFile, JSON.stringify({
      name: "custom-home-marketplace",
      interface: { displayName: "Custom Home Plugins" },
      plugins: [
        {
          name: "other-plugin",
          source: { source: "local", path: "./.codex/plugins/other-plugin" },
          policy: { installation: "AVAILABLE", authentication: "ON_USE" },
          category: "Engineering",
        },
        {
          name: "fullstack-studio",
          source: { source: "local", path: join(fakeHome, ".codex", "plugins", "fullstack-studio") },
          policy: { installation: "allowed" },
        },
      ],
    }, null, 2), "utf8");

    const installOut = JSON.parse(execFileSync(
      process.execPath,
      [INSTALL_SCRIPT, "--home", fakeHome, "--agent", "codex", "--no-antislop", "--no-stitch", "--json"],
      { encoding: "utf8" },
    ));
    const codexInstall = installOut.installedAgents.find((a) => a.agent === "codex");
    assert.equal(codexInstall.marketplaceStatus, "updated");
    assert.equal(codexInstall.marketplacePath, "./.codex/plugins/fullstack-studio");

    const upgradedMkt = JSON.parse(readFileSync(homeMktFile, "utf8"));
    assert.equal(upgradedMkt.name, "custom-home-marketplace");
    assert.equal(upgradedMkt.plugins.length, 2);

    const preservedSibling = upgradedMkt.plugins.find((p) => p.name === "other-plugin");
    assert.ok(preservedSibling);
    assert.equal(preservedSibling.source.path, "./.codex/plugins/other-plugin");
    assert.equal(preservedSibling.category, "Engineering");

    const upgradedStudio = upgradedMkt.plugins.find((p) => p.name === "fullstack-studio");
    assert.ok(upgradedStudio);
    assert.equal(upgradedStudio.source?.source, "local");
    assert.equal(upgradedStudio.source?.path, "./.codex/plugins/fullstack-studio");
    assert.ok(upgradedStudio.source.path.startsWith("./"));
    assert.equal(upgradedStudio.policy?.installation, "AVAILABLE");
    assert.equal(upgradedStudio.policy?.authentication, "ON_USE");
    assert.equal(upgradedStudio.category, "Productivity");

    const installedRoot = resolve(fakeHome, upgradedStudio.source.path);
    assert.ok(existsSync(join(installedRoot, ".codex-plugin", "plugin.json")));
    assert.ok(existsSync(join(installedRoot, "skills", "fullstack-studio", "SKILL.md")));
    assert.ok(existsSync(join(fakeHome, ".agents", "skills", "fullstack-studio", "SKILL.md")));
  } finally {
    rmSync(fakeHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
