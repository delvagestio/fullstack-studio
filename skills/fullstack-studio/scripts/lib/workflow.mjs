import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, isAbsolute, join, relative } from "node:path";
import {
  failExit,
  formatJsonOutput,
  nowIso,
  printVisualCard,
  readOptionalJson,
  SKIP_DIRS,
  SKIP_EXACT_NAMES,
  SKIP_EXTS,
  writeFileAtomic,
} from "./common.mjs";

const SOURCE_CANDIDATES = (paths) => [
  { fullPath: join(paths.root, "blueprint.md"), relPath: "blueprint.md", sourceKind: "blueprint" },
  { fullPath: join(paths.root, "BLUEPRINT.md"), relPath: "BLUEPRINT.md", sourceKind: "blueprint" },
  { fullPath: join(paths.root, "docs", "blueprint.md"), relPath: "docs/blueprint.md", sourceKind: "blueprint" },
  { fullPath: join(paths.root, "docs", "BLUEPRINT.md"), relPath: "docs/BLUEPRINT.md", sourceKind: "blueprint" },
  { fullPath: join(paths.dir, "blueprint.md"), relPath: `${paths.dirName}/blueprint.md`, sourceKind: "blueprint" },
  { fullPath: join(paths.dir, "BLUEPRINT.md"), relPath: `${paths.dirName}/BLUEPRINT.md`, sourceKind: "blueprint" },
  { fullPath: join(paths.root, "docs", "feature-map.md"), relPath: "docs/feature-map.md", sourceKind: "feature-map" },
  { fullPath: join(paths.root, "docs", "FEATURE_MAP.md"), relPath: "docs/FEATURE_MAP.md", sourceKind: "feature-map" },
  { fullPath: join(paths.root, "feature-map.md"), relPath: "feature-map.md", sourceKind: "feature-map" },
];

const CODE_EXTS = new Set([
  ".js", ".mjs", ".cjs", ".jsx",
  ".ts", ".mts", ".cts", ".tsx",
  ".vue", ".svelte",
  ".rs", ".py", ".go", ".php", ".dart", ".java", ".cs", ".graphql", ".gql",
]);

const EXTRA_SKIP_DIRS = new Set([
  ...SKIP_DIRS,
  ".studio", ".kanban", ".stitch", ".figcraft", "docs", "tests", "__tests__", "test", "coverage", "storybook-static", "assets", "public",
]);

const MAX_CODE_FILES = 350;
const MAX_CODE_FILE_BYTES = 256 * 1024;
const EXISTING_TITLE_RE = /\b(?:existing|as[- ]?is|current\s+(?:flow|process|workflow)|manual\s+process|legacy\s+flow)\b/i;

/**
 * Resolves the primary workflow/blueprint Markdown source file for a workspace.
 */
export function resolveWorkflowSource(paths) {
  for (const cand of SOURCE_CANDIDATES(paths)) {
    if (existsSync(cand.fullPath)) return cand;
  }
  return null;
}

