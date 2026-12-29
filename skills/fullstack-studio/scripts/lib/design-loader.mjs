import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { readOptionalJson } from "./common.mjs";
import { readPrototypesManifest } from "./design.mjs";

export const VALID_DESIGN_PROVIDERS = new Set(["auto", "canvas", "foldline", "stitch", "figcraft", "manual"]);

function sha256Text(text) {
  return createHash("sha256").update(String(text || ""), "utf8").digest("hex");
}

function normalizeDesignScreens(meta) {
  const raw = meta?.screens;
  if (Array.isArray(raw)) {
    return raw.filter((s) => s && typeof s === "object");
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([key, val]) => (
      val && typeof val === "object" ? { id: val.id || val.screenId || key, ...val } : { id: key }
    ));
  }
  return [];
}

function collectDesignFiles(dir, prefix = "", depth = 0, out = []) {
  if (!existsSync(dir) || depth > 2) return out;
  for (const f of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relName = prefix ? `${prefix}/${f.name}` : f.name;
    const fullPath = join(dir, f.name);
    if (f.isDirectory()) {
      collectDesignFiles(fullPath, relName, depth + 1, out);
    } else if (f.isFile()) {
      out.push({ relName, fullPath, fileName: f.name });
    }
  }
  return out;
}

function encodePosixPath(relPath) {
  return String(relPath || "")
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function findFigcraftDocument(paths, figcraftMeta) {
  const declared = String(figcraftMeta?.documentPath || figcraftMeta?.file || "").trim();
  if (declared) return declared.replace(/\\/g, "/");
  if (!existsSync(paths.figcraftDir)) return "";
  try {
    const files = readdirSync(paths.figcraftDir, { withFileTypes: true })
      .filter((f) => f.isFile() && /\.(?:figcraft|fig)$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    return files.length > 0 ? `.figcraft/${files[0].name}` : "";
  } catch {
    return "";
  }
}

function loadProviderPages(designsDir, urlPrefix, meta, provider, extraMeta = {}) {
  const filesOnDisk = new Map();
  const baseLookup = new Map();
  const orderedEntries = [];
  for (const item of collectDesignFiles(designsDir)) {
    const ext = extname(item.fileName).toLowerCase();
    const relNoExt = item.relName.slice(0, item.relName.length - ext.length);
    const baseNoExt = basename(item.fileName, ext);
    let entry = filesOnDisk.get(relNoExt);
    if (!entry) {
      entry = { canonicalId: relNoExt, baseKey: baseNoExt };
      filesOnDisk.set(relNoExt, entry);
      if (!baseLookup.has(baseNoExt)) baseLookup.set(baseNoExt, entry);
      orderedEntries.push(entry);
    }
    const posixRel = encodePosixPath(item.relName);
    if (ext === ".html" || ext === ".htm") {
      entry.htmlFile = `${urlPrefix}/${posixRel}`;
      entry.sourceFile = `${urlPrefix}/${posixRel}`;
      try {
        entry.html = readFileSync(item.fullPath, "utf8").replace(/^\uFEFF/, "");
      } catch {}
    } else if ([".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
      entry.imagePath = `../${urlPrefix}/${posixRel}`;
      if (!entry.sourceFile) entry.sourceFile = `${urlPrefix}/${posixRel}`;
    }
  }

  const pages = [];
  const usedEntries = new Set();
  const projectUrl = provider === "stitch" ? (meta?.projectUrl || meta?.url || "") : "";
  const docPath = provider === "figcraft" ? (extraMeta.figcraftFile || "") : "";

  for (const s of normalizeDesignScreens(meta)) {
    const rawId = String(s.id || s.screenId || s.frameId || s.name || "");
    const fileStem = s.file ? basename(String(s.file), extname(String(s.file))) : "";
    const fileRelNoExt = s.file ? String(s.file).replace(/\\/g, "/").replace(/\.[^/.]+$/, "") : "";
    const baseId = rawId ? basename(rawId) : "";
    const disk =
      filesOnDisk.get(rawId) ||
      (fileRelNoExt ? filesOnDisk.get(fileRelNoExt) : null) ||
      filesOnDisk.get(baseId) ||
      baseLookup.get(rawId) ||
      (fileStem ? baseLookup.get(fileStem) : null) ||
      baseLookup.get(baseId) ||
      null;
    if (disk) usedEntries.add(disk);
    const resolvedId = rawId || fileStem || disk?.canonicalId || `screen-${pages.length + 1}`;
    const nodeLink = provider === "figcraft"
      ? (s.nodeLink || (s.frameId ? `figcraft://node/${s.frameId}` : ""))
      : "";
    pages.push({
      id: resolvedId,
      title: s.title || s.name || resolvedId || "Design Screen",
      deviceType: s.deviceType || "MOBILE",
      width: Number(s.width) || (provider === "figcraft" ? 1280 : 390),
      height: Number(s.height) || (provider === "figcraft" ? 800 : 844),
      htmlFile: disk?.htmlFile || "",
      html: disk?.html || "",
      imagePath: disk?.imagePath || "",
      sourceFile: disk?.sourceFile || "",
      provider,
      nodeLink,
      documentPath: docPath,
      projectUrl,
    });
  }

  for (const disk of orderedEntries) {
    if (usedEntries.has(disk)) continue;
    pages.push({
      id: disk.canonicalId,
      title: disk.baseKey.replace(/[-_]+/g, " "),
      deviceType: "DESKTOP",
      width: 1280,
      height: 900,
      htmlFile: disk.htmlFile || "",
      html: disk.html || "",
      imagePath: disk.imagePath || "",
      sourceFile: disk.sourceFile || "",
      provider,
      nodeLink: "",
      documentPath: docPath,
      projectUrl,
    });
  }

  return pages;
}

export function loadDesignPages(paths, preferredProvider = "auto") {
  const stitchMeta = readOptionalJson(paths.stitchMeta, null);
  const figcraftMeta = readOptionalJson(paths.figcraftMeta, null);
  const protoMeta = existsSync(paths.prototypesManifest) ? readPrototypesManifest(paths) : null;
  const figcraftFile = findFigcraftDocument(paths, figcraftMeta);
  const projectUrl = stitchMeta?.projectUrl || stitchMeta?.url || "";

  const protoTokensCss = [paths.prototypesTokens, join(paths.prototypesDir, "shell.css")]
    .map((file) => {
      if (!existsSync(file)) return "";
      try { return readFileSync(file, "utf8").replace(/^\uFEFF/, ""); } catch { return ""; }
    })
    .filter(Boolean)
    .join("\n")
    .trim();
  const injectProtoTokens = (html) => {
    if (!html || !protoTokensCss) return html;
    if (/data-studio-tokens/i.test(html)) return html;
    const styleTag = `<style data-studio-tokens="1">\n${protoTokensCss}\n</style>`;
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${styleTag}\n</head>`);
    return `${styleTag}\n${html}`;
  };

  const protoRawPages = existsSync(paths.prototypesDir)
    ? loadProviderPages(paths.prototypesDir, "prototypes", protoMeta, protoMeta?.provider === "foldline" ? "foldline" : "canvas")
    : [];
  const protoMetaScreens = Array.isArray(protoMeta?.screens) ? protoMeta.screens : [];
  const protoPages = protoRawPages
    .filter((p) => Boolean(p.html || p.imagePath))
    .map((p) => {
      const m = protoMetaScreens.find((s) => s && (s.id === p.id || basename(String(s.file || ""), extname(String(s.file || ""))) === p.id));
      const rawHtml = p.html || "";
      const currentHash = rawHtml ? sha256Text(rawHtml) : null;
      const approvedHash = m?.approvedHash || null;
      const staleApproval = Boolean(m?.approved && approvedHash && currentHash && approvedHash !== currentHash);
      return {
        ...p,
        html: rawHtml ? injectProtoTokens(rawHtml) : "",
        approved: Boolean(m?.approved) && !staleApproval,
        approvedAt: m?.approvedAt || null,
        approvedHash,
        currentHash,
        staleApproval,
      };
    });

  const stitchPages = loadProviderPages(paths.stitchDesigns, ".stitch/designs", stitchMeta, "stitch");
  const figcraftPages = loadProviderPages(paths.figcraftDesigns, ".figcraft/designs", figcraftMeta, "figcraft", { figcraftFile });

  const hasCanvas = protoPages.length > 0 || Boolean(protoMeta);
  const hasStitch = stitchPages.length > 0 || Boolean(stitchMeta);
  const hasFigcraft = figcraftPages.length > 0 || Boolean(figcraftMeta) || Boolean(figcraftFile);
  let provider = "";
  if (preferredProvider === "foldline") provider = "foldline";
  else if (preferredProvider === "canvas") provider = "canvas";
  else if (hasCanvas) provider = protoMeta?.provider === "foldline" ? "foldline" : "canvas";
  else if (hasStitch && hasFigcraft) provider = "hybrid";
  else if (hasFigcraft) provider = "figcraft";
  else if (hasStitch) provider = "stitch";
  else if (preferredProvider && preferredProvider !== "auto") provider = preferredProvider;
  else provider = "canvas";

  let designPages;
  if ((preferredProvider === "canvas" || preferredProvider === "foldline") && protoPages.length > 0) {
    designPages = protoPages;
  } else {
    const protoIds = new Set(protoPages.map((p) => String(p.id || "").toLowerCase()).filter(Boolean));
    const protoTitles = new Set(protoPages.map((p) => String(p.title || "").trim().toLowerCase()).filter(Boolean));
    const notDup = (p) => {
      const pid = String(p.id || "").toLowerCase();
      const ptitle = String(p.title || "").trim().toLowerCase();
      return !(pid && protoIds.has(pid)) && !(ptitle && protoTitles.has(ptitle));
    };
    designPages = [...protoPages, ...figcraftPages.filter(notDup), ...stitchPages.filter(notDup)];
  }

  return {
    designMeta: {
      provider,
      preferredProvider: preferredProvider || "auto",
      projectId: stitchMeta?.projectId || "",
      projectUrl,
      designSystemName: stitchMeta?.designSystemName || figcraftMeta?.designSystemName || "",
      status: stitchMeta?.status || figcraftMeta?.status || "",
      figcraftFile,
      figcraftAuditScore: figcraftMeta?.auditScore ?? null,
    },
    designPages,
  };
}

export function computeDesignSync(paths, designPath, designPages, preferredProvider = "auto") {
  const stitchMeta = readOptionalJson(paths.stitchMeta, null);
  const figcraftMeta = readOptionalJson(paths.figcraftMeta, null);
  const figcraftFile = findFigcraftDocument(paths, figcraftMeta);
  const stitchScreens = normalizeDesignScreens(stitchMeta);
  const figcraftScreens = normalizeDesignScreens(figcraftMeta);

  const pageByProviderKey = new Map();
  for (const p of designPages || []) {
    const prov = p.provider || "stitch";
    const keys = [
      String(p.id || ""),
      p.id ? basename(String(p.id)) : "",
      p.sourceFile ? basename(String(p.sourceFile), extname(String(p.sourceFile))) : "",
    ].filter(Boolean);
    for (const k of keys) {
      pageByProviderKey.set(`${prov}:${k}`, p);
    }
  }

  const missingScreens = [];
  const checkMetaScreens = (screens, prov) => {
    for (const s of screens) {
      const id = String(s?.id || s?.screenId || s?.frameId || s?.name || "");
      const fileStem = s?.file ? basename(String(s.file), extname(String(s.file))) : "";
      const found =
        pageByProviderKey.get(`${prov}:${id}`) ||
        (id ? pageByProviderKey.get(`${prov}:${basename(id)}`) : null) ||
        (fileStem ? pageByProviderKey.get(`${prov}:${fileStem}`) : null);
      if (!found || (!found.html && !found.imagePath)) {
        missingScreens.push({
          id: id || fileStem || "unknown",
          title: s?.title || s?.name || id || fileStem || "Screen",
          deviceType: s?.deviceType || "MOBILE",
          provider: prov,
        });
      }
    }
  };
  checkMetaScreens(figcraftScreens, "figcraft");
  checkMetaScreens(stitchScreens, "stitch");

  const canvasPages = (designPages || []).filter((p) => (p.provider === "canvas" || p.provider === "foldline") && Boolean(p.html || p.imagePath));
  const canvasCount = canvasPages.length;
  const staleApprovalCount = canvasPages.filter((p) => Boolean(p.staleApproval)).length;
  const stitchCount = (designPages || []).filter((p) => p.provider === "stitch" && Boolean(p.html || p.imagePath)).length;
  const figcraftCount = (designPages || []).filter((p) => p.provider === "figcraft" && Boolean(p.html || p.imagePath)).length;
  const downloadedCount = canvasCount + stitchCount + figcraftCount;
  const totalMetaScreens = stitchScreens.length + figcraftScreens.length;

  let designMdNewerThanStitch = false;
  let designMdNewerThanFigcraft = false;
  if (designPath && existsSync(designPath)) {
    let designMtime = 0;
    try { designMtime = statSync(designPath).mtimeMs; } catch {}
    if (designMtime > 0 && existsSync(paths.stitchMeta)) {
      try {
        designMdNewerThanStitch = designMtime > statSync(paths.stitchMeta).mtimeMs + 2000;
      } catch {}
    }
    if (designMtime > 0 && (existsSync(paths.figcraftMeta) || (figcraftFile && existsSync(join(paths.root, figcraftFile))))) {
      let fcMtime = 0;
      if (existsSync(paths.figcraftMeta)) {
        try { fcMtime = Math.max(fcMtime, statSync(paths.figcraftMeta).mtimeMs); } catch {}
      }
      if (figcraftFile && existsSync(join(paths.root, figcraftFile))) {
        try { fcMtime = Math.max(fcMtime, statSync(join(paths.root, figcraftFile)).mtimeMs); } catch {}
      }
      if (fcMtime > 0) designMdNewerThanFigcraft = designMtime > fcMtime + 2000;
    }
  }
  const designMdNewerThanExport = designMdNewerThanStitch || designMdNewerThanFigcraft;

  let provider = "";
  const hasCanvas = canvasCount > 0 || existsSync(paths.prototypesManifest);
  const hasStitch = stitchCount > 0 || Boolean(stitchMeta);
  const hasFigcraft = figcraftCount > 0 || Boolean(figcraftMeta) || Boolean(figcraftFile);
  if (preferredProvider === "foldline") provider = "foldline";
  else if (preferredProvider === "canvas") provider = "canvas";
  else if (hasCanvas) provider = "canvas";
  else if (hasStitch && hasFigcraft) provider = "hybrid";
  else if (hasFigcraft) provider = "figcraft";
  else if (hasStitch) provider = "stitch";
  else if (preferredProvider && preferredProvider !== "auto") provider = preferredProvider;
  else provider = "canvas";

  let status = "synced";
  if ((provider === "canvas" || provider === "foldline") && canvasCount > 0) {
    status = "synced";
    missingScreens.length = 0;
  } else if (totalMetaScreens === 0 && downloadedCount === 0) status = "no_stitch_yet";
  else if (missingScreens.length > 0) status = "missing_downloads";
  else if (designMdNewerThanExport) status = "design_stale";

  return {
    status,
    provider,
    preferredProvider: preferredProvider || "auto",
    totalMetaScreens,
    downloadedCount,
    canvasCount,
    staleApprovalCount,
    stitchCount,
    figcraftCount,
    missingScreens,
    designMdNewerThanStitch,
    designMdNewerThanFigcraft,
    designMdNewerThanExport,
  };
}
