import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { failExit, printVisualCard, readJsonObjectSafe, RESOURCES_DIR, SCRIPT_DIR } from "./common.mjs";

export const ANTI_SLOP_SKILLS = [
  "antislop",
  "antislop-ui",
  "antislop-human",
  "antislop-layoutmobile",
  "antislop-copywriting",
  "antislop-code",
  "antislop-pixel",
];

function checkTomlHasStitch(filePath) {
  if (!existsSync(filePath)) return false;
  try {
    const raw = readFileSync(filePath, "utf8");
    return /stitch\.googleapis\.com|\[mcp_servers\.(?:stitch|stitchmcp)\b/i.test(raw);
  } catch {
    return false;
  }
}

function checkJsonHasStitch(filePath) {
  const data = readJsonObjectSafe(filePath);
  const servers = data && data.mcpServers && typeof data.mcpServers === "object" ? data.mcpServers : null;
  if (!servers) return false;
  for (const [serverName, cfg] of Object.entries(servers)) {
    const lowerName = serverName.toLowerCase();
    const urlText = String(cfg?.serverUrl || cfg?.url || "").toLowerCase();
    const hasStitchArg = Array.isArray(cfg?.args) && cfg.args.some((a) => String(a).toLowerCase().includes("stitch-mcp"));
    if (lowerName.includes("stitch") || urlText.includes("stitch.googleapis.com") || hasStitchArg) {
      return true;
    }
  }
  return false;
}

export function inspectDependencies(options = {}) {
  const home = options.home || homedir();
  const mcpTargets = Array.isArray(options.mcpFiles) && options.mcpFiles.length > 0
    ? options.mcpFiles.map((p, idx) => ({
        label: p.toLowerCase().endsWith(".toml") ? `custom-toml-${idx + 1}` : `custom-${idx + 1}`,
        kind: p.toLowerCase().endsWith(".toml") ? "toml" : "json",
        path: resolve(p),
      }))
    : [
        { label: "antigravity", kind: "json", path: join(home, ".gemini", "config", "mcp_config.json") },
        { label: "cursor", kind: "json", path: join(home, ".cursor", "mcp.json") },
        { label: "claude", kind: "json", path: join(home, ".claude.json") },
        { label: "codex", kind: "toml", path: options.codexConfigPath ? resolve(options.codexConfigPath) : join(home, ".codex", "config.toml") },
      ];

  const stitchSources = [];
  for (const target of mcpTargets) {
    const found = target.kind === "toml" ? checkTomlHasStitch(target.path) : checkJsonHasStitch(target.path);
    if (found && !stitchSources.includes(target.label)) {
      stitchSources.push(target.label);
    }
  }
  const envKeyPresent = Boolean((process.env.STITCH_API_KEY || "").trim());

  const skillRoots = Array.isArray(options.skillRoots) && options.skillRoots.length > 0
    ? options.skillRoots.map((p) => resolve(p))
    : [
        join(home, ".gemini", "config", "skills"),
        join(home, ".agents", "skills"),
        join(home, ".claude", "skills"),
        join(home, ".codex", "skills"),
        join(home, ".cursor", "skills"),
      ];

  const installedSet = new Set();
  const detectedRoots = [];
  for (const root of skillRoots) {
    if (!existsSync(root)) continue;
    let foundInRoot = false;
    for (const skillName of ANTI_SLOP_SKILLS) {
      const skillDir = join(root, skillName);
      if (existsSync(join(skillDir, "SKILL.md")) || existsSync(skillDir)) {
        installedSet.add(skillName);
        foundInRoot = true;
      }
    }
    if (foundInRoot && !detectedRoots.includes(root)) detectedRoots.push(root);
  }

  const installedSkills = ANTI_SLOP_SKILLS.filter((s) => installedSet.has(s));
  const missingSkills = ANTI_SLOP_SKILLS.filter((s) => !installedSet.has(s));

  const stitchMcp = {
    id: "stitch-mcp",
    name: "Google Stitch MCP",
    required: true,
    stage: "2A",
    configured: stitchSources.length > 0,
    envKeyPresent,
    sources: stitchSources,
    portalUrl: "https://stitch.withgoogle.com",
    endpoint: "https://stitch.googleapis.com/mcp",
    installCommand: "STITCH_API_KEY=your_key node studio.mjs setup --with-stitch",
  };

  const antiSlop = {
    id: "anti-slop",
    name: "anti-slop Companion Skills (miqdadbadjuber/anti-slop)",
    required: false,
    recommended: true,
    stage: "1.6+",
    configured: installedSkills.length > 0,
    installedCount: installedSkills.length,
    totalCount: ANTI_SLOP_SKILLS.length,
    installedSkills,
    missingSkills,
    detectedRoots,
    repository: "https://github.com/miqdadbadjuber/anti-slop",
    installCommand: "npx skills add miqdadbadjuber/anti-slop",
    setupCommand: "node studio.mjs setup --with-antislop",
  };

  const recommendations = [];
  if (!stitchMcp.configured) {
    recommendations.push({
      id: "stitch-mcp",
      priority: "required",
      message: envKeyPresent
        ? "STITCH_API_KEY is set in env, but no Stitch MCP server entry was found in editor config. Run setup --with-stitch."
        : "Get an API key at https://stitch.withgoogle.com, set STITCH_API_KEY, and run setup --with-stitch.",
      command: stitchMcp.installCommand,
    });
  }
  if (missingSkills.length > 0) {
    recommendations.push({
      id: "anti-slop",
      priority: "recommended",
      message: "Install miqdadbadjuber/anti-slop companion skills for anti-slop UI, accessibility, responsive layout, copy, and code checks.",
      command: antiSlop.installCommand,
    });
  }

  return {
    nodeVersion: process.versions.node,
    catalogPath: join(RESOURCES_DIR, "dependencies.json"),
    stitchMcp,
    antiSlop,
    recommendations,
  };
}

export function cmdDoctor(flags) {
  const mcpFiles = typeof flags["mcp-file"] === "string" ? [flags["mcp-file"]] : undefined;
  const report = inspectDependencies({ mcpFiles });
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const stitchLabel = report.stitchMcp.configured
    ? `Configured (${report.stitchMcp.sources.join(", ")})`
    : (report.stitchMcp.envKeyPresent
        ? "Missing in MCP config (STITCH_API_KEY env var detected; run setup --with-stitch)"
        : "Missing (Required for Stage 2A)");
  const lines = [
    `Node.js     : v${report.nodeVersion} (OK)`,
    `Stitch MCP  : ${stitchLabel}`,
    `anti-slop   : ${report.antiSlop.installedCount}/${report.antiSlop.totalCount} skills installed${report.antiSlop.configured ? " (OK)" : " (Recommended for Stage 1.6+)"}`,
    `Catalog     : ${report.catalogPath}`,
  ];
  printVisualCard("DEPENDENCY DOCTOR", "Fullstack Studio Environment Check", lines);
  if (report.recommendations.length > 0) {
    console.log("Recommended Setup Actions:");
    for (const rec of report.recommendations) {
      console.log(`  - [${rec.priority.toUpperCase()}] ${rec.id}: ${rec.message}`);
      console.log(`    Run: ${rec.command}`);
    }
  } else {
    console.log("All required and recommended resources are installed.");
  }
}

function upsertCodexStitchToml(existingText, apiKey) {
  const escapedKey = JSON.stringify(apiKey);
  const blockLines = [
    "[mcp_servers.stitch]",
    'url = "https://stitch.googleapis.com/mcp"',
    "",
    "[mcp_servers.stitch.http_headers]",
    `X-Goog-Api-Key = ${escapedKey}`,
  ];
  const block = blockLines.join("\n") + "\n";
  if (!existingText || !existingText.trim()) {
    return block;
  }

  const lines = existingText.split(/\r?\n/);
  const filtered = [];
  let skippingStitchSection = false;
  for (const line of lines) {
    const trimmed = line.trim();
    const sectionMatch = /^\[([^\]]+)\]$/.exec(trimmed);
    if (sectionMatch) {
      const secName = sectionMatch[1].trim().toLowerCase();
      if (secName === "mcp_servers.stitch" || secName === "mcp_servers.stitch.http_headers" || secName === "mcp_servers.stitchmcp" || secName === "mcp_servers.stitchmcp.http_headers") {
        skippingStitchSection = true;
        continue;
      }
      skippingStitchSection = false;
    }
    if (!skippingStitchSection) {
      filtered.push(line);
    }
  }
  while (filtered.length > 0 && filtered[filtered.length - 1] === "") {
    filtered.pop();
  }
  const prefix = filtered.length > 0 ? filtered.join("\n") + "\n\n" : "";
  return prefix + block;
}

