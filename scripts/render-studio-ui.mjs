import { basename } from "node:path";
import { renderStudioStyles } from "./render-studio-styles.mjs";

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none"><defs><linearGradient id="a" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient><linearGradient id="b" x1="10" y1="8" x2="30" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#60a5fa"/></linearGradient><linearGradient id="c" x1="9" y1="17" x2="31" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#818cf8"/><stop offset="100%" stop-color="#6366f1"/></linearGradient><linearGradient id="d" x1="9" y1="24" x2="31" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#10b981"/></linearGradient></defs><rect x="2" y="2" width="36" height="36" rx="10" fill="url(#a)" stroke="#38bdf8" stroke-opacity="0.5" stroke-width="1.6"/><path d="M20 9L30.5 14.5L20 20L9.5 14.5L20 9Z" fill="url(#b)"/><path d="M9.5 19.6L20 25.1L30.5 19.6" stroke="url(#c)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.5 25.4L20 30.9L30.5 25.4" stroke="url(#d)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FAVICON_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(FAVICON_SVG, "utf8").toString("base64")}`;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonEmbed(obj) {
  return JSON.stringify(obj).replace(/<\//g, "<\\/");
}

function renderZoomControls(prefix, ariaLabel) {
  return `<div class="zoom-controls" aria-label="${escapeHtml(ariaLabel)}">
            <button type="button" id="${prefix}ZoomIn" title="Zoom in" aria-label="Zoom in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
            <button type="button" id="${prefix}ZoomOut" title="Zoom out" aria-label="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
            <button type="button" id="${prefix}ZoomFit" title="Fit to screen" aria-label="Fit to screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/></svg></button>
            <button type="button" class="align-btn" id="${prefix}AutoAlign" title="Auto Align — Tidy &amp; reset layout" aria-label="Auto Align"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg></button>
          </div>`;
}

