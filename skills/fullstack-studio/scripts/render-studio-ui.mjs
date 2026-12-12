import { basename } from "node:path";
import { COORDINATOR_ROLE, SPECIALIST_ROLES } from "./lib/agents.mjs";
import { BRAND_ICONS } from "./lib/brand-icons.mjs";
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
    prdCheck: extras.prdCheck || null,
    prdRevisions: Array.isArray(extras.prdRevisions) ? extras.prdRevisions : [],
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    designMd: extras.designMd || "",
    designCheck: extras.designCheck || null,
    designSync: extras.designSync || null,
    designRevisions: Array.isArray(extras.designRevisions) ? extras.designRevisions : [],
    designMeta: extras.designMeta || {},
    designPages: Array.isArray(extras.designPages) ? extras.designPages : [],
    erdData: extras.erdData && Array.isArray(extras.erdData.tables) ? extras.erdData : { engine: "", engineReason: "", tables: [], relations: [] },
    erdCheck: extras.erdCheck || { ready: true, errors: [], warnings: [], stats: { tables: 0, columns: 0, relations: 0, indexes: 0, isolatedTables: 0 } },
    erdSql: extras.erdSql || { dialect: "postgres", sql: "" },
    specialistCatalog: { coordinator: COORDINATOR_ROLE, roles: SPECIALIST_ROLES },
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
            <select id="filterWorker"><option value="all">All Workers</option></select>
            <select id="filterKind">
              <option value="all">All Types</option>
              <option value="feature">New Feature</option>
              <option value="revision">Revision</option>
            </select>
            <button type="button" class="btn-sm" id="resetFilters">Reset Filter</button>
          </div>
          <div class="crew-arena" id="subagentMonitor"></div>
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
      <input class="search-box" id="globalSearch" type="search" placeholder="Search PRD, DESIGN.md, tables, stack, features, tasks..." />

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
        <div style="color:var(--muted);font-size:11.5px;margin-bottom:8px;">Click a card, PRD chapter, or Stitch screen to write a correction.</div>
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
        <div class="design-modal-nav">
          <button type="button" class="btn-sm" id="designModalPrev">&larr; Prev</button>
          <span class="ref-txt" id="designModalCounter">0 / 0</span>
          <button type="button" class="btn-sm" id="designModalNext">Next &rarr;</button>
          <button type="button" class="btn-sm" id="designModalNoteBtn">Revise Note</button>
          <button type="button" class="drawer-close" id="designModalClose">Close</button>
        </div>
      </div>
      <div class="design-modal-note-bar" id="designModalNoteBar" style="display:none;"></div>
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
    let selectedRoadmapStatus = "all";
    let selectedTechLayerId = null;
    let selectedErdTableId = null;
    let selectedErdFilter = "all";
    let crewRosterOpen = false;
    let designSubTab = "screens";
    let activeWikiIndex = 0;
    let activePrdSlug = "";
    const openPrdEditors = new Set();
    let selectedDesignDevice = "ALL";
    let activeDesignSlug = "";
    const openDesignEditors = new Set();
    let activeDesignModalList = [];
    let activeDesignModalIndex = -1;
    let designModalNoteOpen = false;
    let suppressNextClickUntil = 0;
    const canvasStates = {};

    function esc(s) {
      return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function safeHttpUrl(raw) {
      try {
        const u = new URL(String(raw || "").trim());
        return (u.protocol === "https:" || u.protocol === "http:") ? u.href : "";
      } catch {
        return "";
      }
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
      else if (currentView === "kanban") drawCrewBeams();
    }

    function ensureSvgMarker(id, active) {
      return '<marker id="' + id + '" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">' +
        '<path d="M 0 1 L 7 4 L 0 7 z" fill="' + (active ? "var(--wire-active)" : "var(--wire)") + '" />' +
      '</marker>';
    }

    /* ---------------- ROADMAP MATRIX VIEW (FEATURES DOWN x PHASES ACROSS) ---------------- */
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

    function countRoadmapMatches(allFeatures, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean) return 0;
      let total = 0;
      for (const f of allFeatures || []) {
        const parts = [f.name, f.id, f.description].concat(f.subFeatures || []).concat((f.tasks || []).map((t) => (t.title || "") + " " + (t.ref || "")));
        total += parts.filter((s) => String(s || "").toLowerCase().includes(clean)).length;
      }
      return total;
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
      document.querySelectorAll(".rm-feature-row").forEach((row) => {
        const fid = row.dataset.featureId;
        const isSel = selectedFeatureId === fid;
        const isDim = Boolean(selectedFeatureId && !isSel);
        const fNode = row.querySelector(".f-node");
        if (!fNode) return;
        const fb = relRect(fNode);
        pathsHtml += bezier(rootBox.right, rootBox.midY, fb.left, fb.midY, isSel, isDim);

        const phaseCards = [...row.querySelectorAll("[data-rm-phase-card]")].sort((a, b) => Number(a.dataset.rmPhaseCard) - Number(b.dataset.rmPhaseCard));
        let prevBox = fb;
        for (const pc of phaseCards) {
          const pb = relRect(pc);
          pathsHtml += bezier(prevBox.right, prevBox.midY, pb.left, pb.midY, isSel, isDim);
          prevBox = pb;
        }
      });
      svg.innerHTML = pathsHtml;
    }

    function renderRoadmapPhaseBar(allFeatures, allPhases) {
      const bar = document.getElementById("roadmapPhaseBar");
      const phaseChips = ['<button type="button" class="phase-chip ' + (selectedPhaseFilter === "all" ? "active" : "") + '" data-phase="all">All Phases (' + allFeatures.length + ' features)</button>'];
      for (const p of allPhases) {
        const pt = DATA.tasks.filter((t) => (Number(t.phase) || 1) === p);
        const st = featureStatus(pt);
        const done = pt.filter((t) => t.status === "done").length;
        phaseChips.push('<button type="button" class="phase-chip ' + (String(p) === selectedPhaseFilter ? "active" : "") + '" data-phase="' + p + '">Phase ' + p + ' <span class="gate-tag ' + st.cls + '">' + done + '/' + pt.length + '</span></button>');
      }
      const statuses = [
        { id: "all", label: "All Status" },
        { id: "doing", label: "In Progress" },
        { id: "failed", label: "Blocked" },
        { id: "done", label: "Done" },
        { id: "todo", label: "Not Started" },
      ];
      const statusHtml = '<div class="rm-status-filters">' + statuses.map((s) =>
        '<button type="button" class="phase-chip ' + (selectedRoadmapStatus === s.id ? "active" : "") + '" data-rm-status="' + s.id + '">' + esc(s.label) + '</button>'
      ).join("") + '</div>';

      bar.innerHTML = '<div class="pill-row">' + phaseChips.join("") + '</div>' + statusHtml;
      bar.querySelectorAll("[data-phase]").forEach((b) => {
        b.addEventListener("click", () => {
          selectedPhaseFilter = b.dataset.phase;
          renderRoadmap();
        });
      });
      bar.querySelectorAll("[data-rm-status]").forEach((b) => {
        b.addEventListener("click", () => {
          selectedRoadmapStatus = b.dataset.rmStatus || "all";
          renderRoadmap();
        });
      });
    }

    function renderRoadmap() {
      const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();
      const allFeatures = buildFeaturesList();
      const allPhases = [...new Set([
        ...allFeatures.map((f) => Number(f.phase) || 1),
        ...DATA.tasks.map((t) => Number(t.phase) || 1),
      ])].sort((a, b) => a - b);
      renderRoadmapPhaseBar(allFeatures, allPhases);

      const visiblePhases = selectedPhaseFilter === "all"
        ? allPhases
        : allPhases.filter((p) => String(p) === selectedPhaseFilter);

      const notes = loadNotes();
      const features = allFeatures.filter((f) => {
        const fSt = featureStatus(f.tasks);
        if (selectedRoadmapStatus !== "all" && fSt.cls !== selectedRoadmapStatus) return false;
        if (selectedPhaseFilter !== "all") {
          const targetP = Number(selectedPhaseFilter);
          const activeInPhase = Number(f.phase || 1) === targetP || f.tasks.some((t) => (Number(t.phase) || 1) === targetP);
          if (!activeInPhase) return false;
        }
        if (!q) return true;
        if (f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || (f.description || "").toLowerCase().includes(q)) return true;
        if ((f.subFeatures || []).some((sf) => sf.toLowerCase().includes(q))) return true;
        return f.tasks.some((t) => t.title.toLowerCase().includes(q) || t.ref.toLowerCase().includes(q));
      });

      const doneTotal = DATA.tasks.filter((t) => t.status === "done").length;
      const pct = DATA.tasks.length ? Math.round((doneTotal / DATA.tasks.length) * 100) : 0;

      const rootHtml = '<div class="root-node" id="rootNode" data-drag-id="root">' +
        '<div class="title"><span class="dot ' + (pct === 100 && DATA.tasks.length ? "done" : "doing") + '"></span><span>' + esc(DATA.project) + '</span></div>' +
        '<div class="sub">Feature &times; Phase Matrix · ' + doneTotal + '/' + DATA.tasks.length + ' tasks</div>' +
        '<div class="root-bar"><div style="width:' + pct + '%"></div></div>' +
      '</div>';

      const colTemplate = "260px " + visiblePhases.map(() => "310px").join(" ");
      const headColsHtml = '<div class="rm-col-head-feature"><span>FEATURES</span><span>' + features.length + '</span></div>' +
        visiblePhases.map((p) => {
          const pt = DATA.tasks.filter((t) => (Number(t.phase) || 1) === p);
          const pSt = featureStatus(pt);
          const pDone = pt.filter((t) => t.status === "done").length;
          const layers = [...new Set(pt.map((t) => t.layer).filter(Boolean))];
          const layerBadges = layers.map((l) => {
            const lt = pt.filter((t) => t.layer === l);
            const ld = lt.filter((t) => t.status === "done").length;
            return '<span class="layer-mini">' + esc(l) + ' ' + ld + '/' + lt.length + '</span>';
          }).join("");
          return '<div class="rm-phase-col-head">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong>Phase ' + p + '</strong><span class="gate-tag ' + pSt.cls + '">' + esc(pSt.label + " (" + pDone + "/" + pt.length + ")") + '</span></div>' +
            (layerBadges ? '<div class="layer-badges">' + layerBadges + '</div>' : '') +
          '</div>';
        }).join("");

      const rowsHtml = features.map((f) => {
        const st = featureStatus(f.tasks);
        const fDone = f.tasks.filter((t) => t.status === "done").length;
        const subItems = Array.isArray(f.subFeatures) ? f.subFeatures : [];
        const activePhases = [...new Set([Number(f.phase || 1), ...f.tasks.map((t) => Number(t.phase) || 1)])].sort((a, b) => a - b);
        const spanText = activePhases.length > 1 ? ("Phases " + activePhases[0] + " -> " + activePhases[activePhases.length - 1]) : ("Phase " + activePhases[0]);
        const isSel = selectedFeatureId === f.id;
        const isDim = Boolean(selectedFeatureId && !isSel);
        const noteTxt = notes["roadmap:" + f.id] ? notes["roadmap:" + f.id].text : "";

        const featCardHtml = '<div class="node-card f-node ' + (isSel ? "selected" : "") + (isDim ? " dim" : "") + '" data-drag-id="f:' + esc(f.id) + '" data-select-feature="' + esc(f.id) + '">' +
          '<div class="node-head"><span class="node-title">' + esc(f.name) + '</span><span class="phase-pill">' + esc(spanText) + '</span></div>' +
          '<div class="status-line"><span class="dot ' + st.cls + '"></span><span>' + st.label + ' · ' + fDone + '/' + f.tasks.length + ' tasks</span></div>' +
          (f.description ? '<div class="comment-snippet">' + esc(f.description) + '</div>' : '') +
          (subItems.length ? '<div style="margin-top:7px;font-size:11px;color:var(--muted);">' + subItems.length + ' sub-feature(s) defined</div>' : '') +
          (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 48)) + '</div>' : '') +
        '</div>';

        const phaseCellsHtml = visiblePhases.map((p) => {
          const cellTasks = f.tasks.filter((t) => (Number(t.phase) || 1) === p);
          const isInitialEmpty = cellTasks.length === 0 && f.tasks.length === 0 && Number(f.phase || 1) === p;
          if (cellTasks.length === 0 && !isInitialEmpty) {
            return '<div class="rm-phase-cell"><div class="rm-cell-empty" title="No deliverables scheduled for ' + esc(f.name) + ' in Phase ' + p + '">&mdash;</div></div>';
          }
          const cellSt = featureStatus(cellTasks);
          const cellDone = cellTasks.filter((t) => t.status === "done").length;
          const allRev = cellTasks.length > 0 && cellTasks.every((t) => t.kind === "revision");
          const hasRev = cellTasks.some((t) => t.kind === "revision");
          const isInitialPhase = Number(f.phase || 1) === p;
          const milestoneBadge = allRev ? '<span class="rev-chip">Revision</span>' : (hasRev && !isInitialPhase ? '<span class="rev-chip">Enhancement</span>' : '');
          const cellKey = f.id + "::p" + p;
          const isExpanded = expandedFeatures.has(cellKey);
          const visibleTasks = isExpanded ? cellTasks : cellTasks.slice(0, 4);
          const cellSubs = isInitialPhase ? (isExpanded ? subItems : subItems.slice(0, 3)) : [];

          return '<div class="rm-phase-cell">' +
            '<div class="node-card rm-phase-card' + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '" data-drag-id="p:' + esc(f.id) + ':' + p + '" data-rm-phase-card="' + p + '">' +
              '<div class="node-head">' +
                '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;"><span class="phase-pill">PHASE ' + p + '</span>' + milestoneBadge + '</div>' +
                '<span class="gate-tag ' + cellSt.cls + '">' + cellDone + '/' + cellTasks.length + '</span>' +
              '</div>' +
              (cellSubs.length ? '<div class="mini-list">' + cellSubs.map((sf) =>
                '<button type="button" class="mini-item" data-jump-feature="' + esc(f.id) + '"><span class="dot ' + cellSt.cls + '"></span><span class="lbl">' + esc(sf) + '</span></button>'
              ).join("") + '</div>' : '') +
              '<div class="mini-list">' +
                (visibleTasks.length ? visibleTasks.map((t) =>
                  '<button type="button" class="mini-item" data-open-task="' + esc(t.ref) + '"><span class="dot ' + esc(t.status) + '"></span><span class="lbl">' + esc(t.title) + '</span>' +
                  (t.kind === "revision" ? '<span class="rev-chip">Rev</span>' : '') +
                  ((t.dependsOn && t.dependsOn.length) ? '<span class="dep-chip" title="Has dependencies">' + t.dependsOn.length + ' dep</span>' : '') + '</button>'
                ).join("") : '<div class="brand-sub">No tasks in Phase ' + p + ' yet</div>') +
              '</div>' +
              ((cellTasks.length > 4 || (isInitialPhase && subItems.length > 3)) ? '<button type="button" class="more-btn" data-toggle-expand="' + esc(cellKey) + '">' + (isExpanded ? "Collapse" : "View all (" + cellTasks.length + ")") + '</button>' : '') +
            '</div>' +
          '</div>';
        }).join("");

        return '<div class="rm-feature-row" data-feature-id="' + esc(f.id) + '" style="grid-template-columns:' + colTemplate + '">' + featCardHtml + phaseCellsHtml + '</div>';
      }).join("");

      const matrixHtml = features.length
        ? '<div class="roadmap-matrix"><div class="rm-matrix-head" style="grid-template-columns:' + colTemplate + '">' + headColsHtml + '</div>' + rowsHtml + '</div>'
        : '<div class="node-card">No matching features on this roadmap yet.</div>';

      const grid = document.getElementById("roadmapGrid");
      grid.innerHTML = rootHtml + matrixHtml;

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
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
              '<button type="button" class="btn-sm" id="drawerFeatKanban">Filter in Kanban</button>' +
              '<button type="button" class="btn-sm" id="drawerFeatPrd">Open in PRD</button>' +
            '</div>',
            onMount: () => {
              const b = document.getElementById("drawerFeatKanban");
              if (b) b.addEventListener("click", () => {
                closeDrawer();
                document.getElementById("filterFeature").value = feat.id;
                switchView("kanban");
              });
              const prdBtn = document.getElementById("drawerFeatPrd");
              if (prdBtn) prdBtn.addEventListener("click", () => {
                closeDrawer();
                const searchBox = document.getElementById("globalSearch");
                if (searchBox && DATA.prdMarkdown) {
                  searchBox.value = countPrdMatches(DATA.prdMarkdown, feat.name) > 0 ? feat.name : (countPrdMatches(DATA.prdMarkdown, feat.id) > 0 ? feat.id : "");
                  syncHeaderAndCounts();
                }
                switchView("prd");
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
          const key = el.dataset.toggleExpand;
          if (expandedFeatures.has(key)) expandedFeatures.delete(key);
          else expandedFeatures.add(key);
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

    function countTechStackMatches(ts, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean || !ts) return 0;
      let total = 0;
      for (const l of ts.layers || []) {
        if ((String(l.title || "") + " " + String(l.subtitle || "") + " " + String(l.description || "")).toLowerCase().includes(clean)) total++;
        for (const it of l.items || []) {
          if ((String(it.name || "") + " " + String(it.role || "")).toLowerCase().includes(clean)) total++;
        }
      }
      return total;
    }

    /* ---------------- TECH STACK VIEW (ICONS + ANIMATED CONNECTIONS) ---------------- */
    function techIcon(key) {
      const icons = ${safeJsonEmbed(BRAND_ICONS)};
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

      const srcLabel = (ts.source === "auto-detected" ? "Auto-detected" : "Custom techstack.json") + (ts.topology ? " · " + ts.topology : "");
      bar.innerHTML = '<div class="pill-row">' +
        '<span class="gate-tag done">' + layers.length + ' nodes · ' + (ts.connections || []).length + ' active connections</span>' +
        '<span class="ts-source-badge">' + esc(srcLabel) + '</span>' +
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

    /* ---------------- ERD VIEW (INTEGRITY AUDIT + SQL DDL + MULTI-EDGE + CLUSTER COLORS) ---------------- */
    function countErdMatches(erdData, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean || !erdData) return 0;
      let total = 0;
      for (const t of erdData.tables || []) {
        if ((String(t.name || "") + " " + String(t.label || "") + " " + String(t.comment || "")).toLowerCase().includes(clean)) total++;
        for (const c of t.columns || []) {
          if ((String(c.name || "") + " " + String(c.type || "") + " " + String(c.comment || "")).toLowerCase().includes(clean)) total++;
        }
      }
      return total;
    }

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
          top: (r.top - stageRect.top) * inv,
          bottom: (r.bottom - stageRect.top) * inv,
          midY: ((r.top + r.bottom) / 2 - stageRect.top) * inv,
          height: (r.bottom - r.top) * inv,
        };
      };

      const pairGroups = new Map();
      for (const rel of erd.relations || []) {
        const key = [String(rel.from || ""), String(rel.to || "")].sort().join("::");
        if (!pairGroups.has(key)) pairGroups.set(key, []);
        pairGroups.get(key).push(rel);
      }

      let html = "<defs>" + ensureSvgMarker("erdArrow", false) + ensureSvgMarker("erdArrowActive", true) + "</defs>";
      for (const group of pairGroups.values()) {
        group.forEach((rel, idx) => {
          const a = tblRect(rel.from);
          const b = tblRect(rel.to);
          if (!a || !b) return;
          const active = selectedErdTableId && (rel.from === selectedErdTableId || rel.to === selectedErdTableId);
          const dim = selectedErdTableId && !active;
          const relColor = clusterColors.get(rel.from) || clusterColors.get(rel.to) || "var(--accent)";
          const marker = active ? "url(#erdArrowActive)" : "url(#erdArrow)";
          const tag = (rel.cardinality || "1:N") + (rel.label ? " · " + rel.label : "");
          const w = Math.max(48, tag.length * 6.3 + 14);

          if (rel.from === rel.to) {
            const loopSpread = 42 + idx * 28;
            const yOffset = (idx - (group.length - 1) / 2) * 18;
            const x1 = a.right;
            const y1 = Math.max(a.top + 16, Math.min(a.bottom - 16, a.midY - 14 + yOffset));
            const y2 = Math.max(a.top + 16, Math.min(a.bottom - 16, a.midY + 14 + yOffset));
            const d = "M " + x1 + " " + y1 + " C " + (x1 + loopSpread) + " " + (y1 - 24) + ", " + (x1 + loopSpread) + " " + (y2 + 24) + ", " + (x1 + 3) + " " + y2;
            html += '<path class="erd-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
            html += '<path class="erd-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" style="stroke:' + esc(relColor) + '" marker-end="' + marker + '" d="' + d + '" />';
            html += '<circle class="erd-port-dot" style="stroke:' + esc(relColor) + '" cx="' + x1 + '" cy="' + y1 + '" r="4"></circle>';
            const lx = x1 + loopSpread * 0.78;
            const ly = (y1 + y2) / 2;
            html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 9) + '" width="' + w + '" height="18"></rect>';
            html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(tag) + '</text>';
            return;
          }

          const spread = (idx - (group.length - 1) / 2) * 26;
          const goRight = b.left >= a.right - 10;
          const x1 = goRight ? a.right : a.left;
          const x2 = goRight ? b.left - 3 : b.right + 3;
          const y1 = Math.max(a.top + 16, Math.min(a.bottom - 16, a.midY + spread));
          const y2 = Math.max(b.top + 16, Math.min(b.bottom - 16, b.midY + spread));
          const curveBoost = Math.abs(spread) * 0.55;
          const dx = Math.max(36, Math.abs(x2 - x1) * 0.45) + curveBoost;
          const cx1 = goRight ? x1 + dx : x1 - dx;
          const cx2 = goRight ? x2 - dx : x2 + dx;
          const d = "M " + x1 + " " + y1 + " C " + cx1 + " " + (y1 + spread * 0.35) + ", " + cx2 + " " + (y2 + spread * 0.35) + ", " + x2 + " " + y2;
          html += '<path class="erd-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
          html += '<path class="erd-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" style="stroke:' + esc(relColor) + '" marker-end="' + marker + '" d="' + d + '" />';
          html += '<circle class="erd-port-dot" style="stroke:' + esc(relColor) + '" cx="' + x1 + '" cy="' + y1 + '" r="4"></circle>';
          const lx = (x1 + x2) / 2;
          const ly = (y1 + y2) / 2 + spread * 0.45 - 11;
          html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 9) + '" width="' + w + '" height="18"></rect>';
          html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(tag) + '</text>';
        });
      }
      svg.innerHTML = html;
    }

    function openErdSqlDrawer() {
      const erd = DATA.erdData || { engine: "", engineReason: "", tables: [], relations: [] };
      const chk = DATA.erdCheck || { ready: true, errors: [], warnings: [], stats: {} };
      const sqlObj = DATA.erdSql || { dialect: "postgres", sql: "" };
      const sqlText = sqlObj.sql || "-- No tables defined in .studio/erd.json yet.";
      const issueHtml = ((chk.errors && chk.errors.length) || (chk.warnings && chk.warnings.length))
        ? '<div class="drawer-box"><strong>ERD Integrity Check (' + (chk.errors.length) + ' errors, ' + (chk.warnings.length) + ' warnings):</strong>' +
          '<ul style="margin:6px 0 0;padding-left:18px;font-size:12px;">' +
            (chk.errors || []).map((e) => '<li style="color:var(--failed)">[Error] ' + esc(e) + '</li>').join("") +
            (chk.warnings || []).map((w) => '<li style="color:var(--doing)">[Warning] ' + esc(w) + '</li>').join("") +
          '</ul></div>'
        : '<div class="drawer-box" style="border-color:var(--done)"><strong>ERD Integrity Check:</strong> Clean (all PKs, foreign keys, relations, and indexes are valid).</div>';

      openGenericDrawer({
        ref: "ERD SCHEMA · " + String(sqlObj.dialect || erd.engine || "SQL").toUpperCase(),
        title: (erd.engine || "RDBMS") + " Architecture & SQL DDL",
        comment: erd.engineReason || "No engine rationale documented yet in .studio/erd.json.",
        noteKey: "erd:schema",
        noteLabel: "ERD RDBMS & Schema Design",
        extraHtml:
          issueHtml +
          '<div class="drawer-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
              '<strong>Baseline SQL DDL (' + esc(String(sqlObj.dialect || "postgres").toUpperCase()) + ')</strong>' +
              '<button type="button" class="btn-sm primary" id="copyErdSqlBtn">Copy SQL</button>' +
            '</div>' +
            '<pre class="erd-sql-pre">' + esc(sqlText) + '</pre>' +
          '</div>' +
          '<div class="drawer-box"><strong>CLI Export:</strong><div class="cli-row"><span>node studio.mjs erd --check --strict</span><button type="button" class="btn-sm" id="copyErdCliBtn">Copy</button></div></div>',
        onMount: () => {
          const copySql = document.getElementById("copyErdSqlBtn");
          if (copySql) copySql.addEventListener("click", (e) => copyText(sqlText, e.target));
          const copyCli = document.getElementById("copyErdCliBtn");
          if (copyCli) copyCli.addEventListener("click", (e) => copyText("node studio.mjs erd --check --strict", e.target));
        },
      });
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
        (c.unique ? ' <strong>[Unique]</strong>' : '') +
        (c.nullable ? ' <em>[Nullable]</em>' : '') +
        (c.comment ? '<div style="font-size:12px;color:var(--muted)">' + esc(c.comment) + '</div>' : '') + '</li>'
      ).join("");
      const idxListHtml = (tbl.indexes && tbl.indexes.length)
        ? '<div class="drawer-box"><strong>Indexes (' + tbl.indexes.length + '):</strong><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">' +
          tbl.indexes.map((ix) => '<span class="erd-idx-chip">' + esc(ix.name || "idx") + ' (' + esc((ix.columns || []).join(", ")) + ')' + (ix.unique ? " · UNIQUE" : "") + '</span>').join("") +
          '</div></div>'
        : "";
      const relListHtml = rels.length
        ? '<ul style="margin:6px 0 0;padding-left:18px">' + rels.map((r) => {
            const otherId = r.from === tid ? r.to : r.from;
            const otherExists = (erd.tables || []).some((t) => t.id === otherId);
            return '<li style="margin-bottom:7px;"><strong>' + esc(r.from) + ' &rarr; ' + esc(r.to) + ' (' + esc(r.cardinality || "1:N") + ')</strong>' +
              (r.onDelete ? ' <span class="layer-tag">ON DELETE ' + esc(String(r.onDelete).toUpperCase()) + '</span>' : '') +
              (otherExists && otherId !== tid ? ' <button type="button" class="erd-jump-btn" data-erd-jump="' + esc(otherId) + '">Jump to ' + esc(otherId) + ' &rarr;</button>' : '') +
              (r.comment ? '<div style="font-size:12px;color:var(--muted);margin-top:2px;">' + esc(r.comment) + '</div>' : '') + '</li>';
          }).join("") + '</ul>'
        : '<p style="margin:6px 0 0">No relations recorded yet.</p>';

      openGenericDrawer({
        ref: "ERD TABLE · " + (erd.engine || "RDBMS"),
        title: tbl.name + (tbl.label ? " — " + tbl.label : ""),
        comment: tbl.comment || "No table description yet.",
        noteKey: "erd:" + tbl.id,
        noteLabel: "ERD Table - " + tbl.name,
        extraHtml: '<div class="drawer-box"><strong>Columns &amp; Purpose:</strong><ul style="margin:6px 0 0;padding-left:18px">' + colListHtml + '</ul></div>' +
          idxListHtml +
          '<div class="drawer-box"><strong>Table Relations:</strong>' + relListHtml + '</div>',
        onMount: () => {
          document.querySelectorAll("[data-erd-jump]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const targetId = btn.dataset.erdJump;
              selectedErdTableId = targetId;
              renderErdView();
              openErdTableDrawer(targetId);
            });
          });
        },
      });
    }

    function renderErdView() {
      const erd = DATA.erdData || { engine: "", engineReason: "", tables: [], relations: [] };
      const chk = DATA.erdCheck || { ready: true, errors: [], warnings: [], stats: {} };
      const bar = document.getElementById("erdBar");
      const colsEl = document.getElementById("erdCols");
      const tables = erd.tables || [];
      const errCnt = (chk.errors || []).length;
      const warnCnt = (chk.warnings || []).length;

      bar.innerHTML = '<div class="pill-row">' +
        '<span class="gate-tag done">RDBMS: ' + esc(erd.engine || "Not selected") + '</span>' +
        (erd.engineReason ? '<button type="button" class="erd-reason-chip" id="erdReasonBtn" title="' + esc(erd.engineReason) + '">' + esc(erd.engineReason) + '</button>' : '') +
        '<span class="gate-tag ' + (errCnt > 0 ? "failed" : warnCnt > 0 ? "doing" : "done") + '" style="cursor:pointer;" id="erdCheckPill">' +
          (errCnt > 0 ? errCnt + " schema error(s)" : warnCnt > 0 ? warnCnt + " warning(s)" : "ERD Valid") +
        '</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-pk">PK</span> Primary Key</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-fk">FK</span> Table Link</span>' +
        '<span class="erd-legend-chip"><span class="key-badge key-uq">UQ</span> Unique</span>' +
      '</div>' +
      '<div class="pill-row">' +
        '<div class="erd-filter-row" id="erdFilterBar">' +
          ["all", "connected", "isolated"].map((f) => {
            const label = f === "all" ? "All (" + tables.length + ")" : f === "connected" ? "Connected" : "Isolated";
            return '<button type="button" class="btn-sm ' + (selectedErdFilter === f ? "primary" : "") + '" data-erd-filter="' + f + '">' + label + '</button>';
          }).join("") +
        '</div>' +
        '<button type="button" class="btn-sm primary" id="erdSqlBtn">View SQL DDL</button>' +
        (selectedErdTableId ? '<button type="button" class="btn-sm" id="erdResetSel">All Tables</button>' : '') +
      '</div>';

      const erdReset = document.getElementById("erdResetSel");
      if (erdReset) erdReset.addEventListener("click", () => { selectedErdTableId = null; renderErdView(); });
      const sqlBtn = document.getElementById("erdSqlBtn");
      if (sqlBtn) sqlBtn.addEventListener("click", openErdSqlDrawer);
      const reasonBtn = document.getElementById("erdReasonBtn");
      if (reasonBtn) reasonBtn.addEventListener("click", openErdSqlDrawer);
      const chkPill = document.getElementById("erdCheckPill");
      if (chkPill) chkPill.addEventListener("click", openErdSqlDrawer);
      bar.querySelectorAll("[data-erd-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedErdFilter = btn.dataset.erdFilter || "all";
          renderErdView();
        });
      });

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

      const clusterColors = computeErdClusters(tables, erd.relations || []);
      const filteredTables = tables.filter((t) => {
        const hasCluster = Boolean(clusterColors.get(t.id));
        if (selectedErdFilter === "connected" && !hasCluster) return false;
        if (selectedErdFilter === "isolated" && hasCluster) return false;
        if (!q) return true;
        if ((t.name + " " + (t.label || "") + " " + (t.comment || "")).toLowerCase().includes(q)) return true;
        return (t.columns || []).some((c) => (c.name + " " + (c.type || "") + " " + (c.comment || "")).toLowerCase().includes(q));
      });

      if (!filteredTables.length) {
        colsEl.innerHTML = '<div class="node-card">No tables match the current ERD filter or search query.</div>';
        drawErdWires();
        return;
      }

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
              '<div class="erd-col-left">' + badge + '<span class="erd-col-name">' + formatMdInline(c.name + (c.nullable ? '?' : ''), q) + '</span></div>' +
              '<span class="erd-type-pill">' + esc(c.type) + '</span>' +
            '</div>';
          }).join("");

          return '<article class="erd-table' + (isIso ? " isolated" : "") + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '"' + (tc ? ' style="--tc:' + esc(tc) + ';"' : '') + ' data-drag-id="erd:' + esc(t.id) + '" data-erd-table="' + esc(t.id) + '">' +
            '<div class="erd-head">' +
              '<div class="erd-head-left"><div class="erd-tbl-ico">' + tableIconSvg + '</div><div class="erd-name">' + formatMdInline(t.name, q) + '</div></div>' +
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

    /* ---------------- KANBAN VIEW (ANIMATED STUDIO CREW ARENA + 12 SPECIALIST CHARACTERS) ---------------- */
    const DEFAULT_COORDINATOR = {
      id: "coordinator",
      label: "Studio Coordinator",
      shortLabel: "Coordinator",
      color: "#38bdf8",
      description: "Splits work into independent atomic tasks, guards file locks, and delegates to specialist engineers.",
    };

    const DEFAULT_SPECIALISTS = [
      { id: "frontend", label: "Frontend Engineer", shortLabel: "Frontend", color: "#38bdf8", description: "Develops user-facing layouts, components, and client interactions on web or app interfaces." },
      { id: "backend", label: "Backend Engineer", shortLabel: "Backend", color: "#10b981", description: "Builds business logic, APIs, server workflows, and database management behind the scenes." },
      { id: "fullstack", label: "Full-Stack Engineer", shortLabel: "Full-Stack", color: "#6366f1", description: "Delivers end-to-end features across frontend interfaces, backend APIs, and live data integration." },
      { id: "mobile", label: "Mobile Engineer", shortLabel: "Mobile", color: "#f97316", description: "Builds native and cross-platform applications for Android and iOS devices." },
      { id: "devops", label: "DevOps / Cloud Engineer", shortLabel: "DevOps", color: "#8b5cf6", description: "Manages infrastructure, automated CI/CD pipelines, containers, and cloud deployments." },
      { id: "qa", label: "QA / Test Engineer", shortLabel: "QA / Test", color: "#ec4899", description: "Designs and runs automated verification suites to guarantee product quality and catch bugs early." },
      { id: "ai-ml", label: "AI & Machine Learning Engineer", shortLabel: "AI / ML", color: "#a855f7", description: "Builds large-scale AI workflows, machine learning models, embeddings, and inference pipelines." },
      { id: "game", label: "Game Engineer", shortLabel: "Game", color: "#ef4444", description: "Develops gameplay loops, physics, rendering, and interactive systems using a game engine." },
      { id: "data-analyst", label: "Data Analyst", shortLabel: "Data Analyst", color: "#06b6d4", description: "Explores datasets, uncovers business insights, and builds analytical summaries and reports." },
      { id: "analytics", label: "Analytics Engineer", shortLabel: "Analytics", color: "#14b8a6", description: "Builds SQL and dbt transformation pipelines, models clean data warehouses, and enforces Git and testing discipline." },
      { id: "bi", label: "BI Developer / Engineer", shortLabel: "BI Dev", color: "#f59e0b", description: "Architects executive dashboards, automated reporting, and data models for real-time stakeholder metrics." },
      { id: "data", label: "Data Engineer", shortLabel: "Data Eng", color: "#3b82f6", description: "Builds and maintains end-to-end data infrastructure (ETL/ELT, data lakes, warehouses, streaming) in Python, Scala, or Go." },
    ];

    function getCrewCatalog() {
      const cat = DATA && DATA.specialistCatalog ? DATA.specialistCatalog : null;
      return {
        coordinator: (cat && cat.coordinator) || DEFAULT_COORDINATOR,
        roles: (cat && Array.isArray(cat.roles) && cat.roles.length) ? cat.roles : DEFAULT_SPECIALISTS,
      };
    }

    function inferClientRole(task) {
      if (task && task.role) {
        const clean = String(task.role).trim().toLowerCase();
        if (clean) return clean;
      }
      const hay = ((task && task.title ? task.title : "") + " " + (task && task.description ? task.description : "") + " " + ((task && Array.isArray(task.files) ? task.files : []).join(" "))).toLowerCase();
      if (hay.includes("dbt") || hay.includes("transformation pipeline") || hay.includes("data mart") || hay.includes("warehouse model")) return "analytics";
      if (hay.includes("powerbi") || hay.includes("tableau") || hay.includes("looker") || hay.includes("metabase") || hay.includes("kpi report") || hay.includes("executive dashboard")) return "bi";
      if (hay.includes("etl") || hay.includes("elt") || hay.includes("data lake") || hay.includes("airflow") || hay.includes("spark") || hay.includes("kafka") || hay.includes("streaming pipeline")) return "data";
      if (hay.includes("data analyst") || hay.includes("cohort") || hay.includes("business insight") || hay.includes("exploratory analysis")) return "data-analyst";
      if (hay.includes("llm") || hay.includes("rag") || hay.includes("embedding") || hay.includes("pytorch") || hay.includes("tensorflow") || hay.includes("machine learning") || hay.includes("inference")) return "ai-ml";
      if (hay.includes("unity") || hay.includes("godot") || hay.includes("unreal") || hay.includes("shader") || hay.includes("game engine") || hay.includes("gameplay")) return "game";
      if (hay.includes("android") || hay.includes("ios") || hay.includes("flutter") || hay.includes("react native") || hay.includes("expo") || hay.includes("swift") || hay.includes("kotlin")) return "mobile";
      if (hay.includes("docker") || hay.includes("kubernetes") || hay.includes("ci/cd") || hay.includes("github actions") || hay.includes("terraform") || hay.includes("nginx")) return "devops";
      if (hay.includes("playwright") || hay.includes("cypress") || hay.includes("vitest") || hay.includes("jest") || hay.includes("k6") || hay.includes("pentest") || hay.includes("e2e")) return "qa";
      const layer = String((task && task.layer) || "").toLowerCase();
      if (layer === "prototype" || layer === "frontend") return "frontend";
      if (layer === "backend") return "backend";
      if (layer === "testing") return "qa";
      if (layer === "deploy" || layer === "infra") return "devops";
      return "fullstack";
    }

    function getClientSpecialistMeta(taskOrRole) {
      const cat = getCrewCatalog();
      if (taskOrRole === "coordinator") return cat.coordinator;
      const roleId = typeof taskOrRole === "string" ? taskOrRole : inferClientRole(taskOrRole);
      return cat.roles.find((r) => r.id === roleId) || cat.roles.find((r) => r.id === "fullstack") || DEFAULT_SPECIALISTS[2];
    }

    function renderCrewCharacterSvg(roleId, status) {
      const meta = getClientSpecialistMeta(roleId);
      const col = meta.color || "#38bdf8";
      const isFailed = status === "failed";
      const isStale = status === "stale";
      const visorBg = isFailed ? "#450a0a" : "#0f172a";
      const eyes = isFailed
        ? '<path d="M21 26l4 4m0-4l-4 4M39 26l4 4m0-4l-4 4" stroke="#fca5a5" stroke-width="2.4" stroke-linecap="round"/>'
        : '<g class="crew-eye"><circle cx="24" cy="28" r="3" fill="' + col + '"/><circle cx="40" cy="28" r="3" fill="' + col + '"/><circle cx="25" cy="27" r="1" fill="#fff"/><circle cx="41" cy="27" r="1" fill="#fff"/></g>';

      let crest = "";
      if (roleId === "coordinator") {
        crest = '<path d="M22 14l4-6 6 4 6-4 4 6" stroke="' + col + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="32" cy="8" r="2.2" fill="' + col + '"/>';
      } else if (roleId === "frontend") {
        crest = '<path d="M23 47l-5 4 5 4M41 47l5 4-5 4M34 45l-4 12" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
      } else if (roleId === "backend") {
        crest = '<rect x="21" y="45" width="22" height="5" rx="2" fill="' + col + '" opacity="0.85"/><rect x="21" y="52" width="22" height="5" rx="2" fill="' + col + '" opacity="0.55"/>';
      } else if (roleId === "fullstack") {
        crest = '<path d="M32 43l9 4.5-9 4.5-9-4.5z" fill="' + col + '"/><path d="M23 52l9 4.5 9-4.5" stroke="' + col + '" stroke-width="2.3" stroke-linecap="round" fill="none"/>';
      } else if (roleId === "mobile") {
        crest = '<rect x="26" y="44" width="12" height="15" rx="2.5" stroke="' + col + '" stroke-width="2.2" fill="none"/><circle cx="32" cy="56" r="1.2" fill="' + col + '"/>';
      } else if (roleId === "devops") {
        crest = '<path d="M23 55h18a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 21 47.5 4 4 0 0 0 23 55z" fill="' + col + '" opacity="0.85"/>';
      } else if (roleId === "qa") {
        crest = '<path d="M23 45h18v6c0 4.5-9 7.5-9 7.5s-9-3-9-7.5z" fill="' + col + '" opacity="0.25" stroke="' + col + '" stroke-width="2"/><path d="M28 50l3 3 5-5" stroke="' + col + '" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
      } else if (roleId === "ai-ml") {
        crest = '<path d="M24 14L20 7M40 14L44 7" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="6.5" r="2.5" fill="' + col + '"/><circle cx="44" cy="6.5" r="2.5" fill="' + col + '"/><circle cx="32" cy="51" r="4" stroke="' + col + '" stroke-width="2" fill="none"/><circle cx="32" cy="51" r="1.6" fill="' + col + '"/>';
      } else if (roleId === "game") {
        crest = '<rect x="20" y="45" width="24" height="12" rx="5" stroke="' + col + '" stroke-width="2.1" fill="none"/><path d="M26 49v4M24 51h4" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="50" r="1.4" fill="' + col + '"/><circle cx="41" cy="52.5" r="1.4" fill="' + col + '"/>';
      } else if (roleId === "data-analyst") {
        crest = '<rect x="22" y="51" width="4" height="6" rx="1" fill="' + col + '"/><rect x="30" y="47" width="4" height="10" rx="1" fill="' + col + '"/><rect x="38" y="44" width="4" height="13" rx="1" fill="' + col + '"/>';
      } else if (roleId === "analytics") {
        crest = '<path d="M24 46l8 5-8 5M32 46l8 5-8 5" stroke="' + col + '" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
      } else if (roleId === "bi") {
        crest = '<circle cx="32" cy="51" r="6.5" stroke="' + col + '" stroke-width="2" fill="none"/><path d="M32 51l4-4M32 51V45" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
      } else {
        crest = '<ellipse cx="32" cy="46" rx="9" ry="3" stroke="' + col + '" stroke-width="2" fill="none"/><path d="M23 46v8c0 1.6 4 3 9 3s9-1.4 9-3v-8" stroke="' + col + '" stroke-width="2" fill="none"/>';
      }

      const antenna = (roleId === "coordinator" || roleId === "ai-ml")
        ? ""
        : '<line x1="32" y1="14" x2="32" y2="8" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="32" cy="6.5" r="2.5" fill="' + (isStale ? "#f59e0b" : col) + '"/>';

      return '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
        antenna +
        '<rect x="11" y="24" width="4" height="10" rx="2" fill="' + col + '" opacity="0.75"/>' +
        '<rect x="49" y="24" width="4" height="10" rx="2" fill="' + col + '" opacity="0.75"/>' +
        '<rect x="14" y="14" width="36" height="26" rx="11" fill="#1e293b" stroke="' + (isStale ? "#f59e0b" : col) + '" stroke-width="2"/>' +
        '<rect x="18" y="20" width="28" height="15" rx="6.5" fill="' + visorBg + '"/>' +
        eyes +
        '<path d="M22 42h20a6 6 0 0 1 6 6v10a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V48a6 6 0 0 1 6-6z" fill="#1e293b" stroke="' + col + '" stroke-opacity="0.6" stroke-width="1.6"/>' +
        crest +
      '</svg>';
    }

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

    function isElapsedStale(iso) {
      if (!iso) return false;
      const diffMs = Date.now() - new Date(iso).getTime();
      return Number.isFinite(diffMs) && diffMs >= 20 * 60 * 1000;
    }

    function tickWorkerTimers() {
      document.querySelectorAll(".worker-timer[data-started-at]").forEach((el) => {
        const started = el.dataset.startedAt;
        el.textContent = formatElapsed(started);
        const card = el.closest(".crew-card");
        if (card) card.classList.toggle("stale", isElapsedStale(started));
      });
    }

    function drawCrewBeams() {
      const stage = document.getElementById("crewStage");
      const svg = document.getElementById("crewBeamSvg");
      const hub = document.getElementById("crewCoordinator");
      if (!stage || !svg || !hub) {
        if (svg) svg.innerHTML = "";
        return;
      }
      const cards = stage.querySelectorAll(".crew-card");
      if (!cards.length) {
        svg.innerHTML = "";
        return;
      }
      const sr = stage.getBoundingClientRect();
      const hr = hub.getBoundingClientRect();
      const x1 = hr.right - sr.left;
      const y1 = (hr.top + hr.bottom) / 2 - sr.top;
      let html = "";
      cards.forEach((c) => {
        const cr = c.getBoundingClientRect();
        const x2 = cr.left - sr.left;
        const y2 = (cr.top + cr.bottom) / 2 - sr.top;
        const color = c.dataset.roleColor || "#38bdf8";
        const dx = Math.max(24, Math.abs(x2 - x1) * 0.48);
        const d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
        html += '<path class="crew-beam-base" d="' + d + '" />';
        html += '<path class="crew-beam-flow" style="stroke:' + esc(color) + '" d="' + d + '" />';
        html += '<circle cx="' + x2 + '" cy="' + y2 + '" r="3.5" fill="' + esc(color) + '" />';
      });
      svg.innerHTML = html;
    }

    function renderSubagentMonitor() {
      const box = document.getElementById("subagentMonitor");
      if (!box) return;
      const isLiveHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
      const doing = DATA.tasks.filter((t) => t.status === "doing");
      const failed = DATA.tasks.filter((t) => t.status === "failed");
      const staleCount = doing.filter((t) => isElapsedStale(t.startedAt)).length;
      const cat = getCrewCatalog();

      const headerHtml =
        '<div class="crew-head">' +
          '<div class="crew-head-left">' +
            '<span class="crew-head-title">Studio Crew &amp; Live Subagent Arena</span>' +
            '<span class="gate-tag ' + (doing.length ? "doing" : "done") + '">' + doing.length + ' active ' + (doing.length === 1 ? "specialist" : "specialists") + '</span>' +
            (staleCount > 0 ? '<span class="crew-stale-badge">' + staleCount + ' stale &gt;20m</span>' : '') +
            (failed.length > 0 ? '<span class="gate-tag failed">' + failed.length + ' failed</span>' : '') +
          '</div>' +
          '<div class="crew-head-actions">' +
            '<button type="button" class="btn-sm ' + (crewRosterOpen ? "active" : "") + '" id="toggleCrewRosterBtn">' +
              (crewRosterOpen ? "Hide" : "Show") + ' 12 Specialists' +
            '</button>' +
            '<span class="gate-tag ' + (isLiveHttp ? "done" : "") + '">' + (isLiveHttp ? "Real-Time SSE Ready" : "Static File Mode") + '</span>' +
          '</div>' +
        '</div>';

      const coordCardHtml =
        '<article class="crew-coordinator" id="crewCoordinator">' +
          (doing.length ? '<div class="crew-port out"></div>' : '') +
          '<div class="crew-coord-top">' +
            '<div class="crew-avatar' + (doing.length ? "" : " idle") + '" style="--rc:#38bdf8;">' + renderCrewCharacterSvg("coordinator", doing.length ? "doing" : "idle") + '</div>' +
            '<div>' +
              '<span class="crew-role-pill" style="--rc:#38bdf8;">Studio Coordinator</span>' +
              '<div style="font-weight:700;font-size:13px;margin-top:4px;">' +
                (doing.length ? "Delegating " + doing.length + " parallel stream(s)" : "Standby — Ready to Dispatch") +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:11.5px;color:var(--muted);line-height:1.4;">' + esc(cat.coordinator.description) + '</div>' +
          '<button type="button" class="btn-sm" id="copyParallelDispatchBtn">Copy Next Parallel Command</button>' +
        '</article>';

      const workersHtml = doing.length
        ? doing.map((t) => {
            const worker = t.assignedTo || "Main Agent";
            const rMeta = getClientSpecialistMeta(t);
            const stale = isElapsedStale(t.startedAt);
            const files = Array.isArray(t.files) ? t.files : [];
            return '<article class="crew-card' + (stale ? " stale" : "") + '" style="--rc:' + esc(rMeta.color) + '" data-role-color="' + esc(rMeta.color) + '" data-open-task="' + esc(t.ref) + '">' +
              '<div class="crew-port in" style="border-color:' + esc(rMeta.color) + '"></div>' +
              '<div class="crew-card-top">' +
                '<div class="crew-avatar sm" style="--rc:' + esc(rMeta.color) + '">' + renderCrewCharacterSvg(rMeta.id, stale ? "stale" : "doing") + '</div>' +
                '<div style="flex:1;min-width:0;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<span class="crew-role-pill" style="--rc:' + esc(rMeta.color) + '">' + esc(rMeta.shortLabel) + '</span>' +
                    '<span class="worker-timer" data-started-at="' + esc(t.startedAt || "") + '">' + formatElapsed(t.startedAt) + '</span>' +
                  '</div>' +
                  '<div style="font-size:11.5px;font-weight:700;margin-top:3px;color:var(--text);">' + esc(worker) + (stale ? ' <span class="crew-stale-badge">Stale</span>' : '') + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="worker-task-title">' + esc(t.title) + '</div>' +
              '<div class="ref-txt">' + esc(t.ref) + ' · ' + esc(t.layer) + (t.kind === "revision" ? ' · <span class="rev-chip">Revision</span>' : '') + '</div>' +
              '<div class="crew-files-row">' +
                (files.length
                  ? files.slice(0, 3).map((f) => '<span class="crew-file-chip">' + esc(f) + '</span>').join("") + (files.length > 3 ? '<span class="crew-file-chip">+' + (files.length - 3) + ' more</span>' : '')
                  : '<span class="crew-file-chip warn">No files[] lock</span>') +
              '</div>' +
            '</article>';
          }).join("")
        : '<div class="crew-standby">' +
            '<span>No specialists active right now. Coordinator runs <code>node studio.mjs next --parallel</code> to assign non-overlapping files to your 12-role engineering crew.</span>' +
            '<span class="gate-tag done">File-Lock Guard Ready</span>' +
          '</div>';

      const failedHtml = failed.length
        ? '<div class="crew-failed-strip">' +
            '<div style="font-size:12px;font-weight:700;color:var(--failed);">Failed Tasks Awaiting Recovery (' + failed.length + ')</div>' +
            failed.slice(0, 3).map((t) => {
              const rMeta = getClientSpecialistMeta(t);
              const lastFail = (t.log || []).slice().reverse().find((l) => l.action === "fail");
              return '<div class="crew-failed-card" data-open-task="' + esc(t.ref) + '">' +
                '<div style="display:flex;align-items:center;gap:9px;">' +
                  '<div class="crew-avatar sm" style="--rc:#ef4444">' + renderCrewCharacterSvg(rMeta.id, "failed") + '</div>' +
                  '<div><strong>' + esc(t.ref) + '</strong> <span class="crew-role-pill" style="--rc:' + esc(rMeta.color) + '">' + esc(rMeta.shortLabel) + '</span>' +
                  '<div style="font-size:11.5px;color:var(--failed);">' + esc(lastFail ? lastFail.note : "Task stalled — click to copy retry prompt") + '</div></div>' +
                '</div>' +
                '<span class="btn-sm primary">Inspect &amp; Retry</span>' +
              '</div>';
            }).join("") +
          '</div>'
        : "";

      const rosterHtml = crewRosterOpen
        ? '<div class="crew-roster-grid">' + cat.roles.map((r) => {
            const busyCount = doing.filter((t) => getClientSpecialistMeta(t).id === r.id).length;
            return '<div class="crew-roster-card" style="--rc:' + esc(r.color) + '">' +
              '<div class="crew-avatar sm' + (busyCount ? "" : " idle") + '" style="--rc:' + esc(r.color) + '">' + renderCrewCharacterSvg(r.id, busyCount ? "doing" : "idle") + '</div>' +
              '<div>' +
                '<div class="crew-roster-title">' + esc(r.label) + (busyCount ? ' <span class="gate-tag doing">' + busyCount + ' busy</span>' : '') + '</div>' +
                '<div class="crew-roster-desc">' + esc(r.description) + '</div>' +
              '</div>' +
            '</div>';
          }).join("") + '</div>'
        : "";

      box.innerHTML = headerHtml +
        '<div class="crew-stage" id="crewStage">' +
          '<svg class="crew-beam-svg" id="crewBeamSvg"></svg>' +
          coordCardHtml +
          '<div class="crew-workers">' + workersHtml + '</div>' +
        '</div>' +
        failedHtml +
        rosterHtml;

      const rosterBtn = document.getElementById("toggleCrewRosterBtn");
      if (rosterBtn) {
        rosterBtn.addEventListener("click", () => {
          crewRosterOpen = !crewRosterOpen;
          renderSubagentMonitor();
        });
      }
      const dispatchBtn = document.getElementById("copyParallelDispatchBtn");
      if (dispatchBtn) {
        dispatchBtn.addEventListener("click", (e) => copyText("node studio.mjs next --parallel", e.target));
      }
      box.querySelectorAll("[data-open-task]").forEach((el) => {
        el.addEventListener("click", () => openTaskDrawer(el.dataset.openTask));
      });
      requestAnimationFrame(drawCrewBeams);
    }

    function countKanbanMatches(tasks, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean) return 0;
      let total = 0;
      for (const t of tasks || []) {
        const filesStr = Array.isArray(t.files) ? t.files.join(" ") : "";
        const hay = (String(t.title || "") + " " + String(t.ref || "") + " " + String(t.description || "") + " " + String(t.assignedTo || "") + " " + String(t.role || "") + " " + filesStr).toLowerCase();
        if (hay.includes(clean)) total++;
      }
      return total;
    }

    function populateFilters() {
      const fPhase = document.getElementById("filterPhase");
      const fLayer = document.getElementById("filterLayer");
      const fFeat = document.getElementById("filterFeature");
      const fWorker = document.getElementById("filterWorker");
      const prevP = fPhase.value || "all";
      const prevL = fLayer.value || "all";
      const prevF = fFeat.value || "all";
      const prevW = fWorker ? (fWorker.value || "all") : "all";
      const phases = [...new Set(DATA.tasks.map((t) => t.phase || 1))].sort((a, b) => a - b);
      const layers = [...new Set(DATA.tasks.map((t) => t.layer).filter(Boolean))];
      const workers = [...new Set(DATA.tasks.map((t) => t.assignedTo).filter(Boolean))];
      fPhase.innerHTML = '<option value="all">All Phases</option>' + phases.map((p) => '<option value="' + p + '">Phase ' + p + '</option>').join("");
      fLayer.innerHTML = '<option value="all">All Layers</option>' + layers.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join("");
      fFeat.innerHTML = '<option value="all">All Features</option>' + DATA.features.map((f) => '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>').join("");
      if (fWorker) {
        fWorker.innerHTML = '<option value="all">All Workers</option>' + workers.map((w) => '<option value="' + esc(w) + '">' + esc(w) + '</option>').join("");
        if ([...fWorker.options].some((o) => o.value === prevW)) fWorker.value = prevW;
      }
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
      const wVal = (document.getElementById("filterWorker") && document.getElementById("filterWorker").value) || "all";
      const kVal = (document.getElementById("filterKind") && document.getElementById("filterKind").value) || "all";
      const featMap = new Map(DATA.features.map((f) => [f.id, f.name]));
      const notes = loadNotes();
      const prevMap = loadJsonStore(KANBAN_STATE_KEY, {});
      const nextMap = {};

      const filtered = DATA.tasks.filter((t) => {
        if (pVal !== "all" && String(t.phase || 1) !== pVal) return false;
        if (lVal !== "all" && t.layer !== lVal) return false;
        if (fVal !== "all" && t.feature !== fVal) return false;
        if (wVal !== "all" && (t.assignedTo || "") !== wVal) return false;
        if (kVal !== "all" && (t.kind || "feature") !== kVal) return false;
        if (q) {
          const filesStr = Array.isArray(t.files) ? t.files.join(" ") : "";
          const hay = (t.title + " " + t.ref + " " + (t.description || "") + " " + (t.assignedTo || "") + " " + (t.role || "") + " " + filesStr).toLowerCase();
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
            const rMeta = getClientSpecialistMeta(t);
            const fileCnt = Array.isArray(t.files) ? t.files.length : 0;
            return '<article class="k-card ' + esc(t.status) + (moved ? " just-moved" : "") + '" data-open-task="' + esc(t.ref) + '">' +
              '<div class="k-card-top"><span class="ref-txt">' + esc(t.ref) + '</span><span class="layer-tag">' + esc(t.layer) + '</span></div>' +
              '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<span class="crew-role-pill" style="--rc:' + esc(rMeta.color) + '">' + esc(rMeta.shortLabel) + '</span>' +
                (t.kind === "revision" ? '<span class="rev-chip">Revision</span>' : '') +
                (t.assignedTo ? '<span class="worker-badge" style="margin:0;"><span class="dot ' + esc(t.status) + '"></span><span>' + esc(t.assignedTo) + '</span></span>' : '') +
                (t.exclusive ? '<span class="rev-chip">Exclusive Lock</span>' : '') +
              '</div>' +
              '<h4>' + formatMdInline(t.title, q) + '</h4>' +
              (t.status === "failed" ? '<div class="k-fail-banner">' + esc(lastFail ? lastFail.note : "Stalled — needs a fix & retry to In Progress") + '</div>' : '') +
              (hasNote ? '<div class="user-note-pill" style="margin:0 0 6px;">Your note attached</div>' : '') +
              '<div class="k-card-foot"><span>Phase ' + esc(t.phase) + ' · ' + esc(featMap.get(t.feature) || t.feature) + '</span><span>' + (fileCnt > 0 ? fileCnt + ' file(s) · ' : '') + (t.acceptanceCriteria?.length || 0) + ' checks</span></div>' +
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
    function countDesignMatches(designMd, pages, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean) return 0;
      let total = countTextMatches(designMd, clean);
      for (const p of pages || []) {
        const hay = String(p.title || "") + " " + String(p.id || "") + " " + String(p.deviceType || "");
        total += countTextMatches(hay, clean);
      }
      return total;
    }

    function renderDesignModalNotePanel(page) {
      const bar = document.getElementById("designModalNoteBar");
      if (!bar || !page) return;
      if (!designModalNoteOpen) {
        bar.style.display = "none";
        bar.innerHTML = "";
        return;
      }
      const key = "design:screen-" + page.id;
      const label = "Stitch Screen: " + (page.title || page.id) + " (" + (page.deviceType || "SCREEN") + ")";
      const savedVal = getNoteText(key);
      bar.style.display = "block";
      bar.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong>Revision Note — ' + esc(label) + '</strong>' +
          '<span class="gate-tag note">' + (savedVal ? "Saved" : "Draft") + '</span>' +
        '</div>' +
        '<textarea class="prd-note-input" id="designModalNoteInput" placeholder="Describe layout, copy, or component fixes for this Stitch screen...">' + esc(savedVal) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="btn-sm primary" id="designModalSaveNoteBtn">Save Note</button>' +
          '<button type="button" class="btn-sm" id="designModalCopyNoteBtn">Copy Correction for AI</button>' +
          (savedVal ? '<button type="button" class="btn-sm" id="designModalDelNoteBtn">Delete</button>' : '') +
        '</div>';

      const inp = document.getElementById("designModalNoteInput");
      document.getElementById("designModalSaveNoteBtn").addEventListener("click", () => {
        saveNote(key, label, inp ? inp.value : "");
        renderDesignModalNotePanel(page);
        if (currentView === "design") renderDesignView();
      });
      document.getElementById("designModalCopyNoteBtn").addEventListener("click", (e) => {
        const txt = inp ? inp.value : "";
        saveNote(key, label, txt);
        copyText("[Correction " + label + "]: " + (txt.trim() || "(Please revise this Stitch screen)"), e.target);
        if (currentView === "design") renderDesignView();
      });
      const delBtn = document.getElementById("designModalDelNoteBtn");
      if (delBtn) {
        delBtn.addEventListener("click", () => {
          saveNote(key, label, "");
          renderDesignModalNotePanel(page);
          if (currentView === "design") renderDesignView();
        });
      }
      if (inp) inp.focus();
    }

    function openDesignModal(page, list, index) {
      if (Array.isArray(list) && list.length > 0) {
        activeDesignModalList = list;
        activeDesignModalIndex = Math.max(0, Math.min(list.length - 1, Number(index) || 0));
      } else {
        activeDesignModalList = [page];
        activeDesignModalIndex = 0;
      }
      const curPage = activeDesignModalList[activeDesignModalIndex] || page;
      document.getElementById("designModalMeta").textContent = (curPage.deviceType || "SCREEN") + " · " + curPage.width + "x" + curPage.height;
      document.getElementById("designModalTitle").textContent = curPage.title || curPage.id;

      const prevBtn = document.getElementById("designModalPrev");
      const nextBtn = document.getElementById("designModalNext");
      const ctr = document.getElementById("designModalCounter");
      const noteBtn = document.getElementById("designModalNoteBtn");
      if (ctr) ctr.textContent = (activeDesignModalIndex + 1) + " / " + activeDesignModalList.length;
      if (prevBtn) prevBtn.disabled = activeDesignModalIndex <= 0;
      if (nextBtn) nextBtn.disabled = activeDesignModalIndex >= activeDesignModalList.length - 1;
      if (noteBtn) {
        const hasN = Boolean(getNoteText("design:screen-" + curPage.id));
        noteBtn.textContent = designModalNoteOpen ? "Hide Note" : (hasN ? "Edit Note" : "Revise Note");
        noteBtn.classList.toggle("active", designModalNoteOpen || hasN);
      }

      renderDesignModalNotePanel(curPage);

      const body = document.getElementById("designModalBody");
      body.innerHTML = "";
      if (curPage.html) {
        const frame = document.createElement("iframe");
        frame.className = "design-modal-iframe";
        frame.setAttribute("sandbox", "allow-scripts");
        frame.style.width = (curPage.deviceType === "MOBILE" ? Math.min(430, curPage.width + 24) : Math.min(1180, curPage.width)) + "px";
        frame.srcdoc = curPage.html;
        body.appendChild(frame);
      } else if (curPage.imagePath) {
        const img = document.createElement("img");
        img.src = curPage.imagePath;
        img.alt = curPage.title || "Design Preview";
        img.style.maxWidth = "100%";
        img.style.borderRadius = "10px";
        body.appendChild(img);
      } else {
        body.innerHTML = '<div class="drawer-box">Prototype HTML file is not available in .stitch/designs/.</div>';
      }
      document.getElementById("designModalBackdrop").classList.add("open");
    }

    function stepDesignModal(delta) {
      if (!activeDesignModalList.length) return;
      const nextIdx = activeDesignModalIndex + delta;
      if (nextIdx < 0 || nextIdx >= activeDesignModalList.length) return;
      openDesignModal(activeDesignModalList[nextIdx], activeDesignModalList, nextIdx);
    }

    function closeDesignModal() {
      designModalNoteOpen = false;
      document.getElementById("designModalBackdrop").classList.remove("open");
      document.getElementById("designModalBody").innerHTML = "";
      const bar = document.getElementById("designModalNoteBar");
      if (bar) { bar.style.display = "none"; bar.innerHTML = ""; }
    }

    function renderDesignView() {
      const container = document.getElementById("designContainer");
      const pages = Array.isArray(DATA.designPages) ? DATA.designPages : [];
      const meta = DATA.designMeta || {};
      const q = (document.getElementById("globalSearch").value || "").trim();
      const qLower = q.toLowerCase();
      const notes = loadNotes();

      const filteredPages = pages.filter((p) => {
        const dev = String(p.deviceType || "MOBILE").toUpperCase();
        if (selectedDesignDevice !== "ALL" && dev !== selectedDesignDevice) return false;
        if (!qLower) return true;
        return (String(p.title || "") + " " + String(p.id || "") + " " + dev).toLowerCase().includes(qLower);
      });

      const safeProjectUrl = safeHttpUrl(meta.projectUrl);
      const stitchLink = safeProjectUrl
        ? '<a href="' + esc(safeProjectUrl) + '" target="_blank" rel="noopener noreferrer" class="btn-sm" style="text-decoration:none;">Open in Stitch</a>'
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

      const ds = DATA.designSync || null;
      let syncBannerHtml = "";
      if (ds) {
        let syncCls = "synced";
        let syncLabel = "Synced";
        let syncDesc = ds.downloadedCount + " screen(s) downloaded and up to date.";
        let syncActionBtn = "";
        if (ds.status === "missing_downloads") {
          syncCls = "error";
          syncLabel = "Missing Downloads (" + ds.missingScreens.length + ")";
          syncDesc = "Screens in .stitch/metadata.json missing local HTML: " + ds.missingScreens.map((m) => m.title || m.id).join(", ");
          syncActionBtn = '<button type="button" class="btn-sm primary" id="copyStitchDownloadBtn">Copy Sync Download Prompt</button>';
        } else if (ds.status === "design_stale") {
          syncCls = "warn";
          syncLabel = "DESIGN.md Updated";
          syncDesc = "Local DESIGN.md was edited more recently than .stitch/metadata.json. Push updates to Stitch MCP.";
          syncActionBtn = '<button type="button" class="btn-sm primary" id="copyStitchPushBtn">Copy Push DESIGN.md to Stitch Prompt</button>';
        } else if (ds.status === "no_stitch_yet") {
          syncCls = "warn";
          syncLabel = "Ready for Stitch Push";
          syncDesc = "Approve your anti-slop DESIGN.md below, then generate screens via Stitch MCP in Stage 2A.";
          syncActionBtn = '<button type="button" class="btn-sm primary" id="copyStitchPushBtn">Copy Push DESIGN.md to Stitch Prompt</button>';
        }
        syncBannerHtml = '<div class="design-sync-banner ' + syncCls + '">' +
          '<div class="design-sync-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<strong>Stitch Sync Status</strong>' +
              '<span class="gate-tag ' + (syncCls === "synced" ? "done" : syncCls === "warn" ? "doing" : "failed") + '">' + esc(syncLabel) + '</span>' +
              '<span class="ref-txt">' + esc(syncDesc) + '</span>' +
            '</div>' +
            syncActionBtn +
          '</div>' +
        '</div>';
      }

      if (designSubTab === "system") {
        const dc = DATA.designCheck;
        let dcBanner = "";
        if (dc && dc.exists) {
          const allIssues = [].concat(dc.errors || []).concat(dc.warnings || []);
          const ccTotal = (dc.contrastChecks || []).length;
          const ccPass = (dc.contrastChecks || []).filter((c) => c.passesAA).length;
          const issuesHtml = allIssues.length
            ? '<details><summary style="cursor:pointer;font-size:12.5px;font-weight:600;">View ' + allIssues.length + ' design finding(s)</summary>' +
                '<ul class="prd-check-issues">' + allIssues.map((it) => '<li>' + esc(it) + '</li>').join("") + '</ul></details>'
            : '';
          dcBanner = '<div class="prd-check-banner ' + (dc.ready ? "ready" : dc.ok ? "warn" : "error") + '" style="margin-bottom:14px;">' +
            '<div class="prd-check-head">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong>Anti-Slop &amp; Business DESIGN.md Audit</strong>' +
                '<span class="gate-tag ' + (dc.ready ? "done" : dc.ok ? "doing" : "failed") + '">' + esc((dc.ready ? "Ready" : dc.ok ? "Needs Details" : "Blocked") + " · " + dc.score + "/100") + '</span>' +
                '<span class="ref-txt">' + esc(dc.sectionCount + "/8 sections · " + dc.hexCount + " hex tokens · WCAG pairs " + ccPass + "/" + ccTotal) + '</span>' +
              '</div>' +
              (allIssues.length ? '<button type="button" class="btn-sm primary" id="copyDesignAuditBtn">Copy DESIGN.md Fix Prompt</button>' : '') +
            '</div>' +
            issuesHtml +
          '</div>';
        }

        const palette = dc && Array.isArray(dc.palette) ? dc.palette : [];
        const ccList = dc && Array.isArray(dc.contrastChecks) ? dc.contrastChecks : [];
        const swatchesHtml = palette.length
          ? '<div class="design-swatches">' + palette.map((sw) => {
              const relatedChecks = ccList.filter((c) => c.fgHex === sw.hex || c.bgHex === sw.hex).slice(0, 2);
              const badgeHtml = relatedChecks.length
                ? '<div class="design-contrast-row">' + relatedChecks.map((c) =>
                    '<span class="gate-tag ' + (c.passesAA ? "done" : "failed") + '">' + esc(c.ratio + ":1 " + (c.passesAA ? "AA" : "Low")) + '</span>'
                  ).join("") + '</div>'
                : '';
              return '<div class="design-swatch-card">' +
                '<div class="design-swatch-color" style="background:' + esc(sw.hex) + '"></div>' +
                '<div class="design-swatch-meta">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong>' + esc(sw.name) + '</strong><code>' + esc(sw.hex) + '</code></div>' +
                  (sw.role ? '<div style="color:var(--muted);font-size:11.5px;">' + esc(sw.role) + '</div>' : '') +
                  badgeHtml +
                '</div>' +
              '</div>';
            }).join("") + '</div>'
          : '';

        if (!DATA.designMd) {
          container.innerHTML = headerHtml + syncBannerHtml + dcBanner + '<article class="doc-box"><p>No DESIGN.md file found yet. Run <code>node studio.mjs design --init</code> in Stage 1.6.</p></article>';
        } else {
          const parsedDesign = parsePrdSectionsClient(DATA.designMd);
          const dSections = parsedDesign.sections;
          if (!activeDesignSlug && dSections.length) activeDesignSlug = dSections[0].slug;
          const totalHits = q ? countTextMatches(DATA.designMd, q) : 0;
          const searchBarHtml = q
            ? '<div class="prd-search-bar" style="margin-bottom:14px;"><span>Found <strong>' + totalHits + '</strong> match(es) in DESIGN.md for &ldquo;' + esc(q) + '&rdquo;.</span><button type="button" class="btn-sm" id="clearDesignSearchBtn">Clear search</button></div>'
            : '';

          const dTocItemsHtml = dSections.map((sec) => {
            const noteKey = "design:sec-" + sec.slug;
            const hasNote = Boolean(notes[noteKey]);
            const hits = q ? countTextMatches(sec.rawTitle + "\\n" + sec.bodyMarkdown, q) : 0;
            return '<button type="button" class="prd-toc-item ' + (activeDesignSlug === sec.slug ? "active" : "") + '" data-design-toc="' + esc(sec.slug) + '">' +
              '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(sec.rawTitle) + '</span>' +
              '<span class="prd-toc-badges">' +
                (hits > 0 ? '<span class="gate-tag note">' + hits + '</span>' : '') +
                (hasNote ? '<span class="prd-dot-note" title="Has your revision note"></span>' : '') +
              '</span>' +
            '</button>';
          }).join("");

          const genDesignKey = "design:general";
          const genDesignHasNote = Boolean(notes[genDesignKey]);
          const dTocHtml = '<aside class="prd-toc design-toc" aria-label="DESIGN.md Table of Contents">' +
            '<div class="prd-toc-title">DESIGN.md Sections</div>' +
            '<div class="prd-toc-list">' + dTocItemsHtml + '</div>' +
            '<div style="border-top:1px solid var(--border);padding-top:8px;margin-top:4px;">' +
              '<button type="button" class="design-note-btn ' + (genDesignHasNote || openDesignEditors.has(genDesignKey) ? "active" : "") + '" data-inline-toggle="' + genDesignKey + '" style="width:100%;">' +
                (genDesignHasNote ? "Edit General DESIGN.md Note" : "+ General DESIGN.md Note") +
              '</button>' +
            '</div>' +
          '</aside>';

          const dIntroHtml = parsedDesign.introMarkdown
            ? '<div class="doc-box prd-intro-card">' + renderMarkdown(parsedDesign.introMarkdown, { highlightQuery: q }) + renderInlineNoteBlock(genDesignKey, "DESIGN.md General", openDesignEditors, "Describe visual direction, brand, or business adjustments...") + '</div>'
            : (genDesignHasNote || openDesignEditors.has(genDesignKey)
                ? '<div class="doc-box prd-intro-card">' + renderInlineNoteBlock(genDesignKey, "DESIGN.md General", openDesignEditors, "Describe visual direction, brand, or business adjustments...") + '</div>'
                : '');

          const dSectionsHtml = dSections.map((sec) => {
            const noteKey = "design:sec-" + sec.slug;
            const noteLabel = "DESIGN.md " + sec.rawTitle;
            const hasNote = Boolean(notes[noteKey]);
            const hits = q ? countTextMatches(sec.rawTitle + "\\n" + sec.bodyMarkdown, q) : 0;
            if (q && hits === 0) return "";
            return '<section class="doc-box prd-section' + (hasNote ? " has-note" : "") + (hits > 0 ? " search-hit" : "") + '" id="design-sec-' + esc(sec.slug) + '">' +
              '<div class="prd-sec-head">' +
                '<h2>' + formatMdInline(sec.rawTitle, q) + '</h2>' +
                '<div class="prd-sec-actions">' +
                  (hits > 0 ? '<span class="gate-tag note">' + hits + ' hit(s)</span>' : '') +
                  '<button type="button" class="prd-note-btn design-note-btn ' + (hasNote || openDesignEditors.has(noteKey) ? "active" : "") + '" data-inline-toggle="' + esc(noteKey) + '">' +
                    (hasNote ? "Edit Note" : "+ Revise Note") +
                  '</button>' +
                '</div>' +
              '</div>' +
              renderInlineNoteBlock(noteKey, noteLabel, openDesignEditors, "Describe changes for this DESIGN.md section...") +
              renderMarkdown(sec.bodyMarkdown, { highlightQuery: q }) +
            '</section>';
          }).join("");

          const emptySearchHtml = q && !dSectionsHtml
            ? '<article class="doc-box"><p>No DESIGN.md sections match &ldquo;' + esc(q) + '&rdquo;.</p></article>'
            : '';

          const dRevs = Array.isArray(DATA.designRevisions) ? DATA.designRevisions : [];
          const dRevHtml = dRevs.length
            ? '<details class="prd-history-box"><summary style="cursor:pointer;font-weight:700;">DESIGN.md Revision Log (' + dRevs.length + ')</summary>' +
                '<ul style="margin:8px 0 0;padding-left:18px;color:var(--muted);">' +
                  dRevs.slice(-15).reverse().map((r) => '<li><strong>' + esc(r.target) + '</strong> (' + esc(r.action) + ') — ' + esc(r.note || r.at) + '</li>').join("") +
                '</ul></details>'
            : '';

          container.innerHTML = headerHtml + syncBannerHtml + dcBanner + swatchesHtml + searchBarHtml +
            '<div class="prd-shell"><div class="prd-layout">' + dTocHtml + '<div class="prd-content">' + dIntroHtml + dSectionsHtml + emptySearchHtml + dRevHtml + '</div></div></div>';

          const auditBtn = document.getElementById("copyDesignAuditBtn");
          if (auditBtn && dc) {
            auditBtn.addEventListener("click", () => {
              const items = [].concat(dc.errors || []).concat(dc.warnings || []);
              const prompt = "Please audit and revise DESIGN.md using node studio.mjs design --revise to resolve:\\n" + items.map((x, idx) => (idx + 1) + ". " + x).join("\\n");
              copyText(prompt, auditBtn);
            });
          }
          const clrBtn = document.getElementById("clearDesignSearchBtn");
          if (clrBtn) {
            clrBtn.addEventListener("click", () => {
              document.getElementById("globalSearch").value = "";
              syncHeaderAndCounts();
              rerenderCurrentView();
            });
          }
          container.querySelectorAll("[data-design-toc]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const slug = btn.dataset.designToc;
              activeDesignSlug = slug;
              container.querySelectorAll("[data-design-toc]").forEach((b) => b.classList.toggle("active", b.dataset.designToc === slug));
              const targetEl = document.getElementById("design-sec-" + slug);
              if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          });
          bindInlineNoteActions(container, openDesignEditors, renderDesignView, "(Please revise this DESIGN.md section)");
        }
      } else {
        const devCounts = { ALL: pages.length, DESKTOP: 0, MOBILE: 0, TABLET: 0 };
        pages.forEach((p) => {
          const d = String(p.deviceType || "MOBILE").toUpperCase();
          if (Object.prototype.hasOwnProperty.call(devCounts, d)) devCounts[d]++;
        });
        const filterButtonsHtml = pages.length
          ? '<div class="design-filter-bar">' +
              ["ALL", "DESKTOP", "MOBILE", "TABLET"].filter((d) => d === "ALL" || devCounts[d] > 0).map((d) =>
                '<button type="button" class="design-filter-btn ' + (selectedDesignDevice === d ? "active" : "") + '" data-design-device="' + d + '">' +
                  esc(d + " (" + devCounts[d] + ")") +
                '</button>'
              ).join("") +
            '</div>'
          : '';

        const cardsHtml = filteredPages.length
          ? '<div class="design-grid" id="designGridCards">' + filteredPages.map((p, idx) => {
              const noteKey = "design:screen-" + p.id;
              const noteLabel = "Stitch Screen: " + (p.title || p.id) + " (" + (p.deviceType || "SCREEN") + ")";
              const hasNote = Boolean(notes[noteKey]);
              return '<article class="design-card">' +
                '<div class="design-card-head">' +
                  '<div><div class="design-card-title">' + formatMdInline(p.title, q) + '</div><div class="ref-txt">' + esc((p.deviceType || "MOBILE") + " · " + p.width + "x" + p.height) + '</div></div>' +
                  '<span class="gate-tag ' + (p.html || p.imagePath ? "done" : "doing") + '">' + (p.html ? "HTML Ready" : p.imagePath ? "Image" : "Metadata") + '</span>' +
                '</div>' +
                '<div class="design-frame-wrap" data-design-slot="' + idx + '"></div>' +
                '<div class="design-card-notes">' +
                  renderInlineNoteBlock(noteKey, noteLabel, openDesignEditors, "Write UI/UX changes for this Stitch screen...") +
                '</div>' +
                '<div class="design-card-foot">' +
                  '<span class="ref-txt">' + esc(p.htmlFile || p.id) + '</span>' +
                  '<div style="display:flex;gap:6px;align-items:center;">' +
                    '<button type="button" class="design-note-btn ' + (hasNote || openDesignEditors.has(noteKey) ? "active" : "") + '" data-inline-toggle="' + esc(noteKey) + '">' + (hasNote ? "Edit Note" : "+ Revise Note") + '</button>' +
                    '<button type="button" class="btn-sm primary" data-preview-idx="' + idx + '">Full Preview</button>' +
                  '</div>' +
                '</div>' +
              '</article>';
            }).join("") + '</div>'
          : '<div class="drawer-box">' + (pages.length ? 'No Stitch screens match the active filter.' : 'No design pages in .stitch/designs/ yet. When Stage 2A runs, the AI automatically downloads all screens from Stitch MCP so they appear here right away.') + '</div>';

        container.innerHTML = headerHtml + syncBannerHtml + filterButtonsHtml + cardsHtml;

        filteredPages.forEach((p, idx) => {
          const slot = container.querySelector('[data-design-slot="' + idx + '"]');
          if (!slot) return;
          if (p.html) {
            const w = Number(p.width) || 390;
            const availW = Math.max(260, (slot.clientWidth || 300) - 16);
            const scale = p.deviceType === "DESKTOP" ? Math.min(0.32, availW / w) : Math.min(0.78, availW / w);
            const iframe = document.createElement("iframe");
            iframe.className = "design-iframe-scaler";
            iframe.setAttribute("sandbox", "allow-scripts");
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

        container.querySelectorAll("[data-design-device]").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedDesignDevice = btn.dataset.designDevice || "ALL";
            renderDesignView();
          });
        });
        container.querySelectorAll("[data-preview-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.previewIdx);
            const page = filteredPages[idx];
            if (page) openDesignModal(page, filteredPages, idx);
          });
        });
        bindInlineNoteActions(container, openDesignEditors, renderDesignView, "(Please revise this Stitch screen)");
      }

      const dlBtn = document.getElementById("copyStitchDownloadBtn");
      if (dlBtn && ds && ds.missingScreens) {
        dlBtn.addEventListener("click", () => {
          const list = ds.missingScreens.map((m) => m.title + " (" + m.id + ")").join(", ");
          copyText("Please download missing Stitch screen HTML files into .stitch/designs/ via Stitch MCP download_file for: " + list + ", then run node studio.mjs board.", dlBtn);
        });
      }
      const pushBtn = document.getElementById("copyStitchPushBtn");
      if (pushBtn) {
        pushBtn.addEventListener("click", () => {
          copyText("Please verify DESIGN.md with node studio.mjs design --check --strict and push it to Stitch MCP (upload_design_md, create_design_system_from_design_md / update_design_system, and edit_screens / generate_screen_from_text), then download all screens to .stitch/designs/ and run node studio.mjs board.", pushBtn);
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
    function escRegExpClient(s) {
      return String(s || "").replace(/[.*+?^(){}|[\\]$\\\\]/g, (m) => "\\\\" + m);
    }

    function highlightHtmlText(htmlStr, query) {
      if (!query) return htmlStr;
      const re = new RegExp("(" + escRegExpClient(query) + ")", "gi");
      return String(htmlStr || "").split(/(<[^>]+>)/g).map((part) => {
        if (!part || part.charAt(0) === "<") return part;
        return part.replace(re, '<mark class="doc-hl">$1</mark>');
      }).join("");
    }

    function formatMdInline(str, highlightQuery) {
      let s = esc(str);
      s = s.replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, (_m, label, url) => {
        const safe = safeHttpUrl(url);
        return safe ? '<a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : label;
      });
      s = s.replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>");
      s = s.replace(/(^|[^*])\\*([^*]+)\\*(?!\\*)/g, "$1<em>$2</em>");
      s = s.replace(/\`([^\`]+)\`/g, "<code>$1</code>");
      return highlightQuery ? highlightHtmlText(s, highlightQuery) : s;
    }

    function parseTableCells(rowLine) {
      return String(rowLine || "").trim().replace(/^\\|/, "").replace(/\\|$/, "").split("|").map((c) => c.trim());
    }

    function renderMarkdown(md, opts = {}) {
      if (!md) return "<p>No document is available for this project.</p>";
      const hq = opts && opts.highlightQuery ? String(opts.highlightQuery).trim() : "";
      const lines = String(md).split(/\\r?\\n/);
      const out = [];
      let inCode = false;
      let listMode = "";
      let inQuote = false;
      const closeList = () => {
        if (listMode === "ul" || listMode === "task") out.push("</ul>");
        else if (listMode === "ol") out.push("</ol>");
        listMode = "";
      };
      const closeQuote = () => {
        if (inQuote) { out.push("</blockquote>"); inQuote = false; }
      };

      for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        const trimmed = raw.trim();
        if (trimmed.startsWith("\`\`\`")) {
          closeList();
          closeQuote();
          if (!inCode) { out.push("<pre><code>"); inCode = true; }
          else { out.push("</code></pre>"); inCode = false; }
          continue;
        }
        if (inCode) { out.push(esc(raw) + "\\n"); continue; }

        if (/^---+$/.test(trimmed)) {
          closeList();
          closeQuote();
          out.push("<hr />");
          continue;
        }

        if (trimmed.startsWith("|") && i + 1 < lines.length && /^\\|?[\\s:-]+\\|/.test(lines[i + 1].trim())) {
          closeList();
          closeQuote();
          const headers = parseTableCells(raw);
          out.push("<table><thead><tr>" + headers.map((h) => "<th>" + formatMdInline(h, hq) + "</th>").join("") + "</tr></thead><tbody>");
          i += 2;
          while (i < lines.length && lines[i].trim().startsWith("|")) {
            const cells = parseTableCells(lines[i]);
            out.push("<tr>" + headers.map((_, ci) => "<td>" + formatMdInline(cells[ci] || "", hq) + "</td>").join("") + "</tr>");
            i++;
          }
          i--;
          out.push("</tbody></table>");
          continue;
        }

        const bq = /^\\s*>\\s?(.*)$/.exec(raw);
        if (bq) {
          closeList();
          if (!inQuote) { out.push("<blockquote>"); inQuote = true; }
          if (bq[1].trim()) out.push("<p>" + formatMdInline(bq[1], hq) + "</p>");
          continue;
        }
        closeQuote();

        const h4 = /^####\\s+(.+)$/.exec(raw);
        const h3 = /^###\\s+(.+)$/.exec(raw);
        const h2 = /^##\\s+(.+)$/.exec(raw);
        const h1 = /^#\\s+(.+)$/.exec(raw);
        if (h1 || h2 || h3 || h4) {
          closeList();
          const tag = h1 ? "h1" : h2 ? "h2" : h3 ? "h3" : "h4";
          const txt = (h1 || h2 || h3 || h4)[1];
          out.push("<" + tag + ">" + formatMdInline(txt, hq) + "</" + tag + ">");
          continue;
        }

        const taskMatch = /^\\s*[-*]\\s+\\[([ xX])\\]\\s+(.+)$/.exec(raw);
        if (taskMatch) {
          if (listMode !== "task") { closeList(); out.push('<ul class="task-list">'); listMode = "task"; }
          const checked = taskMatch[1].toLowerCase() === "x" ? " checked" : "";
          out.push('<li class="task-item"><input type="checkbox" disabled' + checked + ' /><span>' + formatMdInline(taskMatch[2], hq) + '</span></li>');
          continue;
        }

        const olMatch = /^\\s*\\d+\\.\\s+(.+)$/.exec(raw);
        if (olMatch) {
          if (listMode !== "ol") { closeList(); out.push("<ol>"); listMode = "ol"; }
          out.push("<li>" + formatMdInline(olMatch[1], hq) + "</li>");
          continue;
        }

        const liMatch = /^\\s*[-*]\\s+(.+)$/.exec(raw);
        if (liMatch) {
          if (listMode !== "ul") { closeList(); out.push("<ul>"); listMode = "ul"; }
          out.push("<li>" + formatMdInline(liMatch[1], hq) + "</li>");
          continue;
        }

        if (!trimmed) {
          closeList();
        } else {
          closeList();
          out.push("<p>" + formatMdInline(raw, hq) + "</p>");
        }
      }
      closeList();
      closeQuote();
      if (inCode) out.push("</code></pre>");
      return out.join("");
    }

    function slugifyClient(text) {
      return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    }

    function parsePrdSectionsClient(md) {
      const lines = String(md || "").split(/\\r?\\n/);
      const introLines = [];
      const sections = [];
      let current = null;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const m = /^##\\s+(.+)$/.exec(line);
        if (m) {
          if (current) sections.push(current);
          const rawTitle = m[1].trim();
          const numMatch = /^(\\d+)\\.\\s*(.+)$/.exec(rawTitle);
          const title = numMatch ? numMatch[2].trim() : rawTitle;
          current = {
            index: sections.length + 1,
            rawTitle,
            title,
            slug: slugifyClient(title) || ("section-" + (sections.length + 1)),
            bodyLines: [],
          };
        } else if (current) {
          current.bodyLines.push(line);
        } else {
          introLines.push(line);
        }
      }
      if (current) sections.push(current);
      return {
        introMarkdown: introLines.join("\\n").trim(),
        sections: sections.map((s) => ({ ...s, bodyMarkdown: s.bodyLines.join("\\n").trim() })),
      };
    }

    function countTextMatches(md, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean || !md) return 0;
      const lower = String(md).toLowerCase();
      let count = 0;
      let idx = 0;
      while ((idx = lower.indexOf(clean, idx)) !== -1) {
        count++;
        idx += clean.length;
      }
      return count;
    }

    function countPrdMatches(md, q) {
      return countTextMatches(md, q);
    }

    function renderInlineNoteBlock(noteKey, noteLabel, openSet, placeholder) {
      const savedVal = getNoteText(noteKey);
      const isOpen = openSet.has(noteKey);
      let html = "";
      if (savedVal && !isOpen) {
        html += '<div class="prd-saved-note"><strong>Revision Note:</strong> ' + esc(savedVal) + '</div>';
      }
      if (isOpen) {
        html += '<div class="prd-inline-note-editor" data-inline-editor="' + esc(noteKey) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
            '<strong>Revision Note — ' + esc(noteLabel) + '</strong>' +
            '<span class="gate-tag note">' + (savedVal ? "Saved" : "Draft") + '</span>' +
          '</div>' +
          '<textarea class="prd-note-input" data-inline-input="' + esc(noteKey) + '" placeholder="' + esc(placeholder || "Write your revision instructions for AI...") + '">' + esc(savedVal) + '</textarea>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
            '<button type="button" class="btn-sm primary" data-inline-save="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Save Note</button>' +
            '<button type="button" class="btn-sm" data-inline-copy="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Copy Revision for AI</button>' +
            (savedVal ? '<button type="button" class="btn-sm" data-inline-del="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Delete</button>' : '') +
            '<button type="button" class="btn-sm" data-inline-close="' + esc(noteKey) + '">Close</button>' +
          '</div>' +
        '</div>';
      }
      return html;
    }

    function bindInlineNoteActions(rootEl, openSet, rerenderFn, defaultCopyMsg) {
      rootEl.querySelectorAll("[data-inline-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineToggle;
          if (openSet.has(key)) openSet.delete(key);
          else openSet.add(key);
          rerenderFn();
          const inp = rootEl.querySelector('[data-inline-input="' + key + '"]');
          if (inp) inp.focus();
        });
      });
      rootEl.querySelectorAll("[data-inline-save]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineSave;
          const label = btn.dataset.inlineLabel;
          const inp = rootEl.querySelector('[data-inline-input="' + key + '"]');
          saveNote(key, label, inp ? inp.value : "");
          openSet.delete(key);
          rerenderFn();
        });
      });
      rootEl.querySelectorAll("[data-inline-copy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineCopy;
          const label = btn.dataset.inlineLabel;
          const inp = rootEl.querySelector('[data-inline-input="' + key + '"]');
          const text = inp ? inp.value : "";
          saveNote(key, label, text);
          const msg = "[Correction " + label + "]: " + (text.trim() || defaultCopyMsg || "(Please revise this item)");
          copyText(msg, btn);
        });
      });
      rootEl.querySelectorAll("[data-inline-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineDel;
          const label = btn.dataset.inlineLabel;
          saveNote(key, label, "");
          openSet.delete(key);
          rerenderFn();
        });
      });
      rootEl.querySelectorAll("[data-inline-close]").forEach((btn) => {
        btn.addEventListener("click", () => {
          openSet.delete(btn.dataset.inlineClose);
          rerenderFn();
        });
      });
    }

    function renderPrdInlineNoteBlock(noteKey, noteLabel) {
      return renderInlineNoteBlock(noteKey, noteLabel, openPrdEditors, "Describe changes for this chapter, e.g. add role permissions or adjust Non-Goals...");
    }

    function renderDocView(mode) {
      const tabsEl = document.getElementById("docTabs");
      const bodyEl = document.getElementById("docBody");
      const q = (document.getElementById("globalSearch").value || "").trim();
      tabsEl.innerHTML = "";
      if (mode === "prd") {
        bodyEl.className = "prd-shell";
        const parsed = parsePrdSectionsClient(DATA.prdMarkdown);
        const chk = DATA.prdCheck || null;
        const notes = loadNotes();
        const sections = parsed.sections;
        if (!activePrdSlug && sections.length) activePrdSlug = sections[0].slug;

        let bannerHtml = "";
        if (chk) {
          const statusCls = chk.ready ? "ready" : chk.ok ? "warn" : "error";
          const statusTxt = chk.ready ? "Ready" : chk.ok ? "Needs Details" : "Incomplete";
          const allIssues = [].concat(chk.errors || []).concat(chk.warnings || []);
          const placeholderCount = (chk.placeholders || []).length;
          const issuesHtml = allIssues.length
            ? '<details><summary style="cursor:pointer;font-size:12.5px;font-weight:600;">View ' + allIssues.length + ' completeness finding(s)</summary>' +
                '<ul class="prd-check-issues">' + allIssues.map((it) => '<li>' + esc(it) + '</li>').join("") + '</ul></details>'
            : '';
          bannerHtml = '<div class="prd-check-banner ' + statusCls + '">' +
            '<div class="prd-check-head">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong>PRD Completeness Check</strong>' +
                '<span class="gate-tag ' + (chk.ready ? "done" : chk.ok ? "doing" : "failed") + '">' + esc(statusTxt + " · " + chk.score + "/100") + '</span>' +
                '<span class="ref-txt">' + esc(chk.sectionCount + "/" + (chk.expectedSectionCount || 7) + " business chapters · " + placeholderCount + " placeholder(s)") + '</span>' +
              '</div>' +
              (allIssues.length ? '<button type="button" class="btn-sm primary" id="copyPrdAuditBtn">Copy PRD Fix Prompt</button>' : '') +
            '</div>' +
            issuesHtml +
          '</div>';
        }

        if (!DATA.prdMarkdown) {
          bodyEl.innerHTML = bannerHtml + '<article class="doc-box"><p>No PRD.md document is available yet. Run <code>node studio.mjs init</code>.</p></article>';
          return;
        }

        const totalHits = q ? countPrdMatches(DATA.prdMarkdown, q) : 0;
        const searchBarHtml = q
          ? '<div class="prd-search-bar"><span>Found <strong>' + totalHits + '</strong> match(es) in PRD for &ldquo;' + esc(q) + '&rdquo;.</span><button type="button" class="btn-sm" id="clearPrdSearchBtn">Clear search</button></div>'
          : '';

        const secMetaMap = new Map();
        if (chk && Array.isArray(chk.sections)) {
          chk.sections.forEach((s) => secMetaMap.set(s.slug, s));
        }

        const tocItemsHtml = sections.map((sec) => {
          const noteKey = "prd:sec-" + sec.slug;
          const hasNote = Boolean(notes[noteKey]);
          const meta = secMetaMap.get(sec.slug);
          const hasWarn = Boolean(meta && meta.placeholderCount > 0);
          const hits = q ? countPrdMatches(sec.rawTitle + "\\n" + sec.bodyMarkdown, q) : 0;
          return '<button type="button" class="prd-toc-item ' + (activePrdSlug === sec.slug ? "active" : "") + '" data-toc-slug="' + esc(sec.slug) + '">' +
            '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(sec.rawTitle) + '</span>' +
            '<span class="prd-toc-badges">' +
              (hits > 0 ? '<span class="gate-tag note">' + hits + '</span>' : '') +
              (hasWarn ? '<span class="prd-dot-warn" title="Contains unresolved placeholders"></span>' : '') +
              (hasNote ? '<span class="prd-dot-note" title="Has your revision note"></span>' : '') +
            '</span>' +
          '</button>';
        }).join("");

        const genKey = "prd:general";
        const genHasNote = Boolean(notes[genKey]);
        const tocHtml = '<aside class="prd-toc" aria-label="PRD Table of Contents">' +
          '<div class="prd-toc-title">Table of Contents</div>' +
          '<div class="prd-toc-list">' + tocItemsHtml + '</div>' +
          '<div style="border-top:1px solid var(--border);padding-top:8px;margin-top:4px;display:flex;flex-direction:column;gap:6px;">' +
            '<button type="button" class="prd-note-btn ' + (genHasNote || openPrdEditors.has(genKey) ? "active" : "") + '" data-inline-toggle="' + genKey + '" style="width:100%;">' +
              (genHasNote ? "Edit General PRD Note" : "+ General PRD Note") +
            '</button>' +
          '</div>' +
        '</aside>';

        const introHtml = parsed.introMarkdown
          ? '<div class="doc-box prd-intro-card">' + renderMarkdown(parsed.introMarkdown, { highlightQuery: q }) + renderPrdInlineNoteBlock(genKey, "PRD General Overview") + '</div>'
          : (genHasNote || openPrdEditors.has(genKey)
              ? '<div class="doc-box prd-intro-card">' + renderPrdInlineNoteBlock(genKey, "PRD General Overview") + '</div>'
              : '');

        const sectionsHtml = sections.map((sec) => {
          const noteKey = "prd:sec-" + sec.slug;
          const noteLabel = "PRD " + sec.rawTitle;
          const hasNote = Boolean(notes[noteKey]);
          const meta = secMetaMap.get(sec.slug);
          const hits = q ? countPrdMatches(sec.rawTitle + "\\n" + sec.bodyMarkdown, q) : 0;
          if (q && hits === 0) return "";
          return '<section class="doc-box prd-section' + (hasNote ? " has-note" : "") + (hits > 0 ? " search-hit" : "") + '" id="prd-sec-' + esc(sec.slug) + '">' +
            '<div class="prd-sec-head">' +
              '<h2>' + formatMdInline(sec.rawTitle, q) + '</h2>' +
              '<div class="prd-sec-actions">' +
                (meta && meta.placeholderCount > 0 ? '<span class="gate-tag doing">' + meta.placeholderCount + ' placeholder(s)</span>' : '') +
                (hits > 0 ? '<span class="gate-tag note">' + hits + ' hit(s)</span>' : '') +
                '<button type="button" class="prd-note-btn ' + (hasNote || openPrdEditors.has(noteKey) ? "active" : "") + '" data-inline-toggle="' + esc(noteKey) + '">' +
                  (hasNote ? "Edit Note" : "+ Revise Note") +
                '</button>' +
              '</div>' +
            '</div>' +
            renderPrdInlineNoteBlock(noteKey, noteLabel) +
            renderMarkdown(sec.bodyMarkdown, { highlightQuery: q }) +
          '</section>';
        }).join("");

        const emptySearchHtml = q && !sectionsHtml
          ? '<article class="doc-box"><p>No PRD chapters match &ldquo;' + esc(q) + '&rdquo;.</p></article>'
          : '';

        const revs = Array.isArray(DATA.prdRevisions) ? DATA.prdRevisions : [];
        const revHtml = revs.length
          ? '<details class="prd-history-box"><summary style="cursor:pointer;font-weight:700;">PRD Revision Log (' + revs.length + ')</summary>' +
              '<ul style="margin:8px 0 0;padding-left:18px;color:var(--muted);">' +
                revs.slice(-15).reverse().map((r) => '<li><strong>' + esc(r.target) + '</strong> (' + esc(r.action) + ') — ' + esc(r.note || r.at) + '</li>').join("") +
              '</ul></details>'
          : '';

        bodyEl.innerHTML = bannerHtml + searchBarHtml + '<div class="prd-layout">' + tocHtml + '<div class="prd-content">' + introHtml + sectionsHtml + emptySearchHtml + revHtml + '</div></div>';

        const auditBtn = document.getElementById("copyPrdAuditBtn");
        if (auditBtn && chk) {
          auditBtn.addEventListener("click", () => {
            const items = [].concat(chk.errors || []).concat(chk.warnings || []);
            const prompt = "Please audit and revise .studio/PRD.md using node studio.mjs prd --revise to resolve:\\n" + items.map((x, idx) => (idx + 1) + ". " + x).join("\\n");
            copyText(prompt, auditBtn);
          });
        }
        const clearSearchBtn = document.getElementById("clearPrdSearchBtn");
        if (clearSearchBtn) {
          clearSearchBtn.addEventListener("click", () => {
            document.getElementById("globalSearch").value = "";
            syncHeaderAndCounts();
            rerenderCurrentView();
          });
        }
        bodyEl.querySelectorAll("[data-toc-slug]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const slug = btn.dataset.tocSlug;
            activePrdSlug = slug;
            bodyEl.querySelectorAll("[data-toc-slug]").forEach((b) => b.classList.toggle("active", b.dataset.tocSlug === slug));
            const targetEl = document.getElementById("prd-sec-" + slug);
            if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        });
        bindInlineNoteActions(bodyEl, openPrdEditors, () => renderDocView("prd"), "(Please review or revise this PRD chapter)");
      } else if (mode === "wiki") {
        bodyEl.className = "doc-box";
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
        bodyEl.innerHTML = renderMarkdown(DATA.wikiPages[activeWikiIndex].content, { highlightQuery: q });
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
      const rMeta = getClientSpecialistMeta(t);
      const files = Array.isArray(t.files) ? t.files : [];
      const logs = Array.isArray(t.log) ? t.log : [];
      const studioCmd = t.status === "todo"
        ? 'node studio.mjs start "' + t.ref + '" --parallel --role "' + rMeta.id + '"'
        : t.status === "failed"
          ? 'node studio.mjs retry "' + t.ref + '" --note "Fix the issue and retry" --role "' + rMeta.id + '"'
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
          '<div class="drawer-box" style="display:flex;align-items:center;gap:11px;">' +
            '<div class="crew-avatar sm" style="--rc:' + esc(rMeta.color) + '">' + renderCrewCharacterSvg(rMeta.id, t.status) + '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span class="crew-role-pill" style="--rc:' + esc(rMeta.color) + '">' + esc(rMeta.label) + '</span>' +
                '<span class="gate-tag ' + esc(t.status) + '">' + esc(t.status.toUpperCase()) + '</span>' +
                (t.kind === "revision" ? '<span class="rev-chip">Revision</span>' : '<span class="layer-tag">New Feature</span>') +
                (t.exclusive ? '<span class="rev-chip">Exclusive Lock</span>' : '') +
              '</div>' +
              '<div style="font-size:12px;color:var(--muted);margin-top:4px;">' +
                'Worker: <strong>' + esc(t.assignedTo || "Unassigned yet") + '</strong>' +
                (t.status === "doing" && t.startedAt ? ' · Elapsed: <strong>' + formatElapsed(t.startedAt) + '</strong>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="drawer-box"><strong>Locked / Target Files (' + files.length + '):</strong>' +
            (files.length
              ? '<div class="task-files-list">' + files.map((f) => '<span class="crew-file-chip">' + esc(f) + '</span>').join("") + '</div>'
              : '<p style="margin:6px 0 0;color:var(--doing);font-size:12px;">No files[] declared. Add files[] in tasks.json so parallel subagents never collide on this task.</p>') +
          '</div>' +
          ((t.status === "failed") ? '<div class="drawer-box" style="border-color:var(--failed)"><strong>Automatic Recovery:</strong><p style="margin:6px 0 8px;color:var(--muted);font-size:12.5px;">Copy this instruction so the AI immediately analyzes the failure, moves the status back to In Progress, and fixes it.</p><button type="button" class="btn-sm primary" id="copyRetryPromptBtn">Copy Retry &amp; Fix Command</button></div>' : '') +
          ((t.dependsOn && t.dependsOn.length) ? '<div class="drawer-box"><strong>Dependencies:</strong> ' + esc(t.dependsOn.join(", ")) + '</div>' : '') +
          '<div class="drawer-box"><strong>Acceptance Criteria:</strong>' +
            ((t.acceptanceCriteria && t.acceptanceCriteria.length)
              ? '<ul style="margin:6px 0 0;padding-left:18px">' + t.acceptanceCriteria.map((c) => '<li>' + esc(c) + '</li>').join("") + '</ul>'
              : '<p style="margin:6px 0 0">None.</p>') +
          '</div>' +
          (logs.length
            ? '<div class="drawer-box"><strong>Activity Log (' + logs.length + '):</strong><div class="task-log-list">' +
                logs.slice().reverse().slice(0, 12).map((l) =>
                  '<div class="task-log-item"><strong>[' + esc(l.action || "log") + ']</strong> ' +
                  (l.agent ? '(' + esc(l.agent) + ') ' : '') + esc(l.note || "") +
                  '<div style="font-size:10.5px;color:var(--muted);">' + esc(l.at || "") + '</div></div>'
                ).join("") +
              '</div></div>'
            : '') +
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

      const searchQ = (document.getElementById("globalSearch").value || "").trim();
      const cntRoadmapEl = document.getElementById("cntRoadmap");
      if (searchQ && DATA.features.length) {
        const rmHits = countRoadmapMatches(buildFeaturesList(), searchQ);
        cntRoadmapEl.textContent = rmHits + " hits";
        cntRoadmapEl.classList.toggle("has-hits", rmHits > 0);
      } else {
        cntRoadmapEl.textContent = Math.max(1, phases.size) + " phases";
        cntRoadmapEl.classList.remove("has-hits");
      }
      const cntTechEl = document.getElementById("cntTechStack");
      if (searchQ && DATA.techStack) {
        const tsHits = countTechStackMatches(DATA.techStack, searchQ);
        cntTechEl.textContent = tsHits + " hits";
        cntTechEl.classList.toggle("has-hits", tsHits > 0);
      } else {
        cntTechEl.textContent = ((DATA.techStack.layers || []).length) + " layers";
        cntTechEl.classList.remove("has-hits");
      }
      const cntErdEl = document.getElementById("cntErd");
      if (searchQ && DATA.erdData) {
        const eHits = countErdMatches(DATA.erdData, searchQ);
        cntErdEl.textContent = eHits + " hits";
        cntErdEl.classList.toggle("has-hits", eHits > 0);
      } else {
        cntErdEl.textContent = ((DATA.erdData.tables || []).length) + " tables";
        cntErdEl.classList.remove("has-hits");
      }
      const cntTasksEl = document.getElementById("cntTasks");
      if (searchQ && DATA.tasks.length) {
        const kHits = countKanbanMatches(DATA.tasks, searchQ);
        cntTasksEl.textContent = kHits + " hits";
        cntTasksEl.classList.toggle("has-hits", kHits > 0);
      } else {
        cntTasksEl.textContent = String(DATA.tasks.length);
        cntTasksEl.classList.remove("has-hits");
      }
      const cntDesignEl = document.getElementById("cntDesign");
      if (searchQ && (DATA.designMd || (DATA.designPages && DATA.designPages.length))) {
        const dHits = countDesignMatches(DATA.designMd, DATA.designPages, searchQ);
        cntDesignEl.textContent = dHits + " hits";
        cntDesignEl.classList.toggle("has-hits", dHits > 0);
      } else {
        cntDesignEl.textContent = ((DATA.designPages || []).length) + " screens";
        cntDesignEl.classList.remove("has-hits");
      }
      const cntPrdEl = document.getElementById("cntPrd");
      if (searchQ && DATA.prdMarkdown) {
        const hits = countPrdMatches(DATA.prdMarkdown, searchQ);
        cntPrdEl.textContent = hits + " hits";
        cntPrdEl.classList.toggle("has-hits", hits > 0);
      } else {
        cntPrdEl.textContent = !DATA.prdMarkdown ? "Empty" : (DATA.prdCheck && DATA.prdCheck.ready ? "Ready" : "Draft");
        cntPrdEl.classList.remove("has-hits");
      }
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

      document.getElementById("globalSearch").addEventListener("input", () => {
        syncHeaderAndCounts();
        rerenderCurrentView();
      });
      ["filterPhase", "filterLayer", "filterFeature", "filterWorker", "filterKind"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("change", renderKanban);
      });
      document.getElementById("resetFilters").addEventListener("click", () => {
        document.getElementById("filterPhase").value = "all";
        document.getElementById("filterLayer").value = "all";
        document.getElementById("filterFeature").value = "all";
        const fw = document.getElementById("filterWorker");
        const fk = document.getElementById("filterKind");
        if (fw) fw.value = "all";
        if (fk) fk.value = "all";
        document.getElementById("globalSearch").value = "";
        syncHeaderAndCounts();
        rerenderCurrentView();
      });

      document.getElementById("brandLogoBtn").addEventListener("click", () => {
        const done = DATA.tasks.filter((t) => t.status === "done").length;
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
      document.getElementById("designModalPrev").addEventListener("click", () => stepDesignModal(-1));
      document.getElementById("designModalNext").addEventListener("click", () => stepDesignModal(1));
      document.getElementById("designModalNoteBtn").addEventListener("click", () => {
        designModalNoteOpen = !designModalNoteOpen;
        const curPage = activeDesignModalList[activeDesignModalIndex];
        if (curPage) {
          const noteBtn = document.getElementById("designModalNoteBtn");
          const hasN = Boolean(getNoteText("design:screen-" + curPage.id));
          if (noteBtn) {
            noteBtn.textContent = designModalNoteOpen ? "Hide Note" : (hasN ? "Edit Note" : "Revise Note");
            noteBtn.classList.toggle("active", designModalNoteOpen || hasN);
          }
          renderDesignModalNotePanel(curPage);
        }
      });
      document.getElementById("designModalBackdrop").addEventListener("click", (e) => {
        if (e.target.id === "designModalBackdrop") closeDesignModal();
      });
      document.addEventListener("keydown", (e) => {
        const backdrop = document.getElementById("designModalBackdrop");
        if (!backdrop || !backdrop.classList.contains("open")) return;
        if (e.key === "Escape") closeDesignModal();
        else if (e.key === "ArrowLeft" && document.activeElement?.tagName !== "TEXTAREA") stepDesignModal(-1);
        else if (e.key === "ArrowRight" && document.activeElement?.tagName !== "TEXTAREA") stepDesignModal(1);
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
