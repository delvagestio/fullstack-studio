import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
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

function runGit(cwd, args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function initGitRepo(cwd) {
  runGit(cwd, ["init"]);
  runGit(cwd, ["config", "user.name", "Test Engineer"]);
  runGit(cwd, ["config", "user.email", "test@example.com"]);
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
    child.stdout.on("data", (d) => { stdout += d.toString("utf8"); });
    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("close", (code, signal) => done({ code, signal, stdout, stderr }));
  });
}

function extractBoardPayload(boardHtmlPath) {
  const html = readFileSync(boardHtmlPath, "utf8");
  const m = /<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, "studio-data JSON payload must exist in board.html");
  return { html, payload: JSON.parse(m[1].replace(/<\\\//g, "</")) };
}

test("v2.0.4 P0-A: Unreviewed critical requirements & orphaned reviews block Enterprise Gate 6 (Standard stays advisory)", () => {
  const entDir = makeTempDir("studio-v204-p0a-ent");
  const stdDir = makeTempDir("studio-v204-p0a-std");
  try {
    runStudio(entDir, ["init", "--name", "Ent Gate App", "--profile", "enterprise", "--no-ui"]);
    writeFileSync(
      join(entDir, ".studio", "PRD.md"),
      "# Ent Gate App\n\n- FR-1 [CRITICAL]: Auth token validation.\n- FR-2 [CRITICAL]: Ledger balance lock.\n",
      "utf8",
    );
    writeFileSync(join(entDir, "README.md"), "# Ent Gate App\n\nClean README.\n", "utf8");
    mkdirSync(join(entDir, "src"), { recursive: true });
    mkdirSync(join(entDir, "tests"), { recursive: true });
    writeFileSync(join(entDir, "src", "app.js"), "export const ok = true;\n", "utf8");
    writeFileSync(join(entDir, "tests", "fr.test.mjs"), "// ok\n", "utf8");

    runStudio(entDir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    runStudio(entDir, ["subtask", "add", "--ref", "core/impl", "--title", "Impl FR-1 & FR-2", "--layer", "backend", "--files", "src/app.js", "--reqs", "FR-1,FR-2", "--test-refs", "tests/fr.test.mjs"]);
    runStudio(entDir, ["start", "core/impl"]);
    runStudio(entDir, ["complete", "core/impl", "--test-cmd", "node -e \"console.log('ok')\""]);

    // 1. No reviews yet -> enterprise Gate 6 blocks
    const gateNoReview = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.equal(gateNoReview.targetGate.ready, false);
    assert.ok(gateNoReview.targetGate.blockers.some((b) => b.includes("Behavioral convergence review not recorded")));

    // 2. Orphaned review for FR-999 cannot pass catalog check
    runStudio(entDir, ["review", "add", "--req", "FR-999", "--status", "satisfied", "--notes", "Orphan", "--reviewer", "Siti"]);
    const gateOrphan = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.ok(gateOrphan.targetGate.blockers.some((b) => b.includes("Behavioral convergence review not recorded")));

    // 3. Only FR-1 reviewed satisfied -> FR-2 critical unreviewed still blocks
    runStudio(entDir, ["review", "add", "--req", "FR-1", "--critical", "--status", "satisfied", "--impl", "src/app.js", "--test-refs", "tests/fr.test.mjs", "--notes", "Verified FR-1", "--reviewer", "Siti"]);
    const gateOne = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.ok(gateOne.targetGate.blockers.some((b) => b.includes("FR-2:not-reviewed")), `Expected FR-2:not-reviewed blocker, got: ${JSON.stringify(gateOne.targetGate.blockers)}`);

    // 4. FR-2 partial with expired exception -> still blocks; valid active exception -> clears critical blocker
    runStudio(entDir, ["review", "add", "--req", "FR-2", "--critical", "--status", "partial", "--impl", "src/app.js", "--notes", "Partial", "--reviewer", "Siti", "--exception-reason", "Expired waiver", "--exception-owner", "Siti", "--by", "Lead", "--exception-expires", "2020-01-01"]);
    const gateExp = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.ok(gateExp.targetGate.blockers.some((b) => b.includes("FR-2:partial")));

    runStudio(entDir, ["review", "exception", "--req", "FR-2", "--reason", "Beta active waiver", "--owner", "Siti", "--by", "Lead", "--expires", "2028-01-01"]);
    const gateValidEx = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.ok(!gateValidEx.targetGate.blockers.some((b) => b.includes("critical behavioral review")));

    // 5. Satisfied clears critical blocker cleanly
    runStudio(entDir, ["review", "add", "--req", "FR-2", "--critical", "--status", "satisfied", "--impl", "src/app.js", "--test-refs", "tests/fr.test.mjs", "--notes", "FR-2 complete", "--reviewer", "Siti"]);
    const gateSat = JSON.parse(runStudio(entDir, ["gate", "--stage", "6", "--json"]));
    assert.ok(!gateSat.targetGate.blockers.some((b) => b.includes("critical behavioral review")));

    // 6. Standard profile -> advisory warnings, not blocking Gate 6
    runStudio(stdDir, ["init", "--name", "Std Gate App", "--no-ui"]);
    writeFileSync(join(stdDir, ".studio", "PRD.md"), "# Std Gate App\n\n- FR-1 [CRITICAL]: Auth rule.\n", "utf8");
    writeFileSync(join(stdDir, "README.md"), "# Std Gate App\n\nClean README.\n", "utf8");
    runStudio(stdDir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    runStudio(stdDir, ["subtask", "add", "--ref", "core/impl", "--title", "Impl FR-1", "--layer", "backend", "--files", "src/app.js", "--reqs", "FR-1"]);
    runStudio(stdDir, ["start", "core/impl"]);
    runStudio(stdDir, ["complete", "core/impl", "--test-cmd", "node -e \"console.log('ok')\""]);
    const stdGate = JSON.parse(runStudio(stdDir, ["gate", "--stage", "6", "--json"]));
    assert.equal(stdGate.targetGate.ready, true, "Standard Gate 6 remains non-blocking for optional behavioral reviews");
    assert.ok(stdGate.targetGate.advisory.some((a) => a.includes("Behavioral review not recorded")));
  } finally {
    rmSync(entDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    rmSync(stdDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.4 P0-B & P0-C: Post-test scope re-evaluation, TOCTOU concurrency detection, and bidirectional dirty baseline", async () => {
  const dir = makeTempDir("studio-v204-p0bc");
  try {
    initGitRepo(dir);
    mkdirSync(join(dir, "src"), { recursive: true });
    mkdirSync(join(dir, "prisma"), { recursive: true });
    writeFileSync(join(dir, "src", "app.js"), "export const a = 1;\n", "utf8");
    writeFileSync(join(dir, "prisma", "schema.prisma"), "// protected baseline\n", "utf8");
    runGit(dir, ["add", "."]);
    runGit(dir, ["commit", "-m", "init"]);

    // Make protected prisma/schema.prisma dirty at baseline BEFORE start
    writeFileSync(join(dir, "prisma", "schema.prisma"), "// pre-existing dirty edit\n", "utf8");

    runStudio(dir, ["init", "--name", "PostTest Scope App", "--profile", "enterprise", "--protect-existing", "--no-ui"]);
    runStudio(dir, ["epic", "add", "--id", "api", "--name", "API", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/t1", "--title", "Task 1", "--layer", "backend", "--files", "src/app.js"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/t2", "--title", "Task 2", "--layer", "backend", "--files", "src/other.js"]);

    // 1. P0-C: Protected baseline dirty file restored to HEAD during task must NOT be reported clean
    runStudio(dir, ["start", "api/t1"]);
    runGit(dir, ["checkout", "--", "prisma/schema.prisma"]);
    const diffAfterRestore = JSON.parse(runStudio(dir, ["scope-check", "api/t1", "--json"]));
    assert.notEqual(diffAfterRestore.status, "clean", "Restored dirty protected baseline file must never report clean");
    assert.equal(diffAfterRestore.status, "unverifiable/ambiguous");
    assert.ok(diffAfterRestore.baselineDisappeared.some((d) => d.path === "prisma/schema.prisma" && d.kind === "returned-to-head"));

    // 2. P0-B: Test command modifies protected file DURING test execution -> enterprise blocks
    runStudio(dir, ["reset", "api/t1", "Restart cleanly"]);
    runStudio(dir, ["start", "api/t1"]);
    const testMutatesProtected = `node -e "require('node:fs').writeFileSync('prisma/schema.prisma', '// mutated by test cmd\\n')"`;
    const blockedPost = runStudioExpectFail(dir, ["complete", "api/t1", "--test-cmd", testMutatesProtected]);
    assert.ok(blockedPost.includes("Post-test Scope Check blocked completion"), `Expected post-test scope block, got: ${blockedPost}`);
    const afterBlocked = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    assert.equal(afterBlocked.tasks.find((t) => t.ref === "api/t1").status, "doing");

    // Clean prisma/schema.prisma, test command mutates undeclared file -> standard/override records undeclared status
    runGit(dir, ["checkout", "--", "prisma/schema.prisma"]);
    runStudio(dir, ["complete", "api/t1", "--test-cmd", `node -e "require('node:fs').writeFileSync('src/generated.tmp.js', '// undeclared\\n')"`, "--override-scope", "--override-reason", "Allow generated file check"]);
    const afterUndecl = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    const doneT1 = afterUndecl.tasks.find((t) => t.ref === "api/t1");
    assert.equal(doneT1.status, "done");
    assert.ok(doneT1.scopeCheck.undeclaredChanged.includes("src/generated.tmp.js"));

    // 3. P0-B Concurrent task state modification while test command runs outside lock
    runStudio(dir, ["start", "api/t2"]);
    const slowComplete = spawnStudioAsync(dir, [
      "complete", "api/t2",
      "--test-cmd", `node -e "setTimeout(() => process.exit(0), 1200)"`,
    ]);
    await new Promise((r) => setTimeout(r, 300));
    runStudio(dir, ["fail", "api/t2", "Concurrent failure during slow test"]);
    const res = await slowComplete;
    assert.notEqual(res.code, 0, "Complete must fail cleanly when task state changed during external test execution");
    assert.ok((res.stderr + res.stdout).includes("Concurrent modification detected"));
    const finalTasks = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    assert.equal(finalTasks.tasks.find((t) => t.ref === "api/t2").status, "failed");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.4 P0-D, P1-A, P1-B, P1-E, and P2: Lifecycle guards, NFR boundary, evidence classification, manual 2A, and exceptions", () => {
  const dir = makeTempDir("studio-v204-p1p2");
  try {
    runStudio(dir, ["init", "--name", "Policy App", "--profile", "enterprise"]);
    writeFileSync(
      join(dir, ".studio", "PRD.md"),
      "# Policy App\n\n## 6. Technical Architecture\n- NFR-1 [CRITICAL]: API p95 latency < 200ms.\n- NFR-10: Background job throughput.\n- FR-1: User login.\n",
      "utf8",
    );
    writeFileSync(join(dir, "README.md"), "# Policy App\n\nClean README.\n", "utf8");
    writeFileSync(
      join(dir, "DESIGN.md"),
      "# Design System — Policy App\n\n## 1. Visual Identity\n- Visual References (Likes): Minimal slate SaaS\n- Anti-References (Dislikes): Neon gradients\n- Device & Real-World Context: Desktop office\n\n## 2. Colors\n- Background: #0F172A\n- Text: #F8FAFC\n- Accent CTA: #1D4ED8 (user-approved)\n\n## 3. Typography & Taste Dials\n- Density: 6\n- Variance: 4\n- Motion: 3\n\n## 8. Core Screens\n- Main Dashboard overview metrics table.\n",
      "utf8",
    );

    runStudio(dir, ["epic", "add", "--id", "perf", "--name", "Performance", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "perf/t1", "--title", "Optimize API", "--layer", "backend", "--files", "src/api.js", "--reqs", "nfr-1", "--test-refs", "tests/does-not-exist.test.mjs"]);
    runStudio(dir, ["subtask", "add", "--ref", "perf/t10", "--title", "Batch worker for NFR-10", "--layer", "backend", "--files", "src/worker.js"]);

    // P0-D: complete from 'todo' rejected; start while 'doing' rejected
    assert.ok(runStudioExpectFail(dir, ["complete", "perf/t1", "--test-proof", "Fake"]).includes("currently 'todo', not 'doing'"));
    runStudio(dir, ["start", "perf/t1"]);
    assert.ok(runStudioExpectFail(dir, ["start", "perf/t1"]).includes("already 'doing'"));

    // P1-A & P1-B: broken local ref on critical NFR-1 must NOT yield hasEvidence: true; NFR-1 does not match NFR-10
    const traceMissing = JSON.parse(runStudio(dir, ["audit", "--traceability", "--json"])).traceability;
    const nfr1 = traceMissing.requirements.find((r) => r.id === "NFR-1");
    const nfr10 = traceMissing.requirements.find((r) => r.id === "NFR-10");
    assert.ok(nfr1 && nfr10, "Both NFR-1 and NFR-10 must be cataloged");
    assert.equal(nfr1.hasBrokenRefs, true);
    assert.equal(nfr1.hasValidEvidence, false, "Missing local test file must not count as valid evidence");
    assert.equal(nfr1.hasEvidence, false);
    assert.ok(nfr1.evidenceStates.includes("broken-local"));
    assert.ok(!nfr1.inferredTaskRefs.includes("perf/t10"), "NFR-1 must never substring-match NFR-10");
    assert.equal(nfr10.mappingMode, "inferred/legacy");

    // External URL offline -> unverifiable-external (not fetched), real file -> resolved-local
    mkdirSync(join(dir, "tests"), { recursive: true });
    writeFileSync(join(dir, "tests", "perf.test.mjs"), "// real test\n", "utf8");
    runStudio(dir, ["link", "perf/t1", "--evidence-refs", "https://ci.example.local/runs/42", "--test-refs", "tests/perf.test.mjs"]);
    const traceResolved = JSON.parse(runStudio(dir, ["audit", "--traceability", "--json"])).traceability;
    const nfr1Resolved = traceResolved.requirements.find((r) => r.id === "NFR-1");
    assert.ok(nfr1Resolved.unverifiableExternalRefs.includes("https://ci.example.local/runs/42"));
    assert.ok(nfr1Resolved.resolvedLocalRefs.includes("tests/perf.test.mjs"));
    assert.equal(nfr1Resolved.hasValidEvidence, true);

    // P2 Exception validation: reject default/missing --by or missing expiry/--no-expiry
    runStudio(dir, ["review", "add", "--req", "NFR-1", "--critical", "--status", "partial", "--notes", "Needs load test", "--reviewer", "Andi"]);
    assert.ok(runStudioExpectFail(dir, ["review", "exception", "--req", "NFR-1", "--reason", "Skip", "--owner", "Andi", "--expires", "2027-01-01"]).includes("approver"));
    assert.ok(runStudioExpectFail(dir, ["review", "exception", "--req", "NFR-1", "--reason", "Skip", "--owner", "Andi", "--by", "user", "--expires", "2027-01-01"]).includes("cannot default to 'user'"));
    assert.ok(runStudioExpectFail(dir, ["review", "exception", "--req", "NFR-1", "--reason", "Skip", "--owner", "Andi", "--by", "Lead"]).includes("--expires"));
    runStudio(dir, ["review", "exception", "--req", "NFR-1", "--reason", "Known threshold", "--owner", "Andi", "--by", "Director", "--no-expiry"]);

    // Legacy incomplete exception loaded directly must be flagged legacy-incomplete and block Gate 6
    const revPath = join(dir, ".studio", "reviews.json");
    const revJson = JSON.parse(readFileSync(revPath, "utf8"));
    revJson.items[0].exception = { status: "approved", reason: "Legacy waiver", approvedBy: "user" };
    writeFileSync(revPath, JSON.stringify(revJson, null, 2), "utf8");
    const gateLegacyEx = JSON.parse(runStudio(dir, ["gate", "--stage", "6", "--json"]));
    assert.ok(gateLegacyEx.targetGate.blockers.some((b) => b.includes("NFR-1:partial")));

    // P1-E Manual Stage 2A signoff requires named human and preserves missing Stitch screen detection
    assert.ok(runStudioExpectFail(dir, ["signoff", "--stage", "2a-manual", "--by", "ai", "--note", "Mock"]).includes("named human"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.4 P2 Installer upgrade regression: preserves siblings, cleans obsolete studio hook, idempotent & dry-run", () => {
  const home = makeTempDir("studio-v204-install");
  try {
    // Seed pre-existing sibling plugins & user-managed hook + obsolete Fullstack Studio hooks/hooks.json
    const agSibling = join(home, ".gemini", "config", "plugins", "other-plugin");
    const obsoleteHook = join(home, ".claude", "plugins", "local", "fullstack-studio", "hooks", "hooks.json");
    const claudeSettingsDir = join(home, ".claude");
    mkdirSync(agSibling, { recursive: true });
    mkdirSync(dirname(obsoleteHook), { recursive: true });
    mkdirSync(claudeSettingsDir, { recursive: true });
    writeFileSync(join(agSibling, "keep.txt"), "user sibling intact\n", "utf8");
    writeFileSync(obsoleteHook, "{\"legacy\":true}\n", "utf8");
    writeFileSync(join(claudeSettingsDir, "settings.json"), JSON.stringify({
      hooks: { SessionStart: [{ hooks: [{ type: "command", command: "node user-custom-hook.mjs" }] }] },
    }, null, 2), "utf8");

    // 1. Dry-run does not mutate home
    const dryRes = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", home, "--agent", "antigravity", "--dry-run", "--no-antislop", "--no-stitch", "--json"], { encoding: "utf8" }));
    assert.equal(dryRes.dryRun, true);
    assert.equal(existsSync(join(home, ".gemini", "config", "plugins", "fullstack-studio")), false);

    // 2. Real install + re-run idempotency
    execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", home, "--agent", "antigravity,claude", "--no-antislop", "--no-stitch", "--json"], { encoding: "utf8" });
    assert.equal(readFileSync(join(agSibling, "keep.txt"), "utf8"), "user sibling intact\n");
    assert.equal(existsSync(obsoleteHook), false, "Obsolete hooks/hooks.json inside Claude plugin dir must be cleaned up");

    const settingsAfter1 = JSON.parse(readFileSync(join(claudeSettingsDir, "settings.json"), "utf8"));
    assert.ok(JSON.stringify(settingsAfter1).includes("user-custom-hook.mjs"), "User-managed hook must remain intact");

    // Second run must stay idempotent without duplicating hook entries
    execFileSync(process.execPath, [INSTALL_SCRIPT, "--home", home, "--agent", "antigravity,claude", "--no-antislop", "--no-stitch", "--json"], { encoding: "utf8" });
    const settingsAfter2 = JSON.parse(readFileSync(join(claudeSettingsDir, "settings.json"), "utf8"));
    assert.equal(settingsAfter2.hooks.SessionStart.length, settingsAfter1.hooks.SessionStart.length);
  } finally {
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.4 End-to-End Workflow Fixture: full lifecycle, failure recovery, traceability, and board payload verification", () => {
  const dir = makeTempDir("studio-v204-e2e");
  try {
    initGitRepo(dir);
    mkdirSync(join(dir, "src"), { recursive: true });
    mkdirSync(join(dir, "tests"), { recursive: true });
    writeFileSync(join(dir, "src", "seed.js"), "// base\n", "utf8");
    writeFileSync(join(dir, "tests", "fr1.test.mjs"), "console.log('FR-1 pass');\n", "utf8");
    runGit(dir, ["add", "."]);
    runGit(dir, ["commit", "-m", "seed"]);

    // 1. Initialize synthetic project
    runStudio(dir, ["init", "--name", "OxyRef Synthetic", "--profile", "enterprise", "--no-ui"]);
    // 2. Scope + PRD with one FR + one NFR (FR-1 critical, NFR-1)
    runStudio(dir, ["scope", "--add-in-scope", "Core API,Health", "--add-readonly", "prisma"]);
    writeFileSync(
      join(dir, ".studio", "PRD.md"),
      "# OxyRef Synthetic PRD\n\n## 3. Scope\n- Non-Goals: No live data migration in v1.\n\n## 4. Functional\n- FR-1 [CRITICAL]: Account login API.\n\n## 6. NFR\n- NFR-1: Health latency < 100ms.\n",
      "utf8",
    );
    writeFileSync(join(dir, "README.md"), "# OxyRef Synthetic\n\nReady.\n", "utf8");

    // 3. Create tasks with dependencies and traceability
    runStudio(dir, ["epic", "add", "--id", "api", "--name", "Core API", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/auth", "--title", "Login handler", "--layer", "backend", "--files", "src/auth.js", "--reqs", "FR-1", "--test-refs", "tests/fr1.test.mjs", "--ac", "Validates credentials"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/health", "--title", "Health check", "--layer", "backend", "--files", "src/health.js", "--deps", "api/auth", "--reqs", "NFR-1", "--ac", "Responds < 100ms"]);

    // 4. Start api/auth and capture baseline
    runStudio(dir, ["start", "api/auth"]);
    writeFileSync(join(dir, "src", "auth.js"), "export function auth() { return true; }\n", "utf8");

    // 5. Run real harmless local test command
    runStudio(dir, ["complete", "api/auth", "--test-cmd", "node tests/fr1.test.mjs"]);

    // 6. Exercise failure + retry recovery + exception path on api/health
    runStudio(dir, ["start", "api/health"]);
    runStudio(dir, ["fail", "api/health", "Simulated benchmark setup pending"]);
    runStudio(dir, ["retry", "api/health", "--note", "Added endpoint implementation"]);
    writeFileSync(join(dir, "src", "health.js"), "export function health() { return { ok: true }; }\n", "utf8");
    runStudio(dir, ["complete", "api/health", "--skip-tests", "--skip-reason", "Load harness runs in staging", "--skip-owner", "Rina", "--skip-expires", "2028-01-01"]);

    // 7. Record behavioral attestation for FR-1 (satisfied) & NFR-1 (partial with active exception)
    runStudio(dir, ["review", "add", "--req", "FR-1", "--critical", "--status", "satisfied", "--impl", "src/auth.js", "--test-refs", "tests/fr1.test.mjs", "--notes", "Auth unit test verified", "--reviewer", "Budi"]);
    runStudio(dir, ["review", "add", "--req", "NFR-1", "--status", "partial", "--impl", "src/health.js", "--notes", "Latency check deferred", "--reviewer", "Budi", "--exception-reason", "Staging benchmark scheduled", "--exception-owner", "Rina", "--by", "TechLead", "--exception-expires", "2028-01-01"]);

    // 8. Inspect audit & gate results
    const audit = JSON.parse(runStudio(dir, ["audit", "--converge", "--traceability", "--json"]));
    assert.equal(audit.converge.auditKind, "artifact-metadata");
    assert.equal(audit.converge.testExecutionSummary.executed, 1);
    assert.equal(audit.converge.testExecutionSummary.skipped, 1);
    assert.equal(audit.converge.behavioralReview.countsByStatus.satisfied, 1);
    assert.equal(audit.converge.behavioralReview.countsByStatus.partial, 1);

    // 9. Verify board payload and rendered output distinguish every state honestly
    runStudio(dir, ["board"]);
    const { html, payload } = extractBoardPayload(join(dir, ".studio", "board.html"));
    assert.equal(payload.convergeAudit.auditKind, "artifact-metadata");
    assert.equal(payload.convergeAudit.testExecutionSummary.executed, 1);
    assert.equal(payload.convergeAudit.testExecutionSummary.skipped, 1);
    assert.equal(payload.traceabilityReport.requirementsTotal, 2);
    assert.equal(payload.tasks.find((t) => t.ref === "api/auth").testProof.source, "cli-executed");
    assert.equal(payload.tasks.find((t) => t.ref === "api/auth").scopeCheck.status, "clean");
    assert.ok(payload.tasks.find((t) => t.ref === "api/health").testsSkippedReason);
    assert.ok(html.includes("Tests Executed") && html.includes("Tests Skipped (Risk)"));
    assert.ok(html.includes("Behavioral Review (Attestation)"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
