#!/usr/bin/env node
import { copyFileSync, chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFlags, printVisualCard, sameResolvedPath } from "../skills/fullstack-studio/scripts/lib/common.mjs";
import {
  inspectDependencies,
  installAntiSlopCompanion,
  installStitchMcpConfig,
  setupAutoWatchHook,
} from "../skills/fullstack-studio/scripts/lib/doctor-setup.mjs";

const INSTALL_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(INSTALL_DIR, "..");
const PKG_VERSION = (() => {
  try {
    const pkg = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8"));
    return typeof pkg?.version === "string" && pkg.version.trim() ? pkg.version.trim() : "0.0.0";
  } catch {
    return "0.0.0";
  }
})();
const VALID_AGENTS = ["antigravity", "claude", "codex", "cursor"];
const COPY_SKIP_DIRS = new Set([".git", "node_modules", ".studio", ".kanban", ".stitch", ".figcraft"]);

function printHelp() {
  console.log(`Fullstack Studio Universal 1-Command Installer

Usage:
  npx --yes github:delvagestio/fullstack-studio [options]
  node scripts/install.mjs [options]

Options:
  --agent <list>     auto (default), all, or comma-separated: antigravity,claude,codex,cursor
  --home <dir>       Override home directory (useful for isolated or CI installs)
  --no-antislop      Skip automatic miqdadbadjuber/anti-slop companion installation
  --no-stitch        Skip automatic Google Stitch MCP configuration even if STITCH_API_KEY is set
  --dedupe-skills    Remove redundant standalone skill copies when a plugin install is active
  --use-env-ref      For OpenAI Codex, write env_http_headers referencing STITCH_API_KEY
  --no-bin           Skip creating ~/.local/bin/fstudio short CLI shim
  --uninstall        Remove installed Fullstack Studio files, hooks, and fstudio shim cleanly
  --dry-run          Preview installation and skip running external npx anti-slop command
  --json             Output structured JSON summary
  --help             Show this help message
`);
}

function getBinShimPaths(home) {
  const binDir = join(home, ".local", "bin");
  return {
    binDir,
    sh: join(binDir, "fstudio"),
    cmd: join(binDir, "fstudio.cmd"),
    ps1: join(binDir, "fstudio.ps1"),
  };
}

function resolveInstalledStudioCli(home, installedAgents) {
  for (const entry of installedAgents || []) {
    if (entry.pluginPath) {
      const candidate = join(entry.pluginPath, "skills", "fullstack-studio", "scripts", "studio.mjs");
      if (existsSync(candidate)) return candidate;
    }
    if (entry.skillPath) {
      const candidate = join(entry.skillPath, "scripts", "studio.mjs");
      if (existsSync(candidate)) return candidate;
    }
  }
  const fallbacks = [
    join(home, ".gemini", "config", "plugins", "fullstack-studio", "skills", "fullstack-studio", "scripts", "studio.mjs"),
    join(home, ".codex", "plugins", "fullstack-studio", "skills", "fullstack-studio", "scripts", "studio.mjs"),
    join(home, ".claude", "plugins", "fullstack-studio", "skills", "fullstack-studio", "scripts", "studio.mjs"),
    join(home, ".cursor", "plugins", "local", "fullstack-studio", "skills", "fullstack-studio", "scripts", "studio.mjs"),
    join(home, ".agents", "skills", "fullstack-studio", "scripts", "studio.mjs"),
  ];
  return fallbacks.find((p) => existsSync(p)) || join(REPO_ROOT, "skills", "fullstack-studio", "scripts", "studio.mjs");
}

function writeBinShims(home, studioCliPath, dryRun) {
  const shims = getBinShimPaths(home);
  if (dryRun) return { status: "dry_run", binDir: shims.binDir, target: studioCliPath };
  mkdirSync(shims.binDir, { recursive: true });
  const posixTarget = studioCliPath.replace(/\\/g, "/");
  writeFileSync(shims.sh, `#!/bin/sh\nexec node "${posixTarget}" "$@"\n`, "utf8");
  try { chmodSync(shims.sh, 0o755); } catch {}
  if (process.platform === "win32") {
    writeFileSync(shims.cmd, `@echo off\r\nnode "${studioCliPath}" %*\r\n`, "utf8");
    writeFileSync(shims.ps1, `& node "${studioCliPath}" @args\r\n`, "utf8");
  }
  return { status: "installed", binDir: shims.binDir, target: studioCliPath };
}