function cleanLabel(raw) {
  let s = String(raw || "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  s = s.replace(/<br\s*\/?>/gi, " / ").replace(/\s+/g, " ").trim();
  return s;
}

function inferBpmnType(kind) {
  if (kind === "trigger") return "startEvent";
  if (kind === "decision") return "exclusiveGateway";
  if (kind === "database") return "dataStore";
  if (kind === "external") return "messageEvent";
  if (kind === "endpoint") return "endEvent";
  return "serviceTask";
}

function parseNodeToken(token) {
  let raw = String(token || "").trim();
  if (!raw) return null;
  raw = raw.replace(/:::[A-Za-z0-9_-]+/g, "").trim();

  const patterns = [
    { re: /^([A-Za-z0-9_.-]+)\s*\(\(\(([\s\S]+?)\)\)\)$/, shape: "circle" },
    { re: /^([A-Za-z0-9_.-]+)\s*\(\(([\s\S]+?)\)\)$/, shape: "circle" },
    { re: /^([A-Za-z0-9_.-]+)\s*\(\[([\s\S]+?)\]\)$/, shape: "stadium" },
    { re: /^([A-Za-z0-9_.-]+)\s*\[\(([\s\S]+?)\)\]$/, shape: "database" },
    { re: /^([A-Za-z0-9_.-]+)\s*\[\[([\s\S]+?)\]\]$/, shape: "subroutine" },
    { re: /^([A-Za-z0-9_.-]+)\s*\{\{([\s\S]+?)\}\}$/, shape: "decision" },
    { re: /^([A-Za-z0-9_.-]+)\s*\{([\s\S]+?)\}$/, shape: "decision" },
    { re: /^([A-Za-z0-9_.-]+)\s*\(([\s\S]+?)\)$/, shape: "rounded" },
    { re: /^([A-Za-z0-9_.-]+)\s*\[([\s\S]+?)\]$/, shape: "rect" },
  ];

  for (const p of patterns) {
    const m = raw.match(p.re);
    if (m) {
      return {
        id: m[1].trim(),
        label: cleanLabel(m[2]) || m[1].trim(),
        shape: p.shape,
      };
    }
  }

  const idOnly = raw.match(/^([A-Za-z0-9_.-]+)$/);
  if (idOnly) {
    return { id: idOnly[1], label: idOnly[1], shape: null };
  }
  return null;
}

function splitMultiTargets(expr) {
  const parts = [];
  let cur = "";
  let inQuote = false;
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '"') inQuote = !inQuote;
    if (!inQuote) {
      if (ch === "(" || ch === "[" || ch === "{") depth++;
      else if ((ch === ")" || ch === "]" || ch === "}") && depth > 0) depth--;
      else if (ch === "&" && depth === 0) {
        if (cur.trim()) parts.push(cur.trim());
        cur = "";
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

/**
 * Splits a chained Mermaid statement into [nodeExpr, { style, label }, nodeExpr, ...].
 */
function tokenizeChain(line) {
  const out = [];
  let buf = "";
  let inQuote = false;
  let depth = 0;
  let i = 0;

  const pushNode = () => {
    const trimmed = buf.trim();
    if (trimmed) out.push({ type: "node", raw: trimmed });
    buf = "";
  };

  while (i < line.length) {
    const ch = line[i];
    if (ch === '"') {
      inQuote = !inQuote;
      buf += ch;
      i++;
      continue;
    }
    if (!inQuote) {
      if (ch === "(" || ch === "[" || ch === "{") {
        depth++;
        buf += ch;
        i++;
        continue;
      }
      if ((ch === ")" || ch === "]" || ch === "}") && depth > 0) {
        depth--;
        buf += ch;
        i++;
        continue;
      }
      if (depth === 0) {
        const rest = line.slice(i);
        let m = rest.match(/^-\.\s+([^.\n][^\n]*?)\s+\.-([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m) {
          pushNode();
          out.push({ type: "edge", style: "dashed", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        m = rest.match(/^==\s+([^=\n][^\n]*?)\s+==([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m) {
          pushNode();
          out.push({ type: "edge", style: "thick", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        m = rest.match(/^--\s+([^->\n][^\n]*?)\s+--([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m && !m[1].startsWith("-")) {
          pushNode();
          out.push({ type: "edge", style: "solid", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        m = rest.match(/^(?:<?-\.+->?|<?={2,}>?|<?-{2,}>?)\s*(?:\|([^|\n]+)\|)?/);
        if (m && m[0].length >= 3) {
          const op = m[0];
          const style = op.includes(".") ? "dashed" : op.includes("=") ? "thick" : "solid";
          pushNode();
          out.push({ type: "edge", style, label: cleanLabel(m[1] || "") });
          i += m[0].length;
          continue;
        }
      }
    }
    buf += ch;
    i++;
  }
  pushNode();
  return out;
}

function classifyNodeKind(node, inDeg, outDeg, edgeStats) {
  const label = String(node.label || "");
  if (node.shape === "decision" || /\?\s*$/.test(label)) return "decision";
  if (
    node.shape === "database" ||
    /\b(database|db|postgres|postgresql|mysql|mariadb|sqlite|mongo|mongodb|redis|storage|table|vault|warehouse|bucket|cache)\b/i.test(label)
  ) {
    return "database";
  }
  if (
    /\b(external|webhook|stripe|midtrans|xendit|resend|sendgrid|smtp|email|oauth|third[- ]?party|whatsapp|telegram|twilio|sms|gateway|payment|cloudflare|s3|r2)\b/i.test(label) ||
    (edgeStats.hasDashedIncoming && !edgeStats.hasSolidIncoming && edgeStats.hasOutgoing === false)
  ) {
    return "external";
  }
  if (
    inDeg === 0 ||
    /\b(start|begin|trigger|user|client|visitor|customer|admin|cron|schedule|request|open app|home)\b/i.test(label)
  ) {
    return "trigger";
  }
  if (
    outDeg === 0 &&
    (node.shape === "stadium" ||
      node.shape === "circle" ||
      /\b(end|done|finish|complete|completed|success|output|response|delivered|error|rejected)\b/i.test(label))
  ) {
    return "endpoint";
  }
  return "action";
}

/**
 * Parses a single Mermaid flowchart/graph code block into Flow Graph / BPMN-ready nodes & edges.
 */
export function parseMermaidFlowchart(code, meta = {}) {
  const lines = String(code || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const nodesMap = new Map();
  const edges = [];
  const edgeKeys = new Set();
  const subgraphStack = [];
  let direction = "LR";
  let orderCounter = 0;

  const upsertNode = (parsed) => {
    if (!parsed || !parsed.id) return null;
    const curGroup = subgraphStack.length ? subgraphStack[subgraphStack.length - 1] : "";
    const existing = nodesMap.get(parsed.id);
    if (!existing) {
      const created = {
        id: parsed.id,
        label: parsed.label || parsed.id,
        shape: parsed.shape || "rect",
        group: curGroup,
        order: orderCounter++,
      };
      nodesMap.set(parsed.id, created);
      return created;
    }
    if (parsed.shape && (!existing.shape || existing.shape === "rect")) {
      existing.shape = parsed.shape;
    }
    if (parsed.label && existing.label === existing.id && parsed.label !== parsed.id) {
      existing.label = parsed.label;
    } else if (parsed.label && parsed.shape && parsed.label.length > existing.label.length) {
      existing.label = parsed.label;
    }
    if (!existing.group && curGroup) existing.group = curGroup;
    return existing;
  };

  for (const rawLine of lines) {
    const noComment = rawLine.replace(/%%.*$/, "").trim();
    if (!noComment) continue;

    const headerMatch = noComment.match(/^(?:flowchart|graph)\s+(TD|TB|LR|RL|BT)\b/i);
    if (headerMatch) {
      direction = headerMatch[1].toUpperCase();
      continue;
    }

    if (/^(?:style|classDef|class|linkStyle|click|direction)\b/i.test(noComment)) {
      continue;
    }

    const subMatch = noComment.match(/^subgraph\s+(.+)$/i);
    if (subMatch) {
      let rest = subMatch[1].trim();
      const bracketMatch = rest.match(/^[A-Za-z0-9_.-]+\s*\[([\s\S]+)\]$/);
      if (bracketMatch) rest = bracketMatch[1];
      subgraphStack.push(cleanLabel(rest) || rest);
      continue;
    }

    if (/^end$/i.test(noComment)) {
      if (subgraphStack.length) subgraphStack.pop();
      continue;
    }

    const statements = noComment.split(";").map((s) => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      const tokens = tokenizeChain(stmt);
      if (tokens.length === 1 && tokens[0].type === "node") {
        for (const piece of splitMultiTargets(tokens[0].raw)) {
          upsertNode(parseNodeToken(piece));
        }
        continue;
      }

      for (let t = 0; t < tokens.length - 2; t += 2) {
        const leftTok = tokens[t];
        const edgeTok = tokens[t + 1];
        const rightTok = tokens[t + 2];
        if (!leftTok || !edgeTok || !rightTok || leftTok.type !== "node" || edgeTok.type !== "edge" || rightTok.type !== "node") {
          continue;
        }
        const leftNodes = splitMultiTargets(leftTok.raw).map((p) => upsertNode(parseNodeToken(p))).filter(Boolean);
        const rightNodes = splitMultiTargets(rightTok.raw).map((p) => upsertNode(parseNodeToken(p))).filter(Boolean);
        for (const src of leftNodes) {
          for (const dst of rightNodes) {
            const k = `${src.id}->${dst.id}::${edgeTok.label || ""}::${edgeTok.style}`;
            if (edgeKeys.has(k)) continue;
            edgeKeys.add(k);
            edges.push({
              id: `e${edges.length + 1}`,
              from: src.id,
              to: dst.id,
              label: edgeTok.label || "",
              style: edgeTok.style || "solid",
              isBackEdge: false,
            });
          }
        }
      }
    }
  }

  const nodes = [...nodesMap.values()];
  if (nodes.length === 0) return null;

  const inDegree = new Map(nodes.map((n) => [n.id, 0]));
  const outDegree = new Map(nodes.map((n) => [n.id, 0]));
  const adj = new Map(nodes.map((n) => [n.id, []]));
  const edgeStats = new Map(nodes.map((n) => [n.id, { hasDashedIncoming: false, hasSolidIncoming: false, hasOutgoing: false }]));

  for (const e of edges) {
    if (!inDegree.has(e.from) || !inDegree.has(e.to)) continue;
    adj.get(e.from).push(e.to);
    inDegree.set(e.to, inDegree.get(e.to) + 1);
    outDegree.set(e.from, outDegree.get(e.from) + 1);
    const stTo = edgeStats.get(e.to);
    const stFrom = edgeStats.get(e.from);
    if (e.style === "dashed") stTo.hasDashedIncoming = true;
    else stTo.hasSolidIncoming = true;
    stFrom.hasOutgoing = true;
  }

  const colMap = new Map();
  const roots = nodes.filter((n) => (inDegree.get(n.id) || 0) === 0);
  const queue = (roots.length ? roots : [nodes[0]]).map((n) => n.id);
  for (const id of queue) colMap.set(id, 0);

  const maxDepth = Math.max(1, nodes.length - 1);
  let ops = 0;
  const maxOps = nodes.length * Math.max(1, edges.length + 1) * 4;
  while (queue.length > 0 && ops < maxOps) {
    ops++;
    const cur = queue.shift();
    const curCol = colMap.get(cur) || 0;
    for (const nxt of adj.get(cur) || []) {
      const candidateCol = Math.min(maxDepth, curCol + 1);
      const prevCol = colMap.get(nxt);
      if (prevCol === undefined || (candidateCol > prevCol && prevCol < maxDepth)) {
        colMap.set(nxt, candidateCol);
        queue.push(nxt);
      }
    }
  }

  for (const n of nodes) {
    if (!colMap.has(n.id)) colMap.set(n.id, 0);
  }

  for (const e of edges) {
    const cFrom = colMap.get(e.from) ?? 0;
    const cTo = colMap.get(e.to) ?? 0;
    if (cTo <= cFrom) e.isBackEdge = true;
  }

  const byCol = new Map();
  for (const n of nodes) {
    const c = colMap.get(n.id) || 0;
    if (!byCol.has(c)) byCol.set(c, []);
    byCol.get(c).push(n);
  }

  const colIndices = [...byCol.keys()].sort((a, b) => a - b);
  const colNormalize = new Map(colIndices.map((rawCol, idx) => [rawCol, idx]));

  const finalNodes = [];
  for (const rawCol of colIndices) {
    const normCol = colNormalize.get(rawCol);
    const list = byCol.get(rawCol).slice().sort((a, b) => {
      const gCmp = String(a.group || "").localeCompare(String(b.group || ""));
      if (gCmp !== 0) return gCmp;
      return a.order - b.order;
    });
    list.forEach((n, rowIdx) => {
      const kind = classifyNodeKind(
        n,
        inDegree.get(n.id) || 0,
        outDegree.get(n.id) || 0,
        edgeStats.get(n.id) || { hasDashedIncoming: false, hasSolidIncoming: false, hasOutgoing: false },
      );
      finalNodes.push({
        id: n.id,
        label: n.label,
        shape: n.shape || "rect",
        kind,
        bpmnType: inferBpmnType(kind),
        group: n.group || "",
        col: normCol,
        row: rowIdx,
      });
    });
  }

  return {
    id: meta.id || "flow-1",
    title: meta.title || "Main Application Workflow",
    origin: meta.origin || "blueprint",
    direction,
    nodes: finalNodes,
    edges,
  };
}

/**
 * Fallback parser for plain arrow chains in Markdown bullets or CLI --steps
 * (e.g. "Manual Excel -> WhatsApp Photo -> Admin Recap").
 */
export function parseMarkdownArrowFlows(markdown, fallbackTitle = "Application Workflow", origin = "blueprint") {
  const lines = String(markdown || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const nodesMap = new Map();
  const edges = [];
  const edgeKeys = new Set();
  let currentHeading = fallbackTitle;
  let idx = 0;

  const slugId = (label) => {
    const base = cleanLabel(label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return base || `step_${++idx}`;
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    const h = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (h) {
      currentHeading = cleanLabel(h[1]);
      continue;
    }
    if (!/(?:-->|->|→)/.test(trimmed)) continue;
    const stripped = trimmed.replace(/^[-*+]\s+/, "").replace(/^\d+\.\s+/, "");
    const parts = stripped.split(/\s*(?:-->|->|→)\s*/).map((p) => cleanLabel(p.replace(/[`*]/g, ""))).filter(Boolean);
    if (parts.length < 2) continue;

    for (let i = 0; i < parts.length; i++) {
      const label = parts[i];
      const id = slugId(label);
      if (!nodesMap.has(id)) {
        nodesMap.set(id, { id, label, shape: "rect", group: currentHeading === fallbackTitle ? "" : currentHeading, order: nodesMap.size });
      }
      if (i > 0) {
        const fromId = slugId(parts[i - 1]);
        const key = `${fromId}->${id}`;
        if (!edgeKeys.has(key)) {
          edgeKeys.add(key);
          edges.push({ id: `e${edges.length + 1}`, from: fromId, to: id, label: "", style: "solid", isBackEdge: false });
        }
      }
    }
  }

  if (nodesMap.size === 0 || edges.length === 0) return [];
  const synthLines = ["flowchart LR"];
  for (const n of nodesMap.values()) {
    synthLines.push(`    ${n.id}["${n.label.replace(/"/g, "'")}"]`);
  }
  for (const e of edges) {
    synthLines.push(`    ${e.from} --> ${e.to}`);
  }
  const parsed = parseMermaidFlowchart(synthLines.join("\n"), { id: `${origin}-flow-1`, title: fallbackTitle, origin });
  return parsed ? [parsed] : [];
}

function defaultWorkflowStore() {
  return {
    schemaVersion: 1,
    updatedAt: null,
    existingFlow: {
      asked: false,
      confirmedAt: null,
      notes: "",
      flows: [],
    },
    lastScan: null,
  };
}

export function loadWorkflowStore(paths) {
  const raw = readOptionalJson(paths.workflowJson, null);
  const base = defaultWorkflowStore();
  if (!raw || typeof raw !== "object") return base;
  const ex = raw.existingFlow && typeof raw.existingFlow === "object" ? raw.existingFlow : {};
  return {
    schemaVersion: 1,
    updatedAt: raw.updatedAt || null,
    existingFlow: {
      asked: Boolean(ex.asked),
      confirmedAt: ex.confirmedAt || null,
      notes: String(ex.notes || ""),
      flows: Array.isArray(ex.flows) ? ex.flows : [],
    },
    lastScan: raw.lastScan && typeof raw.lastScan === "object" ? raw.lastScan : null,
  };
}

export function saveWorkflowStore(paths, store) {
  const next = {
    schemaVersion: 1,
    updatedAt: nowIso(),
    existingFlow: {
      asked: Boolean(store?.existingFlow?.asked),
      confirmedAt: store?.existingFlow?.confirmedAt || null,
      notes: String(store?.existingFlow?.notes || ""),
      flows: Array.isArray(store?.existingFlow?.flows) ? store.existingFlow.flows : [],
    },
    lastScan: store?.lastScan || null,
  };
  writeFileAtomic(paths.workflowJson, JSON.stringify(next, null, 2) + "\n");
  return next;
}

function shouldSkipCodeFile(relPath, fileName) {
  const lowerName = String(fileName || "").toLowerCase();
  const lowerRel = `/${String(relPath || "").replace(/\\/g, "/").toLowerCase()}`;
  if (SKIP_EXACT_NAMES.has(lowerName)) return true;
  if (lowerName.startsWith(".env") || /secret|credential|private[_-]?key/i.test(lowerName)) return true;
  if (/\.(?:test|spec)\.[a-z0-9]+$/i.test(lowerName)) return true;
  const ext = extname(lowerName);
  if (!CODE_EXTS.has(ext) || SKIP_EXTS.has(ext)) return true;
  if (lowerRel.includes("/node_modules/") || lowerRel.includes("/.git/") || lowerRel.includes("/__tests__/")) return true;
  return false;
}

function collectCodeFiles(rootDir, currentDir = rootDir, out = []) {
  if (out.length >= MAX_CODE_FILES || !existsSync(currentDir)) return out;
  let entries = [];
  try {
    entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (out.length >= MAX_CODE_FILES) break;
    if (entry.isDirectory()) {
      if (EXTRA_SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      collectCodeFiles(rootDir, join(currentDir, entry.name), out);
      continue;
    }
    if (!entry.isFile()) continue;
    const full = join(currentDir, entry.name);
    const rel = relative(rootDir, full).replace(/\\/g, "/");
    if (shouldSkipCodeFile(rel, entry.name)) continue;
    try {
      const st = statSync(full);
      if (st.size > MAX_CODE_FILE_BYTES) continue;
      out.push({ rel, full, size: st.size, mtimeMs: Math.round(st.mtimeMs) });
    } catch {}
  }
  return out;
}

function humanizeStem(filePath) {
  const stem = basename(filePath, extname(filePath))
    .replace(/^(?:page|index|route|handler|service|controller|mod)$/i, () => {
      const parts = String(filePath).split("/");
      return parts.length >= 2 ? parts[parts.length - 2] : "Home";
    })
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  return stem ? stem.replace(/\b\w/g, (c) => c.toUpperCase()) : "Module";
}

function uniqueCap(list, cap = 6) {
  return [...new Set(list)].slice(0, cap);
}

/**
 * Secret-safely scans project source code to synthesize a live Flow Graph / BPMN Application Flow.
 */
export function scanCodeApplicationFlow(paths, erdData = null) {
  const scannedAt = nowIso();
  const files = collectCodeFiles(paths.root);
  const fpHash = createHash("sha1");
  for (const f of files) {
    fpHash.update(`${f.rel}:${f.mtimeMs}:${f.size}\n`);
  }
  const codeFingerprint = fpHash.digest("hex").slice(0, 12);

  const pages = [];
  const pageFiles = [];
  const apiRoutes = [];
  const apiFiles = [];
  const uploadFiles = [];
  const graphqlFiles = [];
  const authSignals = new Set();
  const authFiles = [];
  const serviceFiles = [];
  const dbSignals = new Set();
  const externalSignals = new Set();
  const externalFiles = [];

  for (const f of files) {
    const relLower = f.rel.toLowerCase();
    let content = "";
    try {
      content = readFileSync(f.full, "utf8").replace(/^\uFEFF/, "");
    } catch {
      continue;
    }

    // Frontend pages / screens
    const isPageFile = /(?:^|\/)(?:pages|views|screens)\/(?:.+\/)?[^/]+\.(?:tsx|jsx|vue|svelte|dart)$/i.test(relLower) ||
      /(?:^|\/)app\/(?:.+\/)?page\.(?:tsx|jsx|js|ts)$/i.test(relLower);
    if (isPageFile) {
      pageFiles.push(f.rel);
      const label = humanizeStem(f.rel);
      if (!pages.includes(label)) pages.push(label);
    }
    for (const m of content.matchAll(/<Route\s+[^>]*path=["']([^"']+)["']/g)) {
      const rp = m[1];
      if (rp && !rp.includes("*") && !apiRoutes.includes(`UI ${rp}`) && pages.length < 18) {
        const cleanPage = rp === "/" ? "Home Page" : humanizeStem(rp.replace(/^\//, "").split("/")[0] || "Page");
        if (!pages.includes(cleanPage)) pages.push(cleanPage);
      }
    }

    // Next.js App Router API routes
    if (/(?:^|\/)app\/api\/(?:.+\/)?route\.(?:ts|js|tsx|jsx)$/i.test(relLower)) {
      apiFiles.push(f.rel);
      const apiPath = "/" + relLower.replace(/^.*?(app\/api\/)/, "api/").replace(/\/route\.[a-z]+$/, "");
      apiRoutes.push(apiPath);
    }
    // Express / Hono / Fastify / FastAPI / Axum / Laravel / Nest routes
    for (const m of content.matchAll(/\b(?:app|router)\.(get|post|put|patch|delete)\(\s*["'](\/[^"']*)["']/gi)) {
      apiRoutes.push(`${m[1].toUpperCase()} ${m[2]}`);
      if (!apiFiles.includes(f.rel)) apiFiles.push(f.rel);
    }
    for (const m of content.matchAll(/\.route\(\s*["'](\/[^"']+)["']/g)) {
      apiRoutes.push(`ROUTE ${m[1]}`);
      if (!apiFiles.includes(f.rel)) apiFiles.push(f.rel);
    }
    for (const m of content.matchAll(/@(?:app|router)\.(get|post|put|patch|delete)\(\s*["'](\/[^"']*)["']/gi)) {
      apiRoutes.push(`${m[1].toUpperCase()} ${m[2]}`);
      if (!apiFiles.includes(f.rel)) apiFiles.push(f.rel);
    }
    for (const m of content.matchAll(/Route::(get|post|put|patch|delete)\(\s*["']([^"']+)["']/gi)) {
      apiRoutes.push(`${m[1].toUpperCase()} ${m[2]}`);
      if (!apiFiles.includes(f.rel)) apiFiles.push(f.rel);
    }
    for (const m of content.matchAll(/@(Get|Post|Put|Patch|Delete)\(\s*["']([^"']*)["']/g)) {
      apiRoutes.push(`${m[1].toUpperCase()} /${m[2].replace(/^\//, "")}`);
      if (!apiFiles.includes(f.rel)) apiFiles.push(f.rel);
    }

    // GraphQL & Multipart uploads
    if (/(?:async-graphql|QueryRoot|MutationRoot|graphql-yoga|apollo-server|type\s+Query\s*\{)/i.test(content) || /\.gql$|\.graphql$/i.test(relLower)) {
      if (!graphqlFiles.includes(f.rel)) graphqlFiles.push(f.rel);
    }
    if (/(?:multipart|multer|formidable|axum::extract::Multipart|UploadFile)/i.test(content)) {
      if (!uploadFiles.includes(f.rel)) uploadFiles.push(f.rel);
    }

    // Auth / RBAC / Validation Gateway signals
    if (/(?:tower-sessions|argon2|jsonwebtoken|\bjwt\b|require_role|\brbac\b|next-auth|lucia|passport|authMiddleware|session\.get)/i.test(content)) {
      authSignals.add("Auth / RBAC");
      if (!authFiles.includes(f.rel)) authFiles.push(f.rel);
    }
    if (/(?:\bzod\b|pydantic|serde::Deserialize|class-validator|valibot|yup\.object)/i.test(content)) {
      authSignals.add("Input Validation");
      if (!authFiles.includes(f.rel)) authFiles.push(f.rel);
    }

    // Backend Services / Handlers / Workers
    const isServiceFile = /(?:^|\/)(?:services|handlers|controllers|usecases|resolvers|jobs|workers)\/[^/]+\.[a-z0-9]+$/i.test(relLower);
    const isBackendRoute = /(?:^|\/)(?:routes|api|server|backend)\/[^/]+\.(?:ts|js|rs|py|go|php|java|cs)$/i.test(relLower) && !isPageFile;
    if (isServiceFile || (isBackendRoute && !relLower.includes("/frontend/"))) {
      if (!serviceFiles.includes(f.rel)) serviceFiles.push(f.rel);
    }

    // Database signals
    if (/\bsqlx\b/i.test(content)) dbSignals.add("SQLx");
    if (/drizzle-orm/i.test(content)) dbSignals.add("Drizzle");
    if (/@prisma\/client|\bprisma\./i.test(content)) dbSignals.add("Prisma");
    if (/typeorm|sequelize|mongoose/i.test(content)) dbSignals.add("ORM");
    if (/sqlalchemy|psycopg|sqlite3/i.test(content)) dbSignals.add("SQL DB");
    if (/\bgorm\b/i.test(content)) dbSignals.add("GORM");
    if (/eloquent/i.test(content)) dbSignals.add("Eloquent");
    if (/postgres|mariadb|mysql|mongodb/i.test(content)) {
      const m = content.match(/\b(PostgreSQL|Postgres|MariaDB|MySQL|SQLite|MongoDB)\b/i);
      if (m) dbSignals.add(m[1]);
    }

    // External integrations
    const extChecks = [
      { re: /\bresend\b|\bsendgrid\b|\bsmtp\b|\bnodemailer\b/i, label: "Email / SMTP" },
      { re: /\bstripe\b|\bmidtrans\b|\bxendit\b/i, label: "Payment Gateway" },
      { re: /\bwebhook\b/i, label: "Webhook" },
      { re: /\baws-sdk\b|\bminio\b|\br2_bucket\b|\bs3client\b/i, label: "Object Storage (S3/R2)" },
      { re: /\bredis\b|\bioredis\b/i, label: "Redis Cache" },
    ];
    for (const ec of extChecks) {
      if (ec.re.test(content)) {
        externalSignals.add(ec.label);
        if (!externalFiles.includes(f.rel)) externalFiles.push(f.rel);
      }
    }
  }

  const erdTables = Array.isArray(erdData?.tables) ? erdData.tables.length : 0;
  const erdEngine = erdData?.engine && erdData.engine !== "Not chosen yet" ? String(erdData.engine) : "";
  const detectedRoutes = uniqueCap(apiRoutes, 24);
  const hasEntryCode = pageFiles.length > 0 || detectedRoutes.length > 0 || graphqlFiles.length > 0 || serviceFiles.length > 0;

  if (!hasEntryCode) {
    return {
      flows: [],
      meta: {
        mode: "empty",
        scannedAt,
        sourceFileCount: files.length,
        detectedPages: pageFiles.length,
        detectedRoutes: detectedRoutes.length,
        detectedServices: serviceFiles.length,
        detectedTables: erdTables,
        codeFingerprint,
      },
    };
  }

  const nodes = [];
  const edges = [];
  const addNode = (node) => {
    nodes.push({
      id: node.id,
      label: node.label,
      shape: node.shape || "rect",
      kind: node.kind || "action",
      bpmnType: inferBpmnType(node.kind || "action"),
      group: node.group || "Application",
      col: node.col,
      row: node.row,
      files: uniqueCap(node.files || [], 8),
      routes: uniqueCap(node.routes || [], 8),
    });
  };
  const addEdge = (from, to, label = "", style = "solid") => {
    edges.push({ id: `e${edges.length + 1}`, from, to, label, style, isBackEdge: false });
  };

  // Column 0: Start / UI Entry
  addNode({
    id: "code_start",
    label: pageFiles.length > 0
      ? `UI Entry (${pageFiles.length} screen${pageFiles.length === 1 ? "" : "s"})`
      : "Client / HTTP Request",
    shape: "stadium",
    kind: "trigger",
    group: "Frontend / UI",
    col: 0,
    row: 0,
    files: pageFiles,
    routes: pages.slice(0, 6),
  });

  // Column 1: API & Transport layer
  const col1Ids = [];
  if (detectedRoutes.length > 0 || apiFiles.length > 0) {
    const id = "code_api";
    col1Ids.push(id);
    addNode({
      id,
      label: `REST API (${detectedRoutes.length || apiFiles.length} endpoint${(detectedRoutes.length || apiFiles.length) === 1 ? "" : "s"})`,
      shape: "rect",
      kind: "action",
      group: "API & Transport",
      col: 1,
      row: col1Ids.length - 1,
      files: apiFiles,
      routes: detectedRoutes,
    });
  }
  if (graphqlFiles.length > 0) {
    const id = "code_graphql";
    col1Ids.push(id);
    addNode({
      id,
      label: `GraphQL API (${graphqlFiles.length} file${graphqlFiles.length === 1 ? "" : "s"})`,
      shape: "rect",
      kind: "action",
      group: "API & Transport",
      col: 1,
      row: col1Ids.length - 1,
      files: graphqlFiles,
      routes: ["/api/graphql"],
    });
  }
  if (uploadFiles.length > 0) {
    const id = "code_upload";
    col1Ids.push(id);
    addNode({
      id,
      label: `File Upload (${uploadFiles.length} handler${uploadFiles.length === 1 ? "" : "s"})`,
      shape: "rect",
      kind: "action",
      group: "API & Transport",
      col: 1,
      row: col1Ids.length - 1,
      files: uploadFiles,
    });
  }
  if (col1Ids.length === 0) {
    col1Ids.push("code_router");
    addNode({
      id: "code_router",
      label: "App Router / Dispatch",
      shape: "rect",
      kind: "action",
      group: "API & Transport",
      col: 1,
      row: 0,
      files: serviceFiles.slice(0, 3),
    });
  }
  for (const cid of col1Ids) {
    addEdge("code_start", cid, cid === "code_upload" ? "multipart" : cid === "code_graphql" ? "GraphQL" : "HTTP");
  }

  // Column 2: BPMN Exclusive Gateway (Auth / Validation)
  const hasGateway = authSignals.size > 0;
  let gatewaySourceId = "";
  let nextCol = 2;
  if (hasGateway) {
    gatewaySourceId = "code_gate";
    addNode({
      id: gatewaySourceId,
      label: `${[...authSignals].join(" & ")} Valid?`,
      shape: "decision",
      kind: "decision",
      group: "Auth & Business Rules",
      col: nextCol,
      row: 0,
      files: authFiles,
    });
    for (const cid of col1Ids) addEdge(cid, gatewaySourceId, "verify");
    nextCol++;
  }

  // Column 2/3: Backend Services & Business Logic
  const svcId = "code_service";
  addNode({
    id: svcId,
    label: serviceFiles.length > 0
      ? `Backend Logic (${serviceFiles.length} module${serviceFiles.length === 1 ? "" : "s"})`
      : "Core App Logic",
    shape: "rect",
    kind: "action",
    group: "Backend Services",
    col: nextCol,
    row: 0,
    files: serviceFiles.length > 0 ? serviceFiles : apiFiles,
  });
  if (hasGateway) {
    addEdge(gatewaySourceId, svcId, "Yes");
    addNode({
      id: "code_reject",
      label: "401 / 400 Rejected",
      shape: "stadium",
      kind: "endpoint",
      group: "Auth & Business Rules",
      col: nextCol,
      row: 1,
      files: authFiles,
    });
    addEdge(gatewaySourceId, "code_reject", "No", "dashed");
  } else {
    for (const cid of col1Ids) addEdge(cid, svcId, "dispatch");
  }

  // Column 3/4: Database & External Integrations
  const dataCol = nextCol + 1;
  const hasDb = erdTables > 0 || Boolean(erdEngine) || dbSignals.size > 0;
  const hasExt = externalSignals.size > 0;
  let dataRow = 0;
  const finalSources = [];
  if (hasDb) {
    const dbLabel = erdEngine
      ? `${erdEngine}${erdTables > 0 ? ` (${erdTables} tables)` : ""}`
      : `${[...dbSignals].slice(0, 2).join(" / ")} Database`;
    addNode({
      id: "code_db",
      label: dbLabel,
      shape: "database",
      kind: "database",
      group: "Data & Integrations",
      col: dataCol,
      row: dataRow++,
      files: erdTables > 0 ? [".studio/erd.json"] : [],
    });
    addEdge(svcId, "code_db", "SQL / query");
    finalSources.push("code_db");
  }
  if (hasExt) {
    addNode({
      id: "code_ext",
      label: [...externalSignals].slice(0, 2).join(" / "),
      shape: "rect",
      kind: "external",
      group: "Data & Integrations",
      col: dataCol,
      row: dataRow++,
      files: externalFiles,
    });
    addEdge(svcId, "code_ext", "async", "dashed");
    finalSources.push("code_ext");
  }
  if (finalSources.length === 0) finalSources.push(svcId);

  // Final Column: End Event
  const endCol = hasDb || hasExt ? dataCol + 1 : dataCol;
  addNode({
    id: "code_done",
    label: "Response & UI Updated",
    shape: "stadium",
    kind: "endpoint",
    group: "Frontend / UI",
    col: endCol,
    row: 0,
    files: pageFiles.slice(0, 3),
  });
  for (const src of finalSources) {
    addEdge(src, "code_done", src === "code_ext" ? "event" : "result", src === "code_ext" ? "dashed" : "solid");
  }

  return {
    flows: [
      {
        id: "app-live-scan",
        title: "Live Application Flow (Code Scan)",
        origin: "code-scan",
        direction: "LR",
        nodes,
        edges,
      },
    ],
    meta: {
      mode: "code-scan",
      scannedAt,
      sourceFileCount: files.length,
      detectedPages: pageFiles.length,
      detectedRoutes: detectedRoutes.length,
      detectedServices: serviceFiles.length,
      detectedTables: erdTables,
      codeFingerprint,
    },
  };
}

/**
 * Extracts Mermaid/arrow flows from blueprint.md / feature-map.md / PRD.md,
 * merges user-confirmed Existing Flow (.studio/workflow.json), and runs live code scan for App Flow.
 */
export function loadBlueprintWorkflow(paths, prdMarkdown = "", erdData = null) {
  const store = loadWorkflowStore(paths);
  const resolved = resolveWorkflowSource(paths);
  let raw = "";
  let docSourceFile = "";
  let docSourceLabel = "";

  if (resolved) {
    raw = readFileSync(resolved.fullPath, "utf8").replace(/^\uFEFF/, "");
    docSourceFile = resolved.relPath;
    docSourceLabel = resolved.sourceKind === "blueprint" ? resolved.relPath : `${resolved.relPath} (Feature Map)`;
  } else if (prdMarkdown && /```mermaid\s*\r?\n\s*(?:flowchart|graph)\b/i.test(prdMarkdown)) {
    raw = prdMarkdown;
    docSourceFile = "PRD.md";
    docSourceLabel = "PRD.md (Embedded Flow)";
  }

  const parsedDocFlows = [];
  if (raw.trim()) {
    const lines = raw.split(/\r?\n/);
    let lastHeading = "Main Application Flow";
    let inMermaid = false;
    let buf = [];
    let blockTitle = lastHeading;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!inMermaid) {
        const h = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (h) {
          lastHeading = cleanLabel(h[1]).replace(/^\d+(?:\.\d+)*\.?\s*/, "") || h[1].trim();
          continue;
        }
        if (/^```mermaid\b/i.test(trimmed)) {
          inMermaid = true;
          buf = [];
          blockTitle = lastHeading;
          continue;
        }
      } else {
        if (/^```/.test(trimmed)) {
          inMermaid = false;
          const code = buf.join("\n");
          if (/^\s*(?:flowchart|graph)\b/im.test(code)) {
            const parsed = parseMermaidFlowchart(code, {
              id: `flow-${parsedDocFlows.length + 1}`,
              title: blockTitle || `Workflow ${parsedDocFlows.length + 1}`,
              origin: "planned",
            });
            if (parsed && parsed.nodes.length > 0) parsedDocFlows.push(parsed);
          }
          buf = [];
          continue;
        }
        buf.push(line);
      }
    }

    if (parsedDocFlows.length === 0) {
      const arrowFlows = parseMarkdownArrowFlows(raw, lastHeading || "Main Application Flow", "planned");
      parsedDocFlows.push(...arrowFlows);
    }
  }

  const docExistingFlows = parsedDocFlows.filter((f) => EXISTING_TITLE_RE.test(f.title));
  const docPlannedFlows = parsedDocFlows.filter((f) => !EXISTING_TITLE_RE.test(f.title));

  const storedExistingFlows = store.existingFlow.flows.length > 0 ? store.existingFlow.flows : [];
  const existingFlows = storedExistingFlows.length > 0 ? storedExistingFlows : docExistingFlows;
  const existingMeta = {
    asked: store.existingFlow.asked || docExistingFlows.length > 0,
    confirmedAt: store.existingFlow.confirmedAt || null,
    notes: store.existingFlow.notes || "",
    source: storedExistingFlows.length > 0
      ? `${paths.dirName}/workflow.json`
      : (docExistingFlows.length > 0 ? docSourceFile : ""),
    flowCount: existingFlows.length,
    nodeCount: existingFlows.reduce((acc, f) => acc + (f.nodes || []).length, 0),
  };

  const scanned = scanCodeApplicationFlow(paths, erdData);
  const appFlows = scanned.flows.length > 0
    ? [...scanned.flows, ...docPlannedFlows]
    : docPlannedFlows;
  const appMeta = {
    ...scanned.meta,
    mode: scanned.flows.length > 0 ? "code-scan" : (docPlannedFlows.length > 0 ? "planned" : "empty"),
    flowCount: appFlows.length,
    nodeCount: appFlows.reduce((acc, f) => acc + (f.nodes || []).length, 0),
    source: scanned.flows.length > 0 ? "code-scan" : docSourceFile,
  };

  // Backward-compatible top-level `flows`, `sourceFile`, and `sourceLabel`
  let sourceFile = docSourceFile;
  let sourceLabel = docSourceLabel;
  let flows = parsedDocFlows;
  if (scanned.flows.length > 0 && !resolved) {
    sourceFile = "code-scan";
    sourceLabel = "Live Code Scan";
    flows = appFlows;
  } else if (scanned.flows.length > 0 && resolved) {
    sourceFile = docSourceFile;
    sourceLabel = `${docSourceLabel} + Live Scan`;
    flows = appFlows;
  } else if (!sourceFile && existingFlows.length > 0) {
    sourceFile = `${paths.dirName}/workflow.json`;
    sourceLabel = "Existing Flow (As-Is)";
    flows = existingFlows;
  }

  const totalNodes = flows.reduce((acc, f) => acc + (f.nodes || []).length, 0);
  const totalEdges = flows.reduce((acc, f) => acc + (f.edges || []).length, 0);
  const activeDefaultTrack = appFlows.length > 0 ? "app" : (existingFlows.length > 0 ? "existing" : "app");

  return {
    sourceFile,
    sourceLabel,
    flows,
    totalNodes,
    totalEdges,
    existingFlows,
    existingMeta,
    appFlows,
    appMeta,
    activeDefaultTrack,
  };
}

/**
 * CLI handler for `studio.mjs workflow [scan | set-existing | clear-existing]`.
 */
export function cmdWorkflow(paths, positional = [], flags = {}, helpers = {}) {
  const sub = String(positional[0] || "").trim().toLowerCase();
  const prdMarkdown = typeof helpers.readPrd === "function" ? helpers.readPrd() : "";
  const erdData = typeof helpers.readErd === "function" ? helpers.readErd() : readOptionalJson(paths.erdJson, null);

  if (sub === "scan") {
    const scanned = scanCodeApplicationFlow(paths, erdData);
    const store = loadWorkflowStore(paths);
    store.lastScan = scanned.meta;
    saveWorkflowStore(paths, store);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput({ ok: true, ...scanned }));
      return;
    }
    printVisualCard("APP WORKFLOW SCANNED", paths.root, [
      `Mode       : ${scanned.meta.mode}`,
      `Files      : ${scanned.meta.sourceFileCount} source file(s) inspected`,
      `Detected   : ${scanned.meta.detectedPages} page(s) · ${scanned.meta.detectedRoutes} route(s) · ${scanned.meta.detectedServices} service(s) · ${scanned.meta.detectedTables} table(s)`,
      `Fingerprint: ${scanned.meta.codeFingerprint}`,
    ]);
    return;
  }

  if (sub === "set-existing") {
    let raw = "";
    if (typeof flags.file === "string" && flags.file.trim()) {
      const target = isAbsolute(flags.file) ? flags.file : join(paths.root, flags.file);
      if (!existsSync(target)) failExit(`Existing workflow file not found: ${target}`);
      raw = readFileSync(target, "utf8").replace(/^\uFEFF/, "");
    } else if (typeof flags.mermaid === "string" && flags.mermaid.trim()) {
      raw = flags.mermaid;
    } else if (typeof flags.steps === "string" && flags.steps.trim()) {
      raw = flags.steps;
    } else {
      failExit('Provide existing workflow input via --steps "A -> B -> C", --mermaid "flowchart LR ...", or --file <path>.');
    }

    const title = typeof flags.title === "string" && flags.title.trim()
      ? flags.title.trim()
      : "Existing Business Workflow (As-Is)";
    let parsedFlows = [];
    if (/^\s*(?:flowchart|graph)\b/im.test(raw)) {
      const p = parseMermaidFlowchart(raw, { id: "existing-flow-1", title, origin: "existing" });
      if (p) parsedFlows = [p];
    } else {
      parsedFlows = parseMarkdownArrowFlows(raw, title, "existing");
    }
    if (parsedFlows.length === 0) {
      failExit("Could not parse any workflow nodes from the provided input. Use Mermaid flowchart syntax or 'Step A -> Step B -> Step C'.");
    }
    parsedFlows = parsedFlows.map((f, idx) => ({
      ...f,
      id: idx === 0 ? "existing-flow-1" : `existing-flow-${idx + 1}`,
      title: idx === 0 ? title : f.title,
      origin: "existing",
    }));

    const store = loadWorkflowStore(paths);
    store.existingFlow = {
      asked: true,
      confirmedAt: nowIso(),
      notes: typeof flags.note === "string" ? flags.note.trim() : "",
      flows: parsedFlows,
    };
    saveWorkflowStore(paths, store);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    const nodeCount = parsedFlows.reduce((a, f) => a + f.nodes.length, 0);
    if (flags.json) {
      console.log(formatJsonOutput({ ok: true, existingFlow: store.existingFlow, nodeCount }));
      return;
    }
    printVisualCard("EXISTING WORKFLOW SAVED", `${paths.dirName}/workflow.json`, [
      `Title : ${title}`,
      `Flows : ${parsedFlows.length} (${nodeCount} nodes)`,
      `Status: Confirmed As-Is baseline`,
    ]);
    return;
  }

  if (sub === "clear-existing") {
    const store = loadWorkflowStore(paths);
    store.existingFlow = { asked: false, confirmedAt: null, notes: "", flows: [] };
    saveWorkflowStore(paths, store);
    if (typeof helpers.onChanged === "function") helpers.onChanged();
    if (flags.json) {
      console.log(formatJsonOutput({ ok: true, cleared: true }));
      return;
    }
    printVisualCard("EXISTING WORKFLOW CLEARED", `${paths.dirName}/workflow.json`, [
      "Status: Existing Flow reset (re-ask user or run workflow set-existing).",
    ]);
    return;
  }

  const wf = loadBlueprintWorkflow(paths, prdMarkdown, erdData);
  if (flags.json) {
    console.log(formatJsonOutput(wf));
    return;
  }
  printVisualCard("WORKFLOW STATUS", paths.root, [
    `Existing Flow : ${wf.existingMeta.flowCount > 0 ? `${wf.existingMeta.flowCount} flow(s), ${wf.existingMeta.nodeCount} nodes (${wf.existingMeta.source})` : "Not recorded yet (ask user -> workflow set-existing)"}`,
    `App Flow      : ${wf.appMeta.flowCount > 0 ? `${wf.appMeta.flowCount} flow(s), ${wf.appMeta.nodeCount} nodes [${wf.appMeta.mode}]` : "Empty (run workflow scan once code exists)"}`,
    `Scanned Files : ${wf.appMeta.sourceFileCount} · Routes: ${wf.appMeta.detectedRoutes} · Pages: ${wf.appMeta.detectedPages}`,
  ]);
}