export function installStitchMcpConfig(flags) {
  const rawTarget = String(flags["stitch-target"] || "antigravity").trim().toLowerCase();
  const targetKind = ["antigravity", "cursor", "claude", "codex"].includes(rawTarget) ? rawTarget : "antigravity";

  const defaultMcpPaths = {
    antigravity: join(homedir(), ".gemini", "config", "mcp_config.json"),
    cursor: join(homedir(), ".cursor", "mcp.json"),
    claude: join(homedir(), ".claude.json"),
    codex: join(homedir(), ".codex", "config.toml"),
  };
  const mcpFile = typeof flags["mcp-file"] === "string"
    ? resolve(flags["mcp-file"])
    : defaultMcpPaths[targetKind];

  const apiKey = (process.env.STITCH_API_KEY || "").trim();
  if (!apiKey) {
    return {
      status: "missing_api_key",
      target: targetKind,
      mcpFile,
      portalUrl: "https://stitch.withgoogle.com",
      message: "STITCH_API_KEY is not set. Create a key at https://stitch.withgoogle.com, set STITCH_API_KEY, and re-run setup --with-stitch.",
    };
  }

  if (targetKind === "codex" || mcpFile.toLowerCase().endsWith(".toml")) {
    const existingText = existsSync(mcpFile) ? readFileSync(mcpFile, "utf8").replace(/^\uFEFF/, "") : "";
    const existed = /\[mcp_servers\.(?:stitch|stitchmcp)\b/i.test(existingText);
    const updatedText = upsertCodexStitchToml(existingText, apiKey);
    mkdirSync(dirname(mcpFile), { recursive: true });
    writeFileSync(mcpFile, updatedText, "utf8");
    if (process.platform !== "win32") {
      try { chmodSync(mcpFile, 0o600); } catch {}
    }
    return {
      status: existed ? "updated" : "installed",
      target: "codex",
      serverKey: "mcp_servers.stitch",
      mcpFile,
      message: "Restart Codex to activate Stitch MCP.",
    };
  }

  let rootObj = {};
  if (existsSync(mcpFile)) {
    const raw = readFileSync(mcpFile, "utf8").replace(/^\uFEFF/, "").trim();
    if (raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        failExit(`Invalid JSON in ${mcpFile}: ${err.message}. Aborting without overwriting.`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        failExit(`Expected a JSON object in ${mcpFile}. Aborting without overwriting.`);
      }
      rootObj = parsed;
    }
  }

  if (!rootObj.mcpServers || typeof rootObj.mcpServers !== "object" || Array.isArray(rootObj.mcpServers)) {
    rootObj.mcpServers = {};
  }

  const serverKey = targetKind === "antigravity" ? "StitchMCP" : "stitch";
  const existed = Object.prototype.hasOwnProperty.call(rootObj.mcpServers, serverKey);
  if (targetKind === "cursor") {
    rootObj.mcpServers[serverKey] = {
      type: "remote",
      url: "https://stitch.googleapis.com/mcp",
      headers: { "X-Goog-Api-Key": apiKey },
    };
  } else if (targetKind === "claude") {
    rootObj.mcpServers[serverKey] = {
      type: "http",
      url: "https://stitch.googleapis.com/mcp",
      headers: { "X-Goog-Api-Key": apiKey },
    };
  } else {
    rootObj.mcpServers[serverKey] = {
      serverUrl: "https://stitch.googleapis.com/mcp",
      headers: { "X-Goog-Api-Key": apiKey },
    };
  }

  mkdirSync(dirname(mcpFile), { recursive: true });
  writeFileSync(mcpFile, JSON.stringify(rootObj, null, 2) + "\n", "utf8");
  if (process.platform !== "win32") {
    try { chmodSync(mcpFile, 0o600); } catch {}
  }

  return {
    status: existed ? "updated" : "installed",
    target: targetKind,
    serverKey,
    mcpFile,
    message: `Restart or reload MCP servers in ${targetKind} to activate ${serverKey}.`,
  };
}

export function installAntiSlopCompanion(flags) {
  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
  const npxArgs = ["--yes", "skills", "add", "miqdadbadjuber/anti-slop"];
  const displayCmd = "npx --yes skills add miqdadbadjuber/anti-slop";

  if (process.env.FULLSTACK_STUDIO_DRY_RUN === "1") {
    return {
      status: "dry_run",
      command: displayCmd,
      repository: "https://github.com/miqdadbadjuber/anti-slop",
    };
  }

  const res = spawnSync(npxBin, npxArgs, {
    stdio: flags.json ? "pipe" : "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) {
    failExit(`Failed to install miqdadbadjuber/anti-slop (exit ${res.status ?? "error"}). Run manually: npx skills add miqdadbadjuber/anti-slop`);
  }
  return {
    status: "installed",
    command: displayCmd,
    repository: "https://github.com/miqdadbadjuber/anti-slop",
  };
}

export function setupAutoWatchHook(flags) {
  const hookKey = "fullstack-studio-auto-watch";
  const hooksFile = typeof flags["hooks-file"] === "string"
    ? resolve(flags["hooks-file"])
    : join(homedir(), ".gemini", "config", "hooks.json");
  const hookScriptAbs = resolve(SCRIPT_DIR, "auto-watch-hook.mjs");
  const rel = relative(dirname(hooksFile), hookScriptAbs);
  const useRelative = Boolean(rel) && !rel.startsWith("..") && !isAbsolute(rel);
  const command = useRelative
    ? `node ./${rel.replace(/\\/g, "/")}`
    : `node "${hookScriptAbs.replace(/\\/g, "/")}"`;

  let hooksObj = {};
  if (existsSync(hooksFile)) {
    const raw = readFileSync(hooksFile, "utf8").replace(/^\uFEFF/, "").trim();
    if (raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        failExit(`Invalid JSON in ${hooksFile}: ${err.message}. Aborting without overwriting.`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        failExit(`Expected a JSON object in ${hooksFile}. Aborting without overwriting.`);
      }
      hooksObj = parsed;
    }
  }

  if (flags.remove) {
    const hadKey = Object.prototype.hasOwnProperty.call(hooksObj, hookKey);
    let action = "not_found";
    if (hadKey) {
      delete hooksObj[hookKey];
      writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
      action = "removed";
    }
    return { action, hookKey, hooksFile };
  }

  const existed = Object.prototype.hasOwnProperty.call(hooksObj, hookKey);
  hooksObj[hookKey] = {
    SessionStart: [
      {
        type: "command",
        command,
        timeout: 8,
      },
    ],
  };
  mkdirSync(dirname(hooksFile), { recursive: true });
  writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
  return {
    action: existed ? "updated" : "installed",
    hookKey,
    hooksFile,
    command,
  };
}

export function cmdSetup(flags) {
  const wantsHook = Boolean(flags.remove || flags["hooks-file"] || flags["with-hook"] || (!flags["with-stitch"] && !flags["with-antislop"]));
  const hookResult = wantsHook ? setupAutoWatchHook(flags) : null;
  const stitchResult = flags["with-stitch"] ? installStitchMcpConfig(flags) : null;
  const antiSlopResult = flags["with-antislop"] ? installAntiSlopCompanion(flags) : null;

  if (flags.remove && !flags["with-stitch"] && !flags["with-antislop"]) {
    if (flags.json) {
      console.log(JSON.stringify(hookResult, null, 2));
      return;
    }
    printVisualCard(
      hookResult.action === "removed" ? "HOOK REMOVED" : "HOOK NOT FOUND",
      hookResult.hooksFile,
      [
        hookResult.action === "removed"
          ? `Removed '${hookResult.hookKey}' while keeping all other hook entries intact.`
          : `No '${hookResult.hookKey}' entry was found in ${hookResult.hooksFile}.`,
      ],
    );
    return;
  }

  const dependencies = inspectDependencies({
    mcpFiles: typeof flags["mcp-file"] === "string" ? [flags["mcp-file"]] : undefined,
  });

  if (flags.json) {
    if (hookResult && !stitchResult && !antiSlopResult) {
      console.log(JSON.stringify({ ...hookResult, dependencies }, null, 2));
    } else {
      console.log(JSON.stringify({ hookResult, stitchResult, antiSlopResult, dependencies }, null, 2));
    }
    return;
  }

  if (hookResult) {
    printVisualCard("AUTO-WATCH HOOK READY", hookResult.hooksFile, [
      `Status  : ${hookResult.action === "updated" ? "Updated existing hook" : "Installed SessionStart hook"}`,
      `Command : ${hookResult.command}`,
      `Note    : All existing entries in hooks.json were preserved.`,
    ]);
  }
  if (stitchResult) {
    printVisualCard("STITCH MCP SETUP", stitchResult.mcpFile, [
      `Status  : ${stitchResult.status}`,
      `Message : ${stitchResult.message}`,
    ]);
  }
  if (antiSlopResult) {
    printVisualCard("ANTI-SLOP COMPANION", antiSlopResult.repository, [
      `Status  : ${antiSlopResult.status}`,
      `Command : ${antiSlopResult.command}`,
    ]);
  }
  if (dependencies.recommendations.length > 0) {
    console.log("Recommended Dependencies:");
    for (const rec of dependencies.recommendations) {
      console.log(`  - [${rec.priority.toUpperCase()}] ${rec.id}: ${rec.command}`);
    }
  }
}