function runUninstall(home, targets, dryRun, jsonMode) {
  const removed = [];
  const candidateDirs = [
    join(home, ".gemini", "config", "plugins", "fullstack-studio"),
    join(home, ".gemini", "config", "skills", "fullstack-studio"),
    join(home, ".codex", "plugins", "fullstack-studio"),
    join(home, ".claude", "plugins", "fullstack-studio"),
    join(home, ".claude", "skills", "fullstack-studio"),
    join(home, ".cursor", "plugins", "local", "fullstack-studio"),
    join(home, ".agents", "skills", "fullstack-studio"),
  ];
  for (const dir of [...new Set(candidateDirs)]) {
    if (!existsSync(dir)) continue;
    if (!dryRun) rmSync(dir, { recursive: true, force: true });
    removed.push({ kind: "dir", path: dir, status: dryRun ? "dry_run_remove" : "removed" });
  }

  const hookResults = [];
  for (const agent of targets) {
    if (dryRun) {
      hookResults.push({ agent, status: "dry_run_remove" });
      continue;
    }
    try {
      const res = setupAutoWatchHook({ "hook-target": agent, remove: true }, { home });
      hookResults.push({ agent, status: res.action || "ok" });
    } catch (err) {
      hookResults.push({ agent, status: "skipped", reason: err.message });
    }
  }

  const shims = getBinShimPaths(home);
  for (const shimFile of [shims.sh, shims.cmd, shims.ps1]) {
    if (!existsSync(shimFile)) continue;
    if (!dryRun) rmSync(shimFile, { force: true });
    removed.push({ kind: "bin", path: shimFile, status: dryRun ? "dry_run_remove" : "removed" });
  }

  const payload = { version: PKG_VERSION, home, dryRun, uninstall: true, removed, hooks: hookResults };
  if (jsonMode) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  printVisualCard(
    dryRun ? "FULLSTACK STUDIO UNINSTALL PREVIEW" : "FULLSTACK STUDIO UNINSTALLED",
    `${removed.length} item(s) processed -> ${home}`,
    [
      ...removed.map((r) => `  - [${r.kind}] ${r.status}: ${r.path}`),
      `Hooks : ${hookResults.map((h) => `${h.agent}:${h.status}`).join(", ") || "none"}`,
    ],
  );
}

function copyTree(srcDir, destDir, rootCopy = false) {
  const absSrc = resolve(srcDir);
  const absDest = resolve(destDir);
  if (sameResolvedPath(absSrc, absDest)) {
    return { status: "already_in_place", path: absDest };
  }
  const existedBefore = existsSync(absDest);
  mkdirSync(absDest, { recursive: true });
  const entries = readdirSync(absSrc, { withFileTypes: true });
  const srcNames = new Set();
  for (const entry of entries) {
    if (COPY_SKIP_DIRS.has(entry.name)) continue;
    srcNames.add(entry.name);
    const srcPath = join(absSrc, entry.name);
    const destPath = join(absDest, entry.name);
    if (entry.isDirectory()) {
      copyTree(srcPath, destPath, false);
    } else if (entry.isFile()) {
      copyFileSync(srcPath, destPath);
    }
  }
  // Prune stale files/dirs removed upstream while preserving COPY_SKIP_DIRS.
  for (const existing of readdirSync(absDest, { withFileTypes: true })) {
    if (COPY_SKIP_DIRS.has(existing.name)) continue;
    if (!srcNames.has(existing.name)) {
      rmSync(join(absDest, existing.name), { recursive: true, force: true });
    }
  }
  if (rootCopy) {
    const legacyClaudeHook = join(absDest, "hooks", "hooks.json");
    if (existsSync(legacyClaudeHook) && !existsSync(join(absSrc, "hooks", "hooks.json"))) {
      rmSync(legacyClaudeHook, { force: true });
    }
  }
  return { status: existedBefore ? "updated" : "installed", path: absDest };
}

function detectAgents(home) {
  const detected = [];
  if (existsSync(join(home, ".gemini", "config")) || existsSync(join(home, ".gemini"))) {
    detected.push("antigravity");
  }
  if (existsSync(join(home, ".claude")) || existsSync(join(home, ".claude.json"))) {
    detected.push("claude");
  }
  if (existsSync(join(home, ".codex"))) {
    detected.push("codex");
  }
  if (existsSync(join(home, ".cursor"))) {
    detected.push("cursor");
  }
  return detected;
}

