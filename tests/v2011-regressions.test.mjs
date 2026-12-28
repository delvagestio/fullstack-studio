import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

function runStudio(cwd, args) {
  return execFileSync(process.execPath, [STUDIO_SCRIPT, ...args], {
    cwd,
    encoding: "utf8",
  });
}

function extractBoardData(htmlPath) {
  const html = readFileSync(htmlPath, "utf8");
  const m = /<script id="studio-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, "Embedded studio-data JSON must exist in board.html");
  return JSON.parse(m[1].replace(/<\\\//g, "</"));
}

test("v2.0.11 workflow set-existing persists As-Is flow with --steps and --mermaid", () => {
  const dir = makeTempDir("studio-v2011-existing");
  try {
    runStudio(dir, ["init", "--name", "WfApp", "--compact"]);
    const res1 = JSON.parse(runStudio(dir, [
      "workflow",
      "set-existing",
      "--steps",
      "Manual Excel -> WhatsApp Photo -> Admin Recap",
      "--title",
      "Current Manual Intake",
      "--json",
    ]));
    assert.equal(res1.ok, true);
    assert.equal(res1.existingFlow.asked, true);
    assert.equal(res1.nodeCount, 3);

    const data1 = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(data1.workflowData.existingFlows.length, 1);
    assert.equal(data1.workflowData.existingFlows[0].title, "Current Manual Intake");
    assert.equal(data1.workflowData.existingMeta.asked, true);

    runStudio(dir, [
      "workflow",
      "set-existing",
      "--mermaid",
      "flowchart LR\n  A([Phone Call]) --> B{Stock Ready?}\n  B -->|Yes| C[Manual Invoice]\n  B -->|No| D([Call Back])",
      "--title",
      "Legacy Phone Order",
      "--compact",
    ]);
    const data2 = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(data2.workflowData.existingFlows[0].title, "Legacy Phone Order");
    assert.ok(data2.workflowData.existingFlows[0].nodes.some((n) => n.kind === "decision" && n.bpmnType === "exclusiveGateway"));

    runStudio(dir, ["workflow", "clear-existing", "--compact"]);
    const data3 = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(data3.workflowData.existingFlows.length, 0);
    assert.equal(data3.workflowData.existingMeta.asked, false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.11 workflow scan synthesizes live App Flow from code and updates on code revisions", () => {
  const dir = makeTempDir("studio-v2011-scan");
  try {
    runStudio(dir, ["init", "--name", "ScanApp", "--compact"]);
    mkdirSync(join(dir, "src", "pages"), { recursive: true });
    mkdirSync(join(dir, "src", "routes"), { recursive: true });
    mkdirSync(join(dir, "src", "services"), { recursive: true });

    writeFileSync(join(dir, "src", "pages", "DashboardPage.tsx"), "export function DashboardPage() { return <div>Dashboard</div>; }\n", "utf8");
    writeFileSync(
      join(dir, "src", "routes", "orders.ts"),
      'import { z } from "zod";\nimport { verifyJwt } from "jsonwebtoken";\nrouter.get("/api/orders", listOrders);\nrouter.post("/api/orders", createOrder);\n',
      "utf8",
    );
    writeFileSync(
      join(dir, "src", "services", "orderService.ts"),
      'import { drizzle } from "drizzle-orm";\nimport { Resend } from "resend";\nexport const createOrder = () => {};\n',
      "utf8",
    );
    // Secret file must be skipped
    writeFileSync(join(dir, ".env"), "API_SECRET=should_never_be_scanned\n", "utf8");

    const scan1 = JSON.parse(runStudio(dir, ["workflow", "scan", "--json"]));
    assert.equal(scan1.ok, true);
    assert.equal(scan1.meta.mode, "code-scan");
    assert.equal(scan1.meta.detectedPages, 1);
    assert.equal(scan1.meta.detectedRoutes, 2);
    const nodes1 = scan1.flows[0].nodes;
    assert.ok(nodes1.some((n) => n.kind === "trigger" && n.files.includes("src/pages/DashboardPage.tsx")));
    assert.ok(nodes1.some((n) => n.kind === "decision" && n.bpmnType === "exclusiveGateway"));
    assert.ok(nodes1.some((n) => n.kind === "database"));
    assert.ok(nodes1.some((n) => n.kind === "external"));
    assert.equal(JSON.stringify(scan1).includes("should_never_be_scanned"), false);

    // Code revision adds a GraphQL endpoint and another page -> fingerprint & counts update
    writeFileSync(join(dir, "src", "pages", "OrdersPage.tsx"), "export function OrdersPage() { return <div>Orders</div>; }\n", "utf8");
    writeFileSync(join(dir, "src", "routes", "graphql.ts"), "import { createYoga } from 'graphql-yoga';\nexport const schema = 'type Query { orders: [String] }';\n", "utf8");
    const scan2 = JSON.parse(runStudio(dir, ["workflow", "scan", "--json"]));
    assert.notEqual(scan2.meta.codeFingerprint, scan1.meta.codeFingerprint);
    assert.equal(scan2.meta.detectedPages, 2);
    assert.ok(scan2.flows[0].nodes.some((n) => n.id === "code_graphql"));

    const boardData = extractBoardData(join(dir, ".studio", "board.html"));
    assert.equal(boardData.workflowData.appMeta.mode, "code-scan");
    assert.equal(boardData.workflowData.appFlows.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.11 board.html ships n8n/BPMN dual-track UI without infinite idle dot loops", () => {
  const dir = makeTempDir("studio-v2011-ui");
  try {
    runStudio(dir, ["init", "--name", "BpmnUiApp", "--compact"]);
    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");
    assert.ok(html.includes('id="workflowLabelsSvg"'));
    assert.ok(html.includes("bpmn-lanes"));
    assert.ok(html.includes('data-wf-track="app"'));
    assert.ok(html.includes('data-wf-track="existing"'));
    assert.ok(html.includes('data-wf-style="flow"'));
    assert.ok(html.includes('data-wf-style="bpmn"'));
    assert.equal(/\bn8n\b/i.test(html), false, "board.html must stay brand-neutral without 'n8n' strings");
    assert.ok(html.includes('id="wfRunFlowBtn"'));
    assert.ok(html.includes("function buildSmoothStepPath("));

    const drawFnStart = html.indexOf("function drawWorkflowWires()");
    const drawFnEnd = html.indexOf("function openWorkflowNodeDrawer(");
    assert.ok(drawFnStart > 0 && drawFnEnd > drawFnStart);
    const drawFnBody = html.slice(drawFnStart, drawFnEnd);
    assert.equal(drawFnBody.includes('repeatCount="indefinite"'), false, "Idle infinite dot bounce must be removed");
    assert.ok(drawFnBody.includes('repeatCount="1"'), "Active run trace should use single smooth bead per hop");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.11 token budget guardrails remain strictly satisfied", () => {
  const rulesText = readFileSync(join(REPO_ROOT, "rules", "AGENTS.md"), "utf8");
  const skillText = readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8");
  const stageBuild = readFileSync(join(SKILL_DIR, "references", "stage-build.md"), "utf8");
  const readmeText = readFileSync(join(REPO_ROOT, "README.md"), "utf8");
  assert.ok(rulesText.length <= 1400, `rules/AGENTS.md too large (${rulesText.length})`);
  assert.ok(skillText.replace(/\r?\n/g, "\r\n").length <= 5800, "SKILL.md exceeds the Windows checkout budget");
  assert.ok(skillText.length <= 5800, `SKILL.md too large (${skillText.length})`);
  assert.ok(stageBuild.length <= 6000, `stage-build.md too large (${stageBuild.length})`);
  assert.ok(readmeText.length <= 16000, `README.md too large (${readmeText.length})`);
});
