import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { failExit, formatJsonOutput, printVisualCard, readJsonObjectSafe, RESOURCES_DIR, SCRIPT_DIR } from "./common.mjs";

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
    return /stitch\.googleapis\.com|\[mcp_servers\.(?:"?stitch"?|"?stitchmcp"?)\b/i.test(raw);
  } catch {
    return false;
  }
}

function extractMcpServersMap(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  if (data.mcpServers && typeof data.mcpServers === "object" && !Array.isArray(data.mcpServers)) {
    return data.mcpServers;
  }
  const topEntries = Object.entries(data).filter(
    ([, cfg]) => cfg && typeof cfg === "object" && !Array.isArray(cfg) && (cfg.url || cfg.serverUrl || cfg.httpUrl || cfg.command),
  );
  return topEntries.length > 0 ? Object.fromEntries(topEntries) : null;
}

function checkJsonHasStitch(filePath) {
  const servers = extractMcpServersMap(readJsonObjectSafe(filePath));
  if (!servers) return false;
  for (const [serverName, cfg] of Object.entries(servers)) {
    const lowerName = serverName.toLowerCase();
    const urlText = String(cfg?.serverUrl || cfg?.httpUrl || cfg?.url || "").toLowerCase();
    const hasStitchArg = Array.isArray(cfg?.args) && cfg.args.some((a) => String(a).toLowerCase().includes("stitch-mcp"));
    if (lowerName.includes("stitch") || urlText.includes("stitch.googleapis.com") || hasStitchArg) {
      return true;
    }
  }
  return false;
}

function checkTomlHasFigcraft(filePath) {
  if (!existsSync(filePath)) return false;
  try {
    const raw = readFileSync(filePath, "utf8");
    return /figcraft|\[mcp_servers\.[^/\]]*figcraft/i.test(raw);
  } catch {
    return false;
  }
}

function checkJsonHasFigcraft(filePath) {
  const servers = extractMcpServersMap(readJsonObjectSafe(filePath));
  if (!servers) return false;
  for (const [serverName, cfg] of Object.entries(servers)) {
    const lowerName = serverName.toLowerCase();
    const urlText = String(cfg?.serverUrl || cfg?.httpUrl || cfg?.url || "").toLowerCase();
    const cmdText = String(cfg?.command || "").toLowerCase();
    const argsText = Array.isArray(cfg?.args) ? cfg.args.join(" ").toLowerCase() : "";
    if (lowerName.includes("figcraft") || urlText.includes("figcraft") || cmdText.includes("figcraft") || argsText.includes("figcraft")) {
      return true;
    }
  }
  return false;
}

function checkTomlHasFoldline(filePath) {
  if (!existsSync(filePath)) return false;
  try {
    const raw = readFileSync(filePath, "utf8");
    return /foldline|\[mcp_servers\.[^/\]]*foldline/i.test(raw);
  } catch {
    return false;
  }
}

function checkJsonHasFoldline(filePath) {
  const servers = extractMcpServersMap(readJsonObjectSafe(filePath));
  if (!servers) return false;
  for (const [serverName, cfg] of Object.entries(servers)) {
    const lowerName = serverName.toLowerCase();
    const urlText = String(cfg?.serverUrl || cfg?.httpUrl || cfg?.url || "").toLowerCase();
    const cmdText = String(cfg?.command || "").toLowerCase();
    const argsText = Array.isArray(cfg?.args) ? cfg.args.join(" ").toLowerCase() : "";
    if (lowerName.includes("foldline") || urlText.includes("foldline") || cmdText.includes("foldline") || argsText.includes("foldline")) {
      return true;
    }
  }
  return false;
}

function checkTomlHasSupermemory(filePath) {
  if (!existsSync(filePath)) return false;
  try {
    const raw = readFileSync(filePath, "utf8");
    return /supermemory|\[mcp_servers\.[^/\]]*supermemory/i.test(raw);
  } catch {
    return false;
  }
}

function checkJsonHasSupermemory(filePath) {
  const servers = extractMcpServersMap(readJsonObjectSafe(filePath));
  if (!servers) return false;
  for (const [serverName, cfg] of Object.entries(servers)) {
    const lowerName = serverName.toLowerCase();
    const urlText = String(cfg?.serverUrl || cfg?.httpUrl || cfg?.url || "").toLowerCase();
    const argsText = Array.isArray(cfg?.args) ? cfg.args.join(" ").toLowerCase() : "";
    if (lowerName.includes("supermemory") || urlText.includes("supermemory") || argsText.includes("supermemory")) {
      return true;
    }
  }
  return false;
}