function resolveTargetAgents(agentFlag, home) {
  const raw = typeof agentFlag === "string" ? agentFlag.trim().toLowerCase() : "auto";
  if (!raw || raw === "auto") {
    const detected = detectAgents(home);
    if (detected.length > 0) {
      return { targets: detected, fallbackUsed: false };
    }
    return { targets: ["antigravity"], fallbackUsed: true };
  }
  if (raw === "all") {
    return { targets: [...VALID_AGENTS], fallbackUsed: false };
  }
  const parts = raw.split(",").map((s) => s.trim()).filter((s) => VALID_AGENTS.includes(s));
  if (parts.length === 0) {
    throw new Error(`Invalid --agent value "${raw}". Use auto, all, or comma-separated antigravity,claude,codex,cursor.`);
  }
  return { targets: [...new Set(parts)], fallbackUsed: false };
}

function upsertCodexMarketplace(home, pluginDest) {
  const marketplaceFile = join(home, ".agents", "plugins", "marketplace.json");
  const marketplaceRoot = resolve(dirname(marketplaceFile), "..", "..");
  const relPosix = relative(marketplaceRoot, resolve(pluginDest)).replace(/\\/g, "/");
  if (!relPosix || relPosix.startsWith("..") || isAbsolute(relPosix)) {
    throw new Error(`Codex plugin destination '${pluginDest}' must sit inside marketplace root '${marketplaceRoot}'.`);
  }
  const relativeSourcePath = `./${relPosix.replace(/^\.\//, "")}`;

  let data = {
    name: "local-dev-marketplace",
    interface: { displayName: "Local Dev Plugins" },
    plugins: [],
  };
  if (existsSync(marketplaceFile)) {
    const raw = readFileSync(marketplaceFile, "utf8").replace(/^\uFEFF/, "").trim();
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        data = parsed;
      }
    }
  }
  if (!data.name) data.name = "local-dev-marketplace";
  if (!data.interface || typeof data.interface !== "object") {
    data.interface = { displayName: "Local Dev Plugins" };
  }
  if (!Array.isArray(data.plugins)) data.plugins = [];

  const nextEntry = {
    name: "fullstack-studio",
    source: {
      source: "local",
      path: relativeSourcePath,
    },
    policy: {
      installation: "AVAILABLE",
      authentication: "ON_USE",
    },
    category: "Productivity",
  };
  const idx = data.plugins.findIndex((p) => p && p.name === "fullstack-studio");
  const existed = idx !== -1;
  if (existed) {
    data.plugins[idx] = nextEntry;
  } else {
    data.plugins.push(nextEntry);
  }
  mkdirSync(dirname(marketplaceFile), { recursive: true });
  writeFileSync(marketplaceFile, JSON.stringify(data, null, 2) + "\n", "utf8");
  return { status: existed ? "updated" : "registered", marketplaceFile, sourcePath: relativeSourcePath };
}