export function renderStudioHtml(paths, data, extras = {}) {
  const projectName = data.project || basename(paths.root);
  const payload = {
    project: projectName,
    dirName: paths.dirName,
    updatedAt: data.updatedAt || new Date().toISOString(),
    executionMode: data.executionMode || "checkpoint",
    features: Array.isArray(data.features) ? data.features : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    prdMarkdown: extras.prdMarkdown || "",
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    designMd: extras.designMd || "",
    designMeta: extras.designMeta || {},
    designPages: Array.isArray(extras.designPages) ? extras.designPages : [],
    erdData: extras.erdData && Array.isArray(extras.erdData.tables) ? extras.erdData : { engine: "", engineReason: "", tables: [], relations: [] },
    techStack: extras.techStack && Array.isArray(extras.techStack.layers) ? extras.techStack : { summary: "", layers: [], connections: [] },
  };

  return `<!doctype html>
<html lang="en" data-theme="system">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Fullstack Studio — ${escapeHtml(projectName)}</title>
  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
  <style>
${renderStudioStyles()}
  </style>
</head>
<body>
  <div class="app" id="appShell">
    <div class="main">
      <header class="topbar">
        <div class="brand">
          <button type="button" class="brand-mark" id="brandLogoBtn" title="Fullstack Studio — Click for project info &amp; shortcuts">
            <svg class="brand-logo-svg" viewBox="0 0 40 40" fill="none">
              <defs>
                <linearGradient id="fsBg" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
                <linearGradient id="fsTop" x1="10" y1="8" x2="30" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#60a5fa"/></linearGradient>
                <linearGradient id="fsMid" x1="9" y1="17" x2="31" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#818cf8"/><stop offset="100%" stop-color="#6366f1"/></linearGradient>
                <linearGradient id="fsBot" x1="9" y1="24" x2="31" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#10b981"/></linearGradient>
              </defs>
              <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#fsBg)" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.4"/>
              <path class="fs-layer-top" d="M20 9L30.5 14.5L20 20L9.5 14.5L20 9Z" fill="url(#fsTop)"/>
              <path class="fs-layer-mid" d="M9.5 19.6L20 25.1L30.5 19.6" stroke="url(#fsMid)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="fs-layer-bot" d="M9.5 25.4L20 30.9L30.5 25.4" stroke="url(#fsBot)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div>
            <div class="brand-title" id="projectTitle"></div>
            <div class="brand-sub" id="projectSub"></div>
          </div>
        </div>
        <div class="top-actions">
          <div class="segmented" id="mainSwitch" role="tablist" aria-label="View">
            <button type="button" data-view="roadmap" class="active">Roadmap</button>
            <button type="button" data-view="techstack">Tech Stack</button>
            <button type="button" data-view="erd">ERD</button>
            <button type="button" data-view="kanban">Kanban</button>
            <button type="button" data-view="design">Design</button>
          </div>
          <div class="segmented" id="themeSwitch" role="group" aria-label="Theme">
            <button type="button" data-theme-choice="system" class="active">System</button>
            <button type="button" data-theme-choice="dark">Dark</button>
            <button type="button" data-theme-choice="light">Light</button>
          </div>
          <button type="button" class="live-pill" id="liveStatusBtn" title="Real-time watch connection"><span class="live-dot"></span><span id="liveStatusText">Offline</span></button>
          <button type="button" class="icon-btn" id="sidebarToggle" title="Show or hide the side panel (Shortcut: ])">Panel</button>
        </div>
      </header>

      <section class="view-area active" id="view-roadmap">
        <div class="canvas-subbar" id="roadmapPhaseBar"></div>
        <div class="canvas-viewport" id="roadmapViewport">
          <div class="canvas-stage" id="roadmapStage">
            <svg class="canvas-svg" id="roadmapSvg"></svg>
            <div class="roadmap-grid" id="roadmapGrid"></div>
          </div>
          ${renderZoomControls("roadmap", "Roadmap canvas controls")}
          <div class="canvas-hint">Drag any card to reposition it, click for details, or press Auto Align at the bottom left to tidy up.</div>
        </div>
      </section>

      <section class="view-area" id="view-techstack">
        <div class="canvas-subbar" id="techStackBar"></div>
        <div class="canvas-viewport" id="techStackViewport">
          <div class="canvas-stage" id="techStackStage">
            <svg class="canvas-svg" id="techStackSvg"></svg>
            <div class="n8n-cols" id="techStackCols"></div>
          </div>
          ${renderZoomControls("techStack", "Tech Stack canvas controls")}
          <div class="canvas-hint">Drag n8n-style technology nodes to reposition them, click a node for full details, or press Auto Align.</div>
        </div>
      </section>

      <section class="view-area" id="view-erd">
        <div class="canvas-subbar" id="erdBar"></div>
        <div class="canvas-viewport" id="erdViewport">
          <div class="canvas-stage" id="erdStage">
            <svg class="canvas-svg" id="erdSvg"></svg>
            <div class="erd-cols" id="erdCols"></div>
          </div>
          ${renderZoomControls("erd", "ERD canvas controls")}
          <div class="canvas-hint">Drag table cards to reposition them, click for column details, or press Auto Align to tidy up.</div>
        </div>
      </section>

      <section class="view-area" id="view-kanban">
        <div class="kanban-scroll">
          <div class="stats-row" id="kanbanStats"></div>
          <div class="progress-panel" id="kanbanProgress"></div>
          <div class="filter-bar">
            <select id="filterPhase"><option value="all">All Phases</option></select>
            <select id="filterLayer"><option value="all">All Layers</option></select>
            <select id="filterFeature"><option value="all">All Features</option></select>
            <button type="button" class="btn-sm" id="resetFilters">Reset Filter</button>
          </div>
          <div class="subagent-panel" id="subagentMonitor"></div>
          <div class="kanban-cols" id="kanbanCols"></div>
        </div>
      </section>

      <section class="view-area" id="view-design">
        <div class="page-scroll">
          <div class="page-wrap" id="designContainer"></div>
        </div>
      </section>

      <section class="view-area" id="view-doc">
        <div class="doc-scroll">
          <div class="doc-tabs" id="docTabs"></div>
          <article class="doc-box" id="docBody"></article>
        </div>
      </section>
    </div>

    <aside class="sidebar" id="rightSidebar" aria-label="Project navigation">
      <div class="sidebar-top">
        <span class="phase-pill" id="sidebarPhasePill">PHASE 1</span>
        <button type="button" class="btn-sm" id="sidebarCollapseBtn" title="Collapse right panel">Close &raquo;</button>
      </div>
      <input class="search-box" id="globalSearch" type="search" placeholder="Search tables, stack, features, tasks..." />

      <div class="nav-group">
        <div class="nav-group-head"><span>Workspace</span></div>
        <button type="button" class="nav-btn active" data-nav="roadmap"><span>Roadmap</span><span class="nav-count" id="cntRoadmap">0 phases</span></button>
        <button type="button" class="nav-btn" data-nav="techstack"><span>Tech Stack</span><span class="nav-count" id="cntTechStack">0 layers</span></button>
        <button type="button" class="nav-btn" data-nav="erd"><span>ERD Design</span><span class="nav-count" id="cntErd">0 tables</span></button>
        <button type="button" class="nav-btn" data-nav="kanban"><span>Kanban Tasks</span><span class="nav-count" id="cntTasks">0</span></button>
        <button type="button" class="nav-btn" data-nav="design"><span>Stitch Design</span><span class="nav-count" id="cntDesign">0 screens</span></button>
      </div>

      <div class="nav-group">
        <div class="nav-group-head"><span>Documents</span></div>
        <button type="button" class="nav-btn" data-nav="prd"><span>PRD</span><span class="nav-count" id="cntPrd"></span></button>
        <button type="button" class="nav-btn" data-nav="wiki"><span>Codebase Wiki</span><span class="nav-count" id="cntWiki">0</span></button>
      </div>

      <div class="sidebar-notes-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>Your Notes</strong>
          <span class="gate-tag note" id="cntUserNotes">0</span>
        </div>
        <div style="color:var(--muted);font-size:11.5px;margin-bottom:8px;">Click a card in Roadmap, Tech Stack, ERD, or Kanban to write a correction.</div>
        <button type="button" class="btn-sm primary" id="copyAllNotesBtn" style="width:100%;">Copy All Notes for AI</button>
      </div>

      <div class="sidebar-foot" id="sidebarFoot"></div>
    </aside>
  </div>

  <div class="drawer-backdrop" id="drawerBackdrop">
    <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle">
      <div class="drawer-head">
        <div>
          <div class="ref-txt" id="drawerRef"></div>
          <h2 id="drawerTitle" style="margin:4px 0 0;font-size:17px;"></h2>
        </div>
        <button type="button" class="drawer-close" id="drawerClose">Close</button>
      </div>
      <div id="drawerBody"></div>
    </div>
  </div>

  <div class="design-modal-backdrop" id="designModalBackdrop">
    <div class="design-modal" role="dialog" aria-modal="true" aria-labelledby="designModalTitle">
      <div class="design-modal-head">
        <div>
          <div class="ref-txt" id="designModalMeta"></div>
          <strong id="designModalTitle" style="font-size:15px;"></strong>
        </div>
        <button type="button" class="drawer-close" id="designModalClose">Close</button>
      </div>
      <div class="design-modal-body" id="designModalBody"></div>
    </div>
  </div>

  <script id="studio-data" type="application/json">${safeJsonEmbed(payload)}</script>
  <script>
    let DATA = JSON.parse(document.getElementById("studio-data").textContent);
    const PROJECT_KEY = DATA.project || "default";
    const THEME_KEY = "fullstack-studio-theme";
    const SIDEBAR_KEY = "fullstack-studio-sidebar";
    const VIEW_KEY = "fullstack-studio-view::" + PROJECT_KEY;
    const DESIGN_SUBTAB_KEY = "fullstack-studio-design-subtab::" + PROJECT_KEY;
    const NOTES_KEY = "fullstack-studio-notes::" + PROJECT_KEY;
    const ROADMAP_POS_KEY = "fullstack-studio-pos-roadmap::" + PROJECT_KEY;
    const TECHSTACK_POS_KEY = "fullstack-studio-pos-techstack::" + PROJECT_KEY;
    const ERD_POS_KEY = "fullstack-studio-pos-erd::" + PROJECT_KEY;
    const KANBAN_STATE_KEY = "fullstack-studio-kanban-state::" + PROJECT_KEY;
    const AUTO_RELOAD_KEY = "fullstack-studio-auto-reload::" + PROJECT_KEY;

    const expandedFeatures = new Set();
    let currentView = "roadmap";
    let selectedFeatureId = null;
    let selectedPhaseFilter = "all";
    let selectedTechLayerId = null;
    let selectedErdTableId = null;
    let designSubTab = "screens";
    let activeWikiIndex = 0;
    let suppressNextClickUntil = 0;
    const canvasStates = {};

    function esc(s) {
      return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function loadJsonStore(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : fallback;
        return parsed && typeof parsed === "object" ? parsed : fallback;
      } catch {
        return fallback;
      }
    }

    function saveJsonStore(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
    }

    function loadNotes() { return loadJsonStore(NOTES_KEY, {}); }

    function saveNote(key, label, text) {
      const notes = loadNotes();
      const clean = String(text || "").trim();
      if (!clean) delete notes[key];
      else notes[key] = { label: label, text: clean, updatedAt: new Date().toISOString() };
      saveJsonStore(NOTES_KEY, notes);
      updateNoteCountUI();
    }

    function getNoteText(key) {
      const notes = loadNotes();
      return notes[key] ? notes[key].text : "";
    }

    function updateNoteCountUI() {
      const el = document.getElementById("cntUserNotes");
      if (el) el.textContent = String(Object.keys(loadNotes()).length);
    }

    function copyText(text, btn) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = prev; }, 1400);
      }
    }

    function noteEditorHtml(key, label) {
      const val = getNoteText(key);
      return '<div class="drawer-box" style="border-color:var(--note)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<strong>Your Comment Note</strong>' +
          '<span class="gate-tag note">' + (val ? "Saved" : "Optional") + '</span>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--muted);margin-top:4px;">Write a correction or fix request for this section, then copy it to the AI chat.</div>' +
        '<textarea class="drawer-textarea" id="drawerNoteInput" placeholder="Example: Add a shipping status column or change the phase order...">' + esc(val) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="btn-sm primary" id="drawerSaveNoteBtn">Save Note</button>' +
          '<button type="button" class="btn-sm" id="drawerCopyNoteBtn">Copy Correction for AI</button>' +
          (val ? '<button type="button" class="btn-sm" id="drawerDelNoteBtn">Delete</button>' : '') +
        '</div>' +
      '</div>';
    }

    function bindNoteEditor(key, label) {
      const input = document.getElementById("drawerNoteInput");
      const saveBtn = document.getElementById("drawerSaveNoteBtn");
      const copyBtn = document.getElementById("drawerCopyNoteBtn");
      const delBtn = document.getElementById("drawerDelNoteBtn");
      if (!input) return;
      saveBtn.addEventListener("click", () => {
        saveNote(key, label, input.value);
        saveBtn.textContent = "Saved!";
        rerenderCurrentView();
        setTimeout(() => { saveBtn.textContent = "Save Note"; }, 1200);
      });
      copyBtn.addEventListener("click", () => {
        saveNote(key, label, input.value);
        const msg = "[Correction " + label + "]: " + (input.value.trim() || "(Please clarify or fix this section)");
        copyText(msg, copyBtn);
        rerenderCurrentView();
      });
      if (delBtn) {
        delBtn.addEventListener("click", () => {
          input.value = "";
          saveNote(key, label, "");
          closeDrawer();
          rerenderCurrentView();
        });
      }
    }

    function applyTheme(choice) {
      const valid = ["system", "dark", "light"].includes(choice) ? choice : "system";
      document.documentElement.setAttribute("data-theme", valid);
      try { localStorage.setItem(THEME_KEY, valid); } catch {}
      document.querySelectorAll("#themeSwitch button").forEach((b) => {
        b.classList.toggle("active", b.dataset.themeChoice === valid);
      });
    }

    function initTheme() {
      let saved = "system";
      try { saved = localStorage.getItem(THEME_KEY) || "system"; } catch {}
      applyTheme(saved);
      document.querySelectorAll("#themeSwitch button").forEach((b) => {
        b.addEventListener("click", () => applyTheme(b.dataset.themeChoice));
      });
    }

    function applySidebar(collapsed) {
      const shell = document.getElementById("appShell");
      const btn = document.getElementById("sidebarToggle");
      shell.classList.toggle("sidebar-collapsed", collapsed);
      btn.classList.toggle("active", !collapsed);
      btn.textContent = collapsed ? "Panel +" : "Panel";
      try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); } catch {}
      setTimeout(redrawActiveCanvas, 220);
    }

    function initSidebarToggle() {
      let collapsed = false;
      try { collapsed = localStorage.getItem(SIDEBAR_KEY) === "1"; } catch {}
      applySidebar(collapsed);
      const toggle = () => {
        const next = !document.getElementById("appShell").classList.contains("sidebar-collapsed");
        applySidebar(next);
      };
      document.getElementById("sidebarToggle").addEventListener("click", toggle);
      document.getElementById("sidebarCollapseBtn").addEventListener("click", () => applySidebar(true));
      window.addEventListener("keydown", (e) => {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if (e.key === "]" || (e.key.toLowerCase() === "b" && (e.ctrlKey || e.metaKey))) {
          e.preventDefault();
          toggle();
        }
      });
    }

    function bindCanvas(name, viewportId, stageId, prefix, redrawFn, posKey) {
      const vp = document.getElementById(viewportId);
      const stage = document.getElementById(stageId);
      const state = { panX: 0, panY: 0, zoom: 1, redraw: redrawFn, stage: stage, vp: vp, posKey: posKey };
      canvasStates[name] = state;

      const apply = () => {
        stage.style.transform = "translate(" + state.panX + "px, " + state.panY + "px) scale(" + state.zoom + ")";
      };
      state.apply = apply;

      state.fit = () => {
        const vw = vp.clientWidth || 900;
        const vh = vp.clientHeight || 600;
        const sw = stage.scrollWidth || 1000;
        const sh = stage.scrollHeight || 600;
        const nextZoom = Math.min(1.08, Math.max(0.42, Number(Math.min((vw - 40) / sw, (vh - 40) / sh).toFixed(2))));
        state.zoom = nextZoom;
        state.panX = Math.max(12, Math.round((vw - sw * nextZoom) / 2));
        state.panY = 16;
        apply();
        requestAnimationFrame(() => redrawFn());
      };

      state.autoAlign = () => {
        try { localStorage.removeItem(posKey); } catch {}
        stage.classList.add("align-animating");
        stage.querySelectorAll("[data-drag-id]").forEach((el) => {
          el.style.transform = "translate(0px, 0px)";
        });
        state.panX = 0;
        state.panY = 0;
        state.zoom = 1;
        apply();
        requestAnimationFrame(() => redrawFn());
        setTimeout(() => {
          stage.classList.remove("align-animating");
          redrawFn();
        }, 310);
      };

      let dragging = false, sx = 0, sy = 0;
      vp.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target.closest("button, [data-drag-id], .node-card, .erd-table")) return;
        dragging = true;
        sx = e.clientX - state.panX;
        sy = e.clientY - state.panY;
        vp.classList.add("dragging");
      });
      window.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        state.panX = e.clientX - sx;
        state.panY = e.clientY - sy;
        apply();
      });
      window.addEventListener("mouseup", () => {
        if (!dragging) return;
        dragging = false;
        vp.classList.remove("dragging");
      });
      vp.addEventListener("wheel", (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        state.zoom = Math.min(1.65, Math.max(0.4, Number((state.zoom + delta).toFixed(2))));
        apply();
      }, { passive: false });

      document.getElementById(prefix + "ZoomIn").addEventListener("click", () => {
        state.zoom = Math.min(1.65, Number((state.zoom + 0.12).toFixed(2)));
        apply();
      });
      document.getElementById(prefix + "ZoomOut").addEventListener("click", () => {
        state.zoom = Math.max(0.4, Number((state.zoom - 0.12).toFixed(2)));
        apply();
      });
      const resetBtn = document.getElementById(prefix + "ZoomReset");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.panX = 0; state.panY = 0; state.zoom = 1;
          apply();
          requestAnimationFrame(() => redrawFn());
        });
      }
      document.getElementById(prefix + "ZoomFit").addEventListener("click", () => state.fit());
      document.getElementById(prefix + "AutoAlign").addEventListener("click", () => state.autoAlign());
    }

    function setupDraggableNodes(stageId, posKey, canvasName, redrawFn) {
      const stage = document.getElementById(stageId);
      if (!stage) return;
      const saved = loadJsonStore(posKey, {});

      stage.querySelectorAll("[data-drag-id]").forEach((el) => {
        el.classList.add("draggable-node");
        const id = el.dataset.dragId;
        const pos = saved[id] || { x: 0, y: 0 };
        el.style.transform = "translate(" + pos.x + "px, " + pos.y + "px)";

        el.addEventListener("mousedown", (e) => {
          if (e.button !== 0 || e.target.closest("button, a, input, textarea")) return;
          e.stopPropagation();
          const curMap = loadJsonStore(posKey, {});
          const base = curMap[id] || { x: 0, y: 0 };
          const startX = e.clientX;
          const startY = e.clientY;
          let moved = false;

          const onMove = (ev) => {
            const st = canvasStates[canvasName];
            const z = st ? st.zoom : 1;
            const dx = (ev.clientX - startX) / z;
            const dy = (ev.clientY - startY) / z;
            if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return;
            moved = true;
            el.classList.add("node-dragging");
            const nx = Math.round(base.x + dx);
            const ny = Math.round(base.y + dy);
            el.style.transform = "translate(" + nx + "px, " + ny + "px)";
            curMap[id] = { x: nx, y: ny };
            redrawFn();
          };

          const onUp = () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
            el.classList.remove("node-dragging");
            if (moved) {
              saveJsonStore(posKey, curMap);
              suppressNextClickUntil = Date.now() + 240;
              redrawFn();
            }
          };

          window.addEventListener("mousemove", onMove);
          window.addEventListener("mouseup", onUp);
        });
      });
    }

    function redrawActiveCanvas() {
      if (currentView === "roadmap") drawRoadmapWires();
      else if (currentView === "erd") drawErdWires();
      else if (currentView === "techstack") drawTechStackWires();
    }

    function ensureSvgMarker(id, active) {
      return '<marker id="' + id + '" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">' +
        '<path d="M 0 1 L 7 4 L 0 7 z" fill="' + (active ? "var(--wire-active)" : "var(--wire)") + '" />' +
      '</marker>';
    }

    /* ---------------- ROADMAP VIEW (DRAG & MOVE + AUTO ALIGN) ---------------- */
    function featureStatus(tasks) {
      if (!tasks.length) return { cls: "todo", label: "Not Started" };
      if (tasks.some((t) => t.status === "failed")) return { cls: "failed", label: "Blocked" };
      if (tasks.every((t) => t.status === "done")) return { cls: "done", label: "Done" };
      if (tasks.some((t) => t.status === "doing" || t.status === "done")) return { cls: "doing", label: "In Progress" };
      return { cls: "todo", label: "Not Started" };
    }

    function buildFeaturesList() {
      const map = new Map();
      for (const f of DATA.features) map.set(f.id, { ...f, tasks: [] });
      for (const t of DATA.tasks) {
        if (!map.has(t.feature)) map.set(t.feature, { id: t.feature, name: t.feature, phase: t.phase || 1, subFeatures: [], tasks: [] });
        map.get(t.feature).tasks.push(t);
      }
      return [...map.values()].sort((a, b) => (a.phase || 1) - (b.phase || 1));
    }

    function drawRoadmapWires() {
      const svg = document.getElementById("roadmapSvg");
      const stage = document.getElementById("roadmapStage");
      const rootEl = document.getElementById("rootNode");
      const st = canvasStates.roadmap;
      const z = st ? st.zoom : 1;
      if (!svg || !rootEl) {
        if (svg) svg.innerHTML = "";
        return;
      }
      const stageRect = stage.getBoundingClientRect();
      const inv = 1 / z;
      const relRect = (el) => {
        const r = el.getBoundingClientRect();
        return {
          left: (r.left - stageRect.left) * inv,
          right: (r.right - stageRect.left) * inv,
          midY: ((r.top + r.bottom) / 2 - stageRect.top) * inv,
        };
      };
      const bezier = (x1, y1, x2, y2, active, dim) => {
        const dx = Math.max(24, Math.abs(x2 - x1) * 0.48);
        const d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
        return '<path class="wire' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />' +
          '<path class="wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
      };

      let pathsHtml = "";
      const rootBox = relRect(rootEl);
      document.querySelectorAll(".feature-row").forEach((row) => {
        const fid = row.dataset.featureId;
        const isSel = selectedFeatureId === fid;
        const isDim = Boolean(selectedFeatureId && !isSel);
        const fNode = row.querySelector(".f-node");
        const sNode = row.querySelector(".s-node");
        const tNode = row.querySelector(".t-node");
        if (fNode) {
          const fb = relRect(fNode);
          pathsHtml += bezier(rootBox.right, rootBox.midY, fb.left, fb.midY, isSel, isDim);
          if (sNode) {
            const sb = relRect(sNode);
            pathsHtml += bezier(fb.right, fb.midY, sb.left, sb.midY, isSel, isDim);
            if (tNode) {
              const tb = relRect(tNode);
              pathsHtml += bezier(sb.right, sb.midY, tb.left, tb.midY, isSel, isDim);
            }
          }
        }
      });
      svg.innerHTML = pathsHtml;
    }

    function renderRoadmapPhaseBar(allFeatures) {
      const bar = document.getElementById("roadmapPhaseBar");
      const phases = [...new Set(allFeatures.map((f) => f.phase || 1))].sort((a, b) => a - b);
      const chips = ['<button type="button" class="phase-chip ' + (selectedPhaseFilter === "all" ? "active" : "") + '" data-phase="all">All Phases (' + allFeatures.length + ' features)</button>'];
      for (const p of phases) {
        const pf = allFeatures.filter((f) => (f.phase || 1) === p);
        const pt = pf.flatMap((f) => f.tasks);
        const st = featureStatus(pt);
        const done = pt.filter((t) => t.status === "done").length;
        chips.push('<button type="button" class="phase-chip ' + (String(p) === selectedPhaseFilter ? "active" : "") + '" data-phase="' + p + '">Phase ' + p + ' <span class="gate-tag ' + st.cls + '">' + done + '/' + pt.length + '</span></button>');
      }
      bar.innerHTML = '<div class="pill-row">' + chips.join("") + '</div>' +
        '<div class="brand-sub">Every card can be dragged freely and re-tidied with Auto Align</div>';
      bar.querySelectorAll("[data-phase]").forEach((b) => {
        b.addEventListener("click", () => {
          selectedPhaseFilter = b.dataset.phase;
          renderRoadmap();
        });
      });
    }

    function renderRoadmap() {
      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();
      const allFeatures = buildFeaturesList();
      renderRoadmapPhaseBar(allFeatures);

      const notes = loadNotes();
      const features = allFeatures.filter((f) => {
        if (selectedPhaseFilter !== "all" && String(f.phase || 1) !== selectedPhaseFilter) return false;
        if (!q) return true;
        if (f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || (f.description || "").toLowerCase().includes(q)) return true;
        if ((f.subFeatures || []).some((sf) => sf.toLowerCase().includes(q))) return true;
        return f.tasks.some((t) => t.title.toLowerCase().includes(q) || t.ref.toLowerCase().includes(q));
      });

      const doneTotal = DATA.tasks.filter((t) => t.status === "done").length;
      const pct = DATA.tasks.length ? Math.round((doneTotal / DATA.tasks.length) * 100) : 0;

      const rootHtml = '<div class="root-node" id="rootNode" data-drag-id="root">' +
        '<div class="title"><span class="dot ' + (pct === 100 && DATA.tasks.length ? "done" : "doing") + '"></span><span>' + esc(DATA.project) + '</span></div>' +
        '<div class="sub">Development Map · ' + doneTotal + '/' + DATA.tasks.length + ' tasks</div>' +
        '<div class="root-bar"><div style="width:' + pct + '%"></div></div>' +
      '</div>';

      const phaseIds = [...new Set(features.map((f) => f.phase || 1))].sort((a, b) => a - b);
      const groupsHtml = phaseIds.map((p) => {
        const pf = features.filter((f) => (f.phase || 1) === p);
        const pt = pf.flatMap((f) => f.tasks);
        const pDone = pt.filter((t) => t.status === "done").length;
        const pSt = featureStatus(pt);
        const layers = [...new Set(pt.map((t) => t.layer).filter(Boolean))];
        const layerBadges = layers.map((l) => {
          const lt = pt.filter((t) => t.layer === l);
          const ld = lt.filter((t) => t.status === "done").length;
          return '<span class="layer-mini">' + esc(l) + ' ' + ld + '/' + lt.length + '</span>';
        }).join("");

        const rowsHtml = pf.map((f) => {
          const st = featureStatus(f.tasks);
          const fDone = f.tasks.filter((t) => t.status === "done").length;
          const subItems = Array.isArray(f.subFeatures) && f.subFeatures.length ? f.subFeatures : f.tasks.map((t) => t.title);
          const isExpanded = expandedFeatures.has(f.id);
          const visibleSubs = isExpanded ? subItems : subItems.slice(0, 3);
          const visibleTasks = isExpanded ? f.tasks : f.tasks.slice(0, 3);
          const isSel = selectedFeatureId === f.id;
          const isDim = Boolean(selectedFeatureId && !isSel);
          const noteTxt = notes["roadmap:" + f.id] ? notes["roadmap:" + f.id].text : "";

          return '<div class="feature-row" data-feature-id="' + esc(f.id) + '">' +
            '<div class="node-card f-node ' + (isSel ? "selected" : "") + (isDim ? " dim" : "") + '" data-drag-id="f:' + esc(f.id) + '" data-select-feature="' + esc(f.id) + '">' +
              '<div class="node-head"><span class="node-title">' + esc(f.name) + '</span><span class="phase-pill">PHASE ' + esc(f.phase || 1) + '</span></div>' +
              '<div class="status-line"><span class="dot ' + st.cls + '"></span><span>' + st.label + ' · ' + fDone + '/' + f.tasks.length + ' tasks</span></div>' +
              (f.description ? '<div class="comment-snippet">' + esc(f.description) + '</div>' : '') +
              (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 48)) + '</div>' : '') +
            '</div>' +
            '<div class="node-card s-node' + (isDim ? " dim" : "") + '" data-drag-id="s:' + esc(f.id) + '">' +
              '<div class="sub-head"><span>SUB-FEATURES</span><span>' + subItems.length + '</span></div>' +
              '<div class="mini-list">' +
                (visibleSubs.length ? visibleSubs.map((sf) =>
                  '<button type="button" class="mini-item" data-jump-feature="' + esc(f.id) + '"><span class="dot todo"></span><span class="lbl">' + esc(sf) + '</span></button>'
                ).join("") : '<div class="brand-sub">No sub-features yet</div>') +
              '</div>' +
              (subItems.length > 3 ? '<button type="button" class="more-btn" data-toggle-expand="' + esc(f.id) + '">' + (isExpanded ? "Collapse" : "View all (" + subItems.length + ")") + '</button>' : '') +
            '</div>' +
            '<div class="node-card t-node' + (isDim ? " dim" : "") + '" data-drag-id="t:' + esc(f.id) + '">' +
              '<div class="sub-head"><span>TASKS</span><span>' + fDone + '/' + f.tasks.length + '</span></div>' +
              '<div class="mini-list">' +
                (visibleTasks.length ? visibleTasks.map((t) =>
                  '<button type="button" class="mini-item" data-open-task="' + esc(t.ref) + '"><span class="dot ' + esc(t.status) + '"></span><span class="lbl">' + esc(t.title) + '</span>' +
                  ((t.dependsOn && t.dependsOn.length) ? '<span class="dep-chip" title="Has dependencies">' + t.dependsOn.length + ' dep</span>' : '') + '</button>'
                ).join("") : '<div class="brand-sub">No tasks yet</div>') +
              '</div>' +
              (f.tasks.length > 3 ? '<button type="button" class="more-btn" data-toggle-expand="' + esc(f.id) + '">' + (isExpanded ? "Collapse" : "View all (" + f.tasks.length + ")") + '</button>' : '') +
            '</div>' +
          '</div>';
        }).join("");

        return '<div class="phase-group">' +
          '<div class="phase-group-head">' +
            '<div style="display:flex;align-items:center;gap:8px;"><strong>Phase ' + p + '</strong><span class="gate-tag ' + pSt.cls + '">' + pSt.label + ' (' + pDone + '/' + pt.length + ')</span></div>' +
            '<div class="layer-badges">' + layerBadges + '</div>' +
          '</div>' +
          '<div class="feature-rows">' + rowsHtml + '</div>' +
        '</div>';
      }).join("");

      const grid = document.getElementById("roadmapGrid");
      grid.innerHTML = rootHtml + '<div>' + (groupsHtml || '<div class="node-card">No features in this roadmap yet.</div>') + '</div>';

      setupDraggableNodes("roadmapStage", ROADMAP_POS_KEY, "roadmap", drawRoadmapWires);

      grid.querySelectorAll("[data-select-feature]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          e.stopPropagation();
          const fid = el.dataset.selectFeature;
          selectedFeatureId = fid;
          renderRoadmap();
          const feat = allFeatures.find((x) => x.id === fid);
          if (feat) openGenericDrawer({
            ref: "FEATURE · " + feat.id + " · Phase " + (feat.phase || 1),
            title: feat.name,
            comment: feat.description || "Core feature on the development roadmap.",
            noteKey: "roadmap:" + feat.id,
            noteLabel: "Roadmap Feature - " + feat.name,
            extraHtml: '<div class="drawer-box"><strong>Sub-features (' + (feat.subFeatures || []).length + '):</strong>' +
              ((feat.subFeatures && feat.subFeatures.length) ? '<ul style="margin:6px 0 0;padding-left:18px">' + feat.subFeatures.map((s) => '<li>' + esc(s) + '</li>').join("") + '</ul>' : '<p style="margin:6px 0 0">Not detailed yet.</p>') +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn-sm" id="drawerFeatKanban">Filter in Kanban</button></div>',
            onMount: () => {
              const b = document.getElementById("drawerFeatKanban");
              if (b) b.addEventListener("click", () => {
                closeDrawer();
                document.getElementById("filterFeature").value = feat.id;
                switchView("kanban");
              });
            }
          });
        });
      });
      grid.querySelectorAll("[data-jump-feature]").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          document.getElementById("filterFeature").value = el.dataset.jumpFeature;
          switchView("kanban");
        });
      });
      grid.querySelectorAll("[data-toggle-expand]").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          const fid = el.dataset.toggleExpand;
          if (expandedFeatures.has(fid)) expandedFeatures.delete(fid);
          else expandedFeatures.add(fid);
          renderRoadmap();
        });
      });
      grid.querySelectorAll("[data-open-task]").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          openTaskDrawer(el.dataset.openTask);
        });
      });

      requestAnimationFrame(drawRoadmapWires);
    }

    /* ---------------- TECH STACK VIEW (ICONS + ANIMATED CONNECTIONS) ---------------- */
    function techIcon(key) {
      const icons = {
        react: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2" fill="#61DAFB"/><g fill="none" stroke="#61DAFB" stroke-width="1.5"><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/></g></svg>',
        nextjs: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#000000" stroke="#ffffff" stroke-width="1"/><path d="M8.5 16.5V7.5L17.5 19" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/><path d="M15.5 7.5V13.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/></svg>',
        vite: '<svg viewBox="0 0 24 24"><path d="M21 4L12.3 20.5c-.2.4-.8.4-1 0L3 4c-.3-.5.2-1 .7-.9l8.3 1.7c.2 0 .4 0 .6 0L20.3 3.1c.5-.1 1 .4.7.9z" fill="#41D1FF"/><path d="M16.5 2.5L9.8 3.9c-.2 0-.4.2-.4.5l-.4 6.8c0 .3.3.6.6.5l1.9-.4c.4-.1.7.3.6.7l-.6 3c-.1.4.3.7.7.5l1.2-.4c.4-.1.7.2.6.6l-.9 4.2c-.1.3.4.5.5.2L20.5 7.2c.2-.3-.1-.7-.5-.6l-2.6.5c-.4.1-.7-.3-.6-.7l1.3-3.1c.2-.4-.2-.9-.6-.8z" fill="#FFEA83" stroke="#FFA800" stroke-width="0.4"/></svg>',
        tailwind: '<svg viewBox="0 0 24 24"><path fill="#38BDF8" d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.39 10.83 14.52 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.17 14.48 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.39 16.83 9.52 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.17 9.48 12 7 12z"/></svg>',
        typescript: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6"/><text x="12.5" y="17.5" font-size="9.5" font-weight="800" font-family="system-ui,sans-serif" fill="#ffffff" text-anchor="middle">TS</text></svg>',
        javascript: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3" fill="#F7DF1E"/><text x="13" y="17.5" font-size="9.5" font-weight="800" font-family="system-ui,sans-serif" fill="#111827" text-anchor="middle">JS</text></svg>',
        nodejs: '<svg viewBox="0 0 24 24"><path fill="#5FA04E" d="M12 2l9 5.2v9.6L12 22l-9-5.2V7.2L12 2z"/><path fill="#ffffff" d="M12 7.5a4.5 4.5 0 0 1 4.2 2.9h-2.1A2.5 2.5 0 0 0 12 9.4a2.6 2.6 0 1 0 0 5.2c1 0 1.8-.5 2.2-1.3h-2.2v-1.7h4.3c.1.4.2.8.2 1.2A4.5 4.5 0 1 1 12 7.5z"/></svg>',
        express: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4" fill="#1E293B" stroke="#94A3B8" stroke-width="1"/><text x="12" y="15.5" font-size="9.5" font-weight="700" font-family="ui-monospace,sans-serif" fill="#ffffff" text-anchor="middle">ex</text></svg>',
        rust: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#18181B" stroke="#E43717" stroke-width="2" stroke-dasharray="3.2 1.8"/><circle cx="12" cy="12" r="6.2" fill="#E43717"/><text x="12" y="15.2" font-size="9.5" font-weight="900" font-family="Georgia,serif" fill="#ffffff" text-anchor="middle">R</text></svg>',
        axum: '<svg viewBox="0 0 24 24"><polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#EA580C"/><path d="M7.5 16L12 7l4.5 9M9.3 13.5h5.4" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        tokio: '<svg viewBox="-2 -2 67 60"><g fill="currentColor"><path d="M12.6048 40.6949C13.4501 40.6949 14.1353 40.0096 14.1353 39.1643C14.1353 38.319 13.4501 37.6338 12.6048 37.6338C11.7595 37.6338 11.0742 38.319 11.0742 39.1643C11.0742 40.0096 11.7595 40.6949 12.6048 40.6949Z"/><path d="M31.512 48.6172C30.6117 48.6172 29.9814 49.3374 29.9814 50.1477C29.9814 51.0481 30.7017 51.6783 31.512 51.6783C32.4123 51.6783 33.0425 50.958 33.0425 50.1477C33.0425 49.2474 32.3223 48.6172 31.512 48.6172Z"/><path d="M31.512 7.65308C32.4123 7.65308 33.0425 6.93282 33.0425 6.12253C33.0425 5.31224 32.3223 4.50195 31.512 4.50195C30.6117 4.50195 29.9814 5.22221 29.9814 6.0325C29.9814 6.84279 30.6117 7.65308 31.512 7.65308Z"/><path d="M50.4182 18.6373C51.3186 18.6373 51.9488 17.917 51.9488 17.1067C51.9488 16.2964 51.2285 15.5762 50.4182 15.5762C49.608 15.5762 48.8877 16.2964 48.8877 17.1067C48.8877 17.917 49.5179 18.6373 50.4182 18.6373Z"/><path d="M12.6048 18.6365C13.5051 18.6365 14.1353 17.9162 14.1353 17.1059C14.1353 16.2956 13.5051 15.4854 12.6048 15.4854C11.7044 15.4854 11.0742 16.2056 11.0742 17.0159C11.0742 17.8262 11.7044 18.6365 12.6048 18.6365Z"/><path d="M50.4182 40.6949C51.2635 40.6949 51.9488 40.0096 51.9488 39.1643C51.9488 38.319 51.2635 37.6338 50.4182 37.6338C49.5729 37.6338 48.8877 38.319 48.8877 39.1643C48.8877 40.0096 49.5729 40.6949 50.4182 40.6949Z"/><path d="M31.512 26.5596C30.6117 26.5596 29.9814 27.2798 29.9814 28.0901C29.9814 28.9004 30.7017 29.6207 31.512 29.6207C32.4123 29.6207 33.0425 28.9004 33.0425 28.0901C33.0425 27.2798 32.3223 26.5596 31.512 26.5596Z"/><path d="M61.9421 27.0997H41.955H41.865C41.7749 26.0193 41.5048 24.9389 41.0547 23.9486L47.2669 20.3473L48.1672 19.8071L47.0868 18.0064L46.1865 18.5466L40.0643 22.1479C39.3441 21.1576 38.4437 20.2572 37.3633 19.537L37.5434 19.2669L47.627 1.98071L48.1672 1.08039L46.3666 0L45.8264 0.900322L35.7428 18.0965L35.5627 18.3666C34.5723 18.0064 33.582 17.7363 32.5016 17.5563V10.6238V9.63344H30.4309V10.6238V17.5563C29.3505 17.6463 28.2701 17.9164 27.3698 18.3666L27.0997 18.0965L17.1061 0.900322L16.5659 0L14.7653 1.08039L15.3055 1.98071L25.299 19.1769L25.4791 19.4469C24.4887 20.1672 23.5884 21.0675 22.8682 22.0579L16.746 18.4566L15.8457 17.9164L14.7653 19.717L15.6656 20.2572L21.8778 23.8585C21.4277 24.8489 21.1576 25.9293 21.0675 27.0096H20.9775H1.08039H0V29.0804H1.08039H20.9775H21.0675C21.1576 30.1608 21.4277 31.2412 21.8778 32.2315L15.6656 35.8328L14.7653 36.373L15.8457 38.1736L16.746 37.6334L22.8682 34.0322C23.4984 34.9325 24.2187 35.6527 25.0289 36.283L24.7588 36.6431L14.8553 54.0193L14.3151 54.9196L16.1158 56L16.656 55.0997L26.6495 37.9035L26.8296 37.5434C27.91 38.0836 29.0804 38.4437 30.4309 38.5338V45.3762V46.4566H32.5016V45.3762V38.5338C33.8521 38.4437 35.0225 37.9936 36.1929 37.4534L36.373 37.7235L46.4566 55.0096L46.9968 55.91L48.7974 54.8296L48.2572 53.9293L38.2637 36.7331L38.0836 36.373C38.8939 35.7428 39.6142 35.0225 40.1543 34.2122L46.2765 37.8135L47.1769 38.3537L48.2572 36.5531L47.3569 36.0129L41.1447 32.4116C41.5949 31.4212 41.865 30.3408 41.955 29.2605H42.045H61.9421H63.0225V27.0997H61.9421ZM31.5113 36.373C26.9196 36.373 23.2283 32.6817 23.2283 28.09C23.2283 23.4984 26.9196 19.8071 31.5113 19.8071C36.1029 19.8071 39.7942 23.4984 39.7942 28.09C39.7942 32.6817 36.0129 36.373 31.5113 36.373Z"/></g></svg>',
        laravel: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#FF2D20" stroke-width="1.8" stroke-linejoin="round" d="M3.5 6.5l4.2-2.4 4.2 2.4v5l-4.2 2.4-4.2-2.4z"/><path fill="none" stroke="#FF2D20" stroke-width="1.8" stroke-linejoin="round" d="M12.5 11.5l4-2.3 4 2.3v5l-4 2.3-4-2.3z"/><path fill="none" stroke="#FF2D20" stroke-width="1.8" stroke-linejoin="round" d="M7.7 13.9l4.8-2.4v5l-4.2 2.4-4.2-2.4"/></svg>',
        postgres: '<svg viewBox="0 0 24 24"><path fill="#336791" d="M17.2 4.3c-1.7-1.1-3.8-.7-5.2.3-1.4-1-3.5-1.4-5.2-.3C4.4 5.9 4 9.7 5.5 13c.8 1.8 2.2 3.1 3.7 3.4-.2 1.8.3 3.7 1.8 4.4 1.3.6 2.8.1 3.5-1.1.4-.7.5-1.7.3-2.9 1.6-.3 3.1-1.7 3.9-3.8 1.4-3.4.9-7.1-1.5-8.7z"/><circle cx="9.2" cy="9.2" r="1.1" fill="#ffffff"/><circle cx="14.8" cy="9.2" r="1.1" fill="#ffffff"/><path d="M12 13v5.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/></svg>',
        mysql: '<svg viewBox="0 0 24 24"><path fill="#00758F" d="M4 17c3-6 7.5-10 13-11.5-1.8 2.6-2 5.2-.4 7.7 1 1.6 2.3 2.5 3.4 2.8-2.6.3-4.8-.6-6.5-2.1-1.8 1.5-4.3 2.7-9.5 3.1z"/><path fill="#F29111" d="M14.5 18.5c2.2 0 4.5-.8 6.5-2.2-1.8 2.3-4.6 3.5-7.6 3.5-3.2 0-6.2-1.4-8.4-3.3 2.8 1.3 6.2 2 9.5 2z"/></svg>',
        sqlite: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2.5" fill="#0F80CC"/><path fill="#86D4FF" d="M7 18c2-5.5 6.2-10 11.5-12-2.2 3.6-4.5 7.4-6.2 12H7z"/></svg>',
        sqlx: '<svg viewBox="0 0 24 24"><ellipse cx="11" cy="6.5" rx="6.5" ry="2.5" fill="#2563EB"/><path d="M4.5 6.5v10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-10" fill="#1D4ED8" stroke="#93C5FD" stroke-width="1"/><path d="M18 8l-3 5h3l-2 5 5-6h-3l2-4z" fill="#10B981"/></svg>',
        drizzle: '<svg viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#111827" stroke="#334155" stroke-width="1"/><path d="M7.5 16l2.5-8M11.5 17.5l2.5-10M15.5 15l2-6.5" stroke="#C5F74F" stroke-width="2.3" stroke-linecap="round"/></svg>',
        prisma: '<svg viewBox="0 0 24 24"><path fill="#5A67D8" d="M12.3 2.4c-.4-.7-1.4-.7-1.8 0L3.4 15.8c-.3.6 0 1.3.6 1.6l7.5 3.8c.4.2.9.2 1.3 0l7.4-4c.6-.3.9-1 .6-1.6L12.3 2.4z"/><path fill="#A3BFFA" d="M12 4.5l6.2 11.4-6.2 3.3V4.5z"/></svg>',
        api: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#6BA539"/><text x="12" y="15.2" font-size="9.5" font-weight="800" font-family="ui-monospace,sans-serif" fill="#ffffff" text-anchor="middle">{..}</text></svg>',
        auth: '<svg viewBox="0 0 24 24"><path fill="#F59E0B" d="M12 2.5L4 6v5.5c0 5 3.4 9.3 8 10.5 4.6-1.2 8-5.5 8-10.5V6l-8-3.5z"/><rect x="8.5" y="11" width="7" height="5.5" rx="1.2" fill="#111827"/><path d="M10 11V9.2a2 2 0 0 1 4 0V11" fill="none" stroke="#111827" stroke-width="1.6"/></svg>',
        query: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#FF4154"/><path d="M7 13.5c1.5-3.5 3.5-5 5-5s3.5 1.5 5 5M8.5 16c1.5-2 5.5-2 7 0" fill="none" stroke="#FFD94A" stroke-width="2" stroke-linecap="round"/></svg>',
        zod: '<svg viewBox="0 0 24 24"><path fill="#3068B7" d="M12 2.5l9 5v9l-9 5-9-5v-9l9-5z"/><path d="M8 8.5h8l-8 7h8" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        vitest: '<svg viewBox="0 0 24 24"><path fill="#729B1B" d="M4 5l8 16 8-16h-4l-4 8.5L8 5H4z"/><path fill="#FCC72B" d="M13.5 3l-4 7.5h3.2L11 17l6-8.5h-3.3L16 3h-2.5z"/></svg>',
        k6: '<svg viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#7D64FF"/><text x="12" y="15.8" font-size="9.8" font-weight="800" font-family="system-ui,sans-serif" fill="#ffffff" text-anchor="middle">k6</text></svg>',
        docker: '<svg viewBox="0 0 24 24"><g fill="#2496ED"><rect x="5" y="9" width="2.7" height="2.4" rx="0.3"/><rect x="8.3" y="9" width="2.7" height="2.4" rx="0.3"/><rect x="11.6" y="9" width="2.7" height="2.4" rx="0.3"/><rect x="8.3" y="6" width="2.7" height="2.4" rx="0.3"/><rect x="11.6" y="6" width="2.7" height="2.4" rx="0.3"/><path d="M2.5 12.6h16.2c1.2 0 2.2-.8 2.5-1.9-.9-.6-2-.4-2.6.2-.2-.9-.9-1.7-1.7-2.2-.5.8-.7 1.8-.3 2.7H2.5c-.3 3.7 2.2 7.1 6.7 7.6 5.2.6 9.8-2.3 11.4-6.4H2.5z"/></g></svg>',
        cloudflare: '<svg viewBox="0 0 24 24"><path fill="#F38020" d="M16.8 17.5H6.2a3.7 3.7 0 0 1-.5-7.3A5.2 5.2 0 0 1 15.8 8a4.2 4.2 0 0 1 1 9.5z"/><path fill="#FAAD3F" d="M17.5 17.5h2.2a2.5 2.5 0 0 0 .3-4.9 3.3 3.3 0 0 0-3.1-2.1c-.4 0-.8.1-1.2.2l1.8 6.8z"/></svg>',
        github: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#181717" stroke="#ffffff" stroke-width="0.8"/><path fill="#ffffff" d="M12 4.8a7.2 7.2 0 0 0-2.28 14.03c.36.07.49-.16.49-.35v-1.22c-2 .43-2.42-.96-2.42-.96-.33-.83-.8-1.05-.8-1.05-.65-.45.05-.44.05-.44.72.05 1.1.74 1.1.74.64 1.1 1.68.78 2.09.6.07-.47.25-.78.46-.96-1.6-.18-3.28-.8-3.28-3.56 0-.79.28-1.43.74-1.93-.08-.18-.32-.92.07-1.91 0 0 .6-.19 1.98.74a6.8 6.8 0 0 1 3.6 0c1.38-.93 1.98-.74 1.98-.74.39.99.15 1.73.07 1.91.46.5.74 1.14.74 1.93 0 2.77-1.68 3.38-3.29 3.55.26.22.49.66.49 1.33v1.97c0 .19.13.42.5.35A7.2 7.2 0 0 0 12 4.8z"/></svg>',
        android: '<svg viewBox="0 0 24 24"><path fill="#3DDC84" d="M6 10.5c0-2.9 2.7-5.2 6-5.2s6 2.3 6 5.2v6.2c0 .7-.6 1.3-1.3 1.3H7.3c-.7 0-1.3-.6-1.3-1.3v-6.2z"/><path stroke="#3DDC84" stroke-width="1.5" stroke-linecap="round" d="M8.5 6L6.8 3.5M15.5 6l1.7-2.5"/><circle cx="9.6" cy="9.2" r="0.9" fill="#ffffff"/><circle cx="14.4" cy="9.2" r="0.9" fill="#ffffff"/></svg>',
        chrome: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#FBBC05"/><path fill="#EA4335" d="M12 2.5A9.5 9.5 0 0 0 3.9 7.1l4.1 7.1A4 4 0 0 1 12 8h8.6A9.5 9.5 0 0 0 12 2.5z"/><path fill="#34A853" d="M3.9 7.1A9.5 9.5 0 0 0 12 21.5l4.1-7.1A4 4 0 0 1 8 14.2L3.9 7.1z"/><circle cx="12" cy="12" r="4.2" fill="#ffffff"/><circle cx="12" cy="12" r="3.2" fill="#4285F4"/></svg>',
        indexeddb: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="7.5" ry="2.6" fill="#38BDF8"/><path fill="#0284C7" d="M4.5 6v5.2c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6V6c0 1.4-3.4 2.6-7.5 2.6S4.5 7.4 4.5 6z"/><path fill="#0369A1" d="M4.5 11.8v5.6c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6v-5.6c0 1.4-3.4 2.6-7.5 2.6s-7.5-1.2-7.5-2.6z"/></svg>',
        pwa: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3.5" fill="#5A0FC8"/><text x="12" y="14.5" font-size="6.8" font-weight="800" font-family="system-ui,sans-serif" fill="#ffffff" text-anchor="middle">PWA</text></svg>',
        default: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="#3B82F6"/><path d="M8 8h8v8H8z" fill="#ffffff" opacity="0.85"/></svg>',
      };
      return icons[key] || icons.default;
    }

    function drawTechStackWires() {
      const svg = document.getElementById("techStackSvg");
      const stage = document.getElementById("techStackStage");
      const ts = DATA.techStack || { connections: [] };
      const st = canvasStates.techstack;
      const z = st ? st.zoom : 1;
      if (!svg || !stage) return;
      const stageRect = stage.getBoundingClientRect();
      const inv = 1 / z;
      const portRect = (id) => {
        const node = stage.querySelector('[data-ts-layer="' + id + '"]');
        if (!node) return null;
        const pIn = node.querySelector(".n8n-port.in");
        const pOut = node.querySelector(".n8n-port.out");
        const rNode = node.getBoundingClientRect();
        const rIn = (pIn || node).getBoundingClientRect();
        const rOut = (pOut || node).getBoundingClientRect();
        return {
          inX: ((pIn ? (rIn.left + rIn.right) / 2 : rNode.left) - stageRect.left) * inv,
          inY: ((rNode.top + rNode.bottom) / 2 - stageRect.top) * inv,
          outX: ((pOut ? (rOut.left + rOut.right) / 2 : rNode.right) - stageRect.left) * inv,
          outY: ((rNode.top + rNode.bottom) / 2 - stageRect.top) * inv,
        };
      };

      let html = "<defs>" + ensureSvgMarker("tsArrow", false) + ensureSvgMarker("tsArrowActive", true) + "</defs>";
      for (const c of ts.connections || []) {
        const a = portRect(c.from);
        const b = portRect(c.to);
        if (!a || !b) continue;
        const active = selectedTechLayerId && (c.from === selectedTechLayerId || c.to === selectedTechLayerId);
        const dim = selectedTechLayerId && !active;

        const x1 = a.outX;
        const y1 = a.outY;
        const x2 = b.inX - 3;
        const y2 = b.inY;
        const dx = Math.max(42, Math.abs(x2 - x1) * 0.48);
        const d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
        const marker = active ? "url(#tsArrowActive)" : "url(#tsArrow)";
        html += '<path class="ts-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
        html += '<path class="ts-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" marker-end="' + marker + '" d="' + d + '" />';
        if (c.label) {
          const lx = (x1 + x2) / 2;
          const ly = (y1 + y2) / 2 - 11;
          const w = Math.max(54, c.label.length * 6.5 + 14);
          html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 9) + '" width="' + w + '" height="18"></rect>';
          html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(c.label) + '</text>';
        }
      }
      svg.innerHTML = html;
    }

    function renderTechStackView() {
      const bar = document.getElementById("techStackBar");
      const colsEl = document.getElementById("techStackCols");
      const ts = DATA.techStack || { summary: "", layers: [], connections: [] };
      const layers = ts.layers || [];
      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();
      const notes = loadNotes();

      bar.innerHTML = '<div class="pill-row">' +
        '<span class="gate-tag done">' + layers.length + ' nodes · ' + (ts.connections || []).length + ' active connections</span>' +
        '<span class="brand-sub">' + esc(ts.summary || "Click a node for technology details and its relationships.") + '</span>' +
      '</div>' +
      '<div class="pill-row">' +
        (selectedTechLayerId ? '<button type="button" class="btn-sm" id="tsResetSel">Show All</button>' : '') +
      '</div>';

      const resetBtn = document.getElementById("tsResetSel");
      if (resetBtn) resetBtn.addEventListener("click", () => { selectedTechLayerId = null; renderTechStackView(); });

      const connected = new Set();
      if (selectedTechLayerId) {
        connected.add(selectedTechLayerId);
        for (const c of ts.connections || []) {
          if (c.from === selectedTechLayerId) connected.add(c.to);
          if (c.to === selectedTechLayerId) connected.add(c.from);
        }
      }

      const filtered = layers.filter((l) => {
        if (!q) return true;
        if ((l.title + " " + (l.subtitle || "") + " " + (l.description || "")).toLowerCase().includes(q)) return true;
        return (l.items || []).some((it) => (it.name + " " + (it.role || "")).toLowerCase().includes(q));
      });

      const accentFallback = {
        frontend: "#38bdf8",
        api: "#a855f7",
        "api-auth": "#a855f7",
        auth: "#f59e0b",
        backend: "#6366f1",
        database: "#10b981",
        "deploy-testing": "#f43f5e",
        deploy: "#f43f5e",
        "integration-testing": "#14b8a6",
      };

      const colNums = [...new Set(filtered.map((l) => l.col || 1))].sort((a, b) => a - b);
      const minCol = colNums.length ? colNums[0] : 1;
      const maxCol = colNums.length ? colNums[colNums.length - 1] : 1;

      colsEl.innerHTML = colNums.map((cNum) => {
        const colLayers = filtered.filter((l) => (l.col || 1) === cNum).sort((a, b) => (a.row || 1) - (b.row || 1));
        return '<div class="n8n-col">' + colLayers.map((l) => {
          const isSel = selectedTechLayerId === l.id;
          const isDim = Boolean(selectedTechLayerId && !connected.has(l.id));
          const noteTxt = notes["techstack:" + l.id] ? notes["techstack:" + l.id].text : "";
          const nc = l.accent || accentFallback[l.id] || "#3b82f6";
          const leadIcon = (l.items && l.items[0] && l.items[0].icon) ? l.items[0].icon : "default";
          const pillsHtml = (l.items || []).map((it) =>
            '<span class="n8n-pill" title="' + esc(it.role || "") + '">' + techIcon(it.icon) + '<span>' + esc(it.name) + '</span></span>'
          ).join("");

          return '<article class="n8n-node' + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '" style="--nc:' + esc(nc) + ';" data-drag-id="ts:' + esc(l.id) + '" data-ts-layer="' + esc(l.id) + '">' +
            (cNum > minCol ? '<span class="n8n-port in"></span>' : '') +
            (cNum < maxCol ? '<span class="n8n-port out"></span>' : '') +
            '<div class="n8n-top">' +
              '<div class="n8n-icon-box">' + techIcon(leadIcon) + '</div>' +
              '<div><div class="n8n-sub">' + esc(l.subtitle || "Node") + '</div><div class="n8n-title">' + esc(l.title) + '</div></div>' +
            '</div>' +
            '<div class="n8n-pills">' + pillsHtml + '</div>' +
            (l.description ? '<div class="n8n-explain">' + esc(l.description) + '</div>' : '') +
            (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 44)) + '</div>' : '') +
          '</article>';
        }).join("") + '</div>';
      }).join("") || '<div class="node-card">No matching tech stack nodes.</div>';

      setupDraggableNodes("techStackStage", TECHSTACK_POS_KEY, "techstack", drawTechStackWires);

      colsEl.querySelectorAll("[data-ts-layer]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          e.stopPropagation();
          const lid = el.dataset.tsLayer;
          selectedTechLayerId = lid;
          renderTechStackView();
          const layer = layers.find((x) => x.id === lid);
          if (!layer) return;
          const rels = (ts.connections || []).filter((c) => c.from === lid || c.to === lid);
          openGenericDrawer({
            ref: "TECH STACK NODE · " + (layer.subtitle || layer.id).toUpperCase(),
            title: layer.title,
            comment: layer.description || "Application architecture node.",
            noteKey: "techstack:" + layer.id,
            noteLabel: "Tech Stack - " + layer.title,
            extraHtml:
              '<div class="drawer-box"><strong>Tools &amp; Technologies (' + (layer.items || []).length + '):</strong>' +
                '<div class="ts-items" style="margin-top:8px;">' +
                  (layer.items || []).map((it) => '<div class="ts-item"><div class="ts-icon">' + techIcon(it.icon) + '</div><div><div class="ts-item-name">' + esc(it.name) + '</div><div class="ts-item-role">' + esc(it.role || "") + '</div></div></div>').join("") +
                '</div>' +
              '</div>' +
              '<div class="drawer-box"><strong>Node Relationships (' + rels.length + '):</strong>' +
                (rels.length ? '<ul style="margin:6px 0 0;padding-left:18px">' + rels.map((c) =>
                  '<li><strong>' + esc(c.from) + ' &rarr; ' + esc(c.to) + '</strong> (' + esc(c.label) + ')' +
                  (c.description ? '<div style="font-size:12px;color:var(--muted)">' + esc(c.description) + '</div>' : '') + '</li>'
                ).join("") + '</ul>' : '<p style="margin:6px 0 0">No connections recorded.</p>') +
              '</div>'
          });
        });
      });

      requestAnimationFrame(drawTechStackWires);
    }

    /* ---------------- ERD VIEW (MINIMAL HEADERS + CLUSTER COLORS + ANIMATED RELATIONS) ---------------- */
    function computeErdClusters(tables, relations) {
      const palette = ["#38bdf8", "#10b981", "#a855f7", "#f59e0b", "#ec4899", "#6366f1"];
      const adj = new Map();
      for (const t of tables) adj.set(t.id, new Set());
      for (const r of relations) {
        if (!adj.has(r.from)) adj.set(r.from, new Set());
        if (!adj.has(r.to)) adj.set(r.to, new Set());
        adj.get(r.from).add(r.to);
        adj.get(r.to).add(r.from);
      }
      const colors = new Map();
      const visited = new Set();
      let clusterIdx = 0;
      for (const t of tables) {
        if (visited.has(t.id)) continue;
        const queue = [t.id];
        const comp = [];
        visited.add(t.id);
        while (queue.length) {
          const cur = queue.shift();
          comp.push(cur);
          for (const nxt of adj.get(cur) || []) {
            if (!visited.has(nxt)) {
              visited.add(nxt);
              queue.push(nxt);
            }
          }
        }
        const color = comp.length > 1 ? palette[clusterIdx++ % palette.length] : null;
        for (const id of comp) colors.set(id, color);
      }
      return colors;
    }

    function drawErdWires() {
      const svg = document.getElementById("erdSvg");
      const stage = document.getElementById("erdStage");
      const erd = DATA.erdData || { tables: [], relations: [] };
      const st = canvasStates.erd;
      const z = st ? st.zoom : 1;
      if (!svg || !(erd.tables || []).length) {
        if (svg) svg.innerHTML = "";
        return;
      }
      const clusterColors = computeErdClusters(erd.tables || [], erd.relations || []);
      const stageRect = stage.getBoundingClientRect();
      const inv = 1 / z;
      const tblRect = (id) => {
        const el = stage.querySelector('[data-erd-table="' + id + '"]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          left: (r.left - stageRect.left) * inv,
          right: (r.right - stageRect.left) * inv,
          midY: ((r.top + r.bottom) / 2 - stageRect.top) * inv,
        };
      };

      let html = "<defs>" + ensureSvgMarker("erdArrow", false) + ensureSvgMarker("erdArrowActive", true) + "</defs>";
      for (const rel of erd.relations || []) {
        const a = tblRect(rel.from);
        const b = tblRect(rel.to);
        if (!a || !b) continue;
        const active = selectedErdTableId && (rel.from === selectedErdTableId || rel.to === selectedErdTableId);
        const dim = selectedErdTableId && !active;
        const relColor = clusterColors.get(rel.from) || clusterColors.get(rel.to) || "var(--accent)";
        const goRight = b.left >= a.right - 10;
        const x1 = goRight ? a.right : a.left;
        const x2 = goRight ? b.left - 3 : b.right + 3;
        const y1 = a.midY;
        const y2 = b.midY;
        const dx = Math.max(36, Math.abs(x2 - x1) * 0.45);
        const cx1 = goRight ? x1 + dx : x1 - dx;
        const cx2 = goRight ? x2 - dx : x2 + dx;
        const d = "M " + x1 + " " + y1 + " C " + cx1 + " " + y1 + ", " + cx2 + " " + y2 + ", " + x2 + " " + y2;
        const marker = active ? "url(#erdArrowActive)" : "url(#erdArrow)";
        html += '<path class="erd-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
        html += '<path class="erd-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" style="stroke:' + esc(relColor) + '" marker-end="' + marker + '" d="' + d + '" />';
        html += '<circle class="erd-port-dot" style="stroke:' + esc(relColor) + '" cx="' + x1 + '" cy="' + y1 + '" r="4"></circle>';
        const tag = (rel.cardinality || "1:N") + (rel.label ? " · " + rel.label : "");
        const lx = (x1 + x2) / 2;
        const ly = (y1 + y2) / 2 - 11;
        const w = Math.max(48, tag.length * 6.3 + 14);
        html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 9) + '" width="' + w + '" height="18"></rect>';
        html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(tag) + '</text>';
      }
      svg.innerHTML = html;
    }

    function openErdTableDrawer(tid) {
      const erd = DATA.erdData || { engine: "", tables: [], relations: [] };
      const tbl = (erd.tables || []).find((x) => x.id === tid);
      if (!tbl) return;
      const rels = (erd.relations || []).filter((r) => r.from === tid || r.to === tid);
      const colListHtml = (tbl.columns || []).map((c) =>
        '<li style="margin-bottom:6px;"><code>' + esc(c.name) + '</code> (' + esc(c.type) + ')' +
        (c.pk ? ' <strong>[Primary Key]</strong>' : '') +
        (c.fk ? ' <strong>[Linked to ' + esc(c.fk) + ']</strong>' : '') +
        (c.comment ? '<div style="font-size:12px;color:var(--muted)">' + esc(c.comment) + '</div>' : '') + '</li>'
      ).join("");
      const relListHtml = rels.length
        ? '<ul style="margin:6px 0 0;padding-left:18px">' + rels.map((r) =>
            '<li><strong>' + esc(r.from) + ' &rarr; ' + esc(r.to) + ' (' + esc(r.cardinality || "1:N") + ')</strong>' +
            (r.comment ? '<div style="font-size:12px;color:var(--muted)">' + esc(r.comment) + '</div>' : '') + '</li>'
          ).join("") + '</ul>'
        : '<p style="margin:6px 0 0">No relations recorded yet.</p>';

      openGenericDrawer({
        ref: "ERD TABLE · " + (erd.engine || "RDBMS"),
        title: tbl.name + (tbl.label ? " — " + tbl.label : ""),
        comment: tbl.comment || "No table description yet.",
        noteKey: "erd:" + tbl.id,
        noteLabel: "ERD Table - " + tbl.name,
        extraHtml: '<div class="drawer-box"><strong>Columns &amp; Purpose:</strong><ul style="margin:6px 0 0;padding-left:18px">' + colListHtml + '</ul></div>' +
          '<div class="drawer-box"><strong>Table Relations:</strong>' + relListHtml + '</div>'
      });
    }

    function renderErdView() {
      const erd = DATA.erdData || { engine: "", engineReason: "", tables: [], relations: [] };
      const bar = document.getElementById("erdBar");
      const colsEl = document.getElementById("erdCols");
      const tables = erd.tables || [];

      bar.innerHTML = '<div class="pill-row">' +
        '<span class="gate-tag done">RDBMS: ' + esc(erd.engine || "Not selected") + '</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-pk">PK</span> Primary Key</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-fk">FK</span> Table Link</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-uq">UQ</span> Unique Value</span>' +
        '<span class="erd-legend-chip">1:N = One to Many</span>' +
      '</div>' +
      '<div class="pill-row">' +
        '<span class="brand-sub">' + tables.length + ' tables · ' + (erd.relations || []).length + ' relations</span>' +
        (selectedErdTableId ? '<button type="button" class="btn-sm" id="erdResetSel">All Tables</button>' : '') +
      '</div>';

      const erdReset = document.getElementById("erdResetSel");
      if (erdReset) erdReset.addEventListener("click", () => { selectedErdTableId = null; renderErdView(); });

      if (!tables.length) {
        colsEl.innerHTML = '<div class="node-card">No tables in .studio/erd.json yet. Design the RDBMS tables in Stage 1/3.</div>';
        drawErdWires();
        return;
      }

      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();
      const notes = loadNotes();
      const related = new Set();
      if (selectedErdTableId) {
        related.add(selectedErdTableId);
        for (const r of erd.relations || []) {
          if (r.from === selectedErdTableId) related.add(r.to);
          if (r.to === selectedErdTableId) related.add(r.from);
        }
      }

      const filteredTables = tables.filter((t) => {
        if (!q) return true;
        if ((t.name + " " + (t.label || "") + " " + (t.comment || "")).toLowerCase().includes(q)) return true;
        return (t.columns || []).some((c) => (c.name + " " + (c.comment || "")).toLowerCase().includes(q));
      });

      const clusterColors = computeErdClusters(tables, erd.relations || []);
      const tableIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18M9 10v10"/></svg>';

      const colNums = [...new Set(filteredTables.map((t) => t.col || 1))].sort((a, b) => a - b);
      colsEl.innerHTML = colNums.map((cNum) => {
        const list = filteredTables.filter((t) => (t.col || 1) === cNum).sort((a, b) => (a.row || 1) - (b.row || 1));
        return '<div class="erd-col">' + list.map((t) => {
          const tc = clusterColors.get(t.id);
          const isIso = !tc;
          const isSel = selectedErdTableId === t.id;
          const isDim = Boolean(selectedErdTableId && !related.has(t.id));
          const hasNote = Boolean(notes["erd:" + t.id] && notes["erd:" + t.id].text);
          const rowsHtml = (t.columns || []).map((c) => {
            const badge = c.pk ? '<span class="key-badge key-pk">PK</span>'
              : c.fk ? '<span class="key-badge key-fk">FK</span>'
              : c.unique ? '<span class="key-badge key-uq">UQ</span>' : '';
            return '<div class="erd-row" title="' + esc(c.comment || "") + '">' +
              '<div class="erd-col-left">' + badge + '<span class="erd-col-name">' + esc(c.name) + (c.nullable ? '?' : '') + '</span></div>' +
              '<span class="erd-type-pill">' + esc(c.type) + '</span>' +
            '</div>';
          }).join("");

          return '<article class="erd-table' + (isIso ? " isolated" : "") + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '"' + (tc ? ' style="--tc:' + esc(tc) + ';"' : '') + ' data-drag-id="erd:' + esc(t.id) + '" data-erd-table="' + esc(t.id) + '">' +
            '<div class="erd-head">' +
              '<div class="erd-head-left"><div class="erd-tbl-ico">' + tableIconSvg + '</div><div class="erd-name">' + esc(t.name) + '</div></div>' +
              '<div style="display:flex;align-items:center;gap:4px;">' +
                (hasNote ? '<span class="gate-tag note" title="You have a note">!</span>' : '') +
                '<span class="gate-tag">' + (t.columns || []).length + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="erd-rows">' + rowsHtml + '</div>' +
          '</article>';
        }).join("") + '</div>';
      }).join("");

      setupDraggableNodes("erdStage", ERD_POS_KEY, "erd", drawErdWires);

      colsEl.querySelectorAll("[data-erd-table]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          e.stopPropagation();
          const tid = el.dataset.erdTable;
          selectedErdTableId = tid;
          renderErdView();
          openErdTableDrawer(tid);
        });
      });

      requestAnimationFrame(drawErdWires);
    }

    /* ---------------- KANBAN VIEW (ANIMATIONS, LIVE SUBAGENT MONITOR & AUTO-RETRY FAILED) ---------------- */
    function formatElapsed(iso) {
      if (!iso) return "00:00";
      const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
      if (!Number.isFinite(diffSec)) return "00:00";
      const hrs = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      const secs = diffSec % 60;
      const pad = (n) => String(n).padStart(2, "0");
      return hrs > 0 ? pad(hrs) + ":" + pad(mins) + ":" + pad(secs) : pad(mins) + ":" + pad(secs);
    }

    function tickWorkerTimers() {
      document.querySelectorAll(".worker-timer[data-started-at]").forEach((el) => {
        el.textContent = formatElapsed(el.dataset.startedAt);
      });
    }

    function renderSubagentMonitor() {
      const box = document.getElementById("subagentMonitor");
      if (!box) return;
      const isLiveHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
      const doing = DATA.tasks.filter((t) => t.status === "doing");
      if (!doing.length) {
        box.innerHTML =
          '<div class="subagent-idle">' +
            '<span><strong>Live Subagent Monitor:</strong> No active workers right now. Run <code>node studio.mjs next --parallel</code> to dispatch independent tasks concurrently.</span>' +
            '<span class="gate-tag ' + (isLiveHttp ? "done" : "") + '">' + (isLiveHttp ? "Real-Time SSE Ready" : "Static File Mode") + '</span>' +
          '</div>';
        return;
      }
      box.innerHTML =
        '<div class="subagent-head">' +
          '<span>Live Subagent Monitor</span>' +
          '<span class="gate-tag doing">' + doing.length + ' active ' + (doing.length === 1 ? "worker" : "workers") + '</span>' +
        '</div>' +
        '<div class="worker-grid">' + doing.map((t) => {
          const worker = t.assignedTo || "Main Agent";
          return '<article class="worker-card" data-open-task="' + esc(t.ref) + '">' +
            '<div class="worker-top">' +
              '<span class="worker-name"><span class="dot doing"></span><span>' + esc(worker) + '</span></span>' +
              '<span class="worker-timer" data-started-at="' + esc(t.startedAt || "") + '">' + formatElapsed(t.startedAt) + '</span>' +
            '</div>' +
            '<div class="worker-task-title">' + esc(t.title) + '</div>' +
            '<div class="ref-txt">' + esc(t.ref) + ' · ' + esc(t.layer) + '</div>' +
          '</article>';
        }).join("") + '</div>';
      box.querySelectorAll("[data-open-task]").forEach((el) => {
        el.addEventListener("click", () => openTaskDrawer(el.dataset.openTask));
      });
    }

    function populateFilters() {
      const fPhase = document.getElementById("filterPhase");
      const fLayer = document.getElementById("filterLayer");
      const fFeat = document.getElementById("filterFeature");
      const prevP = fPhase.value || "all";
      const prevL = fLayer.value || "all";
      const prevF = fFeat.value || "all";
      const phases = [...new Set(DATA.tasks.map((t) => t.phase || 1))].sort((a, b) => a - b);
      const layers = [...new Set(DATA.tasks.map((t) => t.layer).filter(Boolean))];
      fPhase.innerHTML = '<option value="all">All Phases</option>' + phases.map((p) => '<option value="' + p + '">Phase ' + p + '</option>').join("");
      fLayer.innerHTML = '<option value="all">All Layers</option>' + layers.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join("");
      fFeat.innerHTML = '<option value="all">All Features</option>' + DATA.features.map((f) => '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>').join("");
      if ([...fPhase.options].some((o) => o.value === prevP)) fPhase.value = prevP;
      if ([...fLayer.options].some((o) => o.value === prevL)) fLayer.value = prevL;
      if ([...fFeat.options].some((o) => o.value === prevF)) fFeat.value = prevF;
    }

    function renderKanban() {
      renderSubagentMonitor();
      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();
      const pVal = document.getElementById("filterPhase").value;
      const lVal = document.getElementById("filterLayer").value;
      const fVal = document.getElementById("filterFeature").value;
      const featMap = new Map(DATA.features.map((f) => [f.id, f.name]));
      const notes = loadNotes();
      const prevMap = loadJsonStore(KANBAN_STATE_KEY, {});
      const nextMap = {};

      const filtered = DATA.tasks.filter((t) => {
        if (pVal !== "all" && String(t.phase || 1) !== pVal) return false;
        if (lVal !== "all" && t.layer !== lVal) return false;
        if (fVal !== "all" && t.feature !== fVal) return false;
        if (q) {
          const hay = (t.title + " " + t.ref + " " + (t.description || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const counts = {
        todo: filtered.filter((t) => t.status === "todo").length,
        doing: filtered.filter((t) => t.status === "doing").length,
        done: filtered.filter((t) => t.status === "done").length,
        failed: filtered.filter((t) => t.status === "failed").length,
      };
      const pct = filtered.length ? Math.round((counts.done / filtered.length) * 100) : 0;

      document.getElementById("kanbanStats").innerHTML =
        '<div class="stat-card"><strong style="color:var(--todo)">' + counts.todo + '</strong><span>Task Created</span></div>' +
        '<div class="stat-card"><strong style="color:var(--doing)">' + counts.doing + '</strong><span>In Progress</span></div>' +
        '<div class="stat-card"><strong style="color:var(--done)">' + counts.done + '</strong><span>Task Done</span></div>' +
        '<div class="stat-card"><strong style="color:var(--failed)">' + counts.failed + '</strong><span>Task Failed</span></div>';

      document.getElementById("kanbanProgress").innerHTML =
        '<div class="progress-meta"><span>Completion Progress</span><span>' + counts.done + '/' + filtered.length + ' done</span></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>';

      const cols = [
        { key: "todo", title: "Task Created", cls: "k-col-todo" },
        { key: "doing", title: "In Progress", cls: "k-col-doing" },
        { key: "done", title: "Task Done", cls: "k-col-done" },
        { key: "failed", title: "Task Failed", cls: "k-col-failed" },
      ];

      DATA.tasks.forEach((t) => { nextMap[t.ref] = t.status; });

      const colsEl = document.getElementById("kanbanCols");
      colsEl.innerHTML = cols.map((c) => {
        const list = filtered.filter((t) => t.status === c.key);
        return '<div class="k-col ' + c.cls + '">' +
          '<div class="k-col-head"><span>' + c.title + '</span><span>' + list.length + '</span></div>' +
          (list.length ? list.map((t) => {
            const hasNote = Boolean(notes["task:" + t.ref]);
            const moved = prevMap[t.ref] && prevMap[t.ref] !== t.status;
            const lastFail = (t.log || []).slice().reverse().find((l) => l.action === "fail");
            return '<article class="k-card ' + esc(t.status) + (moved ? " just-moved" : "") + '" data-open-task="' + esc(t.ref) + '">' +
              '<div class="k-card-top"><span class="ref-txt">' + esc(t.ref) + '</span><span class="layer-tag">' + esc(t.layer) + '</span></div>' +
              (t.assignedTo ? '<div class="worker-badge"><span class="dot ' + esc(t.status) + '"></span><span>' + esc(t.assignedTo) + '</span></div>' : '') +
              '<h4>' + esc(t.title) + '</h4>' +
              (t.status === "failed" ? '<div class="k-fail-banner">' + esc(lastFail ? lastFail.note : "Stalled — needs a fix & retry to In Progress") + '</div>' : '') +
              (hasNote ? '<div class="user-note-pill" style="margin:0 0 6px;">Your note attached</div>' : '') +
              '<div class="k-card-foot"><span>Phase ' + esc(t.phase) + ' · ' + esc(featMap.get(t.feature) || t.feature) + '</span><span>' + (t.acceptanceCriteria?.length || 0) + ' checks</span></div>' +
            '</article>';
          }).join("") : '<div class="brand-sub">No tasks.</div>') +
        '</div>';
      }).join("");

      saveJsonStore(KANBAN_STATE_KEY, nextMap);

      colsEl.querySelectorAll("[data-open-task]").forEach((el) => {
        el.addEventListener("click", () => openTaskDrawer(el.dataset.openTask));
      });
    }

    /* ---------------- DESIGN STITCH SHOWCASE VIEW ---------------- */
    function openDesignModal(page) {
      document.getElementById("designModalMeta").textContent = (page.deviceType || "SCREEN") + " · " + page.width + "x" + page.height;
      document.getElementById("designModalTitle").textContent = page.title || page.id;
      const body = document.getElementById("designModalBody");
      body.innerHTML = "";
      if (page.html) {
        const frame = document.createElement("iframe");
        frame.className = "design-modal-iframe";
        frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
        frame.style.width = (page.deviceType === "MOBILE" ? Math.min(430, page.width + 24) : Math.min(1180, page.width)) + "px";
        frame.srcdoc = page.html;
        body.appendChild(frame);
      } else if (page.imagePath) {
        const img = document.createElement("img");
        img.src = page.imagePath;
        img.alt = page.title || "Design Preview";
        img.style.maxWidth = "100%";
        img.style.borderRadius = "10px";
        body.appendChild(img);
      } else {
        body.innerHTML = '<div class="drawer-box">Prototype HTML file is not available in .stitch/designs/.</div>';
      }
      document.getElementById("designModalBackdrop").classList.add("open");
    }

    function closeDesignModal() {
      document.getElementById("designModalBackdrop").classList.remove("open");
      document.getElementById("designModalBody").innerHTML = "";
    }

    function renderDesignView() {
      const container = document.getElementById("designContainer");
      const pages = Array.isArray(DATA.designPages) ? DATA.designPages : [];
      const meta = DATA.designMeta || {};
      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();

      const filteredPages = pages.filter((p) => {
        if (!q) return true;
        return (String(p.title || "") + " " + String(p.id || "") + " " + String(p.deviceType || "")).toLowerCase().includes(q);
      });

      const stitchLink = meta.projectUrl
        ? '<a href="' + esc(meta.projectUrl) + '" target="_blank" rel="noopener noreferrer" class="btn-sm" style="text-decoration:none;">Open in Stitch</a>'
        : '';

      const headerHtml =
        '<div class="hero-card">' +
          '<div>' +
            '<h2 style="margin:0;font-size:18px;">Stitch Design Prototype — ' + esc(DATA.project) + '</h2>' +
            '<div style="font-size:13px;color:var(--muted);margin-top:4px;">All design pages generated in Stage 2A are loaded automatically from the .stitch/designs/ folder.</div>' +
          '</div>' +
          '<div class="pill-row">' +
            '<div class="segmented" role="group" aria-label="Design subtabs">' +
              '<button type="button" data-design-tab="screens" class="' + (designSubTab === "screens" ? "active" : "") + '">All Pages (' + pages.length + ')</button>' +
              '<button type="button" data-design-tab="system" class="' + (designSubTab === "system" ? "active" : "") + '">Design System</button>' +
            '</div>' +
            stitchLink +
          '</div>' +
        '</div>';

      if (designSubTab === "system") {
        container.innerHTML = headerHtml + '<article class="doc-box">' + renderMarkdown(DATA.designMd) + '</article>';
      } else {
        const cardsHtml = filteredPages.length
          ? '<div class="design-grid" id="designGridCards">' + filteredPages.map((p, idx) =>
              '<article class="design-card">' +
                '<div class="design-card-head">' +
                  '<div><div class="design-card-title">' + esc(p.title) + '</div><div class="ref-txt">' + esc(p.deviceType || "MOBILE") + ' · ' + esc(p.width) + 'x' + esc(p.height) + '</div></div>' +
                  '<span class="gate-tag ' + (p.html || p.imagePath ? "done" : "doing") + '">' + (p.html ? "HTML Ready" : p.imagePath ? "Image" : "Metadata") + '</span>' +
                '</div>' +
                '<div class="design-frame-wrap" data-design-slot="' + idx + '"></div>' +
                '<div class="design-card-foot">' +
                  '<span class="ref-txt">' + esc(p.htmlFile || p.id) + '</span>' +
                  '<button type="button" class="btn-sm primary" data-preview-idx="' + idx + '">Full Preview</button>' +
                '</div>' +
              '</article>'
            ).join("") + '</div>'
          : '<div class="drawer-box">No design pages in .stitch/designs/ yet. When Stage 2A runs, the AI automatically downloads all screens from Stitch MCP so they appear here right away.</div>';

        container.innerHTML = headerHtml + cardsHtml;

        filteredPages.forEach((p, idx) => {
          const slot = container.querySelector('[data-design-slot="' + idx + '"]');
          if (!slot) return;
          if (p.html) {
            const w = Number(p.width) || 390;
            const availW = Math.max(260, (slot.clientWidth || 300) - 16);
            const scale = p.deviceType === "DESKTOP" ? Math.min(0.32, availW / w) : Math.min(0.78, availW / w);
            const iframe = document.createElement("iframe");
            iframe.className = "design-iframe-scaler";
            iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
            iframe.setAttribute("loading", "lazy");
            iframe.style.width = w + "px";
            iframe.style.height = Math.max(820, Number(p.height) || 900) + "px";
            iframe.style.transform = "scale(" + scale.toFixed(3) + ")";
            iframe.srcdoc = p.html;
            slot.appendChild(iframe);
          } else if (p.imagePath) {
            const img = document.createElement("img");
            img.className = "design-preview-img";
            img.src = p.imagePath;
            img.alt = p.title || "Screen";
            slot.appendChild(img);
          } else {
            slot.innerHTML = '<div class="design-empty-preview"><strong>' + esc(p.title) + '</strong><span>Prototype HTML has not been downloaded to .stitch/designs/ yet.</span></div>';
          }
        });

        container.querySelectorAll("[data-preview-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const page = filteredPages[Number(btn.dataset.previewIdx)];
            if (page) openDesignModal(page);
          });
        });
      }

      container.querySelectorAll("[data-design-tab]").forEach((b) => {
        b.addEventListener("click", () => {
          designSubTab = b.dataset.designTab === "system" ? "system" : "screens";
          try { localStorage.setItem(DESIGN_SUBTAB_KEY, designSubTab); } catch {}
          renderDesignView();
        });
      });
    }

    function copyAllNotesHandler(btn) {
      const notes = loadNotes();
      const keys = Object.keys(notes);
      if (!keys.length) {
        copyText("No correction notes on the board yet.", btn);
        return;
      }
      const lines = ["Please review and apply the following fix notes, then re-sync the board:"];
      keys.forEach((k, idx) => {
        lines.push((idx + 1) + ". [" + (notes[k].label || k) + "]: " + notes[k].text);
      });
      copyText(lines.join("\\n"), btn);
    }

    /* ---------------- MARKDOWN & DOC VIEW ---------------- */
    function renderMarkdown(md) {
      if (!md) return "<p>No document is available for this project.</p>";
      const lines = md.split(/\\r?\\n/);
      let out = [];
      let inCode = false;
      let inList = false;
      for (const raw of lines) {
        if (raw.trim().startsWith("\`\`\`")) {
          if (inList) { out.push("</ul>"); inList = false; }
          if (!inCode) { out.push("<pre><code>"); inCode = true; }
          else { out.push("</code></pre>"); inCode = false; }
          continue;
        }
        if (inCode) { out.push(esc(raw) + "\\n"); continue; }
        const h3 = /^###\\s+(.+)$/.exec(raw);
        const h2 = /^##\\s+(.+)$/.exec(raw);
        const h1 = /^#\\s+(.+)$/.exec(raw);
        const li = /^[-*]\\s+(.+)$/.exec(raw.trim());
        const fmt = (s) => esc(s).replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>").replace(/\`([^\`]+)\`/g, "<code>$1</code>");
        if (h1 || h2 || h3) {
          if (inList) { out.push("</ul>"); inList = false; }
          const tag = h1 ? "h1" : h2 ? "h2" : "h3";
          const txt = (h1 || h2 || h3)[1];
          out.push("<" + tag + ">" + fmt(txt) + "</" + tag + ">");
        } else if (li) {
          if (!inList) { out.push("<ul>"); inList = true; }
          out.push("<li>" + fmt(li[1]) + "</li>");
        } else if (!raw.trim()) {
          if (inList) { out.push("</ul>"); inList = false; }
        } else {
          if (inList) { out.push("</ul>"); inList = false; }
          out.push("<p>" + fmt(raw) + "</p>");
        }
      }
      if (inList) out.push("</ul>");
      if (inCode) out.push("</code></pre>");
      return out.join("");
    }

    function renderDocView(mode) {
      const tabsEl = document.getElementById("docTabs");
      const bodyEl = document.getElementById("docBody");
      tabsEl.innerHTML = "";
      if (mode === "prd") {
        bodyEl.innerHTML = renderMarkdown(DATA.prdMarkdown);
      } else if (mode === "wiki") {
        if (!DATA.wikiPages.length) {
          bodyEl.innerHTML = "<p>No wiki pages in .studio/wiki/ yet.</p>";
          return;
        }
        if (activeWikiIndex >= DATA.wikiPages.length) activeWikiIndex = 0;
        tabsEl.innerHTML = DATA.wikiPages.map((w, i) =>
          '<button type="button" class="' + (i === activeWikiIndex ? "active" : "") + '" data-wiki="' + i + '">' + esc(w.name) + '</button>'
        ).join("");
        tabsEl.querySelectorAll("button").forEach((b) => {
          b.addEventListener("click", () => { activeWikiIndex = Number(b.dataset.wiki); renderDocView("wiki"); });
        });
        bodyEl.innerHTML = renderMarkdown(DATA.wikiPages[activeWikiIndex].content);
      }
    }

    /* ---------------- INSPECTOR DRAWER & ROUTER ---------------- */
    function openGenericDrawer(opts) {
      document.getElementById("drawerRef").textContent = opts.ref || "";
      document.getElementById("drawerTitle").textContent = opts.title || "";
      document.getElementById("drawerBody").innerHTML =
        '<div class="drawer-box"><strong>Plain-Language Explanation:</strong><p style="margin:6px 0 0">' + esc(opts.comment || "-") + '</p></div>' +
        (opts.extraHtml || "") +
        noteEditorHtml(opts.noteKey, opts.noteLabel);
      bindNoteEditor(opts.noteKey, opts.noteLabel);
      if (opts.onMount) opts.onMount();
      document.getElementById("drawerBackdrop").classList.add("open");
    }

    function openTaskDrawer(ref) {
      const t = DATA.tasks.find((x) => x.ref === ref);
      if (!t) return;
      const studioCmd = t.status === "todo"
        ? 'node studio.mjs start "' + t.ref + '"'
        : t.status === "failed"
          ? 'node studio.mjs retry "' + t.ref + '" --note "Fix the issue and retry"'
          : t.status === "doing"
            ? 'node studio.mjs complete "' + t.ref + '" --note "Done"'
            : 'node studio.mjs get "' + t.ref + '"';
      const retryPrompt = 'Task "' + t.ref + '" failed. Analyze the root cause, run a retry to In Progress (node studio.mjs retry "' + t.ref + '"), fix the code, re-verify, then complete it.';

      openGenericDrawer({
        ref: t.ref + " · Phase " + t.phase + " · " + t.layer,
        title: t.title,
        comment: t.description || "Implementation task for feature " + t.feature,
        noteKey: "task:" + t.ref,
        noteLabel: "Task (" + t.ref + ") - " + t.title,
        extraHtml:
          '<div class="drawer-box"><strong>Status:</strong> ' + esc(t.status.toUpperCase()) + '</div>' +
          ((t.status === "failed") ? '<div class="drawer-box" style="border-color:var(--failed)"><strong>Automatic Recovery:</strong><p style="margin:6px 0 8px;color:var(--muted);font-size:12.5px;">Copy this instruction so the AI immediately analyzes the failure, moves the status back to In Progress, and fixes it.</p><button type="button" class="btn-sm primary" id="copyRetryPromptBtn">Copy Retry &amp; Fix Command</button></div>' : '') +
          ((t.dependsOn && t.dependsOn.length) ? '<div class="drawer-box"><strong>Dependencies:</strong> ' + esc(t.dependsOn.join(", ")) + '</div>' : '') +
          '<div class="drawer-box"><strong>Acceptance Criteria:</strong>' +
            ((t.acceptanceCriteria && t.acceptanceCriteria.length)
              ? '<ul style="margin:6px 0 0;padding-left:18px">' + t.acceptanceCriteria.map((c) => '<li>' + esc(c) + '</li>').join("") + '</ul>'
              : '<p style="margin:6px 0 0">None.</p>') +
          '</div>' +
          '<div class="drawer-box"><strong>CLI Command:</strong><div class="cli-row"><span>' + esc(studioCmd) + '</span><button type="button" class="btn-sm" id="copyCliBtn">Copy</button></div></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn-sm" id="jumpKanbanBtn">Open in Kanban</button>' +
            '<button type="button" class="btn-sm" id="jumpRoadmapBtn">Highlight in Roadmap</button>' +
          '</div>',
        onMount: () => {
          document.getElementById("copyCliBtn").addEventListener("click", (e) => copyText(studioCmd, e.target));
          const rBtn = document.getElementById("copyRetryPromptBtn");
          if (rBtn) rBtn.addEventListener("click", (e) => copyText(retryPrompt, e.target));
          document.getElementById("jumpKanbanBtn").addEventListener("click", () => {
            closeDrawer();
            document.getElementById("filterFeature").value = t.feature;
            switchView("kanban");
          });
          document.getElementById("jumpRoadmapBtn").addEventListener("click", () => {
            closeDrawer();
            selectedFeatureId = t.feature;
            switchView("roadmap");
          });
        }
      });
    }

    function closeDrawer() {
      document.getElementById("drawerBackdrop").classList.remove("open");
    }

    function rerenderCurrentView() {
      switchView(currentView);
    }

    function switchView(target) {
      currentView = target;
      try { localStorage.setItem(VIEW_KEY, target); } catch {}
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.nav === target));
      document.querySelectorAll("#mainSwitch button").forEach((b) => b.classList.toggle("active", b.dataset.view === target));
      document.querySelectorAll(".view-area").forEach((v) => v.classList.remove("active"));
      if (target === "roadmap") {
        document.getElementById("view-roadmap").classList.add("active");
        renderRoadmap();
      } else if (target === "techstack") {
        document.getElementById("view-techstack").classList.add("active");
        renderTechStackView();
      } else if (target === "erd") {
        document.getElementById("view-erd").classList.add("active");
        renderErdView();
      } else if (target === "kanban") {
        document.getElementById("view-kanban").classList.add("active");
        renderKanban();
      } else if (target === "design") {
        document.getElementById("view-design").classList.add("active");
        renderDesignView();
      } else {
        document.getElementById("view-doc").classList.add("active");
        renderDocView(target);
      }
    }

    function syncHeaderAndCounts() {
      populateFilters();
      const phases = new Set(DATA.tasks.map((t) => t.phase || 1));
      const done = DATA.tasks.filter((t) => t.status === "done").length;
      const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
      document.getElementById("projectTitle").textContent = DATA.project;
      document.getElementById("projectSub").textContent = DATA.features.length + " features · " + done + "/" + DATA.tasks.length + " tasks · " + ((DATA.erdData.tables || []).length) + " ERD tables";
      document.getElementById("sidebarPhasePill").textContent = "PHASE " + Math.max(1, ...phases);

      document.getElementById("cntRoadmap").textContent = Math.max(1, phases.size) + " phases";
      document.getElementById("cntTechStack").textContent = ((DATA.techStack.layers || []).length) + " layers";
      document.getElementById("cntErd").textContent = ((DATA.erdData.tables || []).length) + " tables";
      document.getElementById("cntTasks").textContent = String(DATA.tasks.length);
      document.getElementById("cntDesign").textContent = ((DATA.designPages || []).length) + " screens";
      document.getElementById("cntPrd").textContent = DATA.prdMarkdown ? "Ready" : "Empty";
      document.getElementById("cntWiki").textContent = String(DATA.wikiPages.length);
      document.getElementById("sidebarFoot").textContent = "Synced locally from " + DATA.dirName + "/ · " + (isHttp ? "Live Watch" : "Offline");
    }

    function initLiveSync() {
      const btn = document.getElementById("liveStatusBtn");
      const txt = document.getElementById("liveStatusText");
      if (!btn || !txt) return;
      const setPill = (cls, label, tip) => {
        btn.className = "live-pill" + (cls ? " " + cls : "");
        txt.textContent = label;
        btn.title = tip;
      };
      const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
      if (isHttp && typeof EventSource !== "undefined") {
        setPill("reconnecting", "Connecting...", "Connecting to local watch server...");
        const es = new EventSource("/api/events");
        const markConnected = () => setPill("connected", "Live", "Connected to local watch server — real-time auto-update active (Click to sync now)");
        es.addEventListener("connected", markConnected);
        es.onopen = markConnected;
        es.addEventListener("state", (ev) => {
          try {
            DATA = JSON.parse(ev.data);
            syncHeaderAndCounts();
            rerenderCurrentView();
            markConnected();
          } catch {}
        });
        es.onerror = () => {
          setPill("reconnecting", "Reconnecting...", "Watch server paused or restarting — retrying...");
        };
        btn.addEventListener("click", () => {
          fetch("/api/state", { cache: "no-store" })
            .then((r) => r.json())
            .then((next) => {
              DATA = next;
              syncHeaderAndCounts();
              rerenderCurrentView();
              markConnected();
            })
            .catch(() => {});
        });
      } else {
        let autoTimer = null;
        const applyAuto = (enabled) => {
          if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
          try { localStorage.setItem(AUTO_RELOAD_KEY, enabled ? "1" : "0"); } catch {}
          if (enabled) {
            autoTimer = setInterval(() => { window.location.reload(); }, 5000);
            setPill("auto-on", "Auto 5s", "Auto-reload every 5s is ON (Run node studio.mjs watch for flicker-free SSE updates)");
          } else {
            setPill("", "Offline · Auto", "Click to toggle 5s auto-reload, or run node studio.mjs watch for real-time updates");
          }
        };
        let savedAuto = false;
        try { savedAuto = localStorage.getItem(AUTO_RELOAD_KEY) === "1"; } catch {}
        applyAuto(savedAuto);
        btn.addEventListener("click", () => {
          let cur = false;
          try { cur = localStorage.getItem(AUTO_RELOAD_KEY) === "1"; } catch {}
          applyAuto(!cur);
        });
      }
    }

    function boot() {
      initTheme();
      initSidebarToggle();
      updateNoteCountUI();
      syncHeaderAndCounts();

      bindCanvas("roadmap", "roadmapViewport", "roadmapStage", "roadmap", drawRoadmapWires, ROADMAP_POS_KEY);
      bindCanvas("techstack", "techStackViewport", "techStackStage", "techStack", drawTechStackWires, TECHSTACK_POS_KEY);
      bindCanvas("erd", "erdViewport", "erdStage", "erd", drawErdWires, ERD_POS_KEY);

      setInterval(tickWorkerTimers, 1000);
      initLiveSync();

      document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.nav)));
      document.querySelectorAll("#mainSwitch button").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.view)));

      document.getElementById("globalSearch").addEventListener("input", () => rerenderCurrentView());
      ["filterPhase", "filterLayer", "filterFeature"].forEach((id) => {
        document.getElementById(id).addEventListener("change", renderKanban);
      });
      document.getElementById("resetFilters").addEventListener("click", () => {
        document.getElementById("filterPhase").value = "all";
        document.getElementById("filterLayer").value = "all";
        document.getElementById("filterFeature").value = "all";
        document.getElementById("globalSearch").value = "";
        renderKanban();
      });

      document.getElementById("brandLogoBtn").addEventListener("click", () => {
        openGenericDrawer({
          ref: "FULLSTACK STUDIO · LOCAL & OFFLINE",
          title: DATA.project || "Project",
          comment: "A visual workspace to track your project's Roadmap, Tech Stack, ERD, Kanban, and Stitch Design prototypes.",
          noteKey: "studio:project",
          noteLabel: "General Project Note",
          extraHtml:
            '<div class="drawer-box"><strong>Project Summary:</strong>' +
              '<ul style="margin:6px 0 0;padding-left:18px">' +
                '<li>Features &amp; Tasks: ' + DATA.features.length + ' features, ' + done + '/' + DATA.tasks.length + ' done</li>' +
                '<li>Tech Stack Layers: ' + ((DATA.techStack.layers || []).length) + ' nodes</li>' +
                '<li>ERD Tables: ' + ((DATA.erdData.tables || []).length) + ' tables, ' + ((DATA.erdData.relations || []).length) + ' relations</li>' +
                '<li>Stitch Design Pages: ' + ((DATA.designPages || []).length) + ' screens</li>' +
              '</ul>' +
            '</div>' +
            '<div class="drawer-box"><strong>Keyboard Shortcuts:</strong><div class="cli-row"><span>] or Ctrl+B</span><span>Show / hide right panel</span></div></div>'
        });
      });

      document.getElementById("copyAllNotesBtn").addEventListener("click", (e) => copyAllNotesHandler(e.target));
      document.getElementById("drawerClose").addEventListener("click", closeDrawer);
      document.getElementById("drawerBackdrop").addEventListener("click", (e) => {
        if (e.target.id === "drawerBackdrop") closeDrawer();
      });
      document.getElementById("designModalClose").addEventListener("click", closeDesignModal);
      document.getElementById("designModalBackdrop").addEventListener("click", (e) => {
        if (e.target.id === "designModalBackdrop") closeDesignModal();
      });
      window.addEventListener("resize", redrawActiveCanvas);

      let savedSub = "screens";
      try { savedSub = localStorage.getItem(DESIGN_SUBTAB_KEY) === "system" ? "system" : "screens"; } catch {}
      designSubTab = savedSub;

      let initialView = "roadmap";
      try {
        const lastView = localStorage.getItem(VIEW_KEY);
        if (["roadmap", "techstack", "erd", "kanban", "design", "prd", "wiki"].includes(lastView)) {
          initialView = lastView;
        }
      } catch {}
      switchView(initialView);
    }

    boot();
  </script>
</body>
</html>
`;
}
