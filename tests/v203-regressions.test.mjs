import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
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

test("v2.0.3 Regression 1: Artifact audit vs behavioral convergence, skipped tests, and idempotent CT-xx", () => {
  const dir = makeTempDir("studio-v203-behavioral");
  try {
    runStudio(dir, ["init", "--name", "Behavioral App", "--profile", "enterprise", "--no-ui"]);
    writeFileSync(
      join(dir, ".studio", "PRD.md"),
      "# Behavioral App PRD\n\n## 3. Functional Requirements\n- FR-1 [CRITICAL]: Auth login locks after 5 attempts.\n- FR-2: Export CSV.\n",
      "utf8",
    );
    writeFileSync(join(dir, "README.md"), "# Behavioral App\n\nClean README.\n", "utf8");
    mkdirSync(join(dir, "src"), { recursive: true });
    writeFileSync(join(dir, "src", "auth.js"), "export function login() { return true; }\n", "utf8");

    runStudio(dir, ["epic", "add", "--id", "auth", "--name", "Authentication", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "auth/login", "--title", "Login endpoint", "--layer", "backend", "--files", "src/auth.js", "--reqs", "FR-1"]);
    runStudio(dir, ["subtask", "add", "--ref", "auth/csv", "--title", "Export CSV", "--layer", "backend", "--files", "src/missing.js", "--reqs", "FR-2"]);

    runStudio(dir, ["start", "auth/login"]);
    runStudio(dir, ["complete", "auth/login", "--test-cmd", "node -e \"console.log('auth ok')\""]);
    runStudio(dir, ["start", "auth/csv"]);
    runStudio(dir, ["complete", "auth/csv", "--skip-tests", "--skip-reason", "CSV mock only in sprint 1", "--skip-owner", "alice", "--skip-expires", "2027-01-15"]);

    // Run audit --converge --create-tasks twice -> idempotent CT-xx creation
    const audit1 = JSON.parse(runStudio(dir, ["audit", "--converge", "--create-tasks", "--json"]));
    assert.equal(audit1.converge.auditKind, "artifact-metadata");
    assert.ok(audit1.converge.disclaimer.includes("does not prove behavioral satisfaction"));
    assert.equal(audit1.converge.behavioralReview.hasReviews, false);
    assert.equal(audit1.converge.testExecutionSummary.executed, 1);
    assert.equal(audit1.converge.testExecutionSummary.skipped, 1);
    assert.equal(audit1.converge.skippedTestExceptions.length, 1);
    assert.equal(audit1.createdTasks.length, 1);

    const audit2 = JSON.parse(runStudio(dir, ["audit", "--converge", "--create-tasks", "--json"]));
    assert.equal(audit2.createdTasks.length, 0, "Rerunning audit --converge --create-tasks must be idempotent");

    // Enterprise Gate 6 must NOT claim behavioral verified when reviews are missing
    const gateBefore = JSON.parse(runStudio(dir, ["gate", "--stage", "6", "--json"]));
    assert.equal(gateBefore.targetGate.ready, false);
    assert.ok(gateBefore.targetGate.blockers.some((b) => b.includes("Behavioral convergence review not recorded")));

    // Record partial review on critical FR-1 -> still blocked unless satisfied or active exception
    runStudio(dir, [
      "review", "add", "--req", "FR-1", "--critical", "--status", "partial",
      "--impl", "src/auth.js", "--test-refs", "auth/login",
      "--notes", "Rate limiter stubbed", "--reviewer", "Budi", "--source", "manual-review",
    ]);
    const gatePartial = JSON.parse(runStudio(dir, ["gate", "--stage", "6", "--json"]));
    assert.ok(gatePartial.targetGate.blockers.some((b) => b.includes("critical behavioral review item")));

    // Grant active exception on FR-1 with named approver -> critical blocker clears
    runStudio(dir, ["review", "exception", "--req", "FR-1", "--reason", "Accepted for beta cohort", "--owner", "Budi", "--by", "Engineering Lead", "--expires", "2027-06-01"]);
    const gateException = JSON.parse(runStudio(dir, ["gate", "--stage", "6", "--json"]));
    assert.ok(!gateException.targetGate.blockers.some((b) => b.includes("critical behavioral review item")));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.3 Regression 2: Traceability boundary matching (FR-1 vs FR-10), technical exemptions, broken refs & zero tasks", () => {
  const dir = makeTempDir("studio-v203-traceability");
  try {
    runStudio(dir, ["init", "--name", "Trace App", "--no-ui"]);
    writeFileSync(
      join(dir, ".studio", "PRD.md"),
      "# Trace App\n\n- FR-1 [CRITICAL]: Single digit rule.\n- FR-10: Double digit rule.\n- BR-1: Audit log.\n",
      "utf8",
    );

    // Zero tasks -> empty coverage without crashing
    const emptyTrace = JSON.parse(runStudio(dir, ["audit", "--traceability", "--json"]));
    assert.equal(emptyTrace.traceability.requirementsTotal, 3);
    assert.deepEqual(emptyTrace.traceability.requirementsWithoutTasks, ["FR-1", "FR-10", "BR-1"]);

    mkdirSync(join(dir, "tests"), { recursive: true });
    writeFileSync(join(dir, "tests", "fr10.test.mjs"), "// test\n", "utf8");

    runStudio(dir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    // Legacy task mentioning only FR-10 in text must NOT match FR-1
    runStudio(dir, ["subtask", "add", "--ref", "core/t10", "--title", "Implement FR-10 flow", "--layer", "backend", "--files", "src/f10.js"]);
    // Legitimate foundation task without req ID -> exempt
    runStudio(dir, ["subtask", "add", "--ref", "core/setup", "--title", "Setup CI", "--layer", "infra", "--kind", "foundation"]);
    // Explicit link task + broken testRef & unknown req
    runStudio(dir, ["subtask", "add", "--ref", "core/t1", "--title", "Single digit impl", "--layer", "backend", "--files", "src/f1.js", "--ac", "FR-1 single digit rule passes", "--verification-plan", "Run unit tests"]);
    runStudio(dir, ["subtask", "add", "--ref", "core/t-clarify", "--title", "Needs AC task", "--layer", "backend", "--files", "src/clarify.js"]);
    runStudio(dir, ["link", "core/t1", "--reqs", "FR-1,FR-999", "--test-refs", "tests/missing.test.mjs"]);

    runStudio(dir, ["start", "core/t10"]);
    runStudio(dir, ["complete", "core/t10", "--test-proof", "Reported pass"]);

    const audit = JSON.parse(runStudio(dir, ["audit", "--traceability", "--json"]));
    const tr = audit.traceability;
    const fr1 = tr.requirements.find((r) => r.id === "FR-1");
    const fr10 = tr.requirements.find((r) => r.id === "FR-10");
    assert.equal(fr1.mappingMode, "explicit");
    assert.deepEqual(fr1.explicitTaskRefs, ["core/t1"]);
    assert.equal(fr10.mappingMode, "inferred/legacy", "Text-only match must be labeled inferred/legacy");
    assert.equal(fr10.reportedOnly, true);
    assert.ok(!fr1.inferredTaskRefs.includes("core/t10"), "FR-1 must never substring-match FR-10");
    assert.ok(tr.requirementsWithoutTasks.includes("BR-1"));
    assert.ok(tr.exemptTechnicalTasks.includes("core/setup"));
    assert.equal(tr.brokenOrUnknownRefs.unknownRequirementRefs.some((u) => u.requirementId === "FR-999"), true);
    assert.equal(tr.brokenOrUnknownRefs.missingTestRefFiles.some((m) => m.testRef === "tests/missing.test.mjs"), true);

    // Readiness check evaluates non-done tasks cleanly
    const readiness = JSON.parse(runStudio(dir, ["readiness", "--json"]));
    assert.ok(readiness.items.some((i) => i.ref === "core/t1" && i.status === "ready"));
    assert.ok(readiness.items.some((i) => i.ref === "core/t-clarify" && i.status === "needs-clarification"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.3 Regression 3: Actual scope detection (dirty baseline, rename/delete/untracked, non-Git, concurrent ambiguous, override, CR reject)", async () => {
  // Part A: Non-Git project -> unverifiable, never clean
  const noGitDir = makeTempDir("studio-v203-nogit");
  try {
    runStudio(noGitDir, ["init", "--name", "NoGit App", "--no-ui"]);
    runStudio(noGitDir, ["epic", "add", "--id", "core", "--name", "Core", "--milestone", "1"]);
    runStudio(noGitDir, ["subtask", "add", "--ref", "core/t1", "--title", "Task 1", "--layer", "backend", "--files", "a.js"]);
    runStudio(noGitDir, ["start", "core/t1"]);
    const check = JSON.parse(runStudio(noGitDir, ["scope-check", "core/t1", "--json"]));
    assert.equal(check.status, "unverifiable");
  } finally {
    rmSync(noGitDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }

  // Part B: Git repo with pre-existing dirty file, declared/undeclared/rename/delete, enterprise block & override, and CR reject
  const dir = makeTempDir("studio-v203-gitscope");
  try {
    initGitRepo(dir);
    mkdirSync(join(dir, "src"), { recursive: true });
    mkdirSync(join(dir, "prisma"), { recursive: true });
    writeFileSync(join(dir, "src", "preexisting-dirty.js"), "export const v = 1;\n", "utf8");
    writeFileSync(join(dir, "src", "to-rename.js"), "export const r = 1;\n", "utf8");
    writeFileSync(join(dir, "src", "to-delete.js"), "export const d = 1;\n", "utf8");
    writeFileSync(join(dir, "prisma", "schema.prisma"), "// locked\n", "utf8");
    runGit(dir, ["add", "."]);
    runGit(dir, ["commit", "-m", "initial"]);

    // Pre-existing user dirty change BEFORE any task starts
    writeFileSync(join(dir, "src", "preexisting-dirty.js"), "export const v = 2;\n", "utf8");

    runStudio(dir, ["init", "--name", "GitScope App", "--profile", "enterprise", "--protect-existing", "--no-ui"]);
    runStudio(dir, ["epic", "add", "--id", "api", "--name", "API", "--milestone", "1"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/feature", "--title", "Feature", "--layer", "backend", "--files", "src/declared.js,src/renamed.js,src/to-rename.js"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/peer", "--title", "Peer task", "--layer", "backend", "--files", "src/peer.js"]);
    runStudio(dir, ["subtask", "add", "--ref", "api/db", "--title", "DB touch", "--layer", "backend", "--files", "prisma/schema.prisma"]);

    // Start api/feature -> baseline records preexisting-dirty.js
    runStudio(dir, ["start", "api/feature", "--parallel", "--agent", "w1", "--role", "backend"]);

    // Concurrent peer starts with disjoint files while api/feature runs
    runStudio(dir, ["start", "api/peer", "--parallel", "--agent", "w2", "--role", "backend"]);
    writeFileSync(join(dir, "src", "peer.js"), "export const p = 1;\n", "utf8");
    writeFileSync(join(dir, "src", "declared.js"), "export const dec = 1;\n", "utf8");
    renameSync(join(dir, "src", "to-rename.js"), join(dir, "src", "renamed.js"));
    unlinkSync(join(dir, "src", "to-delete.js"));

    // Ambiguous because api/peer ran concurrently and to-delete.js is owned by neither
    const diffPeer = JSON.parse(runStudio(dir, ["scope-check", "api/feature", "--json"]));
    assert.ok(diffPeer.declaredChanged.includes("src/declared.js"));
    assert.ok(!diffPeer.declaredChanged.includes("src/preexisting-dirty.js") && !diffPeer.undeclaredChanged.includes("src/preexisting-dirty.js"), "Pre-existing dirty file must not be blamed on task");
    assert.ok(diffPeer.concurrentPeerFiles.includes("src/peer.js"));
    assert.equal(diffPeer.status, "unverifiable/ambiguous");

    // Finish peer, revert to-delete.js, and modify protected prisma/schema.prisma outside task declaration
    runStudio(dir, ["complete", "api/peer", "--test-proof", "peer ok"]);
    runGit(dir, ["checkout", "--", "src/to-delete.js"]);
    // Reset api/feature first (lifecycle prevents silent baseline overwrite while 'doing'), then restart cleanly
    runStudio(dir, ["reset", "api/feature", "Restart cleanly after concurrent peer test"]);
    runStudio(dir, ["start", "api/feature"]);
    writeFileSync(join(dir, "prisma", "schema.prisma"), "// modified unexpectedly\n", "utf8");
    writeFileSync(join(dir, "src", "extra-untracked.js"), "// extra\n", "utf8");

    const errMsg = runStudioExpectFail(dir, ["complete", "api/feature", "--test-cmd", "node -e \"process.exit(0)\""]);
    assert.ok(errMsg.includes("Actual file changes for 'api/feature' failed Scope Check"));
    assert.ok(errMsg.includes("prisma/schema.prisma"));

    // Explicit override with reason succeeds and leaves audit trail
    runStudio(dir, [
      "complete", "api/feature",
      "--test-cmd", "node -e \"console.log('ok')\"",
      "--override-scope", "--override-reason", "Hotfix schema comment approved by tech lead",
    ]);
    const tasksData = JSON.parse(readFileSync(join(dir, ".studio", "tasks.json"), "utf8"));
    const doneFeat = tasksData.tasks.find((t) => t.ref === "api/feature");
    assert.equal(doneFeat.status, "done");
    assert.equal(doneFeat.scopeCheck.override.reason, "Hotfix schema comment approved by tech lead");
    assert.ok(doneFeat.log.some((l) => l.action === "scope-override"));

    // Overlapping CRs and rejection still restore block
    runStudio(dir, ["cr", "add", "--title", "CR1", "--reason", "Schema edit", "--paths", "prisma/schema.prisma", "--approve"]);
    runStudio(dir, ["start", "api/db", "--parallel"]);
    runStudio(dir, ["reset", "api/db", "reset before reject"]);
    runStudio(dir, ["cr", "reject", "--id", "CR-01", "--reason", "Revoked"]);
    const blockedAgain = runStudioExpectFail(dir, ["start", "api/db"]);
    assert.ok(blockedAgain.includes("Scope Guard blocked"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.3 Regression 4: Legacy .kanban compat, secret redaction, XSS escape, and concurrent lock integrity", async () => {
  const dir = makeTempDir("studio-v203-compat");
  try {
    const kanbanDir = join(dir, ".kanban");
    mkdirSync(kanbanDir, { recursive: true });
    writeFileSync(
      join(kanbanDir, "tasks.json"),
      JSON.stringify({
        project: "Legacy Kanban",
        features: [{ id: "auth", name: "Auth", phase: 1, subFeatures: ["Login"] }],
        tasks: [
          {
            ref: "auth/login",
            title: "Login <script>alert(1)</script>",
            feature: "auth",
            phase: 1,
            layer: "backend",
            status: "done",
            files: ["src/login.js"],
            testProof: { proof: "Legacy suite passed", verifiedAt: "2025-01-01T00:00:00.000Z" },
            log: [],
          },
          { ref: "auth/c1", title: "C1", feature: "auth", phase: 1, layer: "backend", status: "todo", files: ["src/c1.js"], acceptanceCriteria: ["Done"], log: [] },
          { ref: "auth/c2", title: "C2", feature: "auth", phase: 1, layer: "backend", status: "todo", files: ["src/c2.js"], acceptanceCriteria: ["Done"], log: [] },
        ],
      }, null, 2),
      "utf8",
    );
    writeFileSync(join(dir, ".env"), "DATABASE_URL=postgres://secret:pass@localhost/db\nOPENAI_KEY=sk-1234567890abcdefghijklmnop\n", "utf8");

    runStudio(dir, ["board"]);
    const { html, payload } = extractBoardPayload(join(kanbanDir, "board.html"));
    assert.ok(!html.includes("<script>alert(1)</script>"), "XSS payload must never appear unescaped in board.html");
    assert.ok(!html.includes("sk-1234567890abcdefghijklmnop"), ".env secret must never leak into board.html");
    assert.equal(payload.traceabilityReport.testEvidenceBreakdown.legacy, 1);

    // Command with inline secret is redacted in stored testProof
    runStudio(dir, ["start", "auth/c1"]);
    runStudio(dir, ["complete", "auth/c1", "--test-cmd", "node -e \"console.log('API_KEY=supersecret123 sk-1234567890abcdefghijklmnop')\""]);
    const saved = JSON.parse(readFileSync(join(kanbanDir, "tasks.json"), "utf8"));
    const c1 = saved.tasks.find((t) => t.ref === "auth/c1");
    assert.ok(!JSON.stringify(c1.testProof).includes("sk-1234567890abcdefghijklmnop"), "Secrets in test output must be redacted");

    // Concurrent link operations preserve both updates via .tasks.lock
    const links = await Promise.all([
      spawnStudioAsync(dir, ["link", "auth/c1", "--reqs", "FR-1"]),
      spawnStudioAsync(dir, ["link", "auth/c2", "--reqs", "FR-2"]),
    ]);
    assert.ok(links.every((r) => r.code === 0));
    const afterLock = JSON.parse(readFileSync(join(kanbanDir, "tasks.json"), "utf8"));
    assert.deepEqual(afterLock.tasks.find((t) => t.ref === "auth/c1").requirementIds, ["FR-1"]);
    assert.deepEqual(afterLock.tasks.find((t) => t.ref === "auth/c2").requirementIds, ["FR-2"]);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