function installForAgent(agent, home, dryRun, dedupeSkills = false) {
  const skillSrc = join(REPO_ROOT, "skills", "fullstack-studio");
  if (agent === "antigravity") {
    const pluginDest = join(home, ".gemini", "config", "plugins", "fullstack-studio");
    const copyRes = dryRun ? { status: "dry_run", path: pluginDest } : copyTree(REPO_ROOT, pluginDest, true);
    return {
      agent,
      pluginPath: pluginDest,
      status: copyRes.status,
      hookStatus: "bundled (plugin hooks.json)",
    };
  }
  if (agent === "cursor") {
    const pluginDest = join(home, ".cursor", "plugins", "local", "fullstack-studio");
    const copyRes = dryRun ? { status: "dry_run", path: pluginDest } : copyTree(REPO_ROOT, pluginDest, true);
    return {
      agent,
      pluginPath: pluginDest,
      status: copyRes.status,
      hookStatus: "bundled (hooks/cursor-hooks.json)",
      nextAction: "Run 'Developer: Reload Window' in Cursor to activate plugin rules and hooks.",
    };
  }
  if (agent === "codex") {
    const pluginDest = join(home, ".codex", "plugins", "fullstack-studio");
    const skillDest = join(home, ".agents", "skills", "fullstack-studio");
    if (dryRun) {
      return {
        agent,
        pluginPath: pluginDest,
        skillPath: skillDest,
        status: "dry_run",
        hookStatus: "dry_run",
      };
    }
    const copyRes = copyTree(REPO_ROOT, pluginDest, true);
    const skillCopy = dedupeSkills ? { status: "skipped_dedupe", path: skillDest } : copyTree(skillSrc, skillDest, false);
    const marketplaceRes = upsertCodexMarketplace(home, pluginDest);
    const codexHooksFile = join(home, ".codex", "hooks.json");
    let hookStatus = "bundled (hooks/codex-hooks.json)";
    if (existsSync(codexHooksFile)) {
      const cleanup = setupAutoWatchHook({ "hook-target": "codex", remove: true }, { home });
      if (cleanup.action === "removed") hookStatus = "bundled (hooks/codex-hooks.json; removed legacy global duplicate)";
    }
    return {
      agent,
      pluginPath: pluginDest,
      skillPath: skillDest,
      skillStatus: skillCopy.status,
      marketplaceFile: marketplaceRes.marketplaceFile,
      marketplacePath: marketplaceRes.sourcePath,
      marketplaceStatus: marketplaceRes.status,
      hooksFile: codexHooksFile,
      hookStatus,
      status: copyRes.status,
      nextAction: "Open Codex /plugins to confirm trust approval for Fullstack Studio.",
    };
  }
  if (agent === "claude") {
    const pluginDest = join(home, ".claude", "plugins", "local", "fullstack-studio");
    const skillDest = join(home, ".claude", "skills", "fullstack-studio");
    if (dryRun) {
      return {
        agent,
        pluginPath: pluginDest,
        skillPath: skillDest,
        status: "dry_run",
        hookStatus: "dry_run",
      };
    }
    const copyRes = copyTree(REPO_ROOT, pluginDest, true);
    const skillCopy = copyTree(skillSrc, skillDest, false);
    const claudeSettingsFile = join(home, ".claude", "settings.json");
    let hookStatus = "bundled (hooks/claude-hooks.json)";
    if (existsSync(claudeSettingsFile)) {
      const cleanup = setupAutoWatchHook({ "hook-target": "claude", remove: true }, { home });
      if (cleanup.action === "removed") hookStatus = "bundled (hooks/claude-hooks.json; removed legacy global duplicate)";
    }
    return {
      agent,
      pluginPath: pluginDest,
      skillPath: skillDest,
      skillStatus: skillCopy.status,
      hooksFile: claudeSettingsFile,
      hookStatus,
      status: copyRes.status,
    };
  }
  throw new Error(`Unsupported agent target: ${agent}`);
}