export function inspectDependencies(options = {}) {
  const home = options.home || homedir();
  const cwd = options.cwd || process.cwd();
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

  if (!Array.isArray(options.mcpFiles) || options.mcpFiles.length === 0) {
    const agyPluginsRoot = join(home, ".gemini", "config", "plugins");
    if (existsSync(agyPluginsRoot)) {
      try {
        for (const entry of readdirSync(agyPluginsRoot, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          for (const cfgName of ["mcp_config.json", ".mcp.json"]) {
            const candidate = join(agyPluginsRoot, entry.name, cfgName);
            if (existsSync(candidate)) {
              mcpTargets.push({ label: "antigravity-plugin", kind: "json", path: candidate });
            }
          }
        }
      } catch {}
    }
  }

  const stitchSources = [];
  const figcraftSources = [];
  const foldlineSources = [];
  const supermemorySources = [];
  for (const target of mcpTargets) {
    const found = target.kind === "toml" ? checkTomlHasStitch(target.path) : checkJsonHasStitch(target.path);
    if (found && !stitchSources.includes(target.label)) {
      stitchSources.push(target.label);
    }
    const foundFigcraft = target.kind === "toml" ? checkTomlHasFigcraft(target.path) : checkJsonHasFigcraft(target.path);
    if (foundFigcraft && !figcraftSources.includes(target.label)) {
      figcraftSources.push(target.label);
    }
    const foundFoldline = target.kind === "toml" ? checkTomlHasFoldline(target.path) : checkJsonHasFoldline(target.path);
    if (foundFoldline && !foldlineSources.includes(target.label)) {
      foldlineSources.push(target.label);
    }
    const foundMemory = target.kind === "toml" ? checkTomlHasSupermemory(target.path) : checkJsonHasSupermemory(target.path);
    if (foundMemory && !supermemorySources.includes(target.label)) {
      supermemorySources.push(target.label);
    }
  }
  const envKeyPresent = Boolean((process.env.STITCH_API_KEY || "").trim());

  const pluginSkillCandidates = [
    join(home, ".gemini", "config", "plugins", "fullstack-studio", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".codex", "plugins", "fullstack-studio", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".claude", "plugins", "local", "fullstack-studio", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".cursor", "plugins", "local", "fullstack-studio", "skills", "fullstack-studio", "SKILL.md"),
  ];
  const standaloneSkillCandidates = [
    join(home, ".agents", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".gemini", "config", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".codex", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".claude", "skills", "fullstack-studio", "SKILL.md"),
  ];
  const pluginPaths = pluginSkillCandidates.filter((p) => existsSync(p)).map((p) => resolve(dirname(p)));
  const standalonePaths = standaloneSkillCandidates.filter((p) => existsSync(p)).map((p) => resolve(dirname(p)));
  const redundantTargets = [
    join(home, ".agents", "skills", "fullstack-studio", "SKILL.md"),
    join(home, ".gemini", "config", "skills", "fullstack-studio", "SKILL.md"),
  ];
  const redundantStandalonePaths = pluginPaths.length > 0
    ? redundantTargets.filter((p) => existsSync(p)).map((p) => resolve(dirname(p)))
    : [];
  const duplicateSkills = {
    detected: redundantStandalonePaths.length > 0,
    pluginPaths,
    standalonePaths,
    redundantStandalonePaths,
  };

  const defaultSkillRoots = [
    join(home, ".gemini", "config", "skills"),
    join(home, ".agents", "skills"),
    join(home, ".claude", "skills"),
    join(home, ".codex", "skills"),
    join(home, ".cursor", "skills"),
    join(cwd, ".agents", "skills"),
    join(cwd, ".claude", "skills"),
    join(cwd, ".cursor", "skills"),
    join(cwd, ".gemini", "skills"),
  ];
  const skillRoots = Array.isArray(options.skillRoots) && options.skillRoots.length > 0
    ? options.skillRoots.map((p) => resolve(p))
    : [...new Set(defaultSkillRoots.map((p) => resolve(p)))];

  const installedSet = new Set();
  const detectedRoots = [];
  const impeccableRoots = [];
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
    const impeccableDir = join(root, "impeccable");
    if ((existsSync(join(impeccableDir, "SKILL.md")) || existsSync(impeccableDir)) && !impeccableRoots.includes(root)) {
      impeccableRoots.push(root);
    }
  }

  const installedSkills = ANTI_SLOP_SKILLS.filter((s) => installedSet.has(s));
  const missingSkills = ANTI_SLOP_SKILLS.filter((s) => !installedSet.has(s));
  const oneCommandStitch = process.platform === "win32"
    ? '$env:STITCH_API_KEY="your_key"; npx --yes github:delvagestio/fullstack-studio'
    : 'STITCH_API_KEY="your_key" npx --yes github:delvagestio/fullstack-studio';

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
    installCommand: oneCommandStitch,
  };

  const figcraftMcp = {
    id: "figcraft-mcp",
    name: "FigCraft MCP (Local Design Tool)",
    required: false,
    localFirst: true,
    stage: "2A",
    configured: figcraftSources.length > 0,
    sources: figcraftSources,
    note: "100% local vector/frame design tool (.figcraft/.fig); no API key or cloud upload required.",
  };

  const foldlineMcp = {
    id: "foldline-mcp",
    name: "Foldline MCP (DESIGN.md & Reference Templates)",
    required: false,
    stage: "1C/2A",
    configured: foldlineSources.length > 0,
    sources: foldlineSources,
    note: "Optional design-system & template accelerator paired with Studio Prototype Canvas (.studio/prototypes/).",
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
    installCommand: "npx --yes skills add miqdadbadjuber/anti-slop -g -y",
    setupCommand: "node studio.mjs setup --with-antislop",
  };

  const optionalCompanions = {
    impeccable: {
      id: "impeccable",
      name: "impeccable UI Review Skill (Optional)",
      installed: impeccableRoots.length > 0,
      detectedRoots: impeccableRoots,
    },
    supermemory: {
      id: "supermemory",
      name: "Supermemory MCP (Optional)",
      configured: supermemorySources.length > 0,
      sources: supermemorySources,
    },
  };

  const recommendations = [];
  if (!stitchMcp.configured) {
    if (figcraftMcp.configured || foldlineMcp.configured) {
      recommendations.push({
        id: "stitch-mcp",
        priority: "optional",
        message: foldlineMcp.configured
          ? "Foldline MCP / Studio Prototype Canvas is ready for local Stage 2A prototyping. Configure Stitch MCP only if you also want cloud generation."
          : "FigCraft MCP is configured for local Stage 2A prototyping. Configure Stitch MCP only if you also want cloud UI generation.",
        command: stitchMcp.installCommand,
      });
    } else {
      recommendations.push({
        id: "stitch-mcp",
        priority: "optional",
        message: envKeyPresent
          ? "Optional cloud fallback: STITCH_API_KEY is set, run setup --with-stitch if desired. Studio Prototype Canvas works locally without Stitch."
          : "Optional cloud fallback: Studio Prototype Canvas (.studio/prototypes/) runs locally without Stitch. Set STITCH_API_KEY only if you want Google Stitch MCP.",
        command: stitchMcp.installCommand,
      });
      recommendations.push({
        id: "figcraft-mcp",
        priority: "optional",
        message: "Alternative local/offline Stage 2A option: connect FigCraft MCP for local .figcraft/.fig design frames without an API key.",
        command: "node studio.mjs design --provider figcraft --compact",
      });
    }
  }
  if (missingSkills.length > 0) {
    recommendations.push({
      id: "anti-slop",
      priority: "recommended",
      message: "Install miqdadbadjuber/anti-slop companion skills for anti-slop UI, accessibility, responsive layout, copy, and code checks.",
      command: antiSlop.installCommand,
    });
  }
  if (duplicateSkills.detected) {
    recommendations.push({
      id: "duplicate-skills",
      priority: "recommended",
      message: "Duplicate standalone fullstack-studio skill found alongside a plugin install (may load SKILL.md twice).",
      command: "node scripts/install.mjs --dedupe-skills --no-antislop --no-stitch",
    });
  }

  return {
    nodeVersion: process.versions.node,
    catalogPath: join(RESOURCES_DIR, "dependencies.json"),
    stitchMcp,
    figcraftMcp,
    foldlineMcp,
    antiSlop,
    duplicateSkills,
    optionalCompanions,
    recommendations,
  };
}

