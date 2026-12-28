import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { getPaths } from "../skills/fullstack-studio/scripts/lib/common.mjs";

const script = fileURLToPath(new URL("../skills/fullstack-studio/scripts/revisions.mjs", import.meta.url));
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "studio-revisions-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const paths = getPaths(cwd);
  mkdirSync(paths.prototypesDir, { recursive: true });
  const file = name => join(paths.prototypesDir, name);
  writeFileSync(file("home.html"), "<p>Original</p>");
  writeFileSync(paths.prototypesManifest, JSON.stringify({ provider: "foldline", screens: [
    { id: "start", file: "home.html", approved: true, approvedAt: "today", width: 900 },
    { id: "other", approved: true },
  ] }));
  const call = (...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });
  const cli = (...args) => {
    const res = call(...args);
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout);
  };
  return { paths, file, cli, call, manifest: () => JSON.parse(readFileSync(paths.prototypesManifest)) };
}

test("snapshot freezes the original HTML; list returns metadata newest first", async t => {
  const { paths, file, cli } = fixture(t);
  assert.deepEqual(cli("list"), []);
  const first = cli("snapshot", "home.html");
  writeFileSync(file("home.html"), "changed");
  const second = cli("snapshot", "home.html");
  assert.notEqual(first.id, second.id);
  assert.equal(first.html, undefined);
  assert.deepEqual(cli("list"), [second, first]);
  const { readRevisionPages } = await import("../skills/fullstack-studio/scripts/revisions.mjs");
  assert.deepEqual(readRevisionPages(paths), [
    { id: second.id, file: "home.html", html: "changed" },
    { id: first.id, file: "home.html", html: "<p>Original</p>" },
  ]);
});

test("restore backs up live changes and clears only the affected approval", t => {
  const { cli, file, manifest } = fixture(t);
  const { id } = cli("snapshot", "home.html");
  writeFileSync(file("home.html"), "unsaved changes");
  const { backup } = cli("restore", id);
  assert.equal(readFileSync(file("home.html"), "utf8"), "<p>Original</p>");
  assert.equal(manifest().screens[0].approved, false);
  assert.equal(manifest().screens[0].approvedAt, null);
  assert.equal(manifest().screens[1].approved, true);
  cli("restore", backup.id);
  assert.equal(readFileSync(file("home.html"), "utf8"), "unsaved changes");
});

test("variation preserves source signoff and links the unapproved fork to its exact version", t => {
  const { cli, call, file, manifest } = fixture(t);
  cli("variation", "home.html", "alternate.html");
  assert.equal(manifest().provider, "foldline");
  assert.equal(manifest().screens[0].approved, true);
  const fork = manifest().screens.at(-1);
  assert.equal(fork.approved, false);
  assert.equal(fork.width, 900);
  assert.equal(fork.variationOf, "home.html");
  assert.equal(fork.sourceRevision, cli("list")[0].id);
  assert.equal(readFileSync(file("alternate.html"), "utf8"), "<p>Original</p>");
  writeFileSync(file("alternate.html"), "edited");
  assert.notEqual(call("variation", "home.html", "alternate.html").status, 0);
  assert.equal(readFileSync(file("alternate.html"), "utf8"), "edited");
  assert.equal(cli("list").length, 1);
});

test("refuses traversal, symlinks, oversized input and tampered history", async t => {
  const { cli, call, file, paths } = fixture(t);
  const outside = join(paths.dir, "outside.html");
  writeFileSync(outside, "private");
  symlinkSync(outside, file("link.html"));
  writeFileSync(file("large.html"), Buffer.alloc(1024 * 1024 + 1));
  for (const name of ["../outside.html", outside, "link.html", "large.html"]) {
    assert.notEqual(call("snapshot", name).status, 0);
  }
  assert.notEqual(call("variation", "home.html", "../new.html").status, 0);
  const row = cli("snapshot", "home.html");
  writeFileSync(join(paths.dir, "prototype-revisions.json"), JSON.stringify([
    { ...row, file: "../outside.html", html: "tampered" },
  ]));
  assert.notEqual(call("restore", row.id).status, 0);
  const { readRevisionPages } = await import("../skills/fullstack-studio/scripts/revisions.mjs");
  assert.deepEqual(readRevisionPages(paths), []);
  assert.equal(readFileSync(outside, "utf8"), "private");
});

test("no orphan variation when expanded manifest exceeds the size limit", t => {
  const { paths, call, file } = fixture(t);
  writeFileSync(paths.prototypesManifest, JSON.stringify({ screens: [], notes: "x".repeat(1024 * 1024 - 100) }));
  assert.notEqual(call("variation", "home.html", "new.html").status, 0);
  assert.throws(() => readFileSync(file("new.html")), { code: "ENOENT" });
});