function main() {
  const { flags } = parseFlags(process.argv.slice(2));
  if (flags.help) {
    printHelp();
    return;
  }

  const home = typeof flags.home === "string" && flags.home.trim() ? resolve(flags.home) : homedir();
  const dryRun = Boolean(flags["dry-run"] || process.env.FULLSTACK_STUDIO_DRY_RUN === "1");
  const dedupeSkills = Boolean(flags["dedupe-skills"]);
  const useEnvRef = Boolean(flags["use-env-ref"]);
  const { targets, fallbackUsed } = resolveTargetAgents(flags.agent, home);

  if (flags.uninstall) {
    runUninstall(home, targets, dryRun, Boolean(flags.json));
    return;
  }

  const installedAgents = targets.map((agent) => installForAgent(agent, home, dryRun, dedupeSkills));
  let universalSkillFallback = null;
  const universalDest = join(home, ".agents", "skills", "fullstack-studio");
  if (!dedupeSkills && !targets.includes("codex") && (fallbackUsed || existsSync(universalDest))) {
    const skillSrc = join(REPO_ROOT, "skills", "fullstack-studio");
    universalSkillFallback = dryRun
      ? { status: "dry_run", path: universalDest }
      : copyTree(skillSrc, universalDest, false);
  }

  const dedupedSkills = [];
  if (dedupeSkills) {
    const hasPluginInstall = installedAgents.some((a) => ["antigravity", "codex", "claude", "cursor"].includes(a.agent)) ||
      existsSync(join(home, ".gemini", "config", "plugins", "fullstack-studio")) ||
      existsSync(join(home, ".codex", "plugins", "fullstack-studio"));
    if (hasPluginInstall) {
      const redundantDirs = [
        join(home, ".agents", "skills", "fullstack-studio"),
        join(home, ".gemini", "config", "skills", "fullstack-studio"),
      ];
      for (const dir of redundantDirs) {
        if (!existsSync(dir)) continue;
        if (!dryRun) {
          rmSync(dir, { recursive: true, force: true });
        }
        dedupedSkills.push({ path: dir, status: dryRun ? "dry_run_remove" : "removed" });
      }
    }
  }

  const preDeps = inspectDependencies({ home, cwd: home });
  let antiSlopResult;
  if (flags["no-antislop"]) {
    antiSlopResult = { status: "skipped" };
  } else if (preDeps.antiSlop.installedCount === preDeps.antiSlop.totalCount && preDeps.antiSlop.totalCount > 0) {
    antiSlopResult = {
      status: "already_installed",
      installedCount: preDeps.antiSlop.installedCount,
      totalCount: preDeps.antiSlop.totalCount,
      detectedRoots: preDeps.antiSlop.detectedRoots,
    };
  } else {
    antiSlopResult = installAntiSlopCompanion({
      json: Boolean(flags.json),
      "dry-run": dryRun,
      allowFailure: true,
    });
  }

  const apiKey = (process.env.STITCH_API_KEY || "").trim();
  const stitchResults = [];
  if (flags["no-stitch"]) {
    stitchResults.push({ status: "skipped" });
  } else if (dryRun) {
    stitchResults.push({
      status: "dry_run",
      configuredSources: preDeps.stitchMcp.sources,
      targets,
    });
  } else if (apiKey || (useEnvRef && targets.includes("codex"))) {
    for (const agent of targets) {
      if (apiKey || (agent === "codex" && useEnvRef)) {
        stitchResults.push(installStitchMcpConfig(
          { "stitch-target": agent, "use-env-ref": useEnvRef },
          { home, target: agent, useEnvRef },
        ));
      }
    }
  } else {
    stitchResults.push({
      status: preDeps.stitchMcp.configured ? "already_configured" : "needs_api_key",
      configuredSources: preDeps.stitchMcp.sources,
      portalUrl: "https://stitch.withgoogle.com",
      command: preDeps.stitchMcp.installCommand,
    });
  }

  const cliShim = flags["no-bin"]
    ? { status: "skipped" }
    : writeBinShims(home, resolveInstalledStudioCli(home, installedAgents), dryRun);

  const postDeps = inspectDependencies({ home, cwd: home });
  const payload = {
    version: PKG_VERSION,
    home,
    dryRun,
    targets,
    installedAgents,
    universalSkillFallback,
    dedupedSkills,
    cliShim,
    antiSlop: antiSlopResult,
    stitchMcp: stitchResults,
    optionalCompanions: postDeps.optionalCompanions,
  };

  if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const cardLines = [
    `Agents     : ${installedAgents.map((a) => `${a.agent} (${a.status})`).join(", ")}`,
    `CLI Shim   : ${cliShim.status}${cliShim.binDir ? ` (${cliShim.binDir}/fstudio)` : ""}`,
    `anti-slop  : ${antiSlopResult.status}${antiSlopResult.installedCount ? ` (${antiSlopResult.installedCount}/${antiSlopResult.totalCount})` : ""}`,
    `Stitch MCP : ${stitchResults.map((s) => s.target ? `${s.target}:${s.status}` : s.status).join(", ")}`,
    ...(dedupedSkills.length > 0 ? [`Deduped    : ${dedupedSkills.map((d) => `${d.status} ${d.path}`).join(", ")}`] : []),
    `Optional   : impeccable=${postDeps.optionalCompanions.impeccable.installed ? "OK" : "optional"}, Supermemory=${postDeps.optionalCompanions.supermemory.configured ? "OK" : "optional"}`,
  ];
  printVisualCard("FULLSTACK STUDIO INSTALLED", `v${PKG_VERSION} -> ${home}`, cardLines);

  const actionNotes = [];
  for (const entry of installedAgents) {
    if (entry.nextAction) actionNotes.push(`  - [${entry.agent}] ${entry.nextAction}`);
  }
  const needsKey = stitchResults.some((s) => s.status === "needs_api_key");
  if (needsKey) {
    actionNotes.push("  - [Required for Stage 2A Stitch] Create an API key at https://stitch.withgoogle.com, then run:");
    actionNotes.push(`    ${postDeps.stitchMcp.installCommand}`);
  }
  if (antiSlopResult.status === "failed") {
    actionNotes.push(`  - [Recommended anti-slop] ${antiSlopResult.command}`);
  }
  if (actionNotes.length > 0) {
    console.log("Next Steps:");
    for (const line of actionNotes) console.log(line);
  } else {
    console.log("Ready! Ask your AI agent to use /fullstack-studio in any project folder.");
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