/**
 * Verifies plugin files against MANIFEST.sha256 using LF-normalized SHA-256 digests.
 */
export function verifyPluginIntegrity(pluginRoot = null) {
  const root = pluginRoot ? resolve(pluginRoot) : resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
  const manifestPath = join(root, "MANIFEST.sha256");
  if (!existsSync(manifestPath)) {
    return {
      checked: false,
      ok: true,
      manifestPath,
      totalFiles: 0,
      modified: [],
      missing: [],
      note: "MANIFEST.sha256 not found",
    };
  }
  const modified = [];
  const missing = [];
  let totalFiles = 0;
  const lines = readFileSync(manifestPath, "utf8").split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const m = /^([a-f0-9]{64})\s+(.+)$/i.exec(line.trim());
    if (!m) continue;
    const expectedHash = m[1].toLowerCase();
    const relPath = m[2].replace(/\\/g, "/");
    totalFiles++;
    const fullPath = join(root, relPath);
    if (!existsSync(fullPath)) {
      missing.push(relPath);
      continue;
    }
    const raw = readFileSync(fullPath, "utf8").replace(/\r\n/g, "\n");
    const actualHash = createHash("sha256").update(raw, "utf8").digest("hex");
    if (actualHash !== expectedHash) {
      modified.push(relPath);
    }
  }
  return {
    checked: true,
    ok: modified.length === 0 && missing.length === 0,
    manifestPath,
    totalFiles,
    modified,
    missing,
  };
}

