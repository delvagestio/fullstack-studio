import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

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
        // Inline-label dotted: -. label .-> or -. label .-
        let m = rest.match(/^-\.\s+([^.\n][^\n]*?)\s+\.-([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m) {
          pushNode();
          out.push({ type: "edge", style: "dashed", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        // Inline-label thick: == label ==> or == label ===
        m = rest.match(/^==\s+([^=\n][^\n]*?)\s+==([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m) {
          pushNode();
          out.push({ type: "edge", style: "thick", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        // Inline-label normal: -- label --> or -- label ---
        m = rest.match(/^--\s+([^->\n][^\n]*?)\s+--([>ox])?\s*(?:\|([^|\n]+)\|)?/);
        if (m && !m[1].startsWith("-")) {
          pushNode();
          out.push({ type: "edge", style: "solid", label: cleanLabel(m[3] || m[1]) });
          i += m[0].length;
          continue;
        }
        // Standard operators: -.->, -.-, ==>, ===, -->, ---, <-->, etc.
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
    /\b(database|db|postgres|postgresql|mysql|sqlite|mongo|mongodb|redis|storage|table|vault|warehouse|bucket|cache)\b/i.test(label)
  ) {
    return "database";
  }
  if (
    /\b(external|webhook|stripe|resend|sendgrid|smtp|email|oauth|third[- ]?party|whatsapp|telegram|twilio|sms|gateway|payment)\b/i.test(label) ||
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
      /\b(end|done|finish|complete|completed|success|output|response|delivered)\b/i.test(label))
  ) {
    return "endpoint";
  }
  return "action";
}

/**
 * Parses a single Mermaid flowchart/graph code block into n8n-ready nodes & edges.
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

  // Topological / longest-path column layout with safe cycle bound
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

  // Group into ordered columns and assign deterministic rows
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
      finalNodes.push({
        id: n.id,
        label: n.label,
        shape: n.shape || "rect",
        kind: classifyNodeKind(
          n,
          inDegree.get(n.id) || 0,
          outDegree.get(n.id) || 0,
          edgeStats.get(n.id) || { hasDashedIncoming: false, hasSolidIncoming: false, hasOutgoing: false },
        ),
        group: n.group || "",
        col: normCol,
        row: rowIdx,
      });
    });
  }

  return {
    id: meta.id || "flow-1",
    title: meta.title || "Main Application Workflow",
    direction,
    nodes: finalNodes,
    edges,
  };
}

/**
 * Fallback parser for blueprint.md files that describe arrow chains in plain Markdown bullets
 * (e.g. "- User Login -> Auth API -> Database") instead of Mermaid fenced blocks.
 */
export function parseMarkdownArrowFlows(markdown, fallbackTitle = "Application Workflow") {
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
  const parsed = parseMermaidFlowchart(synthLines.join("\n"), { id: "flow-1", title: fallbackTitle });
  return parsed ? [parsed] : [];
}

/**
 * Extracts all Mermaid flowchart/graph diagrams (or arrow-chain flows) from blueprint.md / feature-map.md / PRD.
 */
export function loadBlueprintWorkflow(paths, prdMarkdown = "") {
  const resolved = resolveWorkflowSource(paths);
  let raw = "";
  let sourceFile = "";
  let sourceLabel = "";

  if (resolved) {
    raw = readFileSync(resolved.fullPath, "utf8").replace(/^\uFEFF/, "");
    sourceFile = resolved.relPath;
    sourceLabel = resolved.sourceKind === "blueprint" ? resolved.relPath : `${resolved.relPath} (Feature Map)`;
  } else if (prdMarkdown && /```mermaid\s*\r?\n\s*(?:flowchart|graph)\b/i.test(prdMarkdown)) {
    raw = prdMarkdown;
    sourceFile = "PRD.md";
    sourceLabel = "PRD.md (Embedded Flow)";
  }

  if (!raw.trim()) {
    return {
      sourceFile: "",
      sourceLabel: "",
      flows: [],
      totalNodes: 0,
      totalEdges: 0,
    };
  }

  const flows = [];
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
            id: `flow-${flows.length + 1}`,
            title: blockTitle || `Workflow ${flows.length + 1}`,
          });
          if (parsed && parsed.nodes.length > 0) flows.push(parsed);
        }
        buf = [];
        continue;
      }
      buf.push(line);
    }
  }

  if (flows.length === 0) {
    const arrowFlows = parseMarkdownArrowFlows(raw, lastHeading || "Main Application Flow");
    flows.push(...arrowFlows);
  }

  const totalNodes = flows.reduce((acc, f) => acc + f.nodes.length, 0);
  const totalEdges = flows.reduce((acc, f) => acc + f.edges.length, 0);

  return {
    sourceFile,
    sourceLabel,
    flows,
    totalNodes,
    totalEdges,
  };
}
