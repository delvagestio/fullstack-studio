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

test("v2.0.8 fullstack-server uses sequential C4 pipeline, foundation band, and minified compact JSON", () => {
  const dir = makeTempDir("studio-v208-c4");
  try {
    runStudio(dir, ["init", "--name", "SeqFlowApp", "--compact"]);
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ dependencies: { react: "^19.0.0", hono: "^4.6.0", zod: "^3.23.0" } }),
      "utf8",
    );

    const raw = runStudio(dir, ["techstack", "--detect", "--compact", "--json"]).trim();
    assert.equal(raw.includes("\n  "), false, "techstack --detect --compact --json must emit minified JSON");
    const ts = JSON.parse(raw);

    assert.equal(ts.topology, "fullstack-server");
    const byId = Object.fromEntries(ts.layers.map((l) => [l.id, l]));
    assert.equal(byId.frontend.col, 1);
    assert.equal(byId.api.col, 2);
    assert.equal(byId.auth.col, 3);
    assert.equal(byId.backend.col, 4);
    assert.equal(byId.database.col, 5);
    assert.equal(byId["deploy-testing"].band, "foundation");

    const hasEdge = (from, to) => ts.connections.some((c) => c.from === from && c.to === to);
    assert.equal(hasEdge("frontend", "api"), true);
    assert.equal(hasEdge("api", "auth"), true);
    assert.equal(hasEdge("auth", "backend"), true);
    assert.equal(hasEdge("backend", "database"), true);
    assert.equal(hasEdge("frontend", "auth"), false, "Must not split auth into parallel wire from frontend");
    assert.equal(hasEdge("backend", "deploy-testing"), false, "Must not emit runtime arrow to foundation band");
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.8 Edge & Ingress node places Cloudflare Tunnel before API without duplicating it in deploy-testing", () => {
  const dir = makeTempDir("studio-v208-ingress");
  try {
    runStudio(dir, ["init", "--name", "TunnelApp", "--compact"]);
    writeFileSync(
      join(dir, ".studio", "PRD.md"),
      [
        "# PRD — TunnelApp",
        "## 6. Technical Architecture, Data Model & Security",
        "- **Frontend:** React + Vite + TypeScript.",
        "- **Backend:** Rust + Axum + Tokio.",
        "- **Database:** PostgreSQL + SQLx.",
        "- **Testing & Hosting:** Docker Compose + Cloudflare Tunnel + Cargo Test + Vitest.",
      ].join("\n"),
      "utf8",
    );

    const ts = JSON.parse(runStudio(dir, ["techstack", "--detect", "--json"]));
    const byId = Object.fromEntries(ts.layers.map((l) => [l.id, l]));

    assert.ok(byId.ingress, "ingress layer must be emitted when Cloudflare Tunnel is present");
    assert.equal(byId.ingress.col, 2);
    assert.ok(byId.ingress.items.some((i) => i.name === "Cloudflare Tunnel"));
    assert.equal(
      byId["deploy-testing"].items.some((i) => /cloudflare/i.test(i.name)),
      false,
      "Cloudflare Tunnel must not be duplicated in deploy-testing",
    );
    assert.equal(byId["deploy-testing"].band, "foundation");

    const hasEdge = (from, to) => ts.connections.some((c) => c.from === from && c.to === to);
    assert.equal(hasEdge("frontend", "ingress"), true);
    assert.equal(hasEdge("ingress", "api"), true);
    assert.equal(hasEdge("api", "auth"), true);
    assert.equal(hasEdge("auth", "backend"), true);
    assert.equal(hasEdge("backend", "database"), true);
    assert.equal(hasEdge("backend", "deploy-testing"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("v2.0.8 All topologies and techstack-schema.json separate deploy-testing into foundation band", () => {
  const cases = [
    { name: "local-first", pkg: { dependencies: { react: "^18.3.0" }, devDependencies: { "@types/chrome": "^0.0.270" } } },
    { name: "static-site", pkg: { dependencies: { astro: "^5.0.0" } } },
    { name: "baas-serverless", pkg: { dependencies: { next: "^15.0.0", "@supabase/supabase-js": "^2.45.0" } } },
    { name: "monolith-ssr", composer: { require: { "laravel/framework": "^11.0" } } },
  ];

  for (const tc of cases) {
    const dir = makeTempDir(`studio-v208-${tc.name}`);
    try {
      runStudio(dir, ["init", "--name", `Test ${tc.name}`, "--compact"]);
      if (tc.pkg) writeFileSync(join(dir, "package.json"), JSON.stringify(tc.pkg), "utf8");
      if (tc.composer) writeFileSync(join(dir, "composer.json"), JSON.stringify(tc.composer), "utf8");
      const ts = JSON.parse(runStudio(dir, ["techstack", "--detect", "--json"]));
      assert.equal(ts.topology, tc.name);
      const dt = ts.layers.find((l) => l.id === "deploy-testing");
      assert.equal(dt?.band, "foundation", `${tc.name} deploy-testing must be in foundation band`);
      assert.equal(
        ts.connections.some((c) => c.from === "deploy-testing" || c.to === "deploy-testing"),
        false,
        `${tc.name} must have zero runtime wires touching deploy-testing`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  }

  const schema = JSON.parse(readFileSync(join(SKILL_DIR, "resources", "techstack-schema.json"), "utf8"));
  const schemaDt = schema.layers.find((l) => l.id === "deploy-testing");
  assert.equal(schemaDt.band, "foundation");
  assert.equal(schema.connections.some((c) => c.from === "frontend" && c.to === "auth"), false);
  assert.equal(schema.connections.some((c) => c.to === "deploy-testing"), false);
});

test("v2.0.8 board.html renders 2-zone Architecture canvas, non-clipping label overlay, and legacy wire filter", () => {
  const dir = makeTempDir("studio-v208-board");
  try {
    runStudio(dir, ["init", "--name", "BoardArchApp", "--compact"]);
    // Simulate legacy techstack.json that still has backend -> deploy-testing
    writeFileSync(
      join(dir, ".studio", "techstack.json"),
      JSON.stringify({
        updatedAt: "2026-01-01T00:00:00.000Z",
        topology: "fullstack-server",
        layers: [
          { id: "frontend", title: "Frontend", col: 1, row: 1, items: [{ name: "React", icon: "react" }] },
          { id: "backend", title: "Backend", col: 2, row: 1, items: [{ name: "Rust", icon: "rust" }] },
          { id: "deploy-testing", title: "Testing & Deploy", col: 2, row: 2, items: [{ name: "Docker", icon: "docker" }] },
        ],
        connections: [
          { from: "frontend", to: "backend", label: "API" },
          { from: "backend", to: "deploy-testing", label: "Test, Container & Backup" },
        ],
      }),
      "utf8",
    );
    runStudio(dir, ["board", "--compact"]);
    const html = readFileSync(join(dir, ".studio", "board.html"), "utf8");

    assert.ok(html.includes('id="techStackLabelsSvg"'));
    assert.ok(html.includes("canvas-svg-labels"));
    assert.ok(html.includes("ts-arch-layout"));
    assert.ok(html.includes("ts-runtime-zone"));
    assert.ok(html.includes("ts-foundation-band"));
    assert.ok(html.includes("function isFoundationLayer(layer)"));
    assert.ok(html.includes("gap: 148px"));
    assert.ok(html.includes("if (isFoundationLayer(layerMap[c.from]) || isFoundationLayer(layerMap[c.to])) continue;"));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