export function cmdDoctor(flags) {
  const mcpFiles = typeof flags["mcp-file"] === "string" ? [flags["mcp-file"]] : undefined;
  const report = inspectDependencies({ mcpFiles });
  const integrity = verifyPluginIntegrity(typeof flags["plugin-root"] === "string" ? flags["plugin-root"] : null);
  report.integrity = integrity;
  if (flags.json) {
    console.log(formatJsonOutput(report));
    if (flags["verify-integrity"] && !integrity.ok) process.exit(1);
    return;
  }
  const stitchLabel = report.stitchMcp.configured
    ? `Configured (${report.stitchMcp.sources.join(", ")})`
    : (report.stitchMcp.envKeyPresent
        ? "Missing in MCP config (STITCH_API_KEY env var detected; run setup --with-stitch)"
        : "Missing (Required for Stage 2A)");
  const optList = [];
  if (report.optionalCompanions.impeccable.installed) optList.push("impeccable (OK)");
  if (report.optionalCompanions.supermemory.configured) {
    optList.push(`Supermemory (${report.optionalCompanions.supermemory.sources.join(", ")})`);
  }
  const optionalLabel = optList.length > 0 ? optList.join(", ") : "None detected (optional)";
  const skillCopyLabel = report.duplicateSkills?.detected
    ? `Duplicate detected (${report.duplicateSkills.redundantStandalonePaths.length} redundant standalone copy)`
    : "Clean (no duplicate standalone copy)";
  const figcraftLabel = report.figcraftMcp?.configured
    ? `Configured (${report.figcraftMcp.sources.join(", ")}) — local/offline`
    : "Not detected (optional local Stage 2A alternative)";
  const foldlineLabel = report.foldlineMcp?.configured
    ? `Configured (${report.foldlineMcp.sources.join(", ")}) — DESIGN.md & templates`
    : "Not detected (optional accelerator for Studio Prototype Canvas)";
  const integrityLabel = !integrity.checked
    ? "Not checked (MANIFEST.sha256 missing)"
    : integrity.ok
      ? `PASS (${integrity.totalFiles} files verified)`
      : `DRIFT DETECTED (${integrity.modified.length} modified, ${integrity.missing.length} missing)`;
  const lines = [
    `Node.js     : v${report.nodeVersion} (OK)`,
    `Integrity   : ${integrityLabel}`,
    `Canvas      : Studio Prototype Canvas (.studio/prototypes/) — built-in local/offline`,
    `Foldline MCP: ${foldlineLabel}`,
    `FigCraft MCP: ${figcraftLabel}`,
    `Stitch MCP  : ${stitchLabel}`,
    `anti-slop   : ${report.antiSlop.installedCount}/${report.antiSlop.totalCount} skills installed${report.antiSlop.configured ? " (OK)" : " (Recommended for Stage 1.6+)"}`,
    `Skill Copy  : ${skillCopyLabel}`,
    `Optional    : ${optionalLabel}`,
    `Catalog     : ${report.catalogPath}`,
  ];
  printVisualCard("DEPENDENCY DOCTOR", "Fullstack Studio Environment Check", lines);
  if (!integrity.ok) {
    if (integrity.modified.length > 0) console.log(`  Modified files: ${integrity.modified.join(", ")}`);
    if (integrity.missing.length > 0) console.log(`  Missing files : ${integrity.missing.join(", ")}`);
  }
  if (report.recommendations.length > 0) {
    console.log("Recommended Setup Actions:");
    for (const rec of report.recommendations) {
      console.log(`  - [${rec.priority.toUpperCase()}] ${rec.id}: ${rec.message}`);
      console.log(`    Run: ${rec.command}`);
    }
  } else if (integrity.ok) {
    console.log("All required and recommended resources are installed.");
  }
  if (flags["verify-integrity"] && !integrity.ok) {
    process.exit(1);
  }
}

function upsertCodexStitchToml(existingText, apiKey, useEnvRef = false) {
  const blockLines = useEnvRef
    ? [
        "[mcp_servers.stitch]",
        'url = "https://stitch.googleapis.com/mcp"',
        "",
        "[mcp_servers.stitch.env_http_headers]",
        '"X-Goog-Api-Key" = "STITCH_API_KEY"',
      ]
    : [
        "[mcp_servers.stitch]",
        'url = "https://stitch.googleapis.com/mcp"',
        "",
        "[mcp_servers.stitch.http_headers]",
        `"X-Goog-Api-Key" = ${JSON.stringify(apiKey)}`,
      ];
  const block = blockLines.join("\n") + "\n";
  if (!existingText || !existingText.trim()) {
    return block;
  }

  const stitchSections = new Set([
    "mcp_servers.stitch",
    'mcp_servers."stitch"',
    "mcp_servers.stitchmcp",
    'mcp_servers."stitchmcp"',
    "mcp_servers.stitch.http_headers",
    'mcp_servers."stitch".http_headers',
    "mcp_servers.stitch.env_http_headers",
    'mcp_servers."stitch".env_http_headers',
    "mcp_servers.stitchmcp.http_headers",
    'mcp_servers."stitchmcp".http_headers',
    "mcp_servers.stitchmcp.env_http_headers",
    'mcp_servers."stitchmcp".env_http_headers',
  ]);

  const lines = existingText.split(/\r?\n/);
  const filtered = [];
  let skippingStitchSection = false;
  for (const line of lines) {
    const trimmed = line.trim();
    const sectionMatch = /^\[([^\]]+)\]$/.exec(trimmed);
    if (sectionMatch) {
      const secName = sectionMatch[1].trim().toLowerCase();
      if (stitchSections.has(secName)) {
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

export function installStitchMcpConfig(flags, options = {}) {
  const home = options.home || homedir();
  const rawTarget = String(flags["stitch-target"] || options.target || "antigravity").trim().toLowerCase();
  const targetKind = ["antigravity", "cursor", "claude", "codex"].includes(rawTarget) ? rawTarget : "antigravity";
  const useEnvRef = Boolean(flags["use-env-ref"] || options.useEnvRef);

  const defaultMcpPaths = {
    antigravity: join(home, ".gemini", "config", "mcp_config.json"),
    cursor: join(home, ".cursor", "mcp.json"),
    claude: join(home, ".claude.json"),
    codex: join(home, ".codex", "config.toml"),
  };
  const mcpFile = typeof flags["mcp-file"] === "string"
    ? resolve(flags["mcp-file"])
    : defaultMcpPaths[targetKind];

  const apiKey = (process.env.STITCH_API_KEY || "").trim();
  const isCodexTarget = targetKind === "codex" || mcpFile.toLowerCase().endsWith(".toml");
  if (!apiKey && !(isCodexTarget && useEnvRef)) {
    return {
      status: "missing_api_key",
      target: targetKind,
      mcpFile,
      portalUrl: "https://stitch.withgoogle.com",
      message: "STITCH_API_KEY is not set. Create a key at https://stitch.withgoogle.com, set STITCH_API_KEY, and re-run setup --with-stitch.",
    };
  }

  if (isCodexTarget) {
    const existingText = existsSync(mcpFile) ? readFileSync(mcpFile, "utf8").replace(/^\uFEFF/, "") : "";
    const existed = /\[mcp_servers\.(?:"?stitch"?|"?stitchmcp"?)\b/i.test(existingText);
    const updatedText = upsertCodexStitchToml(existingText, apiKey, useEnvRef);
    mkdirSync(dirname(mcpFile), { recursive: true });
    writeFileSync(mcpFile, updatedText, "utf8");
    if (process.platform !== "win32") {
      try { chmodSync(mcpFile, 0o600); } catch {}
    }
    return {
      status: existed ? "updated" : "installed",
      target: "codex",
      serverKey: "mcp_servers.stitch",
      authMode: useEnvRef ? "env_http_headers:STITCH_API_KEY" : "http_headers",
      mcpFile,
      message: useEnvRef
        ? "Configured Codex Stitch MCP using STITCH_API_KEY env header. Restart Codex to activate."
        : "Restart Codex to activate Stitch MCP.",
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
  const npxArgs = ["--yes", "skills", "add", "miqdadbadjuber/anti-slop", "-g", "-y"];
  const displayCmd = "npx --yes skills add miqdadbadjuber/anti-slop -g -y";

  if (process.env.FULLSTACK_STUDIO_DRY_RUN === "1" || flags["dry-run"]) {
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
    windowsHide: true,
  });
  if (res.status !== 0) {
    const errMsg = `Failed to install miqdadbadjuber/anti-slop (exit ${res.status ?? "error"}). Run manually: ${displayCmd}`;
    if (flags.allowFailure) {
      return {
        status: "failed",
        error: errMsg,
        command: displayCmd,
        repository: "https://github.com/miqdadbadjuber/anti-slop",
      };
    }
    failExit(errMsg);
  }
  return {
    status: "installed",
    command: displayCmd,
    repository: "https://github.com/miqdadbadjuber/anti-slop",
  };
}

function readHookJsonFile(hooksFile) {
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
  return hooksObj;
}

function isStudioHookCommand(cmdText) {
  return typeof cmdText === "string" && cmdText.includes("auto-watch-hook.mjs");
}

export function setupAutoWatchHook(flags, options = {}) {
  const home = options.home || homedir();
  const rawTarget = String(flags["hook-target"] || options.hookTarget || "antigravity").trim().toLowerCase();
  const hookTarget = ["antigravity", "claude", "cursor", "codex"].includes(rawTarget) ? rawTarget : "antigravity";

  const defaultHookPaths = {
    antigravity: join(home, ".gemini", "config", "hooks.json"),
    claude: join(home, ".claude", "settings.json"),
    cursor: join(home, ".cursor", "hooks.json"),
    codex: join(home, ".codex", "hooks.json"),
  };
  const hooksFile = typeof flags["hooks-file"] === "string"
    ? resolve(flags["hooks-file"])
    : defaultHookPaths[hookTarget];
  const hookScriptAbs = resolve(options.hookScriptPath || join(SCRIPT_DIR, "auto-watch-hook.mjs"));
  const normalizedScriptAbs = hookScriptAbs.replace(/\\/g, "/");
  const hooksObj = readHookJsonFile(hooksFile);

  if (hookTarget === "claude" || hookTarget === "codex") {
    const command = `node "${normalizedScriptAbs}" --platform ${hookTarget}`;
    const matcher = hookTarget === "claude" ? "startup|resume" : "startup";
    if (!hooksObj.hooks || typeof hooksObj.hooks !== "object" || Array.isArray(hooksObj.hooks)) {
      hooksObj.hooks = {};
    }
    const existingList = Array.isArray(hooksObj.hooks.SessionStart) ? hooksObj.hooks.SessionStart : [];
    const filteredList = existingList.filter((entry) => {
      if (!entry || typeof entry !== "object") return true;
      if (isStudioHookCommand(entry.command)) return false;
      if (Array.isArray(entry.hooks) && entry.hooks.some((h) => isStudioHookCommand(h?.command))) {
        return false;
      }
      return true;
    });
    const existed = filteredList.length !== existingList.length;

    if (flags.remove) {
      if (!existed) {
        return { action: "not_found", target: hookTarget, hookKey: "SessionStart", hooksFile };
      }
      hooksObj.hooks.SessionStart = filteredList;
      if (hooksObj.hooks.SessionStart.length === 0) delete hooksObj.hooks.SessionStart;
      writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
      return { action: "removed", target: hookTarget, hookKey: "SessionStart", hooksFile };
    }

    filteredList.push({
      matcher,
      hooks: [{ type: "command", command, timeout: 8 }],
    });
    hooksObj.hooks.SessionStart = filteredList;
    mkdirSync(dirname(hooksFile), { recursive: true });
    writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
    return {
      action: existed ? "updated" : "installed",
      target: hookTarget,
      hookKey: "SessionStart",
      hooksFile,
      command,
    };
  }

  if (hookTarget === "cursor") {
    const command = `node "${normalizedScriptAbs}" --platform cursor`;
    if (typeof hooksObj.version !== "number") hooksObj.version = 1;
    if (!hooksObj.hooks || typeof hooksObj.hooks !== "object" || Array.isArray(hooksObj.hooks)) {
      hooksObj.hooks = {};
    }
    const existingList = Array.isArray(hooksObj.hooks.sessionStart) ? hooksObj.hooks.sessionStart : [];
    const filteredList = existingList.filter((entry) => !(entry && typeof entry === "object" && isStudioHookCommand(entry.command)));
    const existed = filteredList.length !== existingList.length;

    if (flags.remove) {
      if (!existed) {
        return { action: "not_found", target: "cursor", hookKey: "sessionStart", hooksFile };
      }
      hooksObj.hooks.sessionStart = filteredList;
      if (hooksObj.hooks.sessionStart.length === 0) delete hooksObj.hooks.sessionStart;
      writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
      return { action: "removed", target: "cursor", hookKey: "sessionStart", hooksFile };
    }

    filteredList.push({ command, timeout: 8, failClosed: false });
    hooksObj.hooks.sessionStart = filteredList;
    mkdirSync(dirname(hooksFile), { recursive: true });
    writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
    return {
      action: existed ? "updated" : "installed",
      target: "cursor",
      hookKey: "sessionStart",
      hooksFile,
      command,
    };
  }

  const hookKey = "fullstack-studio-auto-watch";
  const rel = relative(dirname(hooksFile), hookScriptAbs);
  const useRelative = Boolean(rel) && !rel.startsWith("..") && !isAbsolute(rel);
  const command = useRelative
    ? `node ./${rel.replace(/\\/g, "/")}`
    : `node "${normalizedScriptAbs}"`;

  if (flags.remove) {
    const hadKey = Object.prototype.hasOwnProperty.call(hooksObj, hookKey);
    let action = "not_found";
    if (hadKey) {
      delete hooksObj[hookKey];
      writeFileSync(hooksFile, JSON.stringify(hooksObj, null, 2) + "\n", "utf8");
      action = "removed";
    }
    return { action, target: "antigravity", hookKey, hooksFile };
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
    target: "antigravity",
    hookKey,
    hooksFile,
    command,
  };
}

export function cmdSetup(flags) {
  const wantsHook = Boolean(
    flags.remove
    || flags["hooks-file"]
    || flags["hook-target"]
    || flags["with-hook"]
    || (!flags["with-stitch"] && !flags["with-antislop"]),
  );
  const hookResult = wantsHook ? setupAutoWatchHook(flags) : null;
  const stitchResult = flags["with-stitch"] ? installStitchMcpConfig(flags) : null;
  const antiSlopResult = flags["with-antislop"] ? installAntiSlopCompanion(flags) : null;

  if (flags.remove && !flags["with-stitch"] && !flags["with-antislop"]) {
    if (flags.json) {
      console.log(formatJsonOutput(hookResult));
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
      console.log(formatJsonOutput({ ...hookResult, dependencies }));
    } else {
      console.log(formatJsonOutput({ hookResult, stitchResult, antiSlopResult, dependencies }));
    }
    return;
  }

  if (hookResult) {
    printVisualCard("AUTO-WATCH HOOK READY", hookResult.hooksFile, [
      `Target  : ${hookResult.target}`,
      `Status  : ${hookResult.action === "updated" ? "Updated existing hook" : "Installed SessionStart hook"}`,
      `Command : ${hookResult.command}`,
      `Note    : Existing hook entries and settings were preserved.`,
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
