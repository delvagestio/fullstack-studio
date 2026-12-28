import { workspaceMarkup, workspaceScript } from "./workspace.mjs";
import { basename } from "node:path";
import { COORDINATOR_ROLE, SPECIALIST_ROLES } from "./lib/agents.mjs";
import { BRAND_ICONS } from "./lib/brand-icons.mjs";
import { renderStudioStyles } from "./render-studio-styles.mjs";

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none"><rect x="2" y="2" width="36" height="36" rx="9" fill="#FAF6F0" stroke="#1E293B" stroke-width="2.4"/><path d="M8.5 26L20 31.5L31.5 26V29.5L20 35L8.5 29.5V26Z" fill="#2563EB"/><path d="M8.5 19.5L20 25L31.5 19.5V23L20 28.5L8.5 23V19.5Z" fill="#F59E0B"/><path d="M20 8L31.5 13.5L20 19L8.5 13.5L20 8Z" fill="#0F7B6C"/><path d="M8.5 13.5L20 19L31.5 13.5V16.8L20 22.3L8.5 16.8V13.5Z" fill="#0B5D52"/></svg>`;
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
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function renderZoomControls(prefix, ariaLabel) {
  return `<div class="zoom-controls" aria-label="${escapeHtml(ariaLabel)}">
            <button type="button" id="${prefix}ZoomIn" title="Zoom in (+)" aria-label="Zoom in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
            <button type="button" id="${prefix}ZoomOut" title="Zoom out (-)" aria-label="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button>
            <button type="button" id="${prefix}ZoomFit" title="Fit to screen (0)" aria-label="Fit to screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/></svg></button>
            <button type="button" class="align-btn" id="${prefix}AutoAlign" title="Auto Align: Tidy &amp; reset layout" aria-label="Auto Align"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg></button>
          </div>`;
}

export function renderStudioHtml(paths, data, extras = {}) {
  const projectName = data.project || basename(paths.root);
  const payload = {
    project: projectName,
    dirName: paths.dirName,
    appVersion: extras.appVersion || "1.0.0",
    updatedAt: data.updatedAt || new Date().toISOString(),
    executionMode: data.executionMode || "checkpoint",
    features: Array.isArray(data.features) ? data.features : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    prdMarkdown: extras.prdMarkdown || "",
    prdCheck: extras.prdCheck || null,
    prdRevisions: Array.isArray(extras.prdRevisions) ? extras.prdRevisions : [],
    prdVersions: Array.isArray(extras.prdVersions) ? extras.prdVersions : [],
    adrDocs: extras.adrDocs && Array.isArray(extras.adrDocs.records) ? extras.adrDocs : { indexMarkdown: "", records: [] },
    workflowData: extras.workflowData || { sourceFile: "", sourceLabel: "", flows: [], totalNodes: 0, totalEdges: 0 },
    wikiPages: Array.isArray(extras.wikiPages) ? extras.wikiPages : [],
    indexProgress: extras.indexProgress || { pendingFiles: 0, summarizedFiles: 0, coveragePct: 0 },
    workspaceNotes: extras.workspaceNotes && typeof extras.workspaceNotes === "object" ? extras.workspaceNotes : {},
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
    docProfile: data.docProfile === "enterprise" ? "enterprise" : "standard",
    scopeMd: extras.scopeMd || "",
    governanceMd: extras.governanceMd || "",
    handoffMd: extras.handoffMd || "",
    reviewsMd: extras.reviewsMd || "",
    behavioralReviewSummary: extras.behavioralReviewSummary || null,
    traceabilityReport: extras.traceabilityReport || null,
    readinessSummary: extras.readinessSummary || null,
    scopeAuditSummary: extras.scopeAuditSummary || null,
    convergeAudit: extras.convergeAudit || null,
    enterpriseSpecs: extras.enterpriseSpecs || { dirExists: false, indexMarkdown: "", docs: [] },
  };

  return `<!doctype html>
<html lang="en" data-theme="system">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Fullstack Studio: ${escapeHtml(projectName)}</title>
  <link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
  <style>
${renderStudioStyles()}
  </style>
</head>
<body>
  <a href="#mainContent" class="skip-link">Skip to workspace</a>
  <div class="sr-only" aria-live="polite" id="liveAnnouncer"></div>
  <div class="app" id="appShell">
    <main class="main" id="mainContent">
      <header class="topbar">
        <div class="brand">
          <button type="button" class="brand-mark" id="brandLogoBtn" aria-label="Project info and summary" title="Fullstack Studio: Click for project info and summary">
            <svg class="brand-logo-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <defs>
                <clipPath id="fsTileClip"><rect x="2.5" y="2.5" width="35" height="35" rx="9"/></clipPath>
              </defs>
              <g clip-path="url(#fsTileClip)">
                <rect x="2.5" y="2.5" width="35" height="35" fill="#FAF6F0"/>
                <path d="M37.5 10.5V37.5H10.5C22.5 33.8 33.2 24.4 37.5 10.5Z" fill="#EFE7DC"/>
              </g>
              <rect x="2.5" y="2.5" width="35" height="35" rx="9" stroke="#1E293B" stroke-width="1.6" stroke-linejoin="round"/>
              <g class="fs-layer-bot" stroke="#1E293B" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
                <path d="M7.5 25L19.4 30.6L31.2 25V28.4L19.4 34L7.5 28.4V25Z" fill="#2563EB"/>
                <path d="M19.4 30.6L31.2 25V28.4L19.4 34V30.6Z" fill="#1D4ED8"/>
                <path d="M7.5 25L19.4 19.4L31.2 25L19.4 30.6L7.5 25Z" fill="#60A5FA"/>
              </g>
              <g class="fs-layer-mid" stroke="#1E293B" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
                <path d="M7.5 19.1L19.4 24.7L31.2 19.1V22.5L19.4 28.1L7.5 22.5V19.1Z" fill="#F59E0B"/>
                <path d="M19.4 24.7L31.2 19.1V22.5L19.4 28.1V24.7Z" fill="#D97706"/>
                <path d="M7.5 19.1L19.4 13.5L31.2 19.1L19.4 24.7L7.5 19.1Z" fill="#FCD34D"/>
              </g>
              <g class="fs-layer-top">
                <g stroke="#1E293B" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
                  <path d="M7.5 13.1L19.4 18.7L31.2 13.1V16.5L19.4 22.1L7.5 16.5V13.1Z" fill="#0F7B6C"/>
                  <path d="M19.4 18.7L31.2 13.1V16.5L19.4 22.1V18.7Z" fill="#0B5D52"/>
                  <path d="M7.5 13.1L19.4 7.5L31.2 13.1L19.4 18.7L7.5 13.1Z" fill="#149A87"/>
                </g>
                <path d="M11.3 12.8L17.5 9.8" stroke="#FAF6F0" stroke-width="1.15" stroke-linecap="round"/>
              </g>
              <path d="M30.3 6L31.3 8.4L33.7 9.4L31.3 10.4L30.3 12.8L29.3 10.4L26.9 9.4L29.3 8.4L30.3 6Z" fill="#F59E0B" stroke="#1E293B" stroke-width="1.1" stroke-linejoin="round"/>
            </svg>
          </button>
          <div style="min-width:0;">
            <div class="brand-title-row">
              <h1 class="brand-title" id="projectTitle"></h1>
              <button type="button" class="live-pill" id="liveStatusBtn" title="Real-time watch connection"><span class="live-dot" aria-hidden="true"></span><span id="liveStatusText">Offline</span></button>
            </div>
            <div class="brand-sub" id="projectSub"></div>
          </div>
        </div>
        ${workspaceMarkup}
        <div class="top-actions">
          <nav class="segmented" id="mainSwitch" aria-label="Workspace views">
            <button type="button" data-view="roadmap" class="active" aria-current="page">Roadmap</button>
            <button type="button" data-view="workflow">Workflow</button>
            <button type="button" data-view="techstack">Architecture</button>
            <button type="button" data-view="erd">ERD</button>
            <button type="button" data-view="kanban">Kanban</button>
          </nav>
        </div>
      </header>
      <div class="sse-error-banner" id="sseErrorBanner" role="status" style="display:none;"></div>

      <section class="view-area active" id="view-roadmap" aria-label="Roadmap view">
        <div class="canvas-subbar" id="roadmapPhaseBar"></div>
        <div class="canvas-viewport" id="roadmapViewport" tabindex="0" aria-label="Roadmap canvas. Use arrow keys to pan, plus and minus to zoom, 0 to fit.">
          <div class="canvas-stage" id="roadmapStage">
            <svg class="canvas-svg" id="roadmapSvg" aria-hidden="true"></svg>
            <div class="roadmap-grid" id="roadmapGrid"></div>
          </div>
          ${renderZoomControls("roadmap", "Roadmap canvas controls")}
        </div>
      </section>

      <section class="view-area" id="view-workflow" aria-label="Application workflow view">
        <div class="canvas-subbar" id="workflowBar"></div>
        <div class="canvas-viewport" id="workflowViewport" tabindex="0" aria-label="Workflow canvas. Use arrow keys to pan, plus and minus to zoom, 0 to fit.">
          <div class="canvas-stage" id="workflowStage">
            <svg class="canvas-svg" id="workflowSvg" aria-hidden="true"></svg>
            <div class="flow-cols" id="wfCanvasCols"></div>
            <svg class="canvas-svg canvas-svg-labels" id="workflowLabelsSvg" aria-hidden="true"></svg>
          </div>
          ${renderZoomControls("workflow", "Workflow canvas controls")}
        </div>
      </section>

      <section class="view-area" id="view-techstack" aria-label="Tech Stack view">
        <div class="canvas-subbar" id="techStackBar"></div>
        <div class="canvas-viewport" id="techStackViewport" tabindex="0" aria-label="Tech Stack canvas. Use arrow keys to pan, plus and minus to zoom, 0 to fit.">
          <div class="canvas-stage" id="techStackStage">
            <svg class="canvas-svg" id="techStackSvg" aria-hidden="true"></svg>
            <div class="ts-arch-layout" id="techStackCols"></div>
            <svg class="canvas-svg canvas-svg-labels" id="techStackLabelsSvg" aria-hidden="true"></svg>
          </div>
          ${renderZoomControls("techStack", "Tech Stack canvas controls")}
        </div>
      </section>

      <section class="view-area" id="view-erd" aria-label="ERD view">
        <div class="canvas-subbar" id="erdBar"></div>
        <div class="canvas-viewport" id="erdViewport" tabindex="0" aria-label="ERD canvas. Use arrow keys to pan, plus and minus to zoom, 0 to fit.">
          <div class="canvas-stage" id="erdStage">
            <svg class="canvas-svg" id="erdSvg" aria-hidden="true"></svg>
            <div class="erd-cols" id="erdCols"></div>
          </div>
          ${renderZoomControls("erd", "ERD canvas controls")}
        </div>
      </section>

      <section class="view-area" id="view-kanban" aria-label="Kanban view">
        <div class="kanban-scroll">
          <div id="kanbanSearchBanner"></div>
          <div class="stats-row" id="kanbanStats"></div>
          <div class="progress-panel" id="kanbanProgress"></div>
          <div class="filter-bar">
            <select id="filterPhase" aria-label="Filter by milestone"><option value="all">All Milestones</option></select>
            <select id="filterFeature" aria-label="Filter by epic"><option value="all">All Epics</option></select>
            <button type="button" class="btn-sm" id="toggleExtraFiltersBtn" aria-expanded="false">More Filters</button>
            <div class="filter-extra-group" id="extraFilterGroup" style="display:none;">
              <select id="filterLayer" aria-label="Filter by technical layer"><option value="all">All Layers</option></select>
              <select id="filterWorker" aria-label="Filter by assigned worker"><option value="all">All Workers</option></select>
              <select id="filterKind" aria-label="Filter by sub-task type">
                <option value="all">All Types</option>
                <option value="feature">Feature Work</option>
                <option value="foundation">Foundation (Sprint 0)</option>
                <option value="revision">Revision</option>
              </select>
            </div>
            <button type="button" class="btn-sm" id="resetFilters">Reset Filter</button>
            <button type="button" class="btn-sm primary" id="copyBuildPromptBtn" style="margin-left:auto;" title="Copy universal build prompt for any AI coding agent">Copy Build Prompt</button>
          </div>
          <div class="crew-arena" id="subagentMonitor"></div>
          <div class="kanban-cols" id="kanbanCols"></div>
        </div>
      </section>

      <section class="view-area" id="view-design" aria-label="Design showcase view">
        <div class="page-scroll">
          <div class="page-wrap" id="designContainer"></div>
        </div>
      </section>

      <section class="view-area" id="view-doc" aria-label="Documents viewer">
        <div class="doc-scroll">
          <div class="doc-tabs" id="docTabs"></div>
          <article class="doc-box" id="docBody"></article>
        </div>
      </section>
    </main>

    <div class="sidebar-backdrop" id="sidebarBackdrop" aria-hidden="true"></div>
    <aside class="sidebar" id="rightSidebar" aria-label="Project navigation and notes">
      <div class="sidebar-full">
      <div class="sidebar-top">
        <span class="sidebar-title">Project Contents</span>
        <div class="sidebar-top-actions">
          <button type="button" class="icon-btn sidebar-top-icon" id="helpBtn" aria-label="Help, glossary, and keyboard shortcuts" title="Help, glossary, and keyboard shortcuts (?)">?</button>
          <button type="button" class="icon-btn sidebar-collapse-icon" id="sidebarCollapseBtn" aria-label="Collapse side panel" title="Collapse side panel (])">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h12"/><path d="m13 6 6 6-6 6"/><path d="M21 5v14"/></svg>
          </button>
        </div>
      </div>

      <div class="sidebar-toc-card">
        <div class="sidebar-search-wrap">
          <svg class="sidebar-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input class="search-box" id="globalSearch" type="search" aria-label="Search across PRD, Design, ERD tables, tech stack, features, and tasks" placeholder="Search documents, stack, tasks..." />
        </div>
        <nav class="toc-tree" id="sidebarTocTree" aria-label="Project contents"></nav>
      </div>

      <div class="sidebar-notes-card">
        <div class="sidebar-notes-row">
          <div style="display:flex;align-items:center;gap:6px;">
            <strong>Your Notes</strong>
            <span class="gate-tag note" id="cntUserNotes">0</span>
          </div>
          <button type="button" class="btn-sm primary" id="copyAllNotesBtn">Copy Notes</button>
        </div>
        <div id="clipboardFallbackBox" style="display:none;margin-top:8px;"></div>
      </div>

      <div class="sidebar-bottom-panel">
        <div class="sidebar-bottom-row">
          <div class="segmented icon-only" id="themeSwitch" role="group" aria-label="Theme">
            <button type="button" data-theme-choice="system" class="active" aria-pressed="true" aria-label="System theme" title="System theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg></button>
            <button type="button" data-theme-choice="dark" aria-pressed="false" aria-label="Dark theme" title="Dark theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg></button>
            <button type="button" data-theme-choice="light" aria-pressed="false" aria-label="Light theme" title="Light theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg></button>
          </div>
          <button type="button" class="icon-btn sidebar-motion-btn" id="motionToggleBtn" aria-pressed="false" aria-label="Pause Motion" title="Pause or play animations">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          </button>
          <button type="button" class="icon-btn" id="detailLensBtn" aria-pressed="false" title="Switch between Plain Language and Technical details">Plain View</button>
        </div>
      </div>
      </div>
      <nav class="sidebar-rail" id="sidebarRail" aria-label="Quick navigation">
        <button type="button" class="rail-btn" id="sidebarExpandBtn" aria-label="Expand side panel" aria-expanded="false" aria-controls="rightSidebar" title="Expand side panel (])">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v14"/><path d="M21 12H7"/><path d="m13 18-6-6 6-6"/></svg>
        </button>
        <div class="rail-divider" role="presentation"></div>
        <div class="rail-items" id="sidebarRailItems"></div>
      </nav>
    </aside>
  </div>

  <div class="drawer-backdrop" id="drawerBackdrop">
    <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" tabindex="-1">
      <div class="drawer-head">
        <div>
          <div class="ref-txt" id="drawerRef"></div>
          <h2 id="drawerTitle" style="margin:4px 0 0;font-size:17px;"></h2>
        </div>
        <button type="button" class="drawer-close" id="drawerClose" aria-label="Close details drawer">Close</button>
      </div>
      <div id="drawerBody"></div>
    </div>
  </div>

  <div class="design-modal-backdrop" id="designModalBackdrop">
    <div class="design-modal" role="dialog" aria-modal="true" aria-labelledby="designModalTitle" tabindex="-1">
      <div class="design-modal-head">
        <div>
          <div class="ref-txt" id="designModalMeta"></div>
          <h2 id="designModalTitle" style="margin:2px 0 0;font-size:15px;"></h2>
        </div>
        <div class="design-modal-nav">
          <button type="button" class="btn-sm" id="designModalPrev">&larr; Prev</button>
          <span class="ref-txt" id="designModalCounter">0 / 0</span>
          <button type="button" class="btn-sm" id="designModalNext">Next &rarr;</button>
          <button type="button" class="btn-sm" id="designModalNoteBtn">Revise Note</button>
          <button type="button" class="drawer-close" id="designModalClose" aria-label="Close design preview">Close</button>
        </div>
      </div>
      <div class="design-modal-note-bar" id="designModalNoteBar" style="display:none;"></div>
      <div class="design-modal-body" id="designModalBody"></div>
    </div>
  </div>

  <script id="studio-data" type="application/json">${safeJsonEmbed(payload)}</script>
  <script>
    let refreshDesk = () => {};
    let DATA = JSON.parse(document.getElementById("studio-data").textContent);
    const PROJECT_KEY = DATA.project || "default";
    const THEME_KEY = "fullstack-studio-theme";
    const SIDEBAR_KEY = "fullstack-studio-sidebar";
    const LENS_KEY = "fullstack-studio-lens::" + PROJECT_KEY;
    const MOTION_KEY = "fullstack-studio-motion";
    const VIEW_KEY = "fullstack-studio-view::" + PROJECT_KEY;
    const DESIGN_SUBTAB_KEY = "fullstack-studio-design-subtab::" + PROJECT_KEY;
    const NOTES_KEY = "fullstack-studio-notes::" + PROJECT_KEY;
    const ROADMAP_POS_KEY = "fullstack-studio-pos-roadmap::" + PROJECT_KEY;
    const WORKFLOW_POS_KEY = "fullstack-studio-pos-workflow::" + PROJECT_KEY;
    const TECHSTACK_POS_KEY = "fullstack-studio-pos-techstack::" + PROJECT_KEY;
    const ERD_POS_KEY = "fullstack-studio-pos-erd::" + PROJECT_KEY;
    const KANBAN_STATE_KEY = "fullstack-studio-kanban-state::" + PROJECT_KEY;
    const AUTO_RELOAD_KEY = "fullstack-studio-auto-reload::" + PROJECT_KEY;

    const expandedFeatures = new Set();
    const draftNotesMap = new Map();
    const tocOpenState = { plan: true, "plan:docs": true, "plan:design": false, techstack: true, deploy: false };
    let currentView = "roadmap";
    let detailLens = "plain";
    let motionPaused = false;
    let selectedFeatureId = null;
    let selectedPhaseFilter = "all";
    let selectedRoadmapStatus = "all";
    let selectedWorkflowNodeId = null;
    let activeWorkflowFlowIdx = 0;
    let activeWorkflowTrack = (DATA.workflowData && DATA.workflowData.activeDefaultTrack) || "app";
    let workflowCanvasStyle = "flow";
    try {
      const savedWfStyle = localStorage.getItem("fullstack-studio-wf-style::" + PROJECT_KEY);
      if (savedWfStyle === "flow" || savedWfStyle === "bpmn") workflowCanvasStyle = savedWfStyle;
      const savedWfTrack = localStorage.getItem("fullstack-studio-wf-track::" + PROJECT_KEY);
      if (savedWfTrack === "app" || savedWfTrack === "existing") {
        const wfInit = DATA.workflowData || {};
        const hasSaved = savedWfTrack === "existing"
          ? ((wfInit.existingFlows || []).length > 0)
          : ((wfInit.appFlows || []).length > 0);
        if (hasSaved) activeWorkflowTrack = savedWfTrack;
      }
    } catch {}
    let workflowSimRunning = false;
    let workflowSimTimer = 0;
    let workflowSimCol = -1;
    let workflowHasFitted = false;
    let selectedTechLayerId = null;
    let selectedErdTableId = null;
    let selectedErdFilter = "all";
    let selectedKanbanStatus = "all";
    let extraFiltersOpen = false;
    let crewDispatchTrayOpen = false;
    let crewRosterOpen = false;
    let crewShowAllFailed = false;
    let hoveredCrewRef = null;
    let selectedSpecialistRole = "all";
    let selectedPrdVersionNumber = null;
    let designSubTab = "screens";
    let activeWikiIndex = 0;
    let activePrdSlug = "";
    const openPrdEditors = new Set();
    let selectedDesignDevice = "ALL";
    let designCanvasMode = "canvas";
    let designCanvasZoom = 1;
    let protoCanvasState = { panX: 24, panY: 24, zoom: 0.55, initialized: false };
    let protoCanvasTool = "select";
    let selectedProtoId = "";
    let designViewportPreset = "AUTO";
    let designFocusIndex = 0;
    let prdDiffOpen = false;
    let prdDiffData = null;
    let prdEditOpen = false;
    let activeDesignSlug = "";
    const openDesignEditors = new Set();
    let activeDesignModalList = [];
    let activeDesignModalIndex = -1;
    let designModalNoteOpen = false;
    let suppressNextClickUntil = 0;
    let searchDebounceTimer = 0;
    let activeDialogTrap = null;
    const canvasStates = {};

    function esc(s) {
      return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function cssEscapeAttr(val) {
      if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(String(val ?? ""));
      return String(val ?? "").replace(/["\\\\]/g, "\\\\$&");
    }

    function safeHttpUrl(raw) {
      try {
        const u = new URL(String(raw || "").trim());
        return (u.protocol === "https:" || u.protocol === "http:") ? u.href : "";
      } catch {
        return "";
      }
    }

    function announce(msg) {
      const el = document.getElementById("liveAnnouncer");
      if (!el) return;
      el.textContent = "";
      requestAnimationFrame(() => { el.textContent = String(msg || ""); });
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

    function isLiveHttpWatch() {
      return window.location.protocol === "http:" || window.location.protocol === "https:";
    }

    function loadNotes() { return loadJsonStore(NOTES_KEY, {}); }

    function mergeWorkspaceNotes(serverNotes) {
      if (!serverNotes || typeof serverNotes !== "object") return;
      const cur = loadNotes();
      let changed = false;
      Object.entries(serverNotes).forEach(([k, val]) => {
        if (!val || typeof val !== "object" || !String(val.text || "").trim()) return;
        const existing = cur[k];
        if (!existing || !existing.updatedAt || (val.updatedAt && String(val.updatedAt) > String(existing.updatedAt))) {
          cur[k] = { label: val.label || k, text: String(val.text).trim(), updatedAt: val.updatedAt || new Date().toISOString() };
          changed = true;
        }
      });
      if (changed) {
        saveJsonStore(NOTES_KEY, cur);
        updateNoteCountUI();
      }
    }

    function saveNote(key, label, text) {
      const notes = loadNotes();
      const clean = String(text || "").trim();
      draftNotesMap.delete(key);
      if (!clean) delete notes[key];
      else notes[key] = { label: label, text: clean, updatedAt: new Date().toISOString() };
      saveJsonStore(NOTES_KEY, notes);
      updateNoteCountUI();
      if (isLiveHttpWatch()) {
        fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: key, label: label, text: clean }),
        }).catch(() => {});
        announce(clean ? "Note synced to .studio/notes.json." : "Note removed from .studio/notes.json.");
      } else {
        announce(clean ? "Note saved." : "Note deleted.");
      }
    }

    mergeWorkspaceNotes(DATA.workspaceNotes); refreshDesk();

    function getNoteText(key) {
      if (draftNotesMap.has(key)) return draftNotesMap.get(key);
      const notes = loadNotes();
      return notes[key] ? notes[key].text : "";
    }

    function updateNoteCountUI() {
      const el = document.getElementById("cntUserNotes");
      if (el) el.textContent = String(Object.keys(loadNotes()).length);
    }

    function showClipboardFallback(text) {
      const box = document.getElementById("clipboardFallbackBox");
      if (!box) return;
      box.style.display = "block";
      box.innerHTML = '<div style="font-size:12px;color:var(--failed);margin-bottom:4px;">Clipboard blocked on local file. Select and copy manually:</div>' +
        '<textarea class="drawer-textarea" style="min-height:64px;margin-top:0;" aria-label="Manual copy text" readonly>' + esc(text) + '</textarea>';
      const ta = box.querySelector("textarea");
      if (ta) { ta.focus(); ta.select(); }
    }

    function copyText(text, btn) {
      const str = String(text ?? "");
      const finish = (ok) => {
        if (btn) {
          const prev = btn.textContent;
          btn.textContent = ok ? "Copied!" : "Copy failed";
          setTimeout(() => { btn.textContent = prev; }, 1600);
        }
        announce(ok ? "Copied to clipboard." : "Automatic copy failed. Select text manually.");
        if (!ok) showClipboardFallback(str);
      };

      const legacyCopy = () => {
        try {
          const ta = document.createElement("textarea");
          ta.value = str;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand("copy");
          document.body.removeChild(ta);
          return Boolean(ok);
        } catch {
          return false;
        }
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str)
          .then(() => finish(true))
          .catch(() => finish(legacyCopy()));
      } else {
        finish(legacyCopy());
      }
    }

    function getFocusableElements(container) {
      if (!container) return [];
      const nodes = [...container.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      return nodes.filter((el) => el.offsetParent !== null || el === document.activeElement);
    }

    function releaseDialogTrap() {
      if (!activeDialogTrap) return;
      const shell = document.getElementById("appShell");
      if (shell) shell.inert = false;
      const prev = activeDialogTrap.opener;
      activeDialogTrap = null;
      if (prev && typeof prev.focus === "function" && prev.isConnected) {
        requestAnimationFrame(() => prev.focus());
      }
    }

    function activateDialogTrap(backdropEl, closeFn) {
      releaseDialogTrap();
      const opener = document.activeElement;
      const shell = document.getElementById("appShell");
      if (shell) shell.inert = true;
      const dialog = backdropEl.querySelector('[role="dialog"]') || backdropEl;
      activeDialogTrap = { backdrop: backdropEl, dialog: dialog, closeFn: closeFn, opener: opener };
      requestAnimationFrame(() => {
        const focusables = getFocusableElements(dialog);
        if (focusables.length) focusables[0].focus();
        else dialog.focus();
      });
    }

    function bindKeyboardActivation(rootEl, selector) {
      rootEl.querySelectorAll(selector).forEach((el) => {
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
        if (!el.hasAttribute("role")) el.setAttribute("role", "button");
        el.addEventListener("keydown", (e) => {
          if (e.target !== el) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            el.click();
          }
        });
      });
    }

    function searchBannerHtml(q, hitCount) {
      if (!q) return "";
      return '<div class="search-active-banner">' +
        '<span>Filtering by <strong>&ldquo;' + esc(q) + '&rdquo;</strong>: ' + hitCount + ' matching item(s).</span>' +
        '<button type="button" class="btn-sm" data-clear-global-search="1">Clear search</button>' +
      '</div>';
    }

    function bindSearchBannerClear(rootEl) {
      rootEl.querySelectorAll("[data-clear-global-search]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const box = document.getElementById("globalSearch");
          if (box) box.value = "";
          syncHeaderAndCounts();
          rerenderCurrentView();
        });
      });
    }

    function renderEmptyGuideCard(title, reason, promptText, extraBtnHtml) {
      const id = "copyEmptyPrompt_" + Math.random().toString(36).slice(2, 8);
      setTimeout(() => {
        const b = document.getElementById(id);
        if (b && !b.dataset.bound) {
          b.dataset.bound = "1";
          b.addEventListener("click", () => copyText(promptText, b));
        }
      }, 0);
      return '<div class="node-card" style="max-width:560px;">' +
        '<div style="font-weight:700;font-size:14px;margin-bottom:6px;">' + esc(title) + '</div>' +
        '<p style="margin:0 0 10px;font-size:13px;color:var(--muted);line-height:1.5;">' + esc(reason) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn-sm primary" id="' + id + '">Copy Setup Prompt for AI</button>' +
          (extraBtnHtml || "") +
        '</div>' +
      '</div>';
    }

    function noteEditorHtml(key, label) {
      const savedNotes = loadNotes();
      const hasSaved = Boolean(savedNotes[key]);
      const val = getNoteText(key);
      return '<div class="drawer-box" style="border-color:var(--note)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<strong>Your Comment Note</strong>' +
          '<span class="gate-tag note">' + (hasSaved ? "Saved" : "Optional") + '</span>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--muted);margin-top:4px;">Write a correction or fix request for this section, then copy it to the AI chat.</div>' +
        '<textarea class="drawer-textarea" id="drawerNoteInput" aria-label="Correction note for ' + esc(label) + '" placeholder="Example: Add a shipping status column or change the phase order...">' + esc(val) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="btn-sm primary" id="drawerSaveNoteBtn">Save Note</button>' +
          '<button type="button" class="btn-sm" id="drawerCopyNoteBtn">Copy Correction for AI</button>' +
          (hasSaved ? '<button type="button" class="btn-sm" id="drawerDelNoteBtn">Delete</button>' : '') +
        '</div>' +
      '</div>';
    }

    function bindNoteEditor(key, label) {
      const input = document.getElementById("drawerNoteInput");
      const saveBtn = document.getElementById("drawerSaveNoteBtn");
      const copyBtn = document.getElementById("drawerCopyNoteBtn");
      const delBtn = document.getElementById("drawerDelNoteBtn");
      if (!input) return;
      input.addEventListener("input", () => {
        draftNotesMap.set(key, input.value);
      });
      saveBtn.addEventListener("click", () => {
        saveNote(key, label, input.value);
        saveBtn.textContent = "Saved!";
        rerenderCurrentView();
        setTimeout(() => { if (saveBtn.isConnected) saveBtn.textContent = "Save Note"; }, 1200);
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
        const active = b.dataset.themeChoice === valid;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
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

    function applyLens(mode) {
      detailLens = mode === "technical" ? "technical" : "plain";
      try { localStorage.setItem(LENS_KEY, detailLens); } catch {}
      const btn = document.getElementById("detailLensBtn");
      if (btn) {
        const isTech = detailLens === "technical";
        btn.classList.toggle("active", isTech);
        btn.setAttribute("aria-pressed", isTech ? "true" : "false");
        btn.textContent = isTech ? "Tech Details" : "Plain View";
      }
    }

    function initLens() {
      let saved = "plain";
      try { saved = localStorage.getItem(LENS_KEY) || "plain"; } catch {}
      applyLens(saved);
      const btn = document.getElementById("detailLensBtn");
      if (btn) {
        btn.addEventListener("click", () => {
          applyLens(detailLens === "technical" ? "plain" : "technical");
          rerenderCurrentView();
        });
      }
    }

    function applyMotion(paused) {
      motionPaused = Boolean(paused);
      document.documentElement.setAttribute("data-motion", motionPaused ? "paused" : "play");
      try { localStorage.setItem(MOTION_KEY, motionPaused ? "paused" : "play"); } catch {}
      const btn = document.getElementById("motionToggleBtn");
      if (btn) {
        const label = motionPaused ? "Play Motion" : "Pause Motion";
        btn.classList.toggle("active", motionPaused);
        btn.setAttribute("aria-pressed", motionPaused ? "true" : "false");
        btn.setAttribute("aria-label", label);
        btn.title = label;
        btn.innerHTML = motionPaused
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
      }
    }

    function initMotionToggle() {
      let saved = false;
      try { saved = localStorage.getItem(MOTION_KEY) === "paused"; } catch {}
      applyMotion(saved);
      const btn = document.getElementById("motionToggleBtn");
      if (btn) btn.addEventListener("click", () => applyMotion(!motionPaused));
    }

    function applySidebar(collapsed) {
      const shell = document.getElementById("appShell");
      const btn = document.getElementById("sidebarExpandBtn");
      shell.classList.toggle("sidebar-collapsed", collapsed);
      if (btn) btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); } catch {}
      setTimeout(redrawActiveCanvas, 220);
    }

    function initSidebarToggle() {
      let collapsed = window.innerWidth <= 960;
      try {
        const raw = localStorage.getItem(SIDEBAR_KEY);
        if (raw === "1") collapsed = true;
        else if (raw === "0" && window.innerWidth > 960) collapsed = false;
      } catch {}
      applySidebar(collapsed);
      const toggle = () => {
        const next = !document.getElementById("appShell").classList.contains("sidebar-collapsed");
        applySidebar(next);
      };
      document.getElementById("sidebarExpandBtn").addEventListener("click", () => applySidebar(false));
      document.getElementById("sidebarCollapseBtn").addEventListener("click", () => applySidebar(true));
      const backdrop = document.getElementById("sidebarBackdrop");
      if (backdrop) backdrop.addEventListener("click", () => applySidebar(true));
      return toggle;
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

      const activePointers = new Map();
      let panning = false;
      let panStartX = 0;
      let panStartY = 0;
      let pinchStartDist = 0;
      let pinchStartZoom = 1;

      const resetGesture = () => {
        panning = false;
        pinchStartDist = 0;
        vp.classList.remove("dragging");
      };

      vp.addEventListener("pointerdown", (e) => {
        if (e.button > 0 && e.pointerType === "mouse") return;
        if (e.target.closest("button, a, input, select, textarea, [data-drag-id], .node-card, .erd-table, .wf-node, .zoom-controls")) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { vp.setPointerCapture(e.pointerId); } catch {}
        if (activePointers.size === 1) {
          panning = true;
          panStartX = e.clientX - state.panX;
          panStartY = e.clientY - state.panY;
          vp.classList.add("dragging");
        } else if (activePointers.size === 2) {
          panning = false;
          const pts = [...activePointers.values()];
          pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          pinchStartZoom = state.zoom;
        }
      });

      vp.addEventListener("pointermove", (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 2 && pinchStartDist > 0) {
          const pts = [...activePointers.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          state.zoom = Math.min(1.65, Math.max(0.4, Number((pinchStartZoom * (dist / pinchStartDist)).toFixed(2))));
          apply();
        } else if (panning && activePointers.size === 1) {
          state.panX = e.clientX - panStartX;
          state.panY = e.clientY - panStartY;
          apply();
        }
      });

      const endPointer = (e) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 1) {
          const pt = [...activePointers.values()][0];
          panning = true;
          panStartX = pt.x - state.panX;
          panStartY = pt.y - state.panY;
          pinchStartDist = 0;
        } else if (activePointers.size === 0) {
          resetGesture();
        }
      };

      vp.addEventListener("pointerup", endPointer);
      vp.addEventListener("pointercancel", endPointer);
      vp.addEventListener("lostpointercapture", () => {
        activePointers.clear();
        resetGesture();
      });

      vp.addEventListener("wheel", (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        state.zoom = Math.min(1.65, Math.max(0.4, Number((state.zoom + delta).toFixed(2))));
        apply();
      }, { passive: false });

      vp.addEventListener("keydown", (e) => {
        if (e.target !== vp) return;
        const step = e.shiftKey ? 80 : 36;
        if (e.key === "ArrowLeft") { e.preventDefault(); state.panX += step; apply(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); state.panX -= step; apply(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); state.panY += step; apply(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); state.panY -= step; apply(); }
        else if (e.key === "+" || e.key === "=") { e.preventDefault(); state.zoom = Math.min(1.65, Number((state.zoom + 0.12).toFixed(2))); apply(); }
        else if (e.key === "-") { e.preventDefault(); state.zoom = Math.max(0.4, Number((state.zoom - 0.12).toFixed(2))); apply(); }
        else if (e.key === "0") { e.preventDefault(); state.fit(); }
      });

      document.getElementById(prefix + "ZoomIn").addEventListener("click", () => {
        state.zoom = Math.min(1.65, Number((state.zoom + 0.12).toFixed(2)));
        apply();
      });
      document.getElementById(prefix + "ZoomOut").addEventListener("click", () => {
        state.zoom = Math.max(0.4, Number((state.zoom - 0.12).toFixed(2)));
        apply();
      });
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

        el.addEventListener("pointerdown", (e) => {
          if ((e.pointerType === "mouse" && e.button !== 0) || e.target.closest("button, a, input, select, textarea")) return;
          e.stopPropagation();
          const pid = e.pointerId;
          const curMap = loadJsonStore(posKey, {});
          const base = curMap[id] || { x: 0, y: 0 };
          const startX = e.clientX;
          const startY = e.clientY;
          let moved = false;
          let dragRaf = 0;

          try { el.setPointerCapture(pid); } catch {}

          const scheduleRedraw = () => {
            if (dragRaf) return;
            dragRaf = requestAnimationFrame(() => {
              dragRaf = 0;
              redrawFn();
            });
          };

          const onMove = (ev) => {
            if (ev.pointerId !== pid) return;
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
            scheduleRedraw();
          };

          const cleanup = (save) => {
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerup", onUp);
            el.removeEventListener("pointercancel", onCancel);
            el.removeEventListener("lostpointercapture", onCancel);
            if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
            el.classList.remove("node-dragging");
            if (save && moved) {
              saveJsonStore(posKey, curMap);
              suppressNextClickUntil = Date.now() + 240;
              redrawFn();
            }
          };

          const onUp = (ev) => { if (ev.pointerId === pid) cleanup(true); };
          const onCancel = (ev) => { if (!ev.pointerId || ev.pointerId === pid) cleanup(false); };

          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerup", onUp);
          el.addEventListener("pointercancel", onCancel);
          el.addEventListener("lostpointercapture", onCancel);
        });
      });
    }

    function redrawActiveCanvas() {
      if (currentView === "roadmap") drawRoadmapWires();
      else if (currentView === "workflow") drawWorkflowWires();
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

    function renderRoadmapPhaseBar(allFeatures, allPhases, q, matchCount) {
      const bar = document.getElementById("roadmapPhaseBar");
      const phaseChips = ['<button type="button" class="phase-chip ' + (selectedPhaseFilter === "all" ? "active" : "") + '" data-phase="all" aria-pressed="' + (selectedPhaseFilter === "all" ? "true" : "false") + '">All Milestones (' + allFeatures.length + ')</button>'];
      for (const p of allPhases) {
        const pt = DATA.tasks.filter((t) => (Number(t.phase) || 1) === p);
        const st = featureStatus(pt);
        const done = pt.filter((t) => t.status === "done").length;
        const isAct = String(p) === selectedPhaseFilter;
        phaseChips.push('<button type="button" class="phase-chip ' + (isAct ? "active" : "") + '" data-phase="' + p + '" aria-pressed="' + (isAct ? "true" : "false") + '">Milestone ' + p + ' <span class="gate-tag ' + st.cls + '">' + done + '/' + pt.length + '</span></button>');
      }
      const statuses = [
        { id: "all", label: "All Status" },
        { id: "doing", label: "In Progress" },
        { id: "failed", label: "Blocked" },
        { id: "done", label: "Done" },
        { id: "todo", label: "Not Started" },
      ];
      const statusHtml = '<div class="rm-status-filters">' + statuses.map((s) =>
        '<button type="button" class="phase-chip ' + (selectedRoadmapStatus === s.id ? "active" : "") + '" data-rm-status="' + s.id + '" aria-pressed="' + (selectedRoadmapStatus === s.id ? "true" : "false") + '">' + esc(s.label) + '</button>'
      ).join("") + '</div>';

      bar.innerHTML = searchBannerHtml(q, matchCount) + '<div class="pill-row">' + phaseChips.join("") + '</div>' + statusHtml;
      bindSearchBannerClear(bar);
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
      const qRaw = (document.getElementById("globalSearch").value || "").trim();
      const q = qRaw.toLowerCase();
      const allFeatures = buildFeaturesList();
      const allPhases = [...new Set([
        ...allFeatures.map((f) => Number(f.phase) || 1),
        ...DATA.tasks.map((t) => Number(t.phase) || 1),
      ])].sort((a, b) => a - b);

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
      renderRoadmapPhaseBar(allFeatures, allPhases, qRaw, features.length);

      const doneTotal = DATA.tasks.filter((t) => t.status === "done").length;
      const pct = DATA.tasks.length ? Math.round((doneTotal / DATA.tasks.length) * 100) : 0;

      const rootHtml = '<div class="root-node" id="rootNode" data-drag-id="root">' +
        '<div class="title"><span class="dot ' + (pct === 100 && DATA.tasks.length ? "done" : "doing") + '" aria-hidden="true"></span><span>' + esc(DATA.project) + '</span></div>' +
        '<div class="sub">Epic &times; Milestone Matrix · ' + doneTotal + '/' + DATA.tasks.length + ' sub-tasks</div>' +
        '<div class="root-bar"><div style="width:' + pct + '%"></div></div>' +
      '</div>';

      const colTemplate = "260px " + visiblePhases.map(() => "310px").join(" ");
      const headColsHtml = '<div class="rm-col-head-feature"><span>EPICS</span><span>' + features.length + '</span></div>' +
        visiblePhases.map((p) => {
          const pt = DATA.tasks.filter((t) => (Number(t.phase) || 1) === p);
          const pSt = featureStatus(pt);
          const pDone = pt.filter((t) => t.status === "done").length;
          return '<div class="rm-phase-col-head">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong>Milestone ' + p + '</strong><span class="gate-tag ' + pSt.cls + '">' + esc(pSt.label + " (" + pDone + "/" + pt.length + ")") + '</span></div>' +
          '</div>';
        }).join("");

      const rowsHtml = features.map((f) => {
        const st = featureStatus(f.tasks);
        const fDone = f.tasks.filter((t) => t.status === "done").length;
        const subItems = Array.isArray(f.subFeatures) ? f.subFeatures : [];
        const isSel = selectedFeatureId === f.id;
        const isDim = Boolean(selectedFeatureId && !isSel);
        const noteTxt = notes["roadmap:" + f.id] ? notes["roadmap:" + f.id].text : "";

        const featCardHtml = '<article class="node-card f-node ' + (isSel ? "selected" : "") + (isDim ? " dim" : "") + '" data-drag-id="f:' + esc(f.id) + '" data-select-feature="' + esc(f.id) + '" aria-label="Epic: ' + esc(f.name) + '. Press Enter for details">' +
          '<div class="node-head"><span class="node-title">' + esc(f.name) + '</span></div>' +
          '<div class="status-line"><span class="dot ' + st.cls + '" aria-hidden="true"></span><span>' + st.label + ' · ' + fDone + '/' + f.tasks.length + ' sub-tasks</span></div>' +
          (f.description ? '<div class="comment-snippet">' + esc(f.description) + '</div>' : '') +
          (subItems.length ? '<div style="margin-top:7px;font-size:12px;color:var(--muted);">' + subItems.length + ' user story/stories defined</div>' : '') +
          (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 48)) + '</div>' : '') +
          '<div style="margin-top:8px;"><button type="button" class="btn-sm node-inspect-btn" data-inspect-feature="' + esc(f.id) + '">Inspect &amp; Note</button></div>' +
        '</article>';

        const phaseCellsHtml = visiblePhases.map((p) => {
          const cellTasks = f.tasks.filter((t) => (Number(t.phase) || 1) === p);
          const isInitialEmpty = cellTasks.length === 0 && f.tasks.length === 0 && Number(f.phase || 1) === p;
          if (cellTasks.length === 0 && !isInitialEmpty) {
            return '<div class="rm-phase-cell"><div class="rm-cell-empty" title="No deliverables scheduled for ' + esc(f.name) + ' in Milestone ' + p + '">No sub-tasks</div></div>';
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
                '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;"><span class="phase-pill">MILESTONE ' + p + '</span>' + milestoneBadge + '</div>' +
                '<span class="gate-tag ' + cellSt.cls + '">' + cellDone + '/' + cellTasks.length + '</span>' +
              '</div>' +
              (cellSubs.length ? '<div class="mini-list">' + cellSubs.map((sf) =>
                '<button type="button" class="mini-item" data-jump-feature="' + esc(f.id) + '" title="View sub-tasks for ' + esc(sf) + ' in Kanban"><span class="dot ' + cellSt.cls + '" aria-hidden="true"></span><span class="lbl">' + esc(sf) + '</span><span class="dep-chip">Story</span></button>'
              ).join("") + '</div>' : '') +
              '<div class="mini-list">' +
                (visibleTasks.length ? visibleTasks.map((t) =>
                  '<button type="button" class="mini-item" data-open-task="' + esc(t.ref) + '"><span class="dot ' + esc(t.status) + '" aria-hidden="true"></span><span class="lbl">' + esc(t.title) + '</span>' +
                  (t.kind === "revision" ? '<span class="rev-chip">Rev</span>' : (t.kind === "foundation" ? '<span class="dep-chip">Sprint 0</span>' : '')) +
                  ((t.dependsOn && t.dependsOn.length) ? '<span class="dep-chip" title="Has dependencies">' + t.dependsOn.length + ' dep</span>' : '') + '</button>'
                ).join("") : '<div class="brand-sub">No sub-tasks in Milestone ' + p + ' yet</div>') +
              '</div>' +
              ((cellTasks.length > 4 || (isInitialPhase && subItems.length > 3)) ? '<button type="button" class="more-btn" data-toggle-expand="' + esc(cellKey) + '">' + (isExpanded ? "Collapse" : "View all (" + cellTasks.length + ")") + '</button>' : '') +
            '</div>' +
          '</div>';
        }).join("");

        return '<div class="rm-feature-row" data-feature-id="' + esc(f.id) + '" style="grid-template-columns:' + colTemplate + '">' + featCardHtml + phaseCellsHtml + '</div>';
      }).join("");

      const emptyRoadmapHtml = allFeatures.length
        ? '<div class="node-card">No features match the active phase, status, or search filter. <button type="button" class="btn-sm" id="resetRmFilterBtn" style="margin-left:8px;">Reset Filters</button></div>'
        : renderEmptyGuideCard(
            "No Roadmap Features Yet",
            "Your product plan starts by defining core features and phases during Stage 1 Planning.",
            "Please plan my application features, phases, and tasks for this project, then update .studio/tasks.json and run node studio.mjs roadmap."
          );

      const matrixHtml = features.length
        ? '<div class="roadmap-matrix"><div class="rm-matrix-head" style="grid-template-columns:' + colTemplate + '">' + headColsHtml + '</div>' + rowsHtml + '</div>'
        : emptyRoadmapHtml;

      const grid = document.getElementById("roadmapGrid");
      grid.innerHTML = rootHtml + matrixHtml;

      const resetRmBtn = document.getElementById("resetRmFilterBtn");
      if (resetRmBtn) {
        resetRmBtn.addEventListener("click", () => {
          selectedPhaseFilter = "all";
          selectedRoadmapStatus = "all";
          document.getElementById("globalSearch").value = "";
          syncHeaderAndCounts();
          renderRoadmap();
        });
      }

      setupDraggableNodes("roadmapStage", ROADMAP_POS_KEY, "roadmap", drawRoadmapWires);
      bindKeyboardActivation(grid, "[data-select-feature]");

      const openFeatDetails = (fid) => {
        selectedFeatureId = fid;
        renderRoadmap();
        const feat = allFeatures.find((x) => x.id === fid);
        const epicStories = Array.isArray(feat?.stories) && feat.stories.length
          ? feat.stories
          : (feat?.subFeatures || []).map((title) => ({ title, userStory: title, acceptanceCriteria: [] }));
        const ctxCmd = feat ? 'node studio.mjs context "' + feat.id + '"' : "";
        if (feat) openGenericDrawer({
          ref: "EPIC · " + feat.id + " · Milestone " + (feat.phase || 1),
          title: feat.name,
          comment: feat.description || "Core Epic on the development roadmap.",
          noteKey: "roadmap:" + feat.id,
          noteLabel: "Roadmap Epic - " + feat.name,
          extraHtml: '<div class="drawer-box"><strong>User Stories (' + epicStories.length + '):</strong>' +
            (epicStories.length
              ? '<ul style="margin:6px 0 0;padding-left:18px;display:grid;gap:6px;">' + epicStories.map((st) =>
                  '<li><strong>' + esc(st.title) + '</strong>' +
                  (st.userStory && st.userStory !== st.title ? '<div style="font-size:12px;color:var(--muted);margin-top:2px;">' + esc(st.userStory) + '</div>' : '') +
                  (Array.isArray(st.acceptanceCriteria) && st.acceptanceCriteria.length
                    ? '<div style="font-size:12px;color:var(--muted);margin-top:2px;">AC: ' + st.acceptanceCriteria.map((c) => esc(c)).join(" | ") + '</div>'
                    : '') +
                  '</li>'
                ).join("") + '</ul>'
              : '<p style="margin:6px 0 0">Not detailed yet.</p>') +
          '</div>' +
          '<div class="drawer-box"><strong>Fresh-Session Context Pack:</strong>' +
            '<div class="cli-row"><span>' + esc(ctxCmd) + '</span><button type="button" class="btn-sm" id="copyEpicCtxBtn">Copy</button></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn-sm" id="drawerFeatKanban">Filter in Kanban</button>' +
            '<button type="button" class="btn-sm" id="drawerFeatPrd">Open in PRD</button>' +
          '</div>',
          onMount: () => {
            const cBtn = document.getElementById("copyEpicCtxBtn");
            if (cBtn) cBtn.addEventListener("click", (e) => copyText(ctxCmd, e.target));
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
      };

      grid.querySelectorAll("[data-select-feature]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          if (e.target.closest("[data-inspect-feature]")) return;
          e.stopPropagation();
          openFeatDetails(el.dataset.selectFeature);
        });
      });
      grid.querySelectorAll("[data-inspect-feature]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openFeatDetails(btn.dataset.inspectFeature);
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

    /* ---------------- WORKFLOW VIEW (DUAL-TRACK: EXISTING AS-IS + LIVE CODE SCAN, FLOW GRAPH & BPMN) ---------------- */
    function getActiveWorkflowList(wfData) {
      const wf = wfData || {};
      if (activeWorkflowTrack === "existing") {
        return Array.isArray(wf.existingFlows) ? wf.existingFlows : [];
      }
      if (Array.isArray(wf.appFlows)) return wf.appFlows;
      return Array.isArray(wf.flows) ? wf.flows : [];
    }

    function countWorkflowMatches(wfData, q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean || !wfData) return 0;
      const pools = [
        ...(Array.isArray(wfData.existingFlows) ? wfData.existingFlows : []),
        ...(Array.isArray(wfData.appFlows) ? wfData.appFlows : []),
      ];
      const list = pools.length ? pools : (Array.isArray(wfData.flows) ? wfData.flows : []);
      let total = 0;
      for (const fl of list) {
        for (const n of fl.nodes || []) {
          if ((String(n.label || "") + " " + String(n.group || "") + " " + String(n.kind || "") + " " + (n.files || []).join(" ")).toLowerCase().includes(clean)) total++;
        }
        for (const e of fl.edges || []) {
          if (String(e.label || "").toLowerCase().includes(clean)) total++;
        }
      }
      return total;
    }

    function workflowKindMeta(kind) {
      const icons = {
        trigger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
        decision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
        database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
        external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/></svg>',
        endpoint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>',
        action: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m9 10 2 2-2 2"/><path d="M13 14h2"/></svg>',
      };
      const labels = {
        trigger: "Trigger / Entry",
        decision: "Branch / Condition",
        database: "Data Store",
        external: "External Service",
        endpoint: "Output / Finish",
        action: "App Step",
      };
      const k = icons[kind] ? kind : "action";
      return { kind: k, icon: icons[k], label: labels[k] };
    }

    function stopWorkflowSimulation(rerender) {
      if (workflowSimTimer) {
        clearInterval(workflowSimTimer);
        workflowSimTimer = 0;
      }
      const wasRunning = workflowSimRunning;
      workflowSimRunning = false;
      workflowSimCol = -1;
      if (rerender && wasRunning && currentView === "workflow") renderWorkflowView();
    }

    function toggleWorkflowSimulation() {
      if (workflowSimRunning) {
        stopWorkflowSimulation(true);
        return;
      }
      const wf = DATA.workflowData || { flows: [] };
      const flows = getActiveWorkflowList(wf);
      const curFlow = flows[activeWorkflowFlowIdx] || flows[0];
      if (!curFlow || !(curFlow.nodes || []).length) return;
      const maxCol = Math.max(0, ...curFlow.nodes.map((n) => n.col || 0));
      workflowSimRunning = true;
      workflowSimCol = 0;
      renderWorkflowView();
      if (motionPaused) return;
      workflowSimTimer = setInterval(() => {
        if (!workflowSimRunning || currentView !== "workflow") {
          stopWorkflowSimulation(false);
          return;
        }
        workflowSimCol++;
        if (workflowSimCol > maxCol) {
          stopWorkflowSimulation(true);
          return;
        }
        renderWorkflowView();
      }, 900);
    }

    function buildSmoothStepPath(x1, y1, x2, y2, back, dropY) {
      if (back) {
        const r = 10;
        const dx = x2 >= x1 ? 1 : -1;
        return "M " + x1 + " " + y1 +
          " L " + x1 + " " + (dropY - r) +
          " Q " + x1 + " " + dropY + " " + (x1 + dx * r) + " " + dropY +
          " L " + (x2 - dx * r) + " " + dropY +
          " Q " + x2 + " " + dropY + " " + x2 + " " + (dropY - r) +
          " L " + x2 + " " + y2;
      }
      if (Math.abs(y2 - y1) < 6) {
        return "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
      }
      const midX = x1 + (x2 - x1) * 0.5;
      const dirY = y2 > y1 ? 1 : -1;
      const r = Math.min(12, Math.abs(y2 - y1) / 2, Math.abs(x2 - x1) / 3);
      return "M " + x1 + " " + y1 +
        " L " + (midX - r) + " " + y1 +
        " Q " + midX + " " + y1 + " " + midX + " " + (y1 + dirY * r) +
        " L " + midX + " " + (y2 - dirY * r) +
        " Q " + midX + " " + y2 + " " + (midX + r) + " " + y2 +
        " L " + x2 + " " + y2;
    }

    function drawWorkflowWires() {
      const svg = document.getElementById("workflowSvg");
      const labelsSvg = document.getElementById("workflowLabelsSvg");
      const stage = document.getElementById("workflowStage");
      const wf = DATA.workflowData || { flows: [] };
      const flows = getActiveWorkflowList(wf);
      const flow = flows[activeWorkflowFlowIdx] || flows[0];
      const st = canvasStates.workflow;
      const z = st ? st.zoom : 1;
      if (!svg || !stage || !flow || !(flow.edges || []).length) {
        if (svg) svg.innerHTML = "";
        if (labelsSvg) labelsSvg.innerHTML = "";
        return;
      }
      const stageRect = stage.getBoundingClientRect();
      const inv = 1 / z;
      const nodeMap = new Map((flow.nodes || []).map((n) => [n.id, n]));
      const rectOf = (id) => {
        const node = stage.querySelector('[data-wf-node="' + cssEscapeAttr(id) + '"]');
        if (!node) return null;
        const pIn = node.querySelector(".flow-port.in");
        const pOut = node.querySelector(".flow-port.out");
        const rn = node.getBoundingClientRect();
        const rIn = (pIn || node).getBoundingClientRect();
        const rOut = (pOut || node).getBoundingClientRect();
        const anchorY = pIn ? (rIn.top + rIn.bottom) / 2 : (pOut ? (rOut.top + rOut.bottom) / 2 : (rn.top + rn.bottom) / 2);
        return {
          inX: ((pIn ? (rIn.left + rIn.right) / 2 : rn.left) - stageRect.left) * inv,
          inY: (anchorY - stageRect.top) * inv,
          outX: ((pOut ? (rOut.left + rOut.right) / 2 : rn.right) - stageRect.left) * inv,
          outY: (anchorY - stageRect.top) * inv,
          top: (rn.top - stageRect.top) * inv,
          bottom: (rn.bottom - stageRect.top) * inv,
          midX: ((rn.left + rn.right) / 2 - stageRect.left) * inv,
        };
      };

      let wireHtml = "<defs>" + ensureSvgMarker("wfArrow", false) + ensureSvgMarker("wfArrowActive", true) + "</defs>";
      let labelHtml = "";
      (flow.edges || []).forEach((e, idx) => {
        const a = rectOf(e.from);
        const b = rectOf(e.to);
        if (!a || !b) return;
        const srcNode = nodeMap.get(e.from);
        const dstNode = nodeMap.get(e.to);
        const srcCol = srcNode ? (srcNode.col || 0) : 0;
        const dstCol = dstNode ? (dstNode.col || 0) : 0;
        const isSelActive = selectedWorkflowNodeId && (e.from === selectedWorkflowNodeId || e.to === selectedWorkflowNodeId);
        const isStepHot = workflowSimRunning && dstCol === workflowSimCol && srcCol < workflowSimCol;
        const isStepDone = workflowSimRunning && dstCol < workflowSimCol;
        const active = Boolean(isSelActive || isStepHot || isStepDone);
        const dim = Boolean(selectedWorkflowNodeId && !isSelActive);
        const back = Boolean(e.isBackEdge || dstCol <= srcCol);

        let d = "";
        let lx = 0;
        let ly = 0;
        if (back && e.from === e.to) {
          const x = a.midX;
          const y = a.top;
          d = "M " + (x + 22) + " " + y + " C " + (x + 48) + " " + (y - 44) + ", " + (x - 48) + " " + (y - 44) + ", " + (x - 22) + " " + y;
          lx = x;
          ly = y - 36;
        } else if (back) {
          const x1 = a.midX;
          const y1 = a.bottom;
          const x2 = b.midX;
          const y2 = b.bottom + 3;
          const drop = Math.max(y1, y2) + 38 + (idx % 3) * 14;
          d = buildSmoothStepPath(x1, y1, x2, y2, true, drop);
          lx = (x1 + x2) / 2;
          ly = drop - 10;
        } else {
          const x1 = a.outX;
          const y1 = a.outY;
          const x2 = b.inX - 3;
          const y2 = b.inY;
          d = buildSmoothStepPath(x1, y1, x2, y2, false, 0);
          lx = x1 + (x2 - x1) * 0.5;
          ly = (y1 + y2) / 2;
        }

        const pid = "wfPath_" + idx;
        const baseCls = "flow-wire-base" + (e.style === "dashed" ? " dashed" : "") + (back ? " back" : "") + (dim ? " dim" : "");
        const flowCls = "flow-wire-flow" + (isStepHot ? " is-hot" : isStepDone ? " is-done" : isSelActive ? " active" : "") + (dim ? " dim" : "");
        const marker = active ? "url(#wfArrowActive)" : "url(#wfArrow)";
        wireHtml += '<path class="' + baseCls + '" marker-end="' + (active ? "" : marker) + '" d="' + d + '" />';
        wireHtml += '<path id="' + pid + '" class="' + flowCls + '" marker-end="' + marker + '" d="' + d + '" />';
        if (!motionPaused && isStepHot) {
          wireHtml += '<circle class="flow-packet" r="4.2"><animateMotion dur="0.72s" repeatCount="1" fill="freeze"><mpath href="#' + pid + '"/></animateMotion></circle>';
        }
        if (e.label) {
          const fullTxt = String(e.label);
          const dispTxt = fullTxt.length > 24 ? fullTxt.slice(0, 22) + ".." : fullTxt;
          const w = Math.max(46, dispTxt.length * 6.5 + 14);
          labelHtml += '<g><title>' + esc(fullTxt) + '</title>' +
            '<rect class="wf-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 9.5) + '" width="' + w + '" height="19"></rect>' +
            '<text class="wf-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(dispTxt) + '</text>' +
          '</g>';
        }
      });
      svg.innerHTML = wireHtml;
      if (labelsSvg) labelsSvg.innerHTML = labelHtml;
    }

    function openWorkflowNodeDrawer(node, flow) {
      if (!node || !flow) return;
      const incoming = (flow.edges || []).filter((e) => e.to === node.id);
      const outgoing = (flow.edges || []).filter((e) => e.from === node.id);
      const nodeLabelById = new Map((flow.nodes || []).map((n) => [n.id, n.label]));
      const meta = workflowKindMeta(node.kind);
      const trackLabel = activeWorkflowTrack === "existing" ? "Existing Flow (As-Is)" : "App Flow (Live / Planned)";
      const bpmnLabel = node.bpmnType || meta.kind;
      const filesHtml = Array.isArray(node.files) && node.files.length
        ? '<div class="drawer-box"><strong>Source Files (' + node.files.length + '):</strong><ul style="margin:6px 0 0;padding-left:18px;">' +
            node.files.map((f) => '<li><code>' + esc(f) + '</code></li>').join("") +
          '</ul></div>'
        : '';
      const routesHtml = Array.isArray(node.routes) && node.routes.length
        ? '<div class="drawer-box"><strong>Detected Routes / Screens (' + node.routes.length + '):</strong><ul style="margin:6px 0 0;padding-left:18px;">' +
            node.routes.map((r) => '<li><code>' + esc(r) + '</code></li>').join("") +
          '</ul></div>'
        : '';
      openGenericDrawer({
        ref: "WORKFLOW · " + bpmnLabel.toUpperCase(),
        title: node.label,
        comment: trackLabel + (node.group ? " · Swimlane: " + node.group : ""),
        noteKey: "workflow:" + flow.id + ":" + node.id,
        noteLabel: "Workflow Node - " + node.label,
        extraHtml:
          '<div class="drawer-box"><strong>Incoming Transitions (' + incoming.length + '):</strong>' +
            (incoming.length ? '<ul style="margin:6px 0 0;padding-left:18px;">' + incoming.map((e) =>
              '<li><strong>' + esc(nodeLabelById.get(e.from) || e.from) + '</strong>' + (e.label ? ' (' + esc(e.label) + ')' : '') + '</li>'
            ).join("") + '</ul>' : '<p style="margin:6px 0 0;color:var(--muted);">BPMN Start / entry trigger node.</p>') +
          '</div>' +
          '<div class="drawer-box"><strong>Outgoing Transitions (' + outgoing.length + '):</strong>' +
            (outgoing.length ? '<ul style="margin:6px 0 0;padding-left:18px;">' + outgoing.map((e) =>
              '<li>&rarr; <strong>' + esc(nodeLabelById.get(e.to) || e.to) + '</strong>' + (e.label ? ' (' + esc(e.label) + ')' : '') + '</li>'
            ).join("") + '</ul>' : '<p style="margin:6px 0 0;color:var(--muted);">BPMN End / terminal node.</p>') +
          '</div>' +
          filesHtml +
          routesHtml
      });
    }

    function renderWorkflowNodeCard(n, curFlow, cNum, minCol, maxCol, connected, notes) {
      const meta = workflowKindMeta(n.kind);
      const isSel = selectedWorkflowNodeId === n.id;
      const isDim = Boolean(selectedWorkflowNodeId && !connected.has(n.id));
      const isRunning = workflowSimRunning && (n.col || 0) === workflowSimCol;
      const isVisited = workflowSimRunning && (n.col || 0) < workflowSimCol;
      const noteTxt = notes["workflow:" + curFlow.id + ":" + n.id] ? notes["workflow:" + curFlow.id + ":" + n.id].text : "";
      const fileCount = Array.isArray(n.files) ? n.files.length : 0;
      const badgeHtml = isVisited
        ? '<span class="flow-exec-badge">✓</span>'
        : (isRunning ? '<span class="flow-exec-badge is-active"><span class="wf-spinner" aria-hidden="true"></span>Run</span>' : '');
      const portsHtml = (cNum > minCol ? '<span class="flow-port in" aria-hidden="true"></span>' : '') +
        (cNum < maxCol ? '<span class="flow-port out" aria-hidden="true"></span>' : '');
      const cls = "flow-node kind-" + esc(meta.kind) + (isSel ? " selected" : "") + (isDim ? " dim" : "") + (isRunning ? " is-running" : "") + (isVisited ? " is-visited" : "");
      if (meta.kind === "decision") {
        return '<article class="' + cls + '" data-drag-id="wf:' + esc(curFlow.id + ":" + n.id) + '" data-wf-node="' + esc(n.id) + '" aria-label="BPMN Gateway: ' + esc(n.label) + '. Press Enter for details">' +
          badgeHtml + portsHtml +
          '<div class="bpmn-diamond-wrap"><div class="bpmn-diamond"><span class="bpmn-diamond-glyph" aria-hidden="true">&times;</span></div></div>' +
          '<div class="bpmn-gw-label"><div class="flow-kind">Gateway</div><div class="flow-title">' + esc(n.label) + '</div></div>' +
          (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 36)) + '</div>' : '') +
        '</article>';
      }
      return '<article class="' + cls + '" data-drag-id="wf:' + esc(curFlow.id + ":" + n.id) + '" data-wf-node="' + esc(n.id) + '" aria-label="Workflow step: ' + esc(n.label) + '. Press Enter for details">' +
        badgeHtml + portsHtml +
        '<div class="flow-top">' +
          '<div class="flow-ico">' + meta.icon + '</div>' +
          '<div class="flow-meta">' +
            '<div class="flow-kind">' + esc(meta.label) + '</div>' +
            '<div class="flow-title">' + esc(n.label) + '</div>' +
          '</div>' +
        '</div>' +
        ((n.group && workflowCanvasStyle !== "bpmn") || fileCount > 0
          ? '<div class="flow-group"><span>' + esc(workflowCanvasStyle !== "bpmn" ? (n.group || "") : "") + '</span>' +
              (fileCount > 0 ? '<span class="flow-file-pill">' + fileCount + ' file' + (fileCount === 1 ? "" : "s") + '</span>' : '') +
            '</div>'
          : '') +
        (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 40)) + '</div>' : '') +
      '</article>';
    }

    function renderWorkflowView() {
      const bar = document.getElementById("workflowBar");
      const colsEl = document.getElementById("wfCanvasCols");
      if (!bar || !colsEl) return;
      const wf = DATA.workflowData || { sourceFile: "", sourceLabel: "", flows: [], existingFlows: [], appFlows: [], existingMeta: {}, appMeta: {} };
      const existingCount = Array.isArray(wf.existingFlows) ? wf.existingFlows.length : 0;
      const appCount = Array.isArray(wf.appFlows) ? wf.appFlows.length : 0;
      const flows = getActiveWorkflowList(wf);
      if (activeWorkflowFlowIdx >= flows.length) activeWorkflowFlowIdx = 0;
      const curFlow = flows[activeWorkflowFlowIdx] || null;
      const qRaw = (document.getElementById("globalSearch").value || "").trim();
      const q = qRaw.toLowerCase();
      const notes = loadNotes();

      const allNodes = curFlow ? (curFlow.nodes || []) : [];
      const filteredNodes = allNodes.filter((n) => {
        if (!q) return true;
        return (String(n.label || "") + " " + String(n.group || "") + " " + String(n.kind || "") + " " + (n.files || []).join(" ")).toLowerCase().includes(q);
      });

      const connected = new Set();
      if (selectedWorkflowNodeId && curFlow) {
        connected.add(selectedWorkflowNodeId);
        for (const e of curFlow.edges || []) {
          if (e.from === selectedWorkflowNodeId) connected.add(e.to);
          if (e.to === selectedWorkflowNodeId) connected.add(e.from);
        }
      }

      const trackBadge = activeWorkflowTrack === "existing"
        ? ((wf.existingMeta && wf.existingMeta.flowCount > 0) ? "As-Is Confirmed" : "Not Recorded")
        : ((wf.appMeta && wf.appMeta.mode === "code-scan")
            ? ("Live Code Scan · " + (wf.appMeta.sourceFileCount || 0) + " files")
            : ((wf.appMeta && wf.appMeta.mode === "planned") ? "Planned (Blueprint/PRD)" : "No Code Yet"));

      const flowTabsHtml = flows.length > 1
        ? flows.map((f, idx) =>
            '<button type="button" class="phase-chip' + (idx === activeWorkflowFlowIdx ? " active" : "") + '" data-wf-flow-idx="' + idx + '">' + esc(f.title) + '</button>'
          ).join("")
        : '';

      bar.innerHTML = searchBannerHtml(qRaw, filteredNodes.length) +
        '<div class="pill-row">' +
          '<div class="segmented" role="group" aria-label="Workflow track">' +
            '<button type="button" data-wf-track="app" class="' + (activeWorkflowTrack === "app" ? "active" : "") + '" aria-pressed="' + (activeWorkflowTrack === "app" ? "true" : "false") + '">App Flow (' + appCount + ')</button>' +
            '<button type="button" data-wf-track="existing" class="' + (activeWorkflowTrack === "existing" ? "active" : "") + '" aria-pressed="' + (activeWorkflowTrack === "existing" ? "true" : "false") + '">Existing Flow (' + existingCount + ')</button>' +
          '</div>' +
          '<div class="segmented" role="group" aria-label="Canvas style">' +
            '<button type="button" data-wf-style="flow" class="' + (workflowCanvasStyle === "flow" ? "active" : "") + '" aria-pressed="' + (workflowCanvasStyle === "flow" ? "true" : "false") + '">Flow Graph</button>' +
            '<button type="button" data-wf-style="bpmn" class="' + (workflowCanvasStyle === "bpmn" ? "active" : "") + '" aria-pressed="' + (workflowCanvasStyle === "bpmn" ? "true" : "false") + '">BPMN Lanes</button>' +
          '</div>' +
          flowTabsHtml +
          '<span class="gate-tag ' + (trackBadge.startsWith("Live") || trackBadge.startsWith("As-Is") ? "done" : "") + '">' + esc(trackBadge) + '</span>' +
        '</div>' +
        '<div class="pill-row">' +
          (curFlow && (curFlow.nodes || []).length ? '<button type="button" class="btn-sm primary' + (workflowSimRunning ? " active" : "") + '" id="wfRunFlowBtn">' + (workflowSimRunning ? "Stop" : "Run Flow") + '</button>' : '') +
          (selectedWorkflowNodeId ? '<button type="button" class="btn-sm" id="wfResetSelBtn">Show All</button>' : '') +
        '</div>';
      bindSearchBannerClear(bar);

      bar.querySelectorAll("[data-wf-track]").forEach((b) => {
        b.addEventListener("click", () => {
          stopWorkflowSimulation(false);
          activeWorkflowTrack = b.dataset.wfTrack === "existing" ? "existing" : "app";
          activeWorkflowFlowIdx = 0;
          selectedWorkflowNodeId = null;
          workflowHasFitted = false;
          try { localStorage.setItem("fullstack-studio-wf-track::" + PROJECT_KEY, activeWorkflowTrack); } catch {}
          renderWorkflowView();
        });
      });
      bar.querySelectorAll("[data-wf-style]").forEach((b) => {
        b.addEventListener("click", () => {
          workflowCanvasStyle = b.dataset.wfStyle === "bpmn" ? "bpmn" : "flow";
          workflowHasFitted = false;
          try { localStorage.setItem("fullstack-studio-wf-style::" + PROJECT_KEY, workflowCanvasStyle); } catch {}
          renderWorkflowView();
        });
      });
      bar.querySelectorAll("[data-wf-flow-idx]").forEach((b) => {
        b.addEventListener("click", () => {
          stopWorkflowSimulation(false);
          activeWorkflowFlowIdx = Number(b.dataset.wfFlowIdx) || 0;
          selectedWorkflowNodeId = null;
          workflowHasFitted = false;
          renderWorkflowView();
        });
      });
      const runBtn = document.getElementById("wfRunFlowBtn");
      if (runBtn) runBtn.addEventListener("click", toggleWorkflowSimulation);
      const resetBtn = document.getElementById("wfResetSelBtn");
      if (resetBtn) resetBtn.addEventListener("click", () => { selectedWorkflowNodeId = null; renderWorkflowView(); });

      if (!curFlow || !allNodes.length) {
        colsEl.className = "flow-cols";
        colsEl.innerHTML = activeWorkflowTrack === "existing"
          ? renderEmptyGuideCard(
              "Existing Flow (As-Is) Not Recorded Yet",
              "Ask the user how the current manual or legacy business process works (on first setup or when adopting Fullstack Studio on a running project), then store it in .studio/workflow.json.",
              'Please ask me about my current Existing Flow (As-Is) step by step, then save it with: node studio.mjs workflow set-existing --steps "Step 1 -> Step 2 -> Step 3" --title "Existing Process (As-Is)" --compact'
            )
          : renderEmptyGuideCard(
              "No Application Flow Detected Yet",
              "Fullstack Studio scans your actual source code (pages, REST/GraphQL endpoints, auth gateways, services, DB, integrations) automatically. It also reads Mermaid diagrams from blueprint.md or PRD.md.",
              "Please run node studio.mjs workflow scan --compact to synthesize the live Application Flow from the codebase, or add a Mermaid flowchart in blueprint.md / PRD.md."
            );
        const svg = document.getElementById("workflowSvg");
        const labelsSvg = document.getElementById("workflowLabelsSvg");
        if (svg) svg.innerHTML = "";
        if (labelsSvg) labelsSvg.innerHTML = "";
        return;
      }

      const nodesToRender = q ? filteredNodes : allNodes;
      const colNums = [...new Set(nodesToRender.map((n) => n.col || 0))].sort((a, b) => a - b);
      const minCol = colNums.length ? colNums[0] : 0;
      const maxCol = colNums.length ? colNums[colNums.length - 1] : 0;

      if (workflowCanvasStyle === "bpmn") {
        const laneOrder = [];
        const laneMap = new Map();
        for (const n of nodesToRender) {
          const laneName = n.group || "Main Process";
          if (!laneMap.has(laneName)) {
            laneMap.set(laneName, []);
            laneOrder.push(laneName);
          }
          laneMap.get(laneName).push(n);
        }
        colsEl.className = "bpmn-lanes";
        colsEl.innerHTML = laneOrder.map((laneName) => {
          const laneNodes = laneMap.get(laneName) || [];
          return '<div class="bpmn-lane">' +
            '<div class="bpmn-lane-head">' + esc(laneName) + '</div>' +
            '<div class="bpmn-lane-track">' +
              colNums.map((cNum) => {
                const cellNodes = laneNodes.filter((n) => (n.col || 0) === cNum).sort((a, b) => (a.row || 0) - (b.row || 0));
                return '<div class="bpmn-lane-cell">' + cellNodes.map((n) => renderWorkflowNodeCard(n, curFlow, cNum, minCol, maxCol, connected, notes)).join("") + '</div>';
              }).join("") +
            '</div>' +
          '</div>';
        }).join("") || '<div class="node-card">No workflow steps match the current search.</div>';
      } else {
        colsEl.className = "flow-cols";
        colsEl.innerHTML = colNums.map((cNum) => {
          const colNodes = nodesToRender.filter((n) => (n.col || 0) === cNum).sort((a, b) => (a.row || 0) - (b.row || 0));
          return '<div class="flow-col">' + colNodes.map((n) => renderWorkflowNodeCard(n, curFlow, cNum, minCol, maxCol, connected, notes)).join("") + '</div>';
        }).join("") || '<div class="node-card">No workflow steps match the current search.</div>';
        setupDraggableNodes("workflowStage", WORKFLOW_POS_KEY, "workflow", drawWorkflowWires);
      }

      bindKeyboardActivation(colsEl, "[data-wf-node]");
      colsEl.querySelectorAll("[data-wf-node]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          e.stopPropagation();
          const nid = el.dataset.wfNode;
          selectedWorkflowNodeId = nid;
          renderWorkflowView();
          const node = allNodes.find((x) => x.id === nid);
          if (node) openWorkflowNodeDrawer(node, curFlow);
        });
      });

      requestAnimationFrame(() => {
        if (!workflowHasFitted && canvasStates.workflow && typeof canvasStates.workflow.fit === "function") {
          workflowHasFitted = true;
          canvasStates.workflow.fit();
        } else {
          drawWorkflowWires();
        }
      });
    }

    /* ---------------- TECH STACK VIEW (ARCHITECTURE FLOW + BRAND ICONS) ---------------- */
    function techIcon(key) {
      const icons = ${safeJsonEmbed(BRAND_ICONS)};
      const svg = icons[key] || icons.default;
      return svg.replace("<svg ", '<svg aria-hidden="true" ');
    }

    function getTechLayerColorVar(layerId) {
      const map = {
        frontend: "var(--role-frontend)",
        ingress: "var(--role-devops)",
        mobile: "var(--role-mobile)",
        extension: "var(--role-qa)",
        api: "var(--role-ai-ml)",
        "api-auth": "var(--role-ai-ml)",
        auth: "var(--role-devops)",
        backend: "var(--role-backend)",
        "external-api": "var(--role-data)",
        database: "var(--role-backend)",
        "deploy-testing": "var(--role-deploy)",
        deploy: "var(--role-deploy)",
        "integration-testing": "var(--role-qa)",
        cache: "var(--role-mobile)",
        storage: "var(--role-data)",
      };
      return map[layerId] || "var(--accent-fg)";
    }

    function isFoundationLayer(layer) {
      if (!layer) return false;
      if (layer.band === "foundation") return true;
      const id = String(layer.id || "").toLowerCase();
      return id === "deploy-testing" || id === "deploy" || id === "ci-cd" || id === "infrastructure" || id === "foundation";
    }

    function drawTechStackWires() {
      const svg = document.getElementById("techStackSvg");
      const labelsSvg = document.getElementById("techStackLabelsSvg");
      const stage = document.getElementById("techStackStage");
      const ts = DATA.techStack || { layers: [], connections: [] };
      const st = canvasStates.techstack;
      const z = st ? st.zoom : 1;
      if (!svg || !stage) return;
      const layerMap = {};
      for (const l of ts.layers || []) layerMap[l.id] = l;
      const stageRect = stage.getBoundingClientRect();
      const inv = 1 / z;
      const portRect = (id) => {
        const node = stage.querySelector('[data-ts-layer="' + cssEscapeAttr(id) + '"]');
        if (!node) return null;
        const pIn = node.querySelector(".wf-port.in");
        const pOut = node.querySelector(".wf-port.out");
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

      let wireHtml = "<defs>" + ensureSvgMarker("tsArrow", false) + ensureSvgMarker("tsArrowActive", true) + "</defs>";
      let labelHtml = "";
      for (const c of ts.connections || []) {
        if (isFoundationLayer(layerMap[c.from]) || isFoundationLayer(layerMap[c.to])) continue;
        const a = portRect(c.from);
        const b = portRect(c.to);
        if (!a || !b) continue;
        const active = selectedTechLayerId && (c.from === selectedTechLayerId || c.to === selectedTechLayerId);
        const dim = selectedTechLayerId && !active;

        const x1 = a.outX;
        const y1 = a.outY;
        const x2 = b.inX - 3;
        const y2 = b.inY;
        const dx = Math.max(48, Math.abs(x2 - x1) * 0.46);
        const d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
        const marker = active ? "url(#tsArrowActive)" : "url(#tsArrow)";
        wireHtml += '<path class="ts-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
        wireHtml += '<path class="ts-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" marker-end="' + marker + '" d="' + d + '" />';
        if (c.label) {
          const fullLabel = String(c.label);
          const dispLabel = fullLabel.length > 22 ? fullLabel.slice(0, 21) + "\u2026" : fullLabel;
          const lx = (x1 + x2) / 2;
          const ly = (y1 + y2) / 2 - 12;
          const w = Math.max(64, dispLabel.length * 7.1 + 18);
          labelHtml += '<g class="wire-label-group' + (dim ? " dim" : "") + '"><title>' + esc(fullLabel) + '</title>' +
            '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 10) + '" width="' + w + '" height="20"></rect>' +
            '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(dispLabel) + '</text></g>';
        }
      }
      svg.innerHTML = labelsSvg ? wireHtml : (wireHtml + labelHtml);
      if (labelsSvg) labelsSvg.innerHTML = labelHtml;
    }

    function renderTechStackView() {
      const bar = document.getElementById("techStackBar");
      const colsEl = document.getElementById("techStackCols");
      const ts = DATA.techStack || { summary: "", layers: [], connections: [] };
      const layers = ts.layers || [];
      const qRaw = (document.getElementById("globalSearch").value || "").trim();
      const q = qRaw.toLowerCase();
      const notes = loadNotes();

      const runtimeAll = layers.filter((l) => !isFoundationLayer(l));
      const foundationAll = layers.filter((l) => isFoundationLayer(l));
      const runtimeAllIds = new Set(runtimeAll.map((l) => l.id));
      const runtimeConns = (ts.connections || []).filter((c) => runtimeAllIds.has(c.from) && runtimeAllIds.has(c.to));

      const filtered = layers.filter((l) => {
        if (!q) return true;
        if ((l.title + " " + (l.subtitle || "") + " " + (l.description || "")).toLowerCase().includes(q)) return true;
        return (l.items || []).some((it) => (it.name + " " + (it.role || "")).toLowerCase().includes(q));
      });
      const runtimeLayers = filtered.filter((l) => !isFoundationLayer(l));
      const foundationLayers = filtered.filter((l) => isFoundationLayer(l));

      bar.innerHTML = searchBannerHtml(qRaw, filtered.length) +
      '<div class="pill-row">' +
        '<span class="gate-tag done">' + runtimeAll.length + ' runtime' + (foundationAll.length ? ' · ' + foundationAll.length + ' foundation' : '') + ' · ' + runtimeConns.length + ' flows</span>' +
      '</div>' +
      '<div class="pill-row">' +
        (selectedTechLayerId ? '<button type="button" class="btn-sm" id="tsResetSel">Show All</button>' : '') +
      '</div>';
      bindSearchBannerClear(bar);

      const resetBtn = document.getElementById("tsResetSel");
      if (resetBtn) resetBtn.addEventListener("click", () => { selectedTechLayerId = null; renderTechStackView(); });

      const connected = new Set();
      if (selectedTechLayerId) {
        connected.add(selectedTechLayerId);
        for (const c of runtimeConns) {
          if (c.from === selectedTechLayerId) connected.add(c.to);
          if (c.to === selectedTechLayerId) connected.add(c.from);
        }
      }
      const hasIn = new Set(runtimeConns.map((c) => c.to));
      const hasOut = new Set(runtimeConns.map((c) => c.from));

      const emptyTsHtml = layers.length
        ? '<div class="node-card">No tech stack layers match the current search.</div>'
        : renderEmptyGuideCard(
            "No Architecture Layers Detected Yet",
            "Tech Stack automatically detects packages from package.json, pyproject.toml, go.mod, or reads .studio/techstack.json.",
            "Please inspect my project requirements and sync the architecture tech stack using node studio.mjs techstack --sync."
          );

      const renderStackItems = (items, wide) => {
        const cls = wide ? "wf-stack-list wf-stack-list-wide" : "wf-stack-list";
        return '<div class="' + cls + '">' + (items || []).map((it) =>
          '<div class="wf-stack-row">' +
            '<div class="wf-stack-icon">' + techIcon(it.icon) + '</div>' +
            '<div class="wf-stack-info">' +
              '<div class="wf-stack-name">' + esc(it.name) + '</div>' +
              (it.role ? '<div class="wf-stack-role">' + esc(it.role) + '</div>' : '') +
            '</div>' +
          '</div>'
        ).join("") + '</div>';
      };

      const colNums = [...new Set(runtimeLayers.map((l) => l.col || 1))].sort((a, b) => a - b);
      const minCol = colNums.length ? colNums[0] : 1;
      const maxCol = colNums.length ? colNums[colNums.length - 1] : 1;

      const runtimeHtml = runtimeLayers.length
        ? '<section class="ts-runtime-zone" aria-label="Runtime Request Flow">' +
            '<div class="ts-zone-label">Runtime Request Flow (Left &rarr; Right)</div>' +
            '<div class="wf-cols">' + colNums.map((cNum) => {
              const colLayers = runtimeLayers.filter((l) => (l.col || 1) === cNum).sort((a, b) => (a.row || 1) - (b.row || 1));
              return '<div class="wf-col">' + colLayers.map((l) => {
                const isSel = selectedTechLayerId === l.id;
                const isDim = Boolean(selectedTechLayerId && !connected.has(l.id));
                const noteTxt = notes["techstack:" + l.id] ? notes["techstack:" + l.id].text : "";
                const nc = getTechLayerColorVar(l.id);
                const leadIcon = (l.items && l.items[0] && l.items[0].icon) ? l.items[0].icon : "default";
                const showInPort = hasIn.has(l.id) || (runtimeConns.length === 0 && cNum > minCol);
                const showOutPort = hasOut.has(l.id) || (runtimeConns.length === 0 && cNum < maxCol);

                return '<article class="wf-node' + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '" style="--nc:' + esc(nc) + ';" data-drag-id="ts:' + esc(l.id) + '" data-ts-layer="' + esc(l.id) + '" aria-label="Architecture layer: ' + esc(l.title) + '. Press Enter for details">' +
                  (showInPort ? '<span class="wf-port in" aria-hidden="true"></span>' : '') +
                  (showOutPort ? '<span class="wf-port out" aria-hidden="true"></span>' : '') +
                  '<div class="wf-top">' +
                    '<div class="wf-icon-box">' + techIcon(leadIcon) + '</div>' +
                    '<div><div class="wf-sub">' + esc(l.subtitle || "Architecture Layer") + '</div><div class="wf-title">' + esc(l.title) + '</div></div>' +
                  '</div>' +
                  renderStackItems(l.items, false) +
                  (l.description ? '<div class="wf-explain">' + esc(l.description) + '</div>' : '') +
                  (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 44)) + '</div>' : '') +
                '</article>';
              }).join("") + '</div>';
            }).join("") + '</div>' +
          '</section>'
        : '';

      const foundationHtml = foundationLayers.length
        ? '<section class="ts-foundation-band" aria-label="Infrastructure, Testing and Deployment Foundation">' +
            '<div class="ts-zone-label ts-zone-label-foundation">Infrastructure, Testing &amp; Deployment Foundation</div>' +
            '<div class="ts-foundation-grid">' + foundationLayers.map((l) => {
              const isSel = selectedTechLayerId === l.id;
              const isDim = Boolean(selectedTechLayerId && !connected.has(l.id));
              const noteTxt = notes["techstack:" + l.id] ? notes["techstack:" + l.id].text : "";
              const nc = getTechLayerColorVar(l.id);
              const leadIcon = (l.items && l.items[0] && l.items[0].icon) ? l.items[0].icon : "default";

              return '<article class="wf-node wf-node-foundation' + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '" style="--nc:' + esc(nc) + ';" data-ts-layer="' + esc(l.id) + '" aria-label="Foundation layer: ' + esc(l.title) + '. Press Enter for details">' +
                '<div class="wf-top">' +
                  '<div class="wf-icon-box">' + techIcon(leadIcon) + '</div>' +
                  '<div><div class="wf-sub">' + esc(l.subtitle || "Foundation") + '</div><div class="wf-title">' + esc(l.title) + '</div></div>' +
                '</div>' +
                renderStackItems(l.items, true) +
                (l.description ? '<div class="wf-explain">' + esc(l.description) + '</div>' : '') +
                (noteTxt ? '<div class="user-note-pill">Note: ' + esc(noteTxt.slice(0, 44)) + '</div>' : '') +
              '</article>';
            }).join("") + '</div>' +
          '</section>'
        : '';

      colsEl.innerHTML = filtered.length ? (runtimeHtml + foundationHtml) : emptyTsHtml;

      setupDraggableNodes("techStackStage", TECHSTACK_POS_KEY, "techstack", drawTechStackWires);
      bindKeyboardActivation(colsEl, "[data-ts-layer]");

      colsEl.querySelectorAll("[data-ts-layer]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (Date.now() < suppressNextClickUntil) return;
          e.stopPropagation();
          const lid = el.dataset.tsLayer;
          selectedTechLayerId = lid;
          renderTechStackView();
          const layer = layers.find((x) => x.id === lid);
          if (layer) openTechLayerDrawer(layer);
        });
      });

      requestAnimationFrame(drawTechStackWires);
    }

    function openTechLayerDrawer(layer) {
      if (!layer) return;
      const ts = DATA.techStack || { layers: [], connections: [] };
      const lid = layer.id;
      const foundation = isFoundationLayer(layer);
      const runtimeAllIds = new Set((ts.layers || []).filter((l) => !isFoundationLayer(l)).map((l) => l.id));
      const rels = foundation
        ? []
        : (ts.connections || []).filter((c) => runtimeAllIds.has(c.from) && runtimeAllIds.has(c.to) && (c.from === lid || c.to === lid));
      openGenericDrawer({
        ref: "TECH STACK · " + (layer.subtitle || layer.id).toUpperCase(),
        title: layer.title,
        comment: layer.description || "Application architecture layer.",
        noteKey: "techstack:" + layer.id,
        noteLabel: "Tech Stack - " + layer.title,
        extraHtml:
          '<div class="drawer-box"><strong>Tools &amp; Technologies (' + (layer.items || []).length + '):</strong>' +
            '<div class="ts-items" style="margin-top:8px;">' +
              (layer.items || []).map((it) => '<div class="ts-item"><div class="ts-icon">' + techIcon(it.icon) + '</div><div><div class="ts-item-name">' + esc(it.name) + '</div><div class="ts-item-role">' + esc(it.role || "") + '</div></div></div>').join("") +
            '</div>' +
          '</div>' +
          '<div class="drawer-box"><strong>Layer Relationships (' + rels.length + '):</strong>' +
            (foundation
              ? '<p style="margin:6px 0 0">Cross-cutting foundation layer supporting automated testing, build verification, containers, and deployment across the runtime stack.</p>'
              : (rels.length ? '<ul style="margin:6px 0 0;padding-left:18px">' + rels.map((c) =>
                  '<li><strong>' + esc(c.from) + ' &rarr; ' + esc(c.to) + '</strong> (' + esc(c.label) + ')' +
                  (c.description ? '<div style="font-size:12px;color:var(--muted)">' + esc(c.description) + '</div>' : '') + '</li>'
                ).join("") + '</ul>' : '<p style="margin:6px 0 0">No connections recorded.</p>')) +
          '</div>'
      });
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
      const palette = [
        "var(--erd-c-0)",
        "var(--erd-c-1)",
        "var(--erd-c-2)",
        "var(--erd-c-3)",
        "var(--erd-c-4)",
        "var(--erd-c-5)",
      ];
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
        const el = stage.querySelector('[data-erd-table="' + cssEscapeAttr(id) + '"]');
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
          const relColor = clusterColors.get(rel.from) || clusterColors.get(rel.to) || "var(--accent-fg)";
          const marker = active ? "url(#erdArrowActive)" : "url(#erdArrow)";
          const tag = (rel.cardinality || "1:N") + (rel.label ? " · " + rel.label : "");
          const w = Math.max(54, tag.length * 7.2 + 16);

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
            html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 10) + '" width="' + w + '" height="20"></rect>';
            html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(tag) + '</text>';
            return;
          }

          const spread = (idx - (group.length - 1) / 2) * 26;
          const aMidX = (a.left + a.right) / 2;
          const bMidX = (b.left + b.right) / 2;
          const sameCol = Math.abs(aMidX - bMidX) < 90 && (b.top >= a.bottom - 10 || a.top >= b.bottom - 10);
          if (sameCol) {
            const goDown = b.top >= a.bottom - 10;
            const x1 = aMidX + spread * 0.5;
            const x2 = bMidX + spread * 0.5;
            const y1 = goDown ? a.bottom : a.top;
            const y2 = goDown ? b.top - 3 : b.bottom + 3;
            const dy = Math.max(18, Math.abs(y2 - y1) * 0.45);
            const cy1 = goDown ? y1 + dy : y1 - dy;
            const cy2 = goDown ? y2 - dy : y2 + dy;
            const d = "M " + x1 + " " + y1 + " C " + x1 + " " + cy1 + ", " + x2 + " " + cy2 + ", " + x2 + " " + y2;
            html += '<path class="erd-wire-base' + (active ? " active" : "") + (dim ? " dim" : "") + '" d="' + d + '" />';
            html += '<path class="erd-wire-flow' + (active ? " active" : "") + (dim ? " dim" : "") + '" style="stroke:' + esc(relColor) + '" marker-end="' + marker + '" d="' + d + '" />';
            html += '<circle class="erd-port-dot" style="stroke:' + esc(relColor) + '" cx="' + x1 + '" cy="' + y1 + '" r="4"></circle>';
            const lx = (x1 + x2) / 2;
            const ly = (y1 + y2) / 2 + idx * 22;
            html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 10) + '" width="' + w + '" height="20"></rect>';
            html += '<text class="wire-label-txt' + (active ? " active" : "") + '" x="' + lx + '" y="' + ly + '">' + esc(tag) + '</text>';
            return;
          }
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
          html += '<rect class="wire-label-bg" x="' + (lx - w / 2) + '" y="' + (ly - 10) + '" width="' + w + '" height="20"></rect>';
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
        title: tbl.name + (tbl.label ? ": " + tbl.label : ""),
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
      const qRaw = (document.getElementById("globalSearch").value || "").trim();
      const q = qRaw.toLowerCase();

      const clusterColors = computeErdClusters(tables, erd.relations || []);
      const filteredTables = tables.filter((t) => {
        const hasCluster = Boolean(clusterColors.get(t.id));
        if (selectedErdFilter === "connected" && !hasCluster) return false;
        if (selectedErdFilter === "isolated" && hasCluster) return false;
        if (!q) return true;
        if ((t.name + " " + (t.label || "") + " " + (t.comment || "")).toLowerCase().includes(q)) return true;
        return (t.columns || []).some((c) => (c.name + " " + (c.type || "") + " " + (c.comment || "")).toLowerCase().includes(q));
      });

      const isTech = detailLens === "technical";

      bar.innerHTML = searchBannerHtml(qRaw, filteredTables.length) +
      '<div class="pill-row">' +
        '<span class="gate-tag done">Database: ' + esc(erd.engine || "Not selected") + '</span>' +
        (erd.engineReason ? '<button type="button" class="erd-reason-chip" id="erdReasonBtn" title="' + esc(erd.engineReason) + '">' + esc(erd.engineReason) + '</button>' : '') +
        '<button type="button" class="gate-tag ' + (errCnt > 0 ? "failed" : warnCnt > 0 ? "doing" : "done") + '" id="erdCheckPill" style="border:1px solid var(--control-border);">' +
          (errCnt > 0 ? errCnt + " schema error(s)" : warnCnt > 0 ? warnCnt + " warning(s)" : "ERD Valid") +
        '</button>' +
        '<span class="erd-legend-chip" title="Primary Key: Unique ID for each row"><span class="key-badge key-pk">PK</span> Primary Key</span>' +
        '<span class="erd-legend-chip" title="Foreign Key: Links to another table"><span class="key-badge key-fk">FK</span> Table Link</span>' +
        '<span class="erd-legend-chip" title="Unique value constraint"><span class="key-badge key-uq">UQ</span> Unique</span>' +
      '</div>' +
      '<div class="pill-row">' +
        '<div class="erd-filter-row" id="erdFilterBar">' +
          ["all", "connected", "isolated"].map((f) => {
            const label = f === "all" ? "All (" + tables.length + ")" : f === "connected" ? "Connected" : "Isolated";
            const act = selectedErdFilter === f;
            return '<button type="button" class="btn-sm ' + (act ? "primary" : "") + '" data-erd-filter="' + f + '" aria-pressed="' + (act ? "true" : "false") + '">' + label + '</button>';
          }).join("") +
        '</div>' +
        '<button type="button" class="btn-sm primary" id="erdSqlBtn">View SQL DDL</button>' +
        (selectedErdTableId ? '<button type="button" class="btn-sm" id="erdResetSel">All Tables</button>' : '') +
      '</div>';
      bindSearchBannerClear(bar);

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
        colsEl.innerHTML = renderEmptyGuideCard(
          "No Database Tables Defined Yet",
          "Relational tables and relationships are designed during Planning before backend coding starts.",
          "Please design our relational database schema in .studio/erd.json based on the PRD, then run node studio.mjs erd --check --strict."
        );
        drawErdWires();
        return;
      }

      const notes = loadNotes();
      const related = new Set();
      if (selectedErdTableId) {
        related.add(selectedErdTableId);
        for (const r of erd.relations || []) {
          if (r.from === selectedErdTableId) related.add(r.to);
          if (r.to === selectedErdTableId) related.add(r.from);
        }
      }

      if (!filteredTables.length) {
        colsEl.innerHTML = '<div class="node-card">No tables match the current ERD filter or search query.</div>';
        drawErdWires();
        return;
      }

      const tableIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18M9 10v10"/></svg>';

      const colNums = [...new Set(filteredTables.map((t) => t.col || 1))].sort((a, b) => a - b);
      colsEl.innerHTML = colNums.map((cNum) => {
        const list = filteredTables.filter((t) => (t.col || 1) === cNum).sort((a, b) => (a.row || 1) - (b.row || 1));
        return '<div class="erd-col">' + list.map((t) => {
          const tc = clusterColors.get(t.id);
          const isIso = !tc;
          const isSel = selectedErdTableId === t.id;
          const isDim = Boolean(selectedErdTableId && !related.has(t.id));
          const hasNote = Boolean(notes["erd:" + t.id] && notes["erd:" + t.id].text);
          const plainSummary = t.label || (t.comment ? String(t.comment).split(".")[0] : "");
          const rowsHtml = (t.columns || []).map((c) => {
            const badge = c.pk ? '<span class="key-badge key-pk">PK</span>'
              : c.fk ? '<span class="key-badge key-fk">FK</span>'
              : c.unique ? '<span class="key-badge key-uq">UQ</span>' : '';
            return '<div class="erd-row" title="' + esc(c.comment || "") + '">' +
              '<div class="erd-col-left">' + badge + '<span class="erd-col-name">' + formatMdInline(c.name + (c.nullable ? '?' : ''), q) + '</span></div>' +
              (isTech ? '<span class="erd-type-pill">' + esc(c.type) + '</span>' : (c.comment ? '<span class="brand-sub" style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(c.comment) + '</span>' : '<span class="erd-type-pill">' + esc(c.type) + '</span>')) +
            '</div>';
          }).join("");

          return '<article class="erd-table' + (isIso ? " isolated" : "") + (isSel ? " selected" : "") + (isDim ? " dim" : "") + '"' + (tc ? ' style="--tc:' + esc(tc) + ';"' : '') + ' data-drag-id="erd:' + esc(t.id) + '" data-erd-table="' + esc(t.id) + '" aria-label="Database table: ' + esc(t.name) + '. Press Enter for details">' +
            '<div class="erd-head">' +
              '<div class="erd-head-left"><div class="erd-tbl-ico">' + tableIconSvg + '</div><div class="erd-name">' + formatMdInline(t.name, q) + '</div></div>' +
              '<div style="display:flex;align-items:center;gap:4px;">' +
                (hasNote ? '<span class="gate-tag note" title="You have a note">Note</span>' : '') +
                '<span class="gate-tag">' + (t.columns || []).length + '</span>' +
              '</div>' +
            '</div>' +
            (!isTech && plainSummary ? '<div class="erd-plain-label">' + esc(plainSummary) + '</div>' : '') +
            '<div class="erd-rows">' + rowsHtml + '</div>' +
          '</article>';
        }).join("") + '</div>';
      }).join("");

      setupDraggableNodes("erdStage", ERD_POS_KEY, "erd", drawErdWires);
      bindKeyboardActivation(colsEl, "[data-erd-table]");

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

    /* ---------------- KANBAN VIEW (INTERACTIVE SWARM ARENA + 7 NON-OVERLAPPING SPECIALISTS) ---------------- */
    const DEFAULT_COORDINATOR = {
      id: "coordinator",
      label: "Studio Coordinator",
      shortLabel: "Coordinator",
      color: "#ff8b7b",
      lightColor: "#c42e1b",
      description: "Splits work into independent atomic tasks, guards file locks, and delegates to specialist engineers.",
    };

    const DEFAULT_SPECIALISTS = [
      { id: "frontend", label: "Frontend Engineer", shortLabel: "Frontend", color: "#7dd3fc", lightColor: "#0369a1", description: "Builds web UI layouts, components, styling, client state, accessibility, and browser API integration." },
      { id: "mobile", label: "Mobile Engineer", shortLabel: "Mobile", color: "#fdba74", lightColor: "#9a3412", description: "Builds native and cross-platform Android and iOS apps with Flutter, React Native, Swift, or Kotlin." },
      { id: "backend", label: "Backend Engineer", shortLabel: "Backend", color: "#4ade80", lightColor: "#0f7644", description: "Builds server business logic, REST/GraphQL/RPC APIs, auth, relational database schemas, and integrations." },
      { id: "data", label: "Data & Analytics Engineer", shortLabel: "Data & BI", color: "#5eead4", lightColor: "#0f766e", description: "Builds ETL/ELT pipelines, SQL/dbt warehouse models, business analytics, and BI reporting dashboards." },
      { id: "ai-ml", label: "AI / ML Engineer", shortLabel: "AI / ML", color: "#c4b5fd", lightColor: "#6b21a8", description: "Builds LLM workflows, RAG systems, embeddings, vector search, model training, and inference pipelines." },
      { id: "qa", label: "QA / Test Engineer", shortLabel: "QA / Test", color: "#f9a8d4", lightColor: "#9d174d", description: "Designs and runs automated unit, integration, E2E, load, and regression tests to verify behavior." },
      { id: "devops", label: "DevOps / Cloud Engineer", shortLabel: "DevOps", color: "#fbbf24", lightColor: "#9a4a00", description: "Manages infrastructure, Docker/Kubernetes containers, CI/CD pipelines, monitoring, and cloud deployments." },
    ];

    function getCrewCatalog() {
      const cat = DATA && DATA.specialistCatalog ? DATA.specialistCatalog : null;
      return {
        coordinator: (cat && cat.coordinator) || DEFAULT_COORDINATOR,
        roles: (cat && Array.isArray(cat.roles) && cat.roles.length) ? cat.roles : DEFAULT_SPECIALISTS,
      };
    }

    function getRoleCssVar(roleId) {
      const valid = ["coordinator", "frontend", "mobile", "backend", "data", "ai-ml", "qa", "devops"];
      return valid.includes(roleId) ? "var(--role-" + roleId + ")" : "var(--role-backend)";
    }

    function inferClientRole(task) {
      if (task && task.role) {
        const clean = String(task.role).trim().toLowerCase();
        if (clean === "fullstack" || clean === "full-stack") return "backend";
        if (clean === "game") return "frontend";
        if (clean === "analytics" || clean === "bi" || clean === "data-analyst") return "data";
        if (clean) return clean;
      }
      const hay = ((task && task.title ? task.title : "") + " " + (task && task.description ? task.description : "") + " " + ((task && Array.isArray(task.files) ? task.files : []).join(" "))).toLowerCase();
      if (hay.includes("dbt") || hay.includes("transformation pipeline") || hay.includes("data mart") || hay.includes("warehouse model") || hay.includes("powerbi") || hay.includes("tableau") || hay.includes("looker") || hay.includes("metabase") || hay.includes("kpi report") || hay.includes("executive dashboard") || hay.includes("etl") || hay.includes("elt") || hay.includes("data lake") || hay.includes("airflow") || hay.includes("spark") || hay.includes("kafka") || hay.includes("streaming pipeline") || hay.includes("data analyst") || hay.includes("cohort") || hay.includes("business insight") || hay.includes("exploratory analysis")) return "data";
      if (hay.includes("llm") || hay.includes("rag") || hay.includes("embedding") || hay.includes("pytorch") || hay.includes("tensorflow") || hay.includes("machine learning") || hay.includes("inference")) return "ai-ml";
      if (hay.includes("android") || hay.includes("ios") || hay.includes("flutter") || hay.includes("react native") || hay.includes("expo") || hay.includes("swift") || hay.includes("kotlin")) return "mobile";
      if (hay.includes("docker") || hay.includes("kubernetes") || hay.includes("ci/cd") || hay.includes("github actions") || hay.includes("terraform") || hay.includes("nginx")) return "devops";
      if (hay.includes("playwright") || hay.includes("cypress") || hay.includes("vitest") || hay.includes("jest") || hay.includes("k6") || hay.includes("pentest") || hay.includes("e2e")) return "qa";
      const layer = String((task && task.layer) || "").toLowerCase();
      if (layer === "prototype" || layer === "frontend") return "frontend";
      if (layer === "backend" || layer === "integration") return "backend";
      if (layer === "testing") return "qa";
      if (layer === "deploy" || layer === "infra") return "devops";
      return "backend";
    }

    function getClientSpecialistMeta(taskOrRole) {
      const cat = getCrewCatalog();
      if (taskOrRole === "coordinator") return cat.coordinator;
      const roleId = typeof taskOrRole === "string" ? taskOrRole : inferClientRole(taskOrRole);
      return cat.roles.find((r) => r.id === roleId) || cat.roles.find((r) => r.id === "backend") || DEFAULT_SPECIALISTS[2];
    }

    function renderCrewCharacterSvg(roleId, status, bobDelay) {
      const tone = status === "failed" ? "var(--failed)" : status === "stale" ? "var(--stale)" : getRoleCssVar(roleId);
      const delayStyle = bobDelay ? ' style="--bob-delay:' + bobDelay + '"' : "";
      let core = "";
      if (roleId === "coordinator") {
        core = '<line x1="20" y1="8.5" x2="20" y2="4.5" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>' +
          '<circle class="rbot-pulse" cx="20" cy="3.8" r="2.1" fill="' + tone + '"/>' +
          '<path d="M12 12l2-3.5 6 2 6-2 2 3.5" stroke="' + tone + '" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<rect x="9.5" y="12" width="21" height="15" rx="6" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<path d="M7.5 18.5v3M32.5 18.5v3" stroke="' + tone + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<rect x="13" y="16" width="14" height="5.5" rx="2.7" stroke="' + tone + '" stroke-width="1.4" opacity="0.72"/>' +
          '<rect class="rbot-scan" x="17" y="17.2" width="6" height="3.1" rx="1.5" fill="' + tone + '"/>' +
          '<path d="M15.5 24h9" stroke="' + tone + '" stroke-width="1.8" stroke-linecap="round" opacity="0.78"/>' +
          '<path d="M13 30.5c1.2-2.2 12.8-2.2 14 0v3.5H13v-3.5z" fill="var(--bg)" stroke="' + tone + '" stroke-width="1.9" stroke-linejoin="round"/>' +
          '<circle class="rbot-pulse" cx="20" cy="31.5" r="1.4" fill="' + tone + '"/>';
      } else if (roleId === "frontend") {
        core = '<path d="M20 9V4.5l3 2" stroke="' + tone + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<rect x="8.5" y="9.5" width="23" height="17" rx="4.5" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<rect x="11.5" y="12.5" width="17" height="11" rx="2.4" stroke="' + tone + '" stroke-width="1.3" opacity="0.5"/>' +
          '<path class="rbot-eye" d="M16.2 16l-2.3 2 2.3 2M23.8 16l2.3 2-2.3 2" stroke="' + tone + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M18.3 20.5c1 1 2.4 1 3.4 0" stroke="' + tone + '" stroke-width="1.6" stroke-linecap="round"/>' +
          '<path d="M14 29.5h12v4.5H14z" fill="var(--bg)" stroke="' + tone + '" stroke-width="1.9" stroke-linejoin="round"/>';
      } else if (roleId === "mobile") {
        core = '<path class="rbot-wave" d="M15.5 7.5a6.5 6.5 0 0 1 9 0" stroke="' + tone + '" stroke-width="1.7" stroke-linecap="round"/>' +
          '<path class="rbot-wave" d="M17.5 10a3.8 3.8 0 0 1 5 0" stroke="' + tone + '" stroke-width="1.7" stroke-linecap="round"/>' +
          '<rect x="11.5" y="11" width="17" height="22" rx="4" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<rect x="14" y="14" width="12" height="13.5" rx="2" stroke="' + tone + '" stroke-width="1.3" opacity="0.55"/>' +
          '<circle class="rbot-eye" cx="17.2" cy="19.2" r="1.7" fill="' + tone + '"/>' +
          '<circle class="rbot-eye" cx="22.8" cy="19.2" r="1.7" fill="' + tone + '"/>' +
          '<path d="M17.8 23.2c1.2 1 3.2 1 4.4 0" stroke="' + tone + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '<line x1="18" y1="30" x2="22" y2="30" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>';
      } else if (roleId === "backend") {
        core = '<path d="M14 9V5.5M26 9V5.5" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>' +
          '<circle class="rbot-led-a" cx="14" cy="4.8" r="1.5" fill="' + tone + '"/>' +
          '<circle class="rbot-led-b" cx="26" cy="4.8" r="1.5" fill="' + tone + '"/>' +
          '<rect x="9" y="9.5" width="22" height="18" rx="3.2" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<line x1="9" y1="18.5" x2="31" y2="18.5" stroke="' + tone + '" stroke-width="1.6"/>' +
          '<circle class="rbot-led-a" cx="14.5" cy="14" r="1.9" fill="' + tone + '"/>' +
          '<circle class="rbot-led-b" cx="25.5" cy="14" r="1.9" fill="' + tone + '"/>' +
          '<path d="M14 22.5h5M22 22.5h4" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M6.5 14.5v8M33.5 14.5v8" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>' +
          '<rect x="13" y="29.5" width="14" height="4.5" rx="1.5" fill="var(--bg)" stroke="' + tone + '" stroke-width="1.8"/>';
      } else if (roleId === "data") {
        core = '<ellipse cx="20" cy="9.5" rx="8.5" ry="3" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<path d="M11.5 9.5v14c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3v-14" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<rect class="rbot-bar-1" x="14.5" y="16.5" width="2.5" height="5.5" rx="1" fill="' + tone + '"/>' +
          '<rect class="rbot-bar-2" x="18.8" y="13.5" width="2.5" height="8.5" rx="1" fill="' + tone + '"/>' +
          '<rect class="rbot-bar-3" x="23" y="15.2" width="2.5" height="6.8" rx="1" fill="' + tone + '"/>' +
          '<rect x="13.5" y="29.5" width="13" height="4.5" rx="1.5" fill="var(--bg)" stroke="' + tone + '" stroke-width="1.9"/>';
      } else if (roleId === "ai-ml") {
        core = '<g class="rbot-spin"><ellipse cx="20" cy="17.5" rx="14.5" ry="5.5" transform="rotate(-18 20 17.5)" stroke="' + tone + '" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.72"/><circle cx="7.5" cy="21" r="1.8" fill="' + tone + '"/><circle cx="32.5" cy="14" r="1.8" fill="' + tone + '"/></g>' +
          '<circle cx="20" cy="18" r="9.5" fill="var(--bg)" stroke="' + tone + '" stroke-width="2"/>' +
          '<circle class="rbot-eye" cx="16.2" cy="17.2" r="1.7" fill="' + tone + '"/>' +
          '<circle class="rbot-pulse" cx="20" cy="14.8" r="1.4" fill="' + tone + '"/>' +
          '<circle class="rbot-eye" cx="23.8" cy="17.2" r="1.7" fill="' + tone + '"/>' +
          '<path d="M16 22h8" stroke="' + tone + '" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="M14.5 29.5c1.5-1.4 9.5-1.4 11 0v4.5h-11v-4.5z" fill="var(--bg)" stroke="' + tone + '" stroke-width="1.9" stroke-linejoin="round"/>';
      } else if (roleId === "qa") {
        core = '<path d="M20 5l10.5 4v9.5c0 6.8-10.5 12-10.5 12S9.5 25.3 9.5 18.5V9L20 5z" fill="var(--bg)" stroke="' + tone + '" stroke-width="2" stroke-linejoin="round"/>' +
          '<circle cx="16.2" cy="16.2" r="4" stroke="' + tone + '" stroke-width="2"/>' +
          '<circle class="rbot-pulse" cx="16.2" cy="16.2" r="1.5" fill="' + tone + '"/>' +
          '<circle class="rbot-eye" cx="24.5" cy="16.2" r="1.8" fill="' + tone + '"/>' +
          '<path class="rbot-scan" d="M16.5 22.8l2.5 2.4 4.8-4.8" stroke="' + tone + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M14 31.5l6 3 6-3" stroke="' + tone + '" stroke-width="1.8" stroke-linecap="round"/>';
      } else {
        core = '<g class="rbot-spin"><circle cx="20" cy="6.8" r="2.7" stroke="' + tone + '" stroke-width="1.7"/><path d="M20 2.6v1.6M20 9.4v1.6M15.8 6.8h1.6M22.6 6.8h1.6" stroke="' + tone + '" stroke-width="1.6" stroke-linecap="round"/></g>' +
          '<path d="M11 24.5h18a4.8 4.8 0 0 0 .6-9.5 6.2 6.2 0 0 0-12.1-1.2 4.6 4.6 0 0 0-6.5 4.2 4.7 4.7 0 0 0 0 6.5z" fill="var(--bg)" stroke="' + tone + '" stroke-width="2" stroke-linejoin="round"/>' +
          '<rect x="14" y="17.5" width="12" height="4.4" rx="2.2" stroke="' + tone + '" stroke-width="1.3" opacity="0.65"/>' +
          '<circle class="rbot-eye" cx="17.3" cy="19.7" r="1.5" fill="' + tone + '"/>' +
          '<circle class="rbot-eye" cx="22.7" cy="19.7" r="1.5" fill="' + tone + '"/>' +
          '<path d="M15 28v5M25 28v5M15 30.5h10" stroke="' + tone + '" stroke-width="2" stroke-linecap="round"/>';
      }
      const failBadge = status === "failed"
        ? '<circle cx="33.5" cy="6.5" r="4.8" fill="var(--failed)"/><path d="M31.7 4.7l3.6 3.6m0-3.6l-3.6 3.6" stroke="var(--bg)" stroke-width="1.7" stroke-linecap="round"/>'
        : "";
      return '<svg class="rbot-svg rbot-' + esc(roleId) + '" viewBox="0 0 40 40" fill="none" aria-hidden="true"' + delayStyle + '><g class="rbot-body">' + core + '</g>' + failBadge + '</svg>';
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
      if (currentView !== "kanban" || document.hidden) return;
      document.querySelectorAll(".worker-timer[data-started-at]").forEach((el) => {
        const started = el.dataset.startedAt;
        el.textContent = formatElapsed(started);
        const card = el.closest(".swarm-agent-node");
        if (card) card.classList.toggle("stale", isElapsedStale(started));
      });
    }

    function drawCrewBeams() {
      const stage = document.getElementById("crewStage");
      const svg = document.getElementById("crewBeamSvg");
      const hub = document.getElementById("swarmCoreBtn");
      if (!stage || !svg || !hub) {
        if (svg) svg.innerHTML = "";
        return;
      }
      const nodes = stage.querySelectorAll(".swarm-agent-node");
      if (!nodes.length) {
        svg.innerHTML = "";
        return;
      }
      const sr = stage.getBoundingClientRect();
      const hr = hub.getBoundingClientRect();
      const coordWrap = document.getElementById("crewCoordinator");
      const x0 = hr.right - sr.left;
      const coordRight = coordWrap ? (coordWrap.getBoundingClientRect().right - sr.left) : x0;
      const x1 = Math.max(x0, coordRight + 8);
      const y1 = (hr.top + hr.bottom) / 2 - sr.top;
      let html = '<circle cx="' + x1 + '" cy="' + y1 + '" r="3" fill="var(--role-coordinator)" />';
      nodes.forEach((c, idx) => {
        const cr = c.getBoundingClientRect();
        const x2 = cr.left - sr.left;
        const y2 = (cr.top + cr.bottom) / 2 - sr.top;
        const color = c.dataset.roleColor || "var(--accent-fg)";
        const ref = c.dataset.openTask || "";
        const isHot = Boolean(hoveredCrewRef && hoveredCrewRef === ref);
        const isDim = Boolean(hoveredCrewRef && hoveredCrewRef !== ref);
        const dx = Math.max(24, Math.abs(x2 - x1) * 0.5);
        const d = "M " + x0 + " " + y1 + " L " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
        const pid = "swarmBeam_" + idx;
        html += '<path class="swarm-beam-base' + (isDim ? " dim" : "") + '" d="' + d + '" />';
        html += '<path id="' + pid + '" class="swarm-beam-flow' + (isHot ? " is-hot" : "") + (isDim ? " dim" : "") + '" style="stroke:' + esc(color) + '" d="' + d + '" />';
        if (!motionPaused) {
          html += '<circle class="swarm-packet" r="' + (isHot ? "4.5" : "3.2") + '" fill="' + esc(color) + '"><animateMotion dur="' + (isHot ? "0.75s" : "1.8s") + '" repeatCount="indefinite" begin="' + ((idx % 3) * 0.4) + 's"><mpath href="#' + pid + '"/></animateMotion></circle>';
        }
        html += '<circle cx="' + x2 + '" cy="' + y2 + '" r="3.5" fill="' + esc(color) + '" />';
      });
      svg.innerHTML = html;
    }

    function renderSubagentMonitor() {
      const box = document.getElementById("subagentMonitor");
      if (!box) return;
      const doing = DATA.tasks.filter((t) => t.status === "doing");
      const failed = DATA.tasks.filter((t) => t.status === "failed");
      const doneSet = new Set(DATA.tasks.filter((t) => t.status === "done").map((t) => t.ref));
      const readyTodo = DATA.tasks.filter((t) => t.status === "todo" && (t.dependsOn || []).every((dep) => doneSet.has(dep)));
      const staleCount = doing.filter((t) => isElapsedStale(t.startedAt)).length;
      const cat = getCrewCatalog();
      const isTech = detailLens === "technical";

      box.className = "swarm-arena";

      const headerHtml =
        '<div class="crew-head">' +
          '<div class="crew-head-left">' +
            '<span class="crew-head-title">Studio Swarm Coordinator</span>' +
            (doing.length ? '<span class="gate-tag doing">' + doing.length + ' active</span>' : '<span class="gate-tag">' + readyTodo.length + ' ready</span>') +
            (staleCount > 0 ? '<span class="crew-stale-badge">' + staleCount + ' stale &gt;20m</span>' : '') +
            (failed.length > 0 ? '<span class="gate-tag failed">' + failed.length + ' failed</span>' : '') +
          '</div>' +
          '<div class="crew-head-actions">' +
            '<button type="button" class="btn-sm' + (crewDispatchTrayOpen ? " active" : "") + '" id="toggleDispatchTrayBtn" aria-expanded="' + (crewDispatchTrayOpen ? "true" : "false") + '">Dispatch Preview</button>' +
            '<button type="button" class="btn-sm' + (crewRosterOpen ? " active" : "") + '" id="toggleCrewRosterBtn" aria-expanded="' + (crewRosterOpen ? "true" : "false") + '">' +
              (crewRosterOpen ? "Hide" : "Show") + ' ' + cat.roles.length + ' Roles' +
            '</button>' +
          '</div>' +
        '</div>';

      const coordCoreHtml =
        '<div class="swarm-core-wrap" id="crewCoordinator">' +
          '<button type="button" class="swarm-core-btn' + (doing.length ? " is-active" : "") + '" id="swarmCoreBtn" aria-label="Studio Coordinator hub. Click to ping swarm and inspect next dispatchable tasks">' +
            '<svg class="swarm-orbit-svg" viewBox="0 0 92 92" aria-hidden="true"><circle class="swarm-orbit-ring" cx="46" cy="46" r="42"/></svg>' +
            '<span class="swarm-radar-ring" aria-hidden="true"></span>' +
            renderCrewCharacterSvg("coordinator", doing.length ? "doing" : "idle", "0s") +
          '</button>' +
          '<div class="swarm-core-copy">' +
            '<div class="swarm-core-title">' +
              (doing.length ? "Orchestrating " + doing.length + " parallel stream(s)" : "Orchestrator Standby") +
            '</div>' +
            '<div class="swarm-core-sub">' +
              (doing.length ? "Hover any active specialist to isolate its signal path, or click Coordinator to preview next safe tasks." : "No specialists running right now. Click Coordinator to ping or preview the next safe batch.") +
            '</div>' +
            '<div class="swarm-core-actions">' +
              '<button type="button" class="btn-sm" id="copyParallelDispatchBtn">' + (isTech ? "Copy next --parallel CLI" : "Copy Parallel Prompt") + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      // IMPORTANT: Show specialists ONLY when there is active doing work!
      const activeSatellitesHtml = doing.length
        ? '<div class="swarm-satellites">' +
            doing.map((t, idx) => {
              const worker = t.assignedTo || "Main Agent";
              const rMeta = getClientSpecialistMeta(t);
              const rcVar = getRoleCssVar(rMeta.id);
              const stale = isElapsedStale(t.startedAt);
              const files = Array.isArray(t.files) ? t.files : [];
              const delay = (idx * 0.25).toFixed(2) + "s";
              return '<article class="swarm-agent-node' + (stale ? " stale" : " is-working") + '" style="--rc:' + rcVar + ';--bob-delay:' + delay + ';" data-role-color="' + rcVar + '" data-open-task="' + esc(t.ref) + '" aria-label="Active specialist ' + esc(rMeta.shortLabel) + ' working on ' + esc(t.title) + '. Press Enter to inspect">' +
                '<div class="crew-port in" style="border-color:' + rcVar + '" aria-hidden="true"></div>' +
                '<div class="swarm-emblem">' + renderCrewCharacterSvg(rMeta.id, stale ? "stale" : "doing", delay) + '</div>' +
                '<div class="swarm-agent-body">' +
                  '<div class="swarm-agent-top">' +
                    '<span class="crew-role-pill" style="--rc:' + rcVar + '">' + esc(rMeta.shortLabel) + '</span>' +
                    '<span class="worker-timer" data-started-at="' + esc(t.startedAt || "") + '">' + formatElapsed(t.startedAt) + '</span>' +
                  '</div>' +
                  '<div class="worker-task-title">' + esc(t.title) + '</div>' +
                  '<div class="swarm-agent-meta">' +
                    '<span>' + esc(worker) + '</span>' +
                    '<span>&middot; ' + files.length + ' file lock(s)</span>' +
                    (stale ? ' <span class="crew-stale-badge">Stale</span>' : '') +
                  '</div>' +
                '</div>' +
              '</article>';
            }).join("") +
          '</div>'
        : "";

      const dispatchTrayHtml = crewDispatchTrayOpen
        ? '<div class="swarm-dispatch-tray">' +
            '<div style="font-size:12px;font-weight:700;color:var(--text);">Next Unblocked Tasks Ready for Dispatch (' + readyTodo.length + ')</div>' +
            (readyTodo.length
              ? '<div class="swarm-dispatch-list">' +
                  readyTodo.slice(0, 6).map((t) => {
                    const rMeta = getClientSpecialistMeta(t);
                    const rcVar = getRoleCssVar(rMeta.id);
                    return '<button type="button" class="swarm-dispatch-chip" data-open-task="' + esc(t.ref) + '">' +
                      '<span class="crew-role-pill" style="--rc:' + rcVar + '">' + esc(rMeta.shortLabel) + '</span>' +
                      '<span>' + esc(t.title) + '</span>' +
                    '</button>';
                  }).join("") +
                '</div>'
              : '<div style="font-size:12px;color:var(--muted);">No unblocked tasks waiting right now.</div>') +
          '</div>'
        : "";

      const visibleFailed = crewShowAllFailed ? failed : failed.slice(0, 3);
      const failedHtml = failed.length
        ? '<div class="crew-failed-strip">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<div style="font-size:12.5px;font-weight:700;color:var(--failed);">Failed Tasks Awaiting Recovery (' + failed.length + ')</div>' +
              (failed.length > 3 ? '<button type="button" class="btn-sm" id="toggleAllFailedBtn">' + (crewShowAllFailed ? "Show top 3" : "Show all " + failed.length + " failed") + '</button>' : '') +
            '</div>' +
            visibleFailed.map((t) => {
              const rMeta = getClientSpecialistMeta(t);
              const rcVar = getRoleCssVar(rMeta.id);
              const lastFail = (t.log || []).slice().reverse().find((l) => l.action === "fail");
              return '<button type="button" class="crew-failed-card" data-open-task="' + esc(t.ref) + '">' +
                '<span style="display:flex;align-items:center;gap:9px;min-width:0;">' +
                  '<span class="crew-avatar sm" style="--rc:var(--failed)">' + renderCrewCharacterSvg(rMeta.id, "failed", "0s") + '</span>' +
                  '<span style="min-width:0;"><strong>' + esc(t.ref) + '</strong> <span class="crew-role-pill" style="--rc:' + rcVar + '">' + esc(rMeta.shortLabel) + '</span>' +
                  '<span style="display:block;font-size:12px;color:var(--failed);margin-top:2px;">' + esc(lastFail ? lastFail.note : "Task stalled: inspect to copy retry prompt") + '</span></span>' +
                '</span>' +
                '<span class="btn-sm primary">Inspect &amp; Retry</span>' +
              '</button>';
            }).join("") +
          '</div>'
        : "";

      const rosterHtml = crewRosterOpen
        ? '<div class="crew-roster-grid">' + cat.roles.map((r, idx) => {
            const totalForRole = DATA.tasks.filter((t) => getClientSpecialistMeta(t).id === r.id).length;
            const busyCount = doing.filter((t) => getClientSpecialistMeta(t).id === r.id).length;
            const isSelRole = selectedSpecialistRole === r.id;
            const rcVar = getRoleCssVar(r.id);
            const delay = (idx * 0.21).toFixed(2) + "s";
            return '<button type="button" class="crew-roster-card' + (isSelRole ? " active" : "") + '" style="--rc:' + rcVar + '" data-specialist-role="' + esc(r.id) + '" aria-pressed="' + (isSelRole ? "true" : "false") + '" title="Click to filter Kanban tasks for ' + esc(r.label) + '">' +
              '<div class="crew-avatar sm' + (busyCount ? " is-working" : " idle") + '" style="--rc:' + rcVar + '">' + renderCrewCharacterSvg(r.id, busyCount ? "doing" : "idle", delay) + '</div>' +
              '<div style="min-width:0;">' +
                '<div class="crew-roster-title">' + esc(r.label) +
                  (busyCount ? ' <span class="gate-tag doing">' + busyCount + ' busy</span>' : (totalForRole ? ' <span class="gate-tag">' + totalForRole + '</span>' : '')) +
                '</div>' +
                '<div class="crew-roster-desc">' + esc(r.description) + '</div>' +
              '</div>' +
            '</button>';
          }).join("") + '</div>'
        : "";

      box.innerHTML = headerHtml +
        '<div class="swarm-stage' + (doing.length ? "" : " is-standby") + '" id="crewStage">' +
          '<svg class="swarm-beam-svg" id="crewBeamSvg" aria-hidden="true"></svg>' +
          coordCoreHtml +
          activeSatellitesHtml +
        '</div>' +
        dispatchTrayHtml +
        failedHtml +
        rosterHtml;

      const dispatchTrayBtn = document.getElementById("toggleDispatchTrayBtn");
      if (dispatchTrayBtn) {
        dispatchTrayBtn.addEventListener("click", () => {
          crewDispatchTrayOpen = !crewDispatchTrayOpen;
          renderSubagentMonitor();
        });
      }
      const rosterBtn = document.getElementById("toggleCrewRosterBtn");
      if (rosterBtn) {
        rosterBtn.addEventListener("click", () => {
          crewRosterOpen = !crewRosterOpen;
          renderSubagentMonitor();
        });
      }
      const allFailedBtn = document.getElementById("toggleAllFailedBtn");
      if (allFailedBtn) {
        allFailedBtn.addEventListener("click", () => {
          crewShowAllFailed = !crewShowAllFailed;
          renderSubagentMonitor();
        });
      }
      const coordBtn = document.getElementById("swarmCoreBtn");
      if (coordBtn) {
        coordBtn.addEventListener("click", () => {
          coordBtn.classList.remove("is-pulsing");
          void coordBtn.offsetWidth;
          coordBtn.classList.add("is-pulsing");
          const svgEl = coordBtn.querySelector(".rbot-svg");
          if (svgEl) {
            svgEl.classList.remove("is-pinged");
            void svgEl.offsetWidth;
            svgEl.classList.add("is-pinged");
          }
          setTimeout(() => {
            crewDispatchTrayOpen = !crewDispatchTrayOpen;
            renderSubagentMonitor();
          }, 260);
        });
      }
      box.querySelectorAll(".swarm-agent-node[data-open-task]").forEach((nodeEl) => {
        nodeEl.addEventListener("mouseenter", () => {
          hoveredCrewRef = nodeEl.dataset.openTask || null;
          drawCrewBeams();
        });
        nodeEl.addEventListener("mouseleave", () => {
          hoveredCrewRef = null;
          drawCrewBeams();
        });
      });
      box.querySelectorAll("[data-specialist-role]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const roleId = btn.dataset.specialistRole;
          selectedSpecialistRole = selectedSpecialistRole === roleId ? "all" : roleId;
          renderKanban();
        });
      });
      const dispatchBtn = document.getElementById("copyParallelDispatchBtn");
      if (dispatchBtn) {
        const dispatchCmd = isTech ? "node studio.mjs next --parallel" : "Please run node studio.mjs next --parallel to start the next safe batch of non-overlapping tasks.";
        dispatchBtn.addEventListener("click", (e) => copyText(dispatchCmd, e.target));
      }
      bindKeyboardActivation(box, "article[data-open-task]");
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
      fPhase.innerHTML = '<option value="all">All Milestones</option>' + phases.map((p) => '<option value="' + p + '">Milestone ' + p + '</option>').join("");
      fLayer.innerHTML = '<option value="all">All Layers</option>' + layers.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join("");
      fFeat.innerHTML = '<option value="all">All Epics</option>' + DATA.features.map((f) => '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>').join("");
      if (fWorker) {
        fWorker.innerHTML = '<option value="all">All Workers</option>' + workers.map((w) => '<option value="' + esc(w) + '">' + esc(w) + '</option>').join("");
        if ([...fWorker.options].some((o) => o.value === prevW)) fWorker.value = prevW;
      }
      if ([...fPhase.options].some((o) => o.value === prevP)) fPhase.value = prevP;
      if ([...fLayer.options].some((o) => o.value === prevL)) fLayer.value = prevL;
      if ([...fFeat.options].some((o) => o.value === prevF)) fFeat.value = prevF;
    }

    function getTestProofBadgeHtml(t) {
      let html = '';
      if (t && t.testProof) {
        if (t.testProof.source === "cli-executed") {
          html += '<span class="gate-tag done">Tests Executed</span>';
        } else if (t.testProof.source === "reported") {
          html += '<span class="gate-tag todo">Proof Reported</span>';
        } else {
          html += '<span class="gate-tag note">Legacy Proof</span>';
        }
      } else if (t && t.testsSkippedReason) {
        html += '<span class="gate-tag doing">Tests Skipped (Risk)</span>';
      }
      if (t && t.scopeCheck) {
        if (t.scopeCheck.status === "violation") {
          html += '<span class="gate-tag failed">' + (t.scopeCheck.override ? 'Scope Overridden' : 'Scope Violation') + '</span>';
        } else if (t.scopeCheck.status === "undeclared") {
          html += '<span class="gate-tag doing">Undeclared Files</span>';
        } else if (t.scopeCheck.status === "unverifiable" || t.scopeCheck.status === "unverifiable/ambiguous") {
          html += '<span class="gate-tag note">Scope Unverifiable</span>';
        }
      }
      return html;
    }

    function getTestProofDrawerHtml(t) {
      let out = '';
      if (t && t.testProof) {
        const src = t.testProof.source;
        const borderVar = src === "cli-executed" ? "var(--done)" : (src === "reported" ? "var(--todo)" : "var(--note)");
        const heading = src === "cli-executed"
          ? "Definition of Done (CLI Test Executed · exit 0):"
          : (src === "reported"
            ? "Definition of Done (Proof Reported):"
            : "Definition of Done (Recorded Proof, Legacy):");
        const dur = typeof t.testProof.durationMs === "number" ? ' <span class="ref-txt">(' + esc(t.testProof.durationMs) + 'ms)</span>' : '';
        const commitMeta = t.testProof.gitCommit ? ' · Commit: ' + esc(t.testProof.gitCommit) : '';
        const dirtyMeta = typeof t.testProof.workingTreeDirty === "boolean" ? ' · Dirty tree: ' + (t.testProof.workingTreeDirty ? 'yes' : 'no') : '';
        out += '<div class="drawer-box" style="border-color:' + borderVar + '"><strong>' + heading + '</strong><p style="margin:6px 0 0">' +
          esc(t.testProof.proof || "") +
          (t.testProof.cmd ? ' <span class="ref-txt">(' + esc(t.testProof.cmd) + ')</span>' : '') +
          dur + commitMeta + dirtyMeta +
        '</p></div>';
      } else if (t && t.testsSkippedReason) {
        const exOwner = t.testException && t.testException.owner ? ' · Owner: ' + esc(t.testException.owner) : '';
        const exExp = t.testException && t.testException.expiresAt ? ' · Expires: ' + esc(t.testException.expiresAt) : '';
        out += '<div class="drawer-box" style="border-color:var(--doing)"><strong>Tests Skipped (Exception / Risk):</strong><p style="margin:6px 0 0">' + esc(t.testsSkippedReason) + exOwner + exExp + '</p></div>';
      }
      if (t && t.scopeCheck) {
        const sc = t.scopeCheck;
        const scColor = sc.status === "violation" ? "var(--failed)" : (sc.status === "undeclared" || sc.status.startsWith("unverifiable") ? "var(--doing)" : "var(--done)");
        out += '<div class="drawer-box" style="border-color:' + scColor + '"><strong>Actual File Scope Check (' + esc(sc.status) + '):</strong>' +
          '<p style="margin:6px 0 0;font-size:12px;">' +
            'Declared: ' + (sc.declaredChanged && sc.declaredChanged.length ? esc(sc.declaredChanged.join(", ")) : "none") +
            ' | Undeclared: ' + (sc.undeclaredChanged && sc.undeclaredChanged.length ? esc(sc.undeclaredChanged.join(", ")) : "none") +
            (sc.scopeViolations && sc.scopeViolations.length ? ' | Violations: ' + esc(sc.scopeViolations.map((v) => v.file + " (" + v.rule + ")").join(", ")) : '') +
            (sc.ambiguousFiles && sc.ambiguousFiles.length ? ' | Ambiguous: ' + esc(sc.ambiguousFiles.join(", ")) : '') +
          '</p>' +
          (sc.reason ? '<p style="margin:4px 0 0;font-size:12px;color:var(--muted);">' + esc(sc.reason) + '</p>' : '') +
          (sc.override ? '<p style="margin:4px 0 0;font-size:12px;color:var(--doing);">Override by ' + esc(sc.override.by) + ': ' + esc(sc.override.reason) + '</p>' : '') +
        '</div>';
      }
      return out;
    }

    function buildUniversalAgentPrompt(singleTask) {
      const projectName = DATA.project || "Project";
      const featMap = new Map((DATA.features || []).map((f) => [f.id, f.name]));
      const lines = [
        "Project: " + projectName + " (Fullstack Studio local workspace)",
        "Execute this task in the local repository root containing .studio/ using any AI coding agent.",
        "",
        "Locate the Fullstack Studio CLI (set STUDIO_CLI to the first existing path):",
        "- ~/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs",
        "- ~/.agents/skills/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs",
        "- ~/.agents/skills/fullstack-studio/scripts/studio.mjs",
        "- $CLAUDE_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs",
        "- $CODEX_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs",
        "- $CURSOR_PLUGIN_ROOT/skills/fullstack-studio/scripts/studio.mjs",
        "",
        "Before editing code, read .studio/PRD.md, .studio/DESIGN.md, .studio/erd.json, .studio/tasks.json, and .studio/prototypes/ (if present).",
        ""
      ];

      if (singleTask) {
        const epicObj = (DATA.features || []).find((f) => f.id === singleTask.feature);
        const epicName = epicObj ? epicObj.name : (singleTask.feature || "");
        const matchedStory = singleTask.story && epicObj && Array.isArray(epicObj.stories)
          ? epicObj.stories.find((s) => s.id === singleTask.story || s.title === singleTask.story)
          : null;
        const startCmd = singleTask.status === "failed" ? "retry" : "start";
        lines.push("Target Sub-task: " + singleTask.ref + " [" + singleTask.status + "] - " + singleTask.title);
        lines.push("Milestone: " + (singleTask.phase || 1) + " | Epic: " + epicName + " | Layer: " + (singleTask.layer || "general"));
        if (matchedStory && matchedStory.userStory) {
          lines.push("User Story: " + matchedStory.userStory);
        } else if (singleTask.story) {
          lines.push("User Story: " + singleTask.story);
        }
        if (Array.isArray(singleTask.files) && singleTask.files.length) {
          lines.push("Target Files: " + singleTask.files.join(", "));
        }
        if (Array.isArray(singleTask.acceptanceCriteria) && singleTask.acceptanceCriteria.length) {
          lines.push("Acceptance Criteria:");
          singleTask.acceptanceCriteria.forEach((c, idx) => {
            lines.push((idx + 1) + ". " + c);
          });
        }
        lines.push("");
        lines.push("Steps:");
        lines.push('1. Inspect context: node "<STUDIO_CLI>" context "' + singleTask.ref + '"');
        lines.push('2. Mark active: node "<STUDIO_CLI>" ' + startCmd + ' "' + singleTask.ref + '" --compact');
        lines.push("3. Implement the code and UI strictly following the .studio/ specifications and existing repo conventions.");
        lines.push("4. Run real build, lint, or test commands to verify the changes.");
        lines.push('5. Mark done: node "<STUDIO_CLI>" complete "' + singleTask.ref + '" --test-cmd "<cmd>" --compact');
        lines.push("This automatically updates .studio/tasks.json and .studio/board.html.");
      } else {
        const qRaw = ((document.getElementById("globalSearch") && document.getElementById("globalSearch").value) || "").trim();
        const q = qRaw.toLowerCase();
        const pVal = (document.getElementById("filterPhase") && document.getElementById("filterPhase").value) || "all";
        const lVal = (document.getElementById("filterLayer") && document.getElementById("filterLayer").value) || "all";
        const fVal = (document.getElementById("filterFeature") && document.getElementById("filterFeature").value) || "all";
        const wVal = (document.getElementById("filterWorker") && document.getElementById("filterWorker").value) || "all";
        const kVal = (document.getElementById("filterKind") && document.getElementById("filterKind").value) || "all";

        const activeFilters = [];
        if (pVal !== "all") activeFilters.push("Milestone=" + pVal);
        if (lVal !== "all") activeFilters.push("Layer=" + lVal);
        if (fVal !== "all") activeFilters.push("Epic=" + (featMap.get(fVal) || fVal));
        if (wVal !== "all") activeFilters.push("Worker=" + wVal);
        if (kVal !== "all") activeFilters.push("Type=" + kVal);
        if (selectedSpecialistRole !== "all") activeFilters.push("Role=" + getClientSpecialistMeta(selectedSpecialistRole).label);
        if (selectedKanbanStatus !== "all") activeFilters.push("Status=" + selectedKanbanStatus);
        if (qRaw) activeFilters.push('Search="' + qRaw + '"');

        const filteredTasks = (DATA.tasks || []).filter((t) => {
          if (pVal !== "all" && String(t.phase || 1) !== pVal) return false;
          if (lVal !== "all" && t.layer !== lVal) return false;
          if (fVal !== "all" && t.feature !== fVal) return false;
          if (wVal !== "all" && (t.assignedTo || "") !== wVal) return false;
          if (kVal !== "all" && (t.kind || "feature") !== kVal) return false;
          if (selectedSpecialistRole !== "all" && getClientSpecialistMeta(t).id !== selectedSpecialistRole) return false;
          if (selectedKanbanStatus !== "all" && t.status !== selectedKanbanStatus) return false;
          if (q) {
            const filesStr = Array.isArray(t.files) ? t.files.join(" ") : "";
            const hay = (t.title + " " + t.ref + " " + (t.description || "") + " " + (t.assignedTo || "") + " " + (t.role || "") + " " + filesStr).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const pendingTasks = filteredTasks.filter((t) => t.status !== "done");
        if (activeFilters.length) {
          lines.push("Active Kanban Scope: " + activeFilters.join(", "));
        } else {
          lines.push("Active Kanban Scope: All tasks");
        }

        if (pendingTasks.length === 0) {
          lines.push("All tasks in the current view are completed.");
          lines.push('Verify release readiness with: node "<STUDIO_CLI>" check --stage 5 --strict --compact');
        } else {
          lines.push("Pending Sub-tasks (" + pendingTasks.length + "):");
          pendingTasks.slice(0, 15).forEach((t) => {
            lines.push("- [" + t.status + "] " + t.ref + " (" + (t.layer || "general") + "): " + t.title);
          });
          if (pendingTasks.length > 15) {
            lines.push("... and " + (pendingTasks.length - 15) + " more");
          }
          lines.push("");
          lines.push("Execution Loop:");
          lines.push('1. Pick the next unblocked sub-task via node "<STUDIO_CLI>" next --compact (or follow the listed scope in order).');
          lines.push('2. Run node "<STUDIO_CLI>" context "<ref>" and node "<STUDIO_CLI>" start "<ref>" --compact.');
          lines.push("3. Implement according to the .studio/ specifications and existing repo conventions.");
          lines.push("4. Verify with real build, lint, or test commands.");
          lines.push('5. Mark done with node "<STUDIO_CLI>" complete "<ref>" --test-cmd "<cmd>" --compact (or fail "<ref>" --note "<reason>" if blocked).');
          lines.push("6. Repeat until the active scope is complete.");
        }
      }

      lines.push("");
      lines.push("Guardrails: Respect .studio/scope.json. Never modify .env, secrets, or live auth/account schemas without explicit user approval.");
      return lines.join("\\n");
    }

    function renderKanban() {
      renderSubagentMonitor();
      const qRaw = (document.getElementById("globalSearch").value || "").trim();
      const q = qRaw.toLowerCase();
      const pVal = document.getElementById("filterPhase").value;
      const lVal = document.getElementById("filterLayer").value;
      const fVal = document.getElementById("filterFeature").value;
      const wVal = (document.getElementById("filterWorker") && document.getElementById("filterWorker").value) || "all";
      const kVal = (document.getElementById("filterKind") && document.getElementById("filterKind").value) || "all";
      const featMap = new Map(DATA.features.map((f) => [f.id, f.name]));
      const notes = loadNotes();
      const prevMap = loadJsonStore(KANBAN_STATE_KEY, {});
      const nextMap = {};

      const baseFiltered = DATA.tasks.filter((t) => {
        if (pVal !== "all" && String(t.phase || 1) !== pVal) return false;
        if (lVal !== "all" && t.layer !== lVal) return false;
        if (fVal !== "all" && t.feature !== fVal) return false;
        if (wVal !== "all" && (t.assignedTo || "") !== wVal) return false;
        if (kVal !== "all" && (t.kind || "feature") !== kVal) return false;
        if (selectedSpecialistRole !== "all" && getClientSpecialistMeta(t).id !== selectedSpecialistRole) return false;
        if (q) {
          const filesStr = Array.isArray(t.files) ? t.files.join(" ") : "";
          const hay = (t.title + " " + t.ref + " " + (t.description || "") + " " + (t.assignedTo || "") + " " + (t.role || "") + " " + filesStr).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const filtered = selectedKanbanStatus === "all"
        ? baseFiltered
        : baseFiltered.filter((t) => t.status === selectedKanbanStatus);

      const bannerEl = document.getElementById("kanbanSearchBanner");
      if (bannerEl) {
        const roleBannerHtml = selectedSpecialistRole !== "all"
          ? '<div class="search-active-banner" style="margin-bottom:8px;"><span>Filtering Kanban by specialist role: <strong>' + esc(getClientSpecialistMeta(selectedSpecialistRole).label) + '</strong> (' + baseFiltered.length + ' task(s))</span><button type="button" class="btn-sm" id="clearRoleFilterBtn">Clear Role Filter</button></div>'
          : "";
        bannerEl.innerHTML = roleBannerHtml + searchBannerHtml(qRaw, baseFiltered.length);
        bindSearchBannerClear(bannerEl);
        const clearRoleBtn = document.getElementById("clearRoleFilterBtn");
        if (clearRoleBtn) {
          clearRoleBtn.addEventListener("click", () => {
            selectedSpecialistRole = "all";
            renderKanban();
          });
        }
      }

      const extraBtn = document.getElementById("toggleExtraFiltersBtn");
      const extraGroup = document.getElementById("extraFilterGroup");
      if (extraBtn && extraGroup) {
        const extraActiveCount = [lVal, wVal, kVal].filter((v) => v !== "all").length;
        const showExtra = extraFiltersOpen || extraActiveCount > 0;
        extraGroup.style.display = showExtra ? "inline-flex" : "none";
        extraBtn.setAttribute("aria-expanded", showExtra ? "true" : "false");
        extraBtn.classList.toggle("active", showExtra);
        extraBtn.textContent = extraActiveCount > 0 ? "More Filters (" + extraActiveCount + ")" : (showExtra ? "Fewer Filters" : "More Filters");
      }

      const counts = {
        todo: baseFiltered.filter((t) => t.status === "todo").length,
        doing: baseFiltered.filter((t) => t.status === "doing").length,
        done: baseFiltered.filter((t) => t.status === "done").length,
        failed: baseFiltered.filter((t) => t.status === "failed").length,
      };
      const pct = baseFiltered.length ? Math.round((counts.done / baseFiltered.length) * 100) : 0;

      const statsEl = document.getElementById("kanbanStats");
      const statDefs = [
        { id: "todo", label: "Sub-task Created", varName: "--todo", val: counts.todo },
        { id: "doing", label: "In Progress", varName: "--doing", val: counts.doing },
        { id: "done", label: "Sub-task Done", varName: "--done", val: counts.done },
        { id: "failed", label: "Sub-task Failed", varName: "--failed", val: counts.failed },
      ];
      statsEl.innerHTML = statDefs.map((s) => {
        const active = selectedKanbanStatus === s.id;
        return '<button type="button" class="stat-card ' + (active ? "active" : "") + '" data-stat-status="' + s.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          '<strong style="color:var(' + s.varName + ')">' + s.val + '</strong>' +
          '<span>' + s.label + (active ? ' (Filtered)' : '') + '</span>' +
        '</button>';
      }).join("");
      statsEl.querySelectorAll("[data-stat-status]").forEach((b) => {
        b.addEventListener("click", () => {
          const st = b.dataset.statStatus;
          selectedKanbanStatus = selectedKanbanStatus === st ? "all" : st;
          renderKanban();
        });
      });

      document.getElementById("kanbanProgress").innerHTML =
        '<div class="progress-meta"><span>Completion Progress</span><span>' + counts.done + '/' + baseFiltered.length + ' done</span></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>';

      const colsEl = document.getElementById("kanbanCols");
      if (DATA.tasks.length === 0) {
        colsEl.innerHTML = renderEmptyGuideCard(
          "No Implementation Tasks Yet",
          "Tasks appear automatically after Stage 1 Planning creates atomic work items in .studio/tasks.json.",
          "Please break our approved PRD features into atomic non-overlapping tasks in .studio/tasks.json, then run node studio.mjs board."
        );
        return;
      }

      if (filtered.length === 0) {
        colsEl.innerHTML = '<div class="node-card" style="grid-column:1/-1;">No tasks match the active filters or search query. <button type="button" class="btn-sm" id="kanbanClearInlineBtn" style="margin-left:8px;">Reset Filters</button></div>';
        const clr = document.getElementById("kanbanClearInlineBtn");
        if (clr) clr.addEventListener("click", () => document.getElementById("resetFilters").click());
        return;
      }

      const allCols = [
        { key: "todo", title: "Sub-task Created", cls: "k-col-todo" },
        { key: "doing", title: "In Progress", cls: "k-col-doing" },
        { key: "done", title: "Sub-task Done", cls: "k-col-done" },
        { key: "failed", title: "Sub-task Failed", cls: "k-col-failed" },
      ];
      const visibleCols = selectedKanbanStatus === "all" ? allCols : allCols.filter((c) => c.key === selectedKanbanStatus);

      DATA.tasks.forEach((t) => { nextMap[t.ref] = t.status; });

      colsEl.innerHTML = visibleCols.map((c) => {
        const list = filtered.filter((t) => t.status === c.key);
        return '<div class="k-col ' + c.cls + '">' +
          '<div class="k-col-head"><span>' + c.title + '</span><span>' + list.length + '</span></div>' +
          (list.length ? list.map((t) => {
            const hasNote = Boolean(notes["task:" + t.ref]);
            const moved = prevMap[t.ref] && prevMap[t.ref] !== t.status;
            const lastFail = (t.log || []).slice().reverse().find((l) => l.action === "fail");
            const rMeta = getClientSpecialistMeta(t);
            const rcVar = getRoleCssVar(rMeta.id);
            const fileCnt = Array.isArray(t.files) ? t.files.length : 0;
            return '<article class="k-card ' + esc(t.status) + (moved ? " just-moved" : "") + '" data-open-task="' + esc(t.ref) + '" aria-label="Sub-task: ' + esc(t.title) + ', ' + esc(c.title) + '. Press Enter for details">' +
              '<div class="k-card-top"><span class="ref-txt">' + esc(t.ref) + '</span><span class="layer-tag">' + esc(t.layer) + '</span></div>' +
              '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<span class="crew-role-pill" style="--rc:' + rcVar + '">' + esc(rMeta.shortLabel) + '</span>' +
                (t.kind === "revision" ? '<span class="rev-chip">Revision</span>' : (t.kind === "foundation" ? '<span class="dep-chip">Sprint 0</span>' : '')) +
                getTestProofBadgeHtml(t) +
                (t.assignedTo ? '<span class="worker-pill"><span class="dot ' + esc(t.status) + '" aria-hidden="true"></span><span>' + esc(t.assignedTo) + '</span></span>' : '') +
                (t.exclusive ? '<span class="rev-chip">Exclusive Lock</span>' : '') +
              '</div>' +
              '<h3>' + formatMdInline(t.title, q) + '</h3>' +
              (t.status === "failed" ? '<div class="k-fail-banner">' + esc(lastFail ? lastFail.note : "Stalled: needs a fix & retry to In Progress") + '</div>' : '') +
              (hasNote ? '<div class="user-note-pill" style="margin:0 0 6px;">Your note attached</div>' : '') +
              '<div class="k-card-foot"><span>Milestone ' + esc(t.phase) + ' · ' + esc(featMap.get(t.feature) || t.feature) + '</span><span>' + (fileCnt > 0 ? fileCnt + ' file(s) · ' : '') + (t.acceptanceCriteria?.length || 0) + ' checks</span></div>' +
            '</article>';
          }).join("") : '<div class="brand-sub">No sub-tasks in ' + esc(c.title) + '.</div>') +
        '</div>';
      }).join("");

      saveJsonStore(KANBAN_STATE_KEY, nextMap);

      bindKeyboardActivation(colsEl, "[data-open-task]");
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
      const savedNotes = loadNotes();
      const hasSaved = Boolean(savedNotes[key]);
      const val = getNoteText(key);
      bar.style.display = "block";
      bar.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong>Revision Note: ' + esc(label) + '</strong>' +
          '<span class="gate-tag note">' + (hasSaved ? "Saved" : "Draft") + '</span>' +
        '</div>' +
        '<textarea class="prd-note-input" id="designModalNoteInput" aria-label="Revision note for ' + esc(label) + '" placeholder="Describe layout, copy, or component fixes for this Stitch screen...">' + esc(val) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" class="btn-sm primary" id="designModalSaveNoteBtn">Save Note</button>' +
          '<button type="button" class="btn-sm" id="designModalCopyNoteBtn">Copy Correction for AI</button>' +
          (hasSaved ? '<button type="button" class="btn-sm" id="designModalDelNoteBtn">Delete</button>' : '') +
        '</div>';

      const inp = document.getElementById("designModalNoteInput");
      if (inp) inp.addEventListener("input", () => draftNotesMap.set(key, inp.value));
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
        const w = curPage.deviceType === "MOBILE" ? Math.min(430, (Number(curPage.width) || 390) + 24) : Math.min(1180, Number(curPage.width) || 1280);
        const h = Number(curPage.height) || 844;
        const frame = document.createElement("iframe");
        frame.className = "design-modal-iframe";
        frame.setAttribute("sandbox", "allow-scripts");
        frame.setAttribute("title", (curPage.title || curPage.id || "Design") + " prototype preview");
        frame.setAttribute("width", String(w));
        frame.setAttribute("height", String(h));
        frame.style.width = "min(100%, " + w + "px)";
        frame.srcdoc = curPage.html;
        body.appendChild(frame);
      } else if (curPage.imagePath) {
        const img = document.createElement("img");
        img.src = curPage.imagePath;
        img.alt = curPage.title || "Design Preview";
        img.setAttribute("width", String(Number(curPage.width) || 800));
        img.setAttribute("height", String(Number(curPage.height) || 600));
        img.style.maxWidth = "100%";
        img.style.height = "auto";
        img.style.borderRadius = "var(--r-md)";
        body.appendChild(img);
      } else {
        const missingDir = curPage.provider === "figcraft" ? ".figcraft/designs/" : ".stitch/designs/";
        body.innerHTML = '<div class="drawer-box">Prototype preview file is not available in ' + missingDir + '.</div>';
      }
      const backdrop = document.getElementById("designModalBackdrop");
      backdrop.classList.add("open");
      if (!activeDialogTrap || activeDialogTrap.backdrop !== backdrop) {
        activateDialogTrap(backdrop, closeDesignModal);
      }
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
      releaseDialogTrap();
    }

    function rescaleDesignCardIframes() {
      const container = document.getElementById("designContainer");
      if (!container) return;
      container.querySelectorAll("iframe.design-iframe-scaler[data-design-width]").forEach((iframe) => {
        const slot = iframe.parentElement;
        if (!slot || slot.classList.contains("proto-artboard-frame") || slot.classList.contains("proto-focus-frame")) return;
        const w = Number(iframe.dataset.designWidth) || 390;
        const dev = iframe.dataset.deviceType || "MOBILE";
        const availW = Math.max(240, (slot.clientWidth || 300) - 16);
        const scale = dev === "DESKTOP" ? Math.min(0.32, availW / w) : Math.min(0.78, availW / w);
        iframe.style.transform = "scale(" + scale.toFixed(3) + ")";
      });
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
      const activeProvider = meta.provider || (DATA.designSync && DATA.designSync.provider) || "";
      const headingTitle = activeProvider === "figcraft"
        ? "FigCraft Design Prototype: " + esc(DATA.project)
        : activeProvider === "foldline"
          ? "Studio Prototype Canvas (Foldline MCP): " + esc(DATA.project)
          : activeProvider === "hybrid"
            ? "Design Prototypes (Hybrid): " + esc(DATA.project)
            : activeProvider === "stitch"
              ? "Stitch Design Prototype: " + esc(DATA.project)
              : "Studio Prototype Canvas: " + esc(DATA.project);
      const figcraftPill = meta.figcraftFile
        ? '<span class="gate-tag done" title="Local FigCraft document">File: ' + esc(meta.figcraftFile) + '</span>'
        : '';
      const stitchLink = safeProjectUrl
        ? '<a href="' + esc(safeProjectUrl) + '" target="_blank" rel="noopener noreferrer" class="btn-sm" style="text-decoration:none;">Open in Stitch</a>'
        : '';

      const headerHtml =
        '<div class="hero-card">' +
          '<div>' +
            '<h2 style="margin:0;font-size:18px;">' + headingTitle + '</h2>' +
          '</div>' +
          '<div class="pill-row">' +
            '<div class="segmented" role="group" aria-label="Design subtabs">' +
              '<button type="button" data-design-tab="screens" class="' + (designSubTab === "screens" ? "active" : "") + '" aria-pressed="' + (designSubTab === "screens" ? "true" : "false") + '">All Pages (' + pages.length + ')</button>' +
              '<button type="button" data-design-tab="system" class="' + (designSubTab === "system" ? "active" : "") + '" aria-pressed="' + (designSubTab === "system" ? "true" : "false") + '">Design System</button>' +
            '</div>' +
            figcraftPill +
            stitchLink +
          '</div>' +
        '</div>';

      const ds = DATA.designSync || null;
      let syncBannerHtml = "";
      if (ds) {
        let syncCls = "synced";
        let syncLabel = "Synced";
        let syncActionBtn = "";
        const showCanvasHint = activeProvider === "canvas" || activeProvider === "foldline" || !activeProvider;
        const showFigcraftBtn = activeProvider === "figcraft" || activeProvider === "hybrid";
        const showStitchBtn = activeProvider === "stitch" || activeProvider === "hybrid";
        const syncTitle = activeProvider === "figcraft"
          ? "FigCraft Sync Status"
          : activeProvider === "foldline"
            ? "Foldline MCP + Canvas Status"
            : activeProvider === "stitch"
              ? "Stitch Sync Status"
              : "Studio Prototype Canvas Status";
        if (ds.status === "missing_downloads") {
          syncCls = "error";
          syncLabel = "Missing Previews (" + ds.missingScreens.length + ")";
          syncActionBtn = '<button type="button" class="btn-sm primary" id="copyStitchDownloadBtn">Copy Sync Prompt</button>';
        } else if (ds.status === "design_stale") {
          syncCls = "warn";
          syncLabel = "DESIGN.md Updated";
          syncActionBtn = '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (showCanvasHint ? '<button type="button" class="btn-sm primary" id="copyCanvasPushBtn">Copy Canvas Sync Prompt</button>' : '') +
            (showFigcraftBtn ? '<button type="button" class="btn-sm" id="copyFigcraftPushBtn">Copy FigCraft Prompt</button>' : '') +
            (showStitchBtn ? '<button type="button" class="btn-sm" id="copyStitchPushBtn">Copy Stitch Prompt</button>' : '') +
          '</div>';
        } else if (ds.status === "no_stitch_yet") {
          syncCls = "warn";
          syncLabel = activeProvider === "figcraft"
            ? "Ready for FigCraft Design"
            : activeProvider === "stitch"
              ? "Ready for Stitch Push"
              : "Ready for Studio Prototypes";
          syncActionBtn = '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (showCanvasHint ? '<button type="button" class="btn-sm primary" id="copyCanvasPushBtn">Copy Canvas / Foldline Prompt</button>' : '') +
            (showFigcraftBtn ? '<button type="button" class="btn-sm" id="copyFigcraftPushBtn">Copy FigCraft Prompt</button>' : '') +
            (showStitchBtn ? '<button type="button" class="btn-sm" id="copyStitchPushBtn">Copy Stitch Prompt</button>' : '') +
          '</div>';
        }
        syncBannerHtml = '<div class="design-sync-banner ' + syncCls + '">' +
          '<div class="design-sync-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<strong>' + syncTitle + '</strong>' +
              '<span class="gate-tag ' + (syncCls === "synced" ? "done" : syncCls === "warn" ? "doing" : "failed") + '">' + esc(syncLabel) + '</span>' +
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
            ? '<details><summary style="font-size:12.5px;font-weight:600;">View ' + allIssues.length + ' design finding(s)</summary>' +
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
        const advisoriesHtml = dc && Array.isArray(dc.advisories) && dc.advisories.length
          ? '<div class="design-advisory-box">' + dc.advisories.map((ad) => '<div>&#9432; ' + esc(ad) + '</div>').join("") + '</div>'
          : '';
        function swatchLum(hex) {
          const clean = String(hex || "").replace("#", "");
          if (clean.length !== 6) return 1;
          const chans = [0, 2, 4].map((idx) => {
            const v = parseInt(clean.slice(idx, idx + 2), 16) / 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * chans[0] + 0.7152 * chans[1] + 0.0722 * chans[2];
        }
        function buildThemePreviewCard(modeTitle, canvasSw, surfaceSw, inkSw, mutedSw, borderSw, accentSw) {
          const cHex = (canvasSw && canvasSw.hex) || (surfaceSw && surfaceSw.hex) || "#F8FAFC";
          const sHex = (surfaceSw && surfaceSw.hex) || cHex;
          const iHex = (inkSw && inkSw.hex) || (swatchLum(sHex) < 0.35 ? "#F1F5F9" : "#0F172A");
          const mHex = (mutedSw && mutedSw.hex) || (swatchLum(sHex) < 0.35 ? "#94A3B8" : "#475569");
          const bHex = (borderSw && borderSw.hex) || (swatchLum(sHex) < 0.35 ? "#1E293B" : "#E2E8F0");
          const aHex = (accentSw && accentSw.hex) || "#0F766E";
          const aLabelHex = swatchLum(aHex) > 0.32 ? "#0F172A" : "#FFFFFF";
          return '<div class="design-live-card" style="background:' + esc(cHex) + ';border-color:' + esc(bHex) + ';color:' + esc(iHex) + '">' +
            '<div class="design-live-card-head">' +
              '<span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:' + esc(mHex) + '">' + esc(modeTitle) + '</span>' +
              '<code style="font-size:11px;color:' + esc(mHex) + '">' + esc(cHex + " / " + aHex) + '</code>' +
            '</div>' +
            '<div class="design-live-surface" style="background:' + esc(sHex) + ';border-color:' + esc(bHex) + '">' +
              '<div style="font-size:14px;font-weight:700;color:' + esc(iHex) + ';margin-bottom:4px;">Live Token Specimen</div>' +
              '<div style="font-size:12px;color:' + esc(mHex) + ';line-height:1.45;margin-bottom:10px;">Sample card hierarchy verifying readable ink, muted text, 1px hairline border, and CTA button legibility.</div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<div class="design-live-cta" style="background:' + esc(aHex) + ';color:' + esc(aLabelHex) + '">Primary Action</div>' +
                '<div class="design-live-pill" style="border-color:' + esc(bHex) + ';color:' + esc(iHex) + '">Secondary</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }
        let previewHtml = "";
        if (palette.length >= 3) {
          const isBgSw = (p) => /\\b(?:canvas|background|bg|surface|card|page|shell)\\b/i.test((p.name || "") + " " + (p.role || ""));
          const isFgSw = (p) => /\\b(?:ink|text|foreground|copy|body|heading|muted)\\b/i.test((p.name || "") + " " + (p.role || ""));
          const isBrdSw = (p) => /\\b(?:border|divider|line|hairline)\\b/i.test((p.name || "") + " " + (p.role || ""));
          const isAccSw = (p) => /\\b(?:accent|cta|brand|primary\\s+button)\\b/i.test((p.name || "") + " " + (p.role || "")) && !isBgSw(p);
          const bgList = palette.filter(isBgSw);
          const fgList = palette.filter(isFgSw);
          const brdList = palette.filter(isBrdSw);
          const accSw = palette.find(isAccSw) || palette.find((p) => !isBgSw(p) && !isFgSw(p) && !isBrdSw(p)) || null;
          const lightBgs = bgList.filter((p) => swatchLum(p.hex) >= 0.35);
          const darkBgs = bgList.filter((p) => swatchLum(p.hex) < 0.35);
          const lightFgs = fgList.filter((p) => swatchLum(p.hex) < 0.35);
          const darkFgs = fgList.filter((p) => swatchLum(p.hex) >= 0.35);
          const cards = [];
          if (lightBgs.length > 0) {
            const cSw = lightBgs.find((p) => /canvas|bg|background/i.test(p.name)) || lightBgs[0];
            const sSw = lightBgs.find((p) => p !== cSw && /card|surface|elevated/i.test(p.name)) || lightBgs.find((p) => p !== cSw) || cSw;
            const iSw = lightFgs.find((p) => !/muted|secondary/i.test(p.name)) || lightFgs[0] || null;
            const mSw = lightFgs.find((p) => /muted|secondary/i.test(p.name)) || lightFgs.find((p) => p !== iSw) || null;
            const bSw = brdList.find((p) => swatchLum(p.hex) >= 0.35) || brdList[0] || null;
            cards.push(buildThemePreviewCard("Light Mode Preview", cSw, sSw, iSw, mSw, bSw, accSw));
          }
          if (darkBgs.length > 0) {
            const cSw = darkBgs.find((p) => /canvas|bg|background/i.test(p.name)) || darkBgs[0];
            const sSw = darkBgs.find((p) => p !== cSw && /card|surface|elevated/i.test(p.name)) || darkBgs.find((p) => p !== cSw) || cSw;
            const iSw = darkFgs.find((p) => !/muted|secondary/i.test(p.name)) || darkFgs[0] || null;
            const mSw = darkFgs.find((p) => /muted|secondary/i.test(p.name)) || darkFgs.find((p) => p !== iSw) || null;
            const bSw = brdList.find((p) => swatchLum(p.hex) < 0.35) || brdList[0] || null;
            cards.push(buildThemePreviewCard("Dark Mode Preview", cSw, sSw, iSw, mSw, bSw, accSw));
          }
          if (cards.length > 0) {
            previewHtml = '<div class="design-live-preview-grid">' + cards.join("") + '</div>';
          }
        }
        const swatchesHtml = palette.length
          ? '<div class="design-swatches">' + palette.map((sw) => {
              const relatedChecks = ccList.filter((c) => c.fgHex === sw.hex || c.bgHex === sw.hex).slice(0, 2);
              const badgeHtml = relatedChecks.length
                ? '<div class="design-contrast-row">' + relatedChecks.map((c) =>
                    '<span class="gate-tag ' + (c.passesAA ? "done" : "failed") + '">' + esc((c.isAccentCheck ? "CTA " : "") + c.ratio + ":1 " + (c.passesAA ? "AA" : "Low")) + '</span>'
                  ).join("") + '</div>'
                : '';
              return '<div class="design-swatch-card">' +
                '<div class="design-swatch-color" style="background:' + esc(sw.hex) + '"></div>' +
                '<div class="design-swatch-meta">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong>' + esc(sw.name) + '</strong><code>' + esc(sw.hex) + '</code></div>' +
                  (sw.role ? '<div style="color:var(--muted);font-size:12px;">' + esc(sw.role) + '</div>' : '') +
                  badgeHtml +
                '</div>' +
              '</div>';
            }).join("") + '</div>'
          : '';

        const tokensObj = DATA.designTokens || { colors: [], typography: [], spacing: [], radius: [] };
        const tokenEditorColors = Array.isArray(tokensObj.colors) && tokensObj.colors.length ? tokensObj.colors : palette.map((p) => ({ name: p.name, hex: p.hex }));
        const tokenEditorHtml = tokenEditorColors.length
          ? '<div class="token-editor-panel">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong>Design System Token Editor</strong>' +
                '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
                  '<span class="ref-txt">' + esc(tokenEditorColors.length + " color(s) · " + (tokensObj.typography || []).length + " type · " + (tokensObj.spacing || []).length + " spacing · " + (tokensObj.radius || []).length + " radius") + '</span>' +
                  '<button type="button" class="btn-sm primary" id="saveDesignTokensBtn">' + (isLiveHttpWatch() ? "Save Tokens to DESIGN.md" : "Live Watch Required to Save") + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="token-editor-grid">' +
                tokenEditorColors.slice(0, 12).map((tk, ti) =>
                  '<div class="token-edit-row">' +
                    '<input type="color" data-tk-color="' + ti + '" value="' + esc(tk.hex) + '" aria-label="' + esc(tk.name) + ' color picker" />' +
                    '<div style="min-width:0;flex:1;">' +
                      '<div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(tk.name) + '</div>' +
                      '<input type="text" data-tk-hex="' + ti + '" data-tk-name="' + esc(tk.name) + '" value="' + esc(tk.hex) + '" aria-label="' + esc(tk.name) + ' hex code" />' +
                    '</div>' +
                  '</div>'
                ).join("") +
              '</div>' +
            '</div>'
          : '';

        if (!DATA.designMd) {
          container.innerHTML = headerHtml + syncBannerHtml + dcBanner + renderEmptyGuideCard(
            "No DESIGN.md Found Yet",
            "Create a brand and UI direction guide before generating Studio Prototype Canvas screens.",
            "Please create DESIGN.md for this project using node studio.mjs design --init (or fetch a DESIGN.md via Foldline MCP) and run node studio.mjs design --sync-tokens."
          );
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
                (hasNote ? '<span class="prd-dot-note" title="Has your revision note" aria-label="Has note"></span>' : '') +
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
            ? '<details class="prd-history-box"><summary style="font-weight:700;">DESIGN.md Revision Log (' + dRevs.length + ')</summary>' +
                '<ul style="margin:8px 0 0;padding-left:18px;color:var(--muted);">' +
                  dRevs.slice(-15).reverse().map((r) => '<li><strong>' + esc(r.target) + '</strong> (' + esc(r.action) + '): ' + esc(r.note || r.at) + '</li>').join("") +
                '</ul></details>'
            : '';

          container.innerHTML = headerHtml + syncBannerHtml + dcBanner + advisoriesHtml + tokenEditorHtml + previewHtml + swatchesHtml + searchBarHtml +
            '<div class="prd-shell"><div class="prd-layout">' + dTocHtml + '<div class="prd-content">' + dIntroHtml + dSectionsHtml + emptySearchHtml + dRevHtml + '</div></div></div>';

          container.querySelectorAll("[data-tk-color]").forEach((picker) => {
            picker.addEventListener("input", () => {
              const idx = picker.dataset.tkColor;
              const hexInp = container.querySelector('[data-tk-hex="' + idx + '"]');
              if (hexInp) hexInp.value = picker.value.toUpperCase();
            });
          });
          container.querySelectorAll("[data-tk-hex]").forEach((inp) => {
            inp.addEventListener("input", () => {
              const val = inp.value.trim();
              if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                const idx = inp.dataset.tkHex;
                const picker = container.querySelector('[data-tk-color="' + idx + '"]');
                if (picker) picker.value = val;
              }
            });
          });
          const saveTkBtn = document.getElementById("saveDesignTokensBtn");
          if (saveTkBtn) {
            saveTkBtn.addEventListener("click", () => {
              if (!isLiveHttpWatch()) {
                announce("Start live watch server (node studio.mjs watch --open) to save token edits directly to DESIGN.md.");
                return;
              }
              const colors = [];
              container.querySelectorAll("[data-tk-hex]").forEach((inp) => {
                colors.push({ name: inp.dataset.tkName, hex: inp.value.trim() });
              });
              fetch("/api/design/tokens", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tokens: { colors: colors } }),
              })
                .then((r) => r.json())
                .then((res) => {
                  if (res && res.ok) announce("Saved " + (res.updatedCount || 0) + " token(s) to DESIGN.md & regenerated tokens.css.");
                  else announce("Token save failed: " + ((res && res.error) || "unknown error"));
                })
                .catch(() => announce("Token save request failed."));
            });
          }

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
        const isFocus = designCanvasMode === "focus";
        const devTypesPresent = ["DESKTOP", "MOBILE", "TABLET"].filter((d) => devCounts[d] > 0);
        const filterButtonsHtml = pages.length
          ? '<div class="canvas-toolbar" role="toolbar" aria-label="Studio Prototype Canvas controls">' +
              '<div class="canvas-toolbar-group">' +
                '<div class="segmented" role="group" aria-label="Canvas mode">' +
                  '<button type="button" data-canvas-mode="canvas" class="' + (!isFocus ? "active" : "") + '">Canvas</button>' +
                  '<button type="button" data-canvas-mode="focus" class="' + (isFocus ? "active" : "") + '">Focus</button>' +
                '</div>' +
                (devTypesPresent.length > 1
                  ? ["ALL"].concat(devTypesPresent).map((d) => {
                      const act = selectedDesignDevice === d;
                      return '<button type="button" class="design-filter-btn ' + (act ? "active" : "") + '" data-design-device="' + d + '" aria-pressed="' + (act ? "true" : "false") + '">' +
                        esc(d + " (" + devCounts[d] + ")") +
                      '</button>';
                    }).join("")
                  : '<span class="ref-txt" style="margin-left:4px;">' + esc(pages.length + " screen" + (pages.length === 1 ? "" : "s")) + '</span>') +
              '</div>' +
              '<div class="canvas-toolbar-group">' +
                '<div class="segmented" role="group" aria-label="Viewport preset">' +
                  ["AUTO", "1440", "768", "390"].map((vp) => {
                    const lbl = vp === "AUTO" ? "Auto" : (vp === "1440" ? "Desktop" : vp === "768" ? "Tablet" : "Mobile");
                    return '<button type="button" data-vp-preset="' + vp + '" class="' + (designViewportPreset === vp ? "active" : "") + '">' + lbl + '</button>';
                  }).join("") +
                '</div>' +
                (isFocus
                  ? '<button type="button" class="btn-sm" id="focusPrevBtn"' + (designFocusIndex <= 0 ? ' disabled' : '') + '>&larr; Prev</button>' +
                    '<span class="ref-txt">' + (filteredPages.length ? (designFocusIndex + 1) + " / " + filteredPages.length : "0 / 0") + '</span>' +
                    '<button type="button" class="btn-sm" id="focusNextBtn"' + (designFocusIndex >= filteredPages.length - 1 ? ' disabled' : '') + '>Next &rarr;</button>'
                  : '') +
              '</div>' +
            '</div>'
          : '';

        if (designFocusIndex >= filteredPages.length) designFocusIndex = 0;
        const visiblePages = isFocus && filteredPages.length > 0
          ? [filteredPages[designFocusIndex]]
          : filteredPages;

        if (!isFocus && visiblePages.length > 0 && !visiblePages.some((p) => p.id === selectedProtoId)) {
          selectedProtoId = "";
        }

        const protoPosKey = "fullstack-studio-proto-pos::" + PROJECT_KEY;
        const loadProtoOffsets = () => {
          try {
            const raw = JSON.parse(localStorage.getItem(protoPosKey) || "{}");
            return raw && typeof raw === "object" ? raw : {};
          } catch { return {}; }
        };
        const saveProtoOffsets = (map) => {
          try { localStorage.setItem(protoPosKey, JSON.stringify(map)); } catch {}
        };
        const protoOffsets = loadProtoOffsets();

        const focusNavHtml = isFocus && filteredPages.length > 1
          ? '<div class="canvas-toolbar-group" style="margin-bottom:10px;">' +
              filteredPages.map((fp, fi) => '<button type="button" class="design-filter-btn ' + (fi === designFocusIndex ? "active" : "") + '" data-focus-idx="' + fi + '">' + esc(fp.title || fp.id) + '</button>').join("") +
            '</div>'
          : '';

        const getScreenMetrics = (p) => {
          const rawDev = String(p.deviceType || "MOBILE").toUpperCase();
          const dev = designViewportPreset === "1440"
            ? "DESKTOP"
            : (designViewportPreset === "768" ? "TABLET" : (designViewportPreset === "390" ? "MOBILE" : rawDev));
          const w = designViewportPreset !== "AUTO"
            ? Number(designViewportPreset)
            : (Number(p.width) || (dev === "DESKTOP" ? 1440 : (dev === "TABLET" ? 768 : 390)));
          const h = Number(p.height) || (dev === "DESKTOP" ? 900 : (dev === "TABLET" ? 1024 : 844));
          const artScale = dev === "DESKTOP" ? 0.5 : (dev === "TABLET" ? 0.58 : 0.72);
          return { dev, w, h, artScale };
        };

        const minimapHtml = visiblePages.length > 0
          ? '<div class="proto-minimap" id="protoMinimap" title="Click to jump across screens" aria-label="Canvas minimap">' +
              '<div class="proto-minimap-strip">' +
                visiblePages.map((mp) => {
                  const cls = "proto-minimap-block" + (mp.approved ? " approved" : "") + (mp.id === selectedProtoId ? " selected" : "");
                  return '<div class="' + cls + '" data-minimap-id="' + esc(mp.id) + '" title="' + esc(mp.title || mp.id) + '"></div>';
                }).join("") +
              '</div>' +
              '<div class="proto-minimap-vp" id="protoMinimapVp"></div>' +
            '</div>'
          : '';

        const cardsHtml = visiblePages.length
          ? (isFocus
              ? '<div class="proto-canvas-stage mode-focus" id="protoCanvasStage">' +
                  visiblePages.map((p) => {
                    const provLabel = p.provider === "figcraft" ? "FigCraft" : p.provider === "foldline" ? "Foldline" : p.provider === "canvas" ? "Canvas" : "Stitch";
                    const noteKey = "design:screen-" + p.id;
                    const noteLabel = provLabel + " Screen: " + (p.title || p.id) + " (" + (p.deviceType || "SCREEN") + ")";
                    const hasNote = Boolean(notes[noteKey]);
                    const isApproved = Boolean(p.approved);
                    const realIdx = designFocusIndex;
                    const m = getScreenMetrics(p);
                    const noteHtml = renderInlineNoteBlock(noteKey, noteLabel, openDesignEditors, "Write UI/UX changes for this screen...");
                    return '<div class="proto-focus-shell">' +
                      '<div class="proto-artboard-head">' +
                        '<div class="proto-artboard-meta"><div class="proto-artboard-title" style="max-width:none;">' + formatMdInline(p.title, q) + '</div><div class="ref-txt">' + esc(provLabel + " · " + m.dev + " · " + m.w + "x" + m.h) + '</div></div>' +
                        '<div class="proto-artboard-actions">' +
                          '<button type="button" class="proto-approve-btn ' + (isApproved ? "approved" : "") + '" data-approve-id="' + esc(p.id) + '" data-approved="' + (isApproved ? "1" : "0") + '" aria-pressed="' + (isApproved ? "true" : "false") + '">' + (isApproved ? "Approved" : "Approve") + '</button>' +
                          '<button type="button" class="design-note-btn ' + (hasNote || openDesignEditors.has(noteKey) ? "active" : "") + '" data-inline-toggle="' + esc(noteKey) + '">' + (hasNote ? "Edit Note" : "+ Revise Note") + '</button>' +
                          '<button type="button" class="btn-sm" data-preview-idx="' + realIdx + '">Full Preview</button>' +
                          '<button type="button" class="btn-sm" data-canvas-mode="canvas">Back to Canvas</button>' +
                        '</div>' +
                      '</div>' +
                      (noteHtml ? '<div class="proto-artboard-notes">' + noteHtml + '</div>' : '') +
                      '<div class="proto-focus-frame" data-design-slot="0" data-focus-slot="1"></div>' +
                    '</div>';
                  }).join("") +
                '</div>'
              : '<div class="proto-canvas-stage mode-canvas ' + (protoCanvasTool === "hand" ? "tool-hand" : "tool-select") + '" id="protoCanvasStage">' +
                  '<div class="proto-canvas-inner" id="protoCanvasInner" style="transform:translate(' + protoCanvasState.panX + 'px,' + protoCanvasState.panY + 'px) scale(' + protoCanvasState.zoom.toFixed(3) + ');">' +
                    visiblePages.map((p, idx) => {
                      const provLabel = p.provider === "figcraft" ? "FigCraft" : p.provider === "foldline" ? "Foldline" : p.provider === "canvas" ? "Canvas" : "Stitch";
                      const noteKey = "design:screen-" + p.id;
                      const noteLabel = provLabel + " Screen: " + (p.title || p.id) + " (" + (p.deviceType || "SCREEN") + ")";
                      const hasNote = Boolean(notes[noteKey]);
                      const isApproved = Boolean(p.approved);
                      const isSelected = p.id === selectedProtoId;
                      const m = getScreenMetrics(p);
                      const isNoteOpen = openDesignEditors.has(noteKey);
                      const noteHtml = isNoteOpen ? renderInlineNoteBlock(noteKey, noteLabel, openDesignEditors, "Write UI/UX changes for this screen...") : "";
                      const fw = Math.round(m.w * m.artScale);
                      const fh = Math.round(m.h * m.artScale);
                      const off = protoOffsets[p.id] && Number.isFinite(protoOffsets[p.id].x) && Number.isFinite(protoOffsets[p.id].y)
                        ? protoOffsets[p.id]
                        : { x: 0, y: 0 };
                      const dotCls = "proto-artboard-dot" + (isApproved ? " approved" : (hasNote ? " has-note" : ""));
                      return '<article class="proto-artboard' + (isSelected ? " selected" : "") + '" data-artboard-id="' + esc(p.id) + '" data-artboard-idx="' + idx + '" style="transform:translate(' + off.x + 'px,' + off.y + 'px);">' +
                        '<div class="proto-artboard-actions-float" role="toolbar" aria-label="Screen actions">' +
                          '<button type="button" class="proto-approve-btn ' + (isApproved ? "approved" : "") + '" data-approve-id="' + esc(p.id) + '" data-approved="' + (isApproved ? "1" : "0") + '" aria-pressed="' + (isApproved ? "true" : "false") + '">' + (isApproved ? "Approved" : "Approve") + '</button>' +
                          '<button type="button" class="design-note-btn ' + (hasNote || isNoteOpen ? "active" : "") + '" data-inline-toggle="' + esc(noteKey) + '">' + (hasNote ? "Note" : "+ Note") + '</button>' +
                          '<button type="button" class="btn-sm" data-focus-open="' + idx + '">Focus</button>' +
                          '<button type="button" class="btn-sm primary" data-preview-idx="' + idx + '">Full</button>' +
                        '</div>' +
                        '<div class="proto-artboard-label" data-drag-handle="' + esc(p.id) + '" title="' + esc(p.title || p.id) + '">' +
                          '<span class="' + dotCls + '" data-dot-id="' + esc(p.id) + '" aria-hidden="true"></span>' +
                          '<span>' + formatMdInline(p.title, q) + '</span>' +
                        '</div>' +
                        (noteHtml ? '<div class="proto-artboard-notes" style="max-width:' + fw + 'px;">' + noteHtml + '</div>' : '') +
                        '<div class="proto-artboard-frame" data-design-slot="' + idx + '" data-focus-dbl="' + idx + '" style="width:' + fw + 'px;height:' + fh + 'px;" title="Click to select · Double-click to focus"></div>' +
                      '</article>';
                    }).join("") +
                  '</div>' +
                  '<div class="zoom-controls" aria-label="Canvas zoom controls">' +
                    '<button type="button" id="canvasZoomInBtn" title="Zoom in (+)" aria-label="Zoom in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
                    '<button type="button" id="canvasZoomOutBtn" title="Zoom out (-)" aria-label="Zoom out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button>' +
                    '<button type="button" id="canvasZoomFitBtn" title="Fit all screens" aria-label="Fit to screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/></svg></button>' +
                    '<button type="button" class="align-btn" id="canvasAutoAlignBtn" title="Auto Align: Reset screen positions" aria-label="Auto Align"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg></button>' +
                  '</div>' +
                  '<div class="proto-zoom-pill" id="canvasZoomLbl">' + Math.round(protoCanvasState.zoom * 100) + '%</div>' +
                  '<div class="proto-tool-dock" role="toolbar" aria-label="Canvas tools">' +
                    '<button type="button" class="proto-tool-btn' + (protoCanvasTool === "select" ? " active" : "") + '" data-proto-tool="select" title="Select and move screens" aria-label="Select tool" aria-pressed="' + (protoCanvasTool === "select" ? "true" : "false") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l14 9-6.5 1.8L9 20 5 3z"/></svg></button>' +
                    '<button type="button" class="proto-tool-btn' + (protoCanvasTool === "hand" ? " active" : "") + '" data-proto-tool="hand" title="Hand tool (pan canvas)" aria-label="Hand tool" aria-pressed="' + (protoCanvasTool === "hand" ? "true" : "false") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8l-1.6-1.6a2 2 0 0 0-2.8 2.8L7 20.6A4 4 0 0 0 9.8 22H16a4 4 0 0 0 4-4v-5a2 2 0 0 0-2-2z"/></svg></button>' +
                    '<span class="proto-tool-sep" aria-hidden="true"></span>' +
                    '<button type="button" class="proto-tool-btn" id="dockNoteBtn" title="Add or edit revision note" aria-label="Revision note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>Note</span></button>' +
                    '<button type="button" class="proto-tool-btn" id="dockFocusBtn" title="Open interactive Focus mode" aria-label="Focus mode"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg><span>Focus</span></button>' +
                    '<button type="button" class="proto-tool-btn" id="dockFullBtn" title="Open Full Preview modal" aria-label="Full preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>Full</span></button>' +
                  '</div>' +
                  minimapHtml +
                '</div>')
          : (pages.length
              ? '<div class="drawer-box">No prototype screens match the active filter.</div>'
              : renderEmptyGuideCard(
                  "No Stage 2A Prototypes Yet",
                  "Build local HTML prototypes in .studio/prototypes/ (optionally accelerated with Foldline MCP DESIGN.md & reference templates), or use FigCraft / Stitch as optional alternatives.",
                  "Please run node studio.mjs design --sync-tokens --compact, generate screen HTML prototypes inside .studio/prototypes/ linked to tokens.css (using Foldline MCP reference templates if available), and run node studio.mjs board."
                ));

        container.innerHTML = headerHtml + syncBannerHtml + filterButtonsHtml + focusNavHtml + cardsHtml;

        visiblePages.forEach((p, idx) => {
          const slot = container.querySelector('[data-design-slot="' + idx + '"]');
          if (!slot) return;
          const m = getScreenMetrics(p);
          if (p.html) {
            const iframe = document.createElement("iframe");
            iframe.setAttribute("sandbox", "allow-scripts");
            iframe.setAttribute("loading", isFocus ? "eager" : "lazy");
            iframe.setAttribute("title", (p.title || p.id || "Screen") + " preview");
            iframe.setAttribute("width", String(m.w));
            iframe.setAttribute("height", String(m.h));
            if (isFocus) {
              const shellW = (slot.parentElement && slot.parentElement.clientWidth) || (container.clientWidth - 48) || 1200;
              const availW = Math.max(320, shellW - 8);
              const fScale = m.w > availW ? availW / m.w : 1;
              const fh = Math.max(760, m.h);
              slot.style.width = Math.round(m.w * fScale) + "px";
              slot.style.height = Math.round(fh * fScale) + "px";
              iframe.className = "proto-focus-iframe";
              iframe.style.width = m.w + "px";
              iframe.style.height = fh + "px";
              iframe.style.transform = "scale(" + fScale.toFixed(3) + ")";
            } else {
              iframe.className = "design-iframe-scaler";
              iframe.dataset.designWidth = String(m.w);
              iframe.dataset.deviceType = m.dev;
              iframe.style.width = m.w + "px";
              iframe.style.height = m.h + "px";
              iframe.style.transform = "scale(" + m.artScale.toFixed(3) + ")";
            }
            iframe.srcdoc = p.html;
            slot.appendChild(iframe);
          } else if (p.imagePath) {
            const img = document.createElement("img");
            img.className = "design-preview-img";
            img.src = p.imagePath;
            img.alt = p.title || "Screen preview";
            img.setAttribute("width", String(m.w));
            img.setAttribute("height", String(m.h));
            slot.appendChild(img);
          } else {
            const targetDir = p.provider === "figcraft" ? ".figcraft/designs/" : (p.provider === "stitch" ? ".stitch/designs/" : ".studio/prototypes/");
            slot.innerHTML = '<div class="design-empty-preview"><strong>' + esc(p.title) + '</strong><span>Prototype preview has not been exported to ' + targetDir + ' yet.</span></div>';
          }
        });

        const stageEl = document.getElementById("protoCanvasStage");
        const innerEl = document.getElementById("protoCanvasInner");
        const zoomLbl = document.getElementById("canvasZoomLbl");
        const minimapEl = document.getElementById("protoMinimap");
        const minimapVpEl = document.getElementById("protoMinimapVp");

        const updateProtoMinimap = () => {
          if (!minimapEl || !minimapVpEl || !stageEl || !innerEl) return;
          const mw = minimapEl.clientWidth || 164;
          const sw = Math.max(1, innerEl.offsetWidth || innerEl.scrollWidth || 1200);
          const vw = stageEl.clientWidth || 1000;
          const visLeft = (-protoCanvasState.panX) / protoCanvasState.zoom;
          const visWidth = vw / protoCanvasState.zoom;
          const ratio = (mw - 12) / sw;
          const leftPx = Math.max(4, Math.min(mw - 14, 6 + visLeft * ratio));
          const widthPx = Math.max(14, Math.min(mw - leftPx - 4, visWidth * ratio));
          minimapVpEl.style.left = leftPx.toFixed(1) + "px";
          minimapVpEl.style.width = widthPx.toFixed(1) + "px";
          minimapEl.querySelectorAll("[data-minimap-id]").forEach((b) => {
            b.classList.toggle("selected", b.dataset.minimapId === selectedProtoId);
          });
        };

        const selectArtboard = (id) => {
          selectedProtoId = id || "";
          if (innerEl) {
            innerEl.querySelectorAll(".proto-artboard").forEach((el) => {
              el.classList.toggle("selected", el.dataset.artboardId === selectedProtoId);
            });
          }
          updateProtoMinimap();
        };

        const applyProtoTransform = () => {
          if (innerEl) {
            innerEl.style.transform = "translate(" + protoCanvasState.panX.toFixed(1) + "px," + protoCanvasState.panY.toFixed(1) + "px) scale(" + protoCanvasState.zoom.toFixed(3) + ")";
          }
          if (zoomLbl) zoomLbl.textContent = Math.round(protoCanvasState.zoom * 100) + "%";
          designCanvasZoom = protoCanvasState.zoom;
          updateProtoMinimap();
        };

        const fitProtoCanvas = (fitEntireStrip = false) => {
          if (!stageEl || !innerEl) return;
          const vw = stageEl.clientWidth || 1000;
          const vh = stageEl.clientHeight || 640;
          const sw = innerEl.offsetWidth || innerEl.scrollWidth || 1200;
          const sh = innerEl.offsetHeight || innerEl.scrollHeight || 800;
          if (!fitEntireStrip && sw > vw * 2.5) {
            const z = Math.min(0.85, Math.max(0.42, (vh - 140) / sh));
            protoCanvasState.zoom = +z.toFixed(3);
            protoCanvasState.panX = 48;
            protoCanvasState.panY = Math.max(12, Math.round((vh - sh * protoCanvasState.zoom) / 2));
          } else {
            const z = Math.min(1, Math.max(0.18, Math.min((vw - 64) / sw, (vh - 64) / sh)));
            protoCanvasState.zoom = +z.toFixed(3);
            protoCanvasState.panX = Math.round((vw - sw * protoCanvasState.zoom) / 2);
            protoCanvasState.panY = Math.max(12, Math.round((vh - sh * protoCanvasState.zoom) / 2));
          }
          protoCanvasState.initialized = true;
          applyProtoTransform();
        };

        const getSelectedIndex = () => {
          if (!filteredPages.length) return -1;
          const found = filteredPages.findIndex((fp) => fp.id === selectedProtoId);
          return found >= 0 ? found : 0;
        };

        if (!isFocus && stageEl && innerEl) {
          let dragMode = "";
          let dragArtboardEl = null;
          let dragArtboardId = "";
          let dragStartX = 0;
          let dragStartY = 0;
          let startPanX = 0;
          let startPanY = 0;
          let startOffX = 0;
          let startOffY = 0;

          stageEl.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            if (e.target.closest("button, a, input, select, textarea, .proto-artboard-notes, .zoom-controls, .proto-tool-dock, .proto-minimap")) return;
            const artEl = e.target.closest(".proto-artboard");
            if (artEl) {
              selectArtboard(artEl.dataset.artboardId || "");
            } else {
              selectArtboard("");
            }
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            if (protoCanvasTool === "select" && artEl) {
              dragMode = "artboard";
              dragArtboardEl = artEl;
              dragArtboardId = artEl.dataset.artboardId || "";
              const curOff = protoOffsets[dragArtboardId] || { x: 0, y: 0 };
              startOffX = Number(curOff.x) || 0;
              startOffY = Number(curOff.y) || 0;
            } else {
              dragMode = "pan";
              startPanX = protoCanvasState.panX;
              startPanY = protoCanvasState.panY;
            }
            stageEl.classList.add("dragging");
            try { stageEl.setPointerCapture(e.pointerId); } catch {}
          });
          stageEl.addEventListener("pointermove", (e) => {
            if (!dragMode) return;
            const dx = e.clientX - dragStartX;
            const dy = e.clientY - dragStartY;
            if (dragMode === "artboard" && dragArtboardEl && dragArtboardId) {
              const nx = Math.round(startOffX + dx / protoCanvasState.zoom);
              const ny = Math.round(startOffY + dy / protoCanvasState.zoom);
              protoOffsets[dragArtboardId] = { x: nx, y: ny };
              dragArtboardEl.style.transform = "translate(" + nx + "px," + ny + "px)";
            } else if (dragMode === "pan") {
              protoCanvasState.panX = startPanX + dx;
              protoCanvasState.panY = startPanY + dy;
              applyProtoTransform();
            }
          });
          const endDrag = (e) => {
            if (!dragMode) return;
            if (dragMode === "artboard" && dragArtboardId) {
              saveProtoOffsets(protoOffsets);
            }
            dragMode = "";
            dragArtboardEl = null;
            dragArtboardId = "";
            stageEl.classList.remove("dragging");
            try { stageEl.releasePointerCapture(e.pointerId); } catch {}
          };
          stageEl.addEventListener("pointerup", endDrag);
          stageEl.addEventListener("pointercancel", endDrag);

          stageEl.addEventListener("wheel", (e) => {
            e.preventDefault();
            const rect = stageEl.getBoundingClientRect();
            const cx = e.clientX - rect.left;
            const cy = e.clientY - rect.top;
            const prevZ = protoCanvasState.zoom;
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            const nextZ = Math.min(2, Math.max(0.18, +(prevZ * factor).toFixed(3)));
            if (nextZ === prevZ) return;
            const ratio = nextZ / prevZ;
            protoCanvasState.panX = cx - (cx - protoCanvasState.panX) * ratio;
            protoCanvasState.panY = cy - (cy - protoCanvasState.panY) * ratio;
            protoCanvasState.zoom = nextZ;
            protoCanvasState.initialized = true;
            applyProtoTransform();
          }, { passive: false });

          if (minimapEl) {
            minimapEl.addEventListener("click", (e) => {
              const rect = minimapEl.getBoundingClientRect();
              const frac = Math.max(0, Math.min(1, (e.clientX - rect.left - 6) / Math.max(1, rect.width - 12)));
              const sw = innerEl.offsetWidth || innerEl.scrollWidth || 1200;
              const vw = stageEl.clientWidth || 1000;
              protoCanvasState.panX = Math.round(vw / 2 - frac * sw * protoCanvasState.zoom);
              protoCanvasState.initialized = true;
              applyProtoTransform();
            });
          }

          if (!protoCanvasState.initialized) {
            requestAnimationFrame(() => fitProtoCanvas(false));
          } else {
            requestAnimationFrame(updateProtoMinimap);
          }
        }

        container.querySelectorAll("[data-proto-tool]").forEach((btn) => {
          btn.addEventListener("click", () => {
            protoCanvasTool = btn.dataset.protoTool === "hand" ? "hand" : "select";
            if (stageEl) {
              stageEl.classList.toggle("tool-hand", protoCanvasTool === "hand");
              stageEl.classList.toggle("tool-select", protoCanvasTool === "select");
            }
            container.querySelectorAll("[data-proto-tool]").forEach((b) => {
              const act = b.dataset.protoTool === protoCanvasTool;
              b.classList.toggle("active", act);
              b.setAttribute("aria-pressed", act ? "true" : "false");
            });
          });
        });

        const dockNoteBtn = document.getElementById("dockNoteBtn");
        if (dockNoteBtn) {
          dockNoteBtn.addEventListener("click", () => {
            const si = getSelectedIndex();
            if (si < 0) return;
            const p = filteredPages[si];
            selectedProtoId = p.id;
            const nk = "design:screen-" + p.id;
            if (openDesignEditors.has(nk)) openDesignEditors.delete(nk);
            else openDesignEditors.add(nk);
            renderDesignView();
          });
        }
        const dockFocusBtn = document.getElementById("dockFocusBtn");
        if (dockFocusBtn) {
          dockFocusBtn.addEventListener("click", () => {
            const si = getSelectedIndex();
            if (si < 0) return;
            designFocusIndex = si;
            designCanvasMode = "focus";
            renderDesignView();
          });
        }
        const dockFullBtn = document.getElementById("dockFullBtn");
        if (dockFullBtn) {
          dockFullBtn.addEventListener("click", () => {
            const si = getSelectedIndex();
            if (si < 0) return;
            openDesignModal(filteredPages[si], filteredPages, si);
          });
        }

        container.querySelectorAll("[data-focus-open]").forEach((btn) => {
          btn.addEventListener("click", () => {
            designFocusIndex = Number(btn.dataset.focusOpen) || 0;
            designCanvasMode = "focus";
            renderDesignView();
          });
        });
        container.querySelectorAll("[data-focus-dbl]").forEach((el) => {
          el.addEventListener("dblclick", () => {
            designFocusIndex = Number(el.dataset.focusDbl) || 0;
            designCanvasMode = "focus";
            renderDesignView();
          });
        });

        container.querySelectorAll("[data-canvas-mode]").forEach((btn) => {
          btn.addEventListener("click", () => {
            designCanvasMode = btn.dataset.canvasMode === "focus" ? "focus" : "canvas";
            renderDesignView();
          });
        });
        container.querySelectorAll("[data-vp-preset]").forEach((btn) => {
          btn.addEventListener("click", () => {
            designViewportPreset = btn.dataset.vpPreset || "AUTO";
            protoCanvasState.initialized = false;
            renderDesignView();
          });
        });
        container.querySelectorAll("[data-focus-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            designFocusIndex = Number(btn.dataset.focusIdx) || 0;
            renderDesignView();
          });
        });
        const fpBtn = document.getElementById("focusPrevBtn");
        if (fpBtn) fpBtn.addEventListener("click", () => { if (designFocusIndex > 0) { designFocusIndex--; renderDesignView(); } });
        const fnBtn = document.getElementById("focusNextBtn");
        if (fnBtn) fnBtn.addEventListener("click", () => { if (designFocusIndex < filteredPages.length - 1) { designFocusIndex++; renderDesignView(); } });
        const zOut = document.getElementById("canvasZoomOutBtn");
        if (zOut) zOut.addEventListener("click", () => { protoCanvasState.zoom = Math.max(0.18, +(protoCanvasState.zoom - 0.1).toFixed(3)); applyProtoTransform(); });
        const zIn = document.getElementById("canvasZoomInBtn");
        if (zIn) zIn.addEventListener("click", () => { protoCanvasState.zoom = Math.min(2, +(protoCanvasState.zoom + 0.1).toFixed(3)); applyProtoTransform(); });
        const zFit = document.getElementById("canvasZoomFitBtn");
        if (zFit) zFit.addEventListener("click", () => { fitProtoCanvas(true); });
        const zAlign = document.getElementById("canvasAutoAlignBtn");
        if (zAlign) {
          zAlign.addEventListener("click", () => {
            try { localStorage.removeItem(protoPosKey); } catch {}
            Object.keys(protoOffsets).forEach((k) => delete protoOffsets[k]);
            if (innerEl) {
              innerEl.querySelectorAll(".proto-artboard").forEach((el) => {
                el.style.transform = "translate(0px,0px)";
              });
            }
            fitProtoCanvas(false);
            announce("Canvas screens auto-aligned.");
          });
        }
        container.querySelectorAll("[data-approve-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.approveId;
            const nextVal = btn.dataset.approved !== "1";
            if (!isLiveHttpWatch()) {
              announce("Run node studio.mjs design --" + (nextVal ? "approve" : "unapprove") + "-screen " + id + " (or open via live watch server).");
              return;
            }
            fetch("/api/prototypes/approve", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ screenId: id, approved: nextVal, hash: DATA.designPages.find(p=>p.id===id)?.contentHash }),
            })
              .then((r) => r.json())
              .then((res) => {
                if (res && res.ok) {
                  btn.dataset.approved = nextVal ? "1" : "0";
                  btn.textContent = nextVal ? "Approved" : "Approve";
                  btn.classList.toggle("approved", nextVal);
                  btn.setAttribute("aria-pressed", nextVal ? "true" : "false");
                  const dp = (DATA.designPages || []).find((x) => x.id === id);
                  if (dp) dp.approved = nextVal;
                  const dotEl = container.querySelector('[data-dot-id="' + cssEscapeAttr(id) + '"]');
                  if (dotEl) dotEl.classList.toggle("approved", nextVal);
                  const mbEl = container.querySelector('[data-minimap-id="' + cssEscapeAttr(id) + '"]');
                  if (mbEl) mbEl.classList.toggle("approved", nextVal);
                  announce("Screen '" + id + "' marked " + (nextVal ? "approved." : "unapproved."));
                }
              })
              .catch(() => announce("Failed to update screen approval."));
          });
        });

        container.querySelectorAll("[data-design-device]").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedDesignDevice = btn.dataset.designDevice || "ALL";
            designFocusIndex = 0;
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
        bindInlineNoteActions(container, openDesignEditors, renderDesignView, "(Please revise this design screen)");
      }

      const canvasPushBtn = document.getElementById("copyCanvasPushBtn");
      if (canvasPushBtn) {
        canvasPushBtn.addEventListener("click", () => {
          copyText("Please verify DESIGN.md with node studio.mjs design --check --strict, run node studio.mjs design --sync-tokens --compact, build local HTML prototypes in .studio/prototypes/ linked to tokens.css (using Foldline MCP reference templates or live backgrounds honoring prefers-reduced-motion when available), and run node studio.mjs board.", canvasPushBtn);
        });
      }

      const dlBtn = document.getElementById("copyStitchDownloadBtn");
      if (dlBtn && ds && ds.missingScreens) {
        dlBtn.addEventListener("click", () => {
          const fcMissing = ds.missingScreens.filter((m) => m.provider === "figcraft");
          const stMissing = ds.missingScreens.filter((m) => m.provider !== "figcraft");
          const parts = [];
          if (fcMissing.length) {
            parts.push("export missing FigCraft screens via FigCraft MCP export into .figcraft/designs/ for: " + fcMissing.map((m) => m.title + " (" + m.id + ")").join(", "));
          }
          if (stMissing.length) {
            parts.push("download missing Stitch screen HTML files into .stitch/designs/ via Stitch MCP download_file for: " + stMissing.map((m) => m.title + " (" + m.id + ")").join(", "));
          }
          copyText("Please " + parts.join(" and ") + ", then run node studio.mjs board.", dlBtn);
        });
      }
      const fcPushBtn = document.getElementById("copyFigcraftPushBtn");
      if (fcPushBtn) {
        fcPushBtn.addEventListener("click", () => {
          copyText("Please verify DESIGN.md with node studio.mjs design --check --strict, open or save a local FigCraft document in .figcraft/<project>.figcraft via FigCraft MCP (open_file / save_file), configure tokens (design.configure) and add design rules as a Markdown document layer (design_documents), build reusable components and screen frames matching DESIGN.md, run design.audit + design.fix, export each screen PNG to .figcraft/designs/<screen>.png, update .figcraft/metadata.json, and run node studio.mjs board.", fcPushBtn);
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
          renderSidebarToc();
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
        return part.split(/(&(?:#\\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);)/g).map((seg) => {
          if (!seg || seg.charAt(0) === "&") return seg;
          return seg.replace(re, '<mark class="doc-hl">$1</mark>');
        }).join("");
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
          out.push('<div class="table-scroll"><table><thead><tr>' + headers.map((h) => "<th>" + formatMdInline(h, hq) + "</th>").join("") + "</tr></thead><tbody>");
          i += 2;
          while (i < lines.length && lines[i].trim().startsWith("|")) {
            const cells = parseTableCells(lines[i]);
            out.push("<tr>" + headers.map((_, ci) => "<td>" + formatMdInline(cells[ci] || "", hq) + "</td>").join("") + "</tr>");
            i++;
          }
          i--;
          out.push("</tbody></table></div>");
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
          const tag = h1 ? "h2" : h2 ? "h2" : h3 ? "h3" : "h4";
          const txt = (h1 || h2 || h3 || h4)[1];
          out.push("<" + tag + ">" + formatMdInline(txt, hq) + "</" + tag + ">");
          continue;
        }

        const taskMatch = /^\\s*[-*]\\s+\\[([ xX])\\]\\s+(.+)$/.exec(raw);
        if (taskMatch) {
          if (listMode !== "task") { closeList(); out.push('<ul class="task-list">'); listMode = "task"; }
          const checked = taskMatch[1].toLowerCase() === "x";
          out.push('<li class="task-item"><span class="md-check' + (checked ? ' checked' : '') + '" aria-label="' + (checked ? 'Completed' : 'Pending') + '">' + (checked ? '&#10003;' : '&nbsp;') + '</span><span>' + formatMdInline(taskMatch[2], hq) + '</span></li>');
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
      const savedNotes = loadNotes();
      const hasSaved = Boolean(savedNotes[noteKey]);
      const val = getNoteText(noteKey);
      const isOpen = openSet.has(noteKey);
      let html = "";
      if (hasSaved && !isOpen) {
        html += '<div class="prd-saved-note"><strong>Revision Note:</strong> ' + esc(savedNotes[noteKey].text) + '</div>';
      }
      if (isOpen) {
        html += '<div class="prd-inline-note-editor" data-inline-editor="' + esc(noteKey) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
            '<strong>Revision Note: ' + esc(noteLabel) + '</strong>' +
            '<span class="gate-tag note">' + (hasSaved ? "Saved" : "Draft") + '</span>' +
          '</div>' +
          '<textarea class="prd-note-input" data-inline-input="' + esc(noteKey) + '" aria-label="Revision note for ' + esc(noteLabel) + '" placeholder="' + esc(placeholder || "Write your revision instructions for AI...") + '">' + esc(val) + '</textarea>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
            '<button type="button" class="btn-sm primary" data-inline-save="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Save Note</button>' +
            '<button type="button" class="btn-sm" data-inline-copy="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Copy Revision for AI</button>' +
            (hasSaved ? '<button type="button" class="btn-sm" data-inline-del="' + esc(noteKey) + '" data-inline-label="' + esc(noteLabel) + '">Delete</button>' : '') +
            '<button type="button" class="btn-sm" data-inline-close="' + esc(noteKey) + '">Close</button>' +
          '</div>' +
        '</div>';
      }
      return html;
    }

    function bindInlineNoteActions(rootEl, openSet, rerenderFn, defaultCopyMsg) {
      rootEl.querySelectorAll("[data-inline-input]").forEach((inp) => {
        inp.addEventListener("input", () => {
          draftNotesMap.set(inp.dataset.inlineInput, inp.value);
        });
      });
      rootEl.querySelectorAll("[data-inline-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineToggle;
          if (openSet.has(key)) openSet.delete(key);
          else openSet.add(key);
          rerenderFn();
          const inp = rootEl.querySelector('[data-inline-input="' + cssEscapeAttr(key) + '"]');
          if (inp) inp.focus();
        });
      });
      rootEl.querySelectorAll("[data-inline-save]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineSave;
          const label = btn.dataset.inlineLabel;
          const inp = rootEl.querySelector('[data-inline-input="' + cssEscapeAttr(key) + '"]');
          saveNote(key, label, inp ? inp.value : "");
          openSet.delete(key);
          rerenderFn();
        });
      });
      rootEl.querySelectorAll("[data-inline-copy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.inlineCopy;
          const label = btn.dataset.inlineLabel;
          const inp = rootEl.querySelector('[data-inline-input="' + cssEscapeAttr(key) + '"]');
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
        const notes = loadNotes();
        const versions = Array.isArray(DATA.prdVersions) && DATA.prdVersions.length
          ? DATA.prdVersions
          : (DATA.prdMarkdown
              ? [{ versionNumber: 1, appVersion: DATA.appVersion || "1.0.0", label: "Version " + (DATA.appVersion || "1.0.0"), createdAt: DATA.updatedAt || "", summary: "Current PRD", markdown: DATA.prdMarkdown }]
              : []);
        const latestVer = versions.length ? versions[versions.length - 1] : null;
        const activeVer = selectedPrdVersionNumber
          ? (versions.find((v) => Number(v.versionNumber) === Number(selectedPrdVersionNumber)) || latestVer)
          : latestVer;
        const isViewingLatest = !activeVer || !latestVer || Number(activeVer.versionNumber) === Number(latestVer.versionNumber);
        const activeVerHasBody = Boolean(activeVer && typeof activeVer.markdown === "string" && activeVer.markdown.length > 0);
        const activePrdMd = isViewingLatest
          ? String(DATA.prdMarkdown || (activeVerHasBody ? activeVer.markdown : "") || "")
          : (activeVerHasBody
              ? String(activeVer.markdown)
              : "");

        const formatVerDate = (iso) => {
          if (!iso) return "";
          const d = new Date(iso);
          return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
        };

        const semverCounts = new Map();
        versions.forEach((v) => {
          const sv = String(v.appVersion || DATA.appVersion || "1.0.0");
          semverCounts.set(sv, (semverCounts.get(sv) || 0) + 1);
        });
        const semverSeen = new Map();
        const labelByNum = new Map();
        versions.forEach((v) => {
          const sv = String(v.appVersion || DATA.appVersion || "1.0.0");
          const revIdx = (semverSeen.get(sv) || 0) + 1;
          semverSeen.set(sv, revIdx);
          const totalForSv = semverCounts.get(sv) || 1;
          const isLat = latestVer && Number(v.versionNumber) === Number(latestVer.versionNumber);
          const lbl = totalForSv > 1
            ? "Version " + sv + " (rev " + revIdx + (isLat ? ", Latest" : "") + ")"
            : "Version " + sv + (isLat ? " (Latest)" : "");
          labelByNum.set(Number(v.versionNumber), lbl);
        });
        const orderedVersions = [...versions].reverse();

        const versionBarHtml = versions.length
          ? '<div class="prd-version-bar" role="region" aria-label="PRD version selector">' +
              '<div class="prd-version-left">' +
                '<label class="prd-version-title" for="prdVersionSelect">PRD Version</label>' +
                '<select id="prdVersionSelect" class="prd-ver-select" aria-label="Select PRD version">' +
                  orderedVersions.map((v) => {
                    const isAct = activeVer && Number(v.versionNumber) === Number(activeVer.versionNumber);
                    const lbl = labelByNum.get(Number(v.versionNumber)) || ("Version " + (v.appVersion || DATA.appVersion || "1.0.0"));
                    return '<option value="' + esc(v.versionNumber) + '"' + (isAct ? ' selected' : '') + '>' + esc(lbl) + '</option>';
                  }).join("") +
                '</select>' +
              '</div>' +
              '<div class="prd-ver-meta">' +
                (activeVer && activeVer.createdAt ? '<span>' + esc(formatVerDate(activeVer.createdAt)) + '</span>' : '') +
                (activeVer && activeVer.summary ? '<span>· ' + esc(activeVer.summary) + '</span>' : '') +
                '<button type="button" class="btn-sm' + (prdDiffOpen ? ' primary' : '') + '" id="togglePrdDiffBtn">' + (prdDiffOpen ? "Hide Diff" : "Diff") + '</button>' +
                '<button type="button" class="btn-sm' + (prdEditOpen ? ' primary' : '') + '" id="togglePrdEditBtn">' + (prdEditOpen ? "Cancel Edit" : "Edit") + '</button>' +
                (!isViewingLatest ? '<button type="button" class="btn-sm primary" id="jumpLatestPrdBtn">Back to Latest</button>' : '') +
              '</div>' +
            '</div>'
          : '';

        const prdDiffPanelHtml = prdDiffOpen
          ? '<div class="prd-diff-panel" id="prdDiffPanel">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong>PRD Diff ' + (prdDiffData ? '(' + esc(prdDiffData.from + " -> " + prdDiffData.to) + ')' : '') + '</strong>' +
                (prdDiffData ? '<span class="ref-txt">+' + esc(prdDiffData.added || 0) + ' / -' + esc(prdDiffData.removed || 0) + '</span>' : '') +
              '</div>' +
              (prdDiffData
                ? (prdDiffData.note ? '<div class="ref-txt">' + esc(prdDiffData.note) + '</div>' : '') +
                  '<div class="prd-diff-lines">' +
                    (prdDiffData.lines || []).slice(0, 400).map((ln) =>
                      '<div class="prd-diff-line ' + esc(ln.type || "same") + '">' + esc((ln.type === "add" ? "+ " : ln.type === "del" ? "- " : "  ") + (ln.text || "")) + '</div>'
                    ).join("") +
                  '</div>'
                : '<div class="ref-txt">' + (isLiveHttpWatch() ? "Loading PRD diff..." : "Static file mode: run node studio.mjs watch --open or node studio.mjs prd --diff to view live diffs.") + '</div>') +
            '</div>'
          : '';

        const prdEditPanelHtml = prdEditOpen
          ? '<div class="prd-editor-panel" id="prdEditorPanel">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong>Edit .studio/PRD.md</strong>' +
                '<div style="display:flex;gap:6px;align-items:center;">' +
                  '<button type="button" class="btn-sm primary" id="savePrdEditBtn">' + (isLiveHttpWatch() ? "Save PRD" : "Live Watch Required") + '</button>' +
                '</div>' +
              '</div>' +
              '<textarea class="prd-editor-textarea" id="prdEditTextarea" aria-label="PRD Markdown editor">' + esc(DATA.prdMarkdown || "") + '</textarea>' +
            '</div>'
          : '';

        if (!activePrdMd) {
          bodyEl.innerHTML = versionBarHtml + renderEmptyGuideCard(
            "No PRD.md Document Found Yet",
            "A 7-chapter Product Requirements Document captures business goals, scope, non-goals, and tech decisions before building.",
            "Please initialize .studio/PRD.md using node studio.mjs init and interview me chapter by chapter."
          );
          return;
        }

        const parsed = parsePrdSectionsClient(activePrdMd);
        const chk = DATA.prdCheck || null;
        const sections = parsed.sections;
        if ((!activePrdSlug || !sections.some((s) => s.slug === activePrdSlug)) && sections.length) {
          activePrdSlug = sections[0].slug;
        }

        const totalHits = q ? countPrdMatches(activePrdMd, q) : 0;
        const activeSemver = (activeVer && activeVer.appVersion) || DATA.appVersion || "1.0.0";
        const searchBarHtml = q
          ? '<div class="prd-search-bar"><span>Found <strong>' + totalHits + '</strong> match(es) in PRD Version ' + esc(activeSemver) + ' for &ldquo;' + esc(q) + '&rdquo;.</span><button type="button" class="btn-sm" id="clearPrdSearchBtn">Clear search</button></div>'
          : '';

        const secMetaMap = new Map();
        if (isViewingLatest && chk && Array.isArray(chk.sections)) {
          chk.sections.forEach((s) => secMetaMap.set(s.slug, s));
        }

        const tocItemsHtml = sections.map((sec) => {
          const noteKey = "prd:sec-" + sec.slug;
          const hasNote = Boolean(notes[noteKey]);
          const meta = secMetaMap.get(sec.slug);
          const hasWarn = Boolean(meta && (meta.placeholderCount > 0 || meta.openQuestionCount > 0 || meta.vagueCount > 0));
          const hits = q ? countPrdMatches(sec.rawTitle + "\\n" + sec.bodyMarkdown, q) : 0;
          return '<button type="button" class="prd-toc-item ' + (activePrdSlug === sec.slug ? "active" : "") + '" data-toc-slug="' + esc(sec.slug) + '">' +
            '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(sec.rawTitle) + '</span>' +
            '<span class="prd-toc-badges">' +
              (hits > 0 ? '<span class="gate-tag note">' + hits + '</span>' : '') +
              (hasWarn ? '<span class="prd-dot-warn" title="Contains placeholders, open questions, or vague criteria" aria-label="Needs PRD review"></span>' : '') +
              (hasNote ? '<span class="prd-dot-note" title="Has your revision note" aria-label="Has note"></span>' : '') +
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
                (meta && meta.openQuestionCount > 0 ? '<span class="gate-tag doing">' + meta.openQuestionCount + ' open question(s)</span>' : '') +
                (meta && meta.vagueCount > 0 ? '<span class="gate-tag doing">' + meta.vagueCount + ' vague AC(s)</span>' : '') +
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
        const metaOnlyHtml = (!isViewingLatest && !activeVerHasBody && activeVer)
          ? '<article class="doc-box"><strong>Historical Metadata Snapshot</strong><p style="margin:6px 0 0;color:var(--muted);">' +
              esc(labelByNum.get(Number(activeVer.versionNumber)) || ("Version " + (activeVer.appVersion || DATA.appVersion || "1.0.0"))) +
              ' · hash <code>' + esc(activeVer.hash || "-") + '</code>' +
              (typeof activeVer.chars === "number" ? ' · ' + esc(activeVer.chars) + ' chars' : '') +
              '. Full historical diffs are preserved in Git (<code>git log -p .studio/PRD.md</code>).</p>' +
              '<button type="button" class="btn-sm primary" id="jumpLatestPrdBodyBtn" style="margin-top:8px;">Back to Latest</button></article>'
          : '';

        const revs = Array.isArray(DATA.prdRevisions) ? DATA.prdRevisions : [];
        const revHtml = revs.length
          ? '<details class="prd-history-box"><summary style="font-weight:700;">PRD Revision Log (' + revs.length + ')</summary>' +
              '<ul style="margin:8px 0 0;padding-left:18px;color:var(--muted);">' +
                revs.slice(-15).reverse().map((r) => '<li><strong>' + esc(r.target) + '</strong> (' + esc(r.action) + '): ' + esc(r.note || r.at) + '</li>').join("") +
              '</ul></details>'
          : '';

        bodyEl.innerHTML = versionBarHtml + prdDiffPanelHtml + prdEditPanelHtml + searchBarHtml + '<div class="prd-layout">' + tocHtml + '<div class="prd-content">' + metaOnlyHtml + introHtml + sectionsHtml + emptySearchHtml + revHtml + '</div></div>';
        const diffBtn = document.getElementById("togglePrdDiffBtn");
        if (diffBtn) {
          diffBtn.addEventListener("click", () => {
            prdDiffOpen = !prdDiffOpen;
            if (prdDiffOpen && isLiveHttpWatch()) {
              fetch("/api/prd/diff")
                .then((r) => r.json())
                .then((d) => { prdDiffData = d; renderDocView("prd"); })
                .catch(() => { prdDiffData = { ok: false, from: "HEAD", to: "current", added: 0, removed: 0, note: "Failed to load diff from watch server.", lines: [] }; renderDocView("prd"); });
            }
            renderDocView("prd");
          });
        }
        const editBtn = document.getElementById("togglePrdEditBtn");
        if (editBtn) {
          editBtn.addEventListener("click", () => {
            prdEditOpen = !prdEditOpen;
            renderDocView("prd");
          });
        }
        const savePrdBtn = document.getElementById("savePrdEditBtn");
        if (savePrdBtn) {
          savePrdBtn.addEventListener("click", () => {
            if (!isLiveHttpWatch()) {
              announce("Start live watch server (node studio.mjs watch --open) to save PRD edits directly.");
              return;
            }
            const ta = document.getElementById("prdEditTextarea");
            const nextMd = ta ? ta.value : "";
            fetch("/api/prd/save", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ content: nextMd, note: "Edited inline in board.html" }),
            })
              .then((r) => r.json())
              .then((res) => {
                if (res && res.ok) {
                  DATA.prdMarkdown = nextMd;
                  prdEditOpen = false;
                  prdDiffData = null;
                  announce("Saved .studio/PRD.md (Version " + (res.appVersion || DATA.appVersion) + ").");
                  renderDocView("prd");
                } else {
                  announce("Save PRD failed: " + ((res && res.error) || "unknown error"));
                }
              })
              .catch(() => announce("Save PRD request failed."));
          });
        }
        const jumpBodyBtn = document.getElementById("jumpLatestPrdBodyBtn");
        if (jumpBodyBtn) {
          jumpBodyBtn.addEventListener("click", () => {
            selectedPrdVersionNumber = null;
            renderDocView("prd");
          });
        }

        const prdVerSelect = document.getElementById("prdVersionSelect");
        if (prdVerSelect) {
          prdVerSelect.addEventListener("change", () => {
            selectedPrdVersionNumber = Number(prdVerSelect.value);
            renderDocView("prd");
          });
        }
        const jumpLatestBtn = document.getElementById("jumpLatestPrdBtn");
        if (jumpLatestBtn) {
          jumpLatestBtn.addEventListener("click", () => {
            selectedPrdVersionNumber = null;
            renderDocView("prd");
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
        bodyEl.className = "prd-shell";
        const idxProg = DATA.indexProgress && typeof DATA.indexProgress === "object"
          ? DATA.indexProgress
          : { pendingFiles: 0, summarizedFiles: 0, coveragePct: 0 };
        const idxBannerHtml = (idxProg.pendingFiles > 0 || idxProg.summarizedFiles > 0)
          ? '<div class="prd-version-bar" role="region" aria-label="Codebase indexing progress">' +
              '<div class="prd-version-left"><span class="prd-version-title">Codebase Index</span></div>' +
              '<div class="prd-ver-meta"><span>' + esc(idxProg.summarizedFiles) + ' / ' + esc(idxProg.pendingFiles) + ' files summarized (' + esc(idxProg.coveragePct) + '%)</span></div>' +
            '</div>'
          : '';
        if (!DATA.wikiPages.length) {
          bodyEl.innerHTML = idxBannerHtml + renderEmptyGuideCard(
            "No Codebase Wiki Pages Yet",
            "Codebase Wiki explains the architecture, modules, and flows in .studio/wiki/ so both founders and engineers share context.",
            "Please scan this codebase and write overview architecture pages inside .studio/wiki/, then run node studio.mjs board."
          );
          return;
        }
        if (activeWikiIndex >= DATA.wikiPages.length) activeWikiIndex = 0;
        tabsEl.innerHTML = DATA.wikiPages.map((w, i) =>
          '<button type="button" class="' + (i === activeWikiIndex ? "active" : "") + '" data-wiki="' + i + '">' + esc(w.name) + '</button>'
        ).join("");
        tabsEl.querySelectorAll("button").forEach((b) => {
          b.addEventListener("click", () => { activeWikiIndex = Number(b.dataset.wiki); renderDocView("wiki"); });
        });
        bodyEl.innerHTML = idxBannerHtml + '<div class="doc-box">' + renderMarkdown(DATA.wikiPages[activeWikiIndex].content, { highlightQuery: q }) + '</div>';
      } else if (mode === "adr") {
        bodyEl.className = "prd-shell";
        const adrDocs = DATA.adrDocs && Array.isArray(DATA.adrDocs.records) ? DATA.adrDocs : { indexMarkdown: "", records: [] };
        const records = adrDocs.records || [];
        if (!records.length && !adrDocs.indexMarkdown) {
          bodyEl.innerHTML = renderEmptyGuideCard(
            "No Architecture Decision Records (ADRs) Yet",
            "ADRs capture why core technical decisions (database engine, auth model, hosting, frameworks) were selected and their trade-offs.",
            "Please initialize ADRs using node studio.mjs adr --init and record our Stage 1 technical choices."
          );
          return;
        }
        const adrTabs = [];
        if (adrDocs.indexMarkdown) adrTabs.push({ title: "ADR Index", content: adrDocs.indexMarkdown });
        records.forEach((r) => adrTabs.push({ title: r.id + ": " + r.title, content: r.content || ("# " + r.id + ": " + r.title) }));
        if (activeWikiIndex >= adrTabs.length) activeWikiIndex = 0;
        tabsEl.innerHTML = adrTabs.map((a, i) =>
          '<button type="button" class="' + (i === activeWikiIndex ? "active" : "") + '" data-adr-tab="' + i + '">' + esc(a.title) + '</button>'
        ).join("");
        tabsEl.querySelectorAll("button[data-adr-tab]").forEach((b) => {
          b.addEventListener("click", () => { activeWikiIndex = Number(b.dataset.adrTab); renderDocView("adr"); });
        });
        bodyEl.innerHTML = '<div class="doc-box">' + renderMarkdown(adrTabs[activeWikiIndex].content, { highlightQuery: q }) + '</div>';
      } else if (mode === "governance") {
        bodyEl.className = "prd-shell";
        const govTabs = [];
        govTabs.push({ title: "Verification & Traceability", kind: "verification" });
        if (DATA.reviewsMd) govTabs.push({ title: "Behavioral Reviews", content: DATA.reviewsMd });
        if (DATA.scopeMd) govTabs.push({ title: "Scope Contract & CR-xx", content: DATA.scopeMd });
        if (DATA.governanceMd) govTabs.push({ title: "Checklists & Gates", content: DATA.governanceMd });
        if (DATA.handoffMd) govTabs.push({ title: "Session Handoffs", content: DATA.handoffMd });
        if (activeWikiIndex >= govTabs.length) activeWikiIndex = 0;
        tabsEl.innerHTML = govTabs.map((g, i) =>
          '<button type="button" class="' + (i === activeWikiIndex ? "active" : "") + '" data-gov-tab="' + i + '">' + esc(g.title) + '</button>'
        ).join("");
        tabsEl.querySelectorAll("button[data-gov-tab]").forEach((b) => {
          b.addEventListener("click", () => { activeWikiIndex = Number(b.dataset.govTab); renderDocView("governance"); });
        });
        const curTab = govTabs[activeWikiIndex];
        if (curTab && curTab.kind === "verification") {
          const ca = DATA.convergeAudit || { ok: true, checkedDoneTasks: 0, gaps: [], testExecutionSummary: {} };
          const te = ca.testExecutionSummary || { executed: 0, reported: 0, skipped: 0, legacy: 0, missing: 0 };
          const br = DATA.behavioralReviewSummary || { hasReviews: false, total: 0, countsByStatus: {}, criticalOpen: [], activeExceptions: [], unreviewedRequirements: [] };
          const tr = DATA.traceabilityReport || { requirementsTotal: 0, requirementsWithoutTasks: [], requirementsWithoutEvidence: [], requirementsInferredOnly: [], tasksWithoutRequirements: [], brokenOrUnknownRefs: { unknownRequirementRefs: [], missingTestRefFiles: [] }, requirements: [] };
          const rd = DATA.readinessSummary || { totalEvaluated: 0, counts: {} };
          const sa = DATA.scopeAuditSummary || { checkedTasks: 0, violations: [], undeclared: [], unverifiable: [], overridden: [] };
          const brText = !br.hasReviews
            ? "Not reviewed yet (artifact checks do not prove acceptance criteria)"
            : (br.total + " attestation(s) · satisfied=" + (br.countsByStatus.satisfied || 0) + ", unreviewed critical=" + (br.unreviewedCritical || []).length + ", critical open=" + (br.criticalOpen || []).length);

          bodyEl.innerHTML =
            '<div class="doc-box" style="display:grid;gap:14px;">' +
              '<div><h2 style="margin:0 0 6px;">Verification, Traceability &amp; Scope Summary</h2>' +
              '<p style="margin:0;color:var(--muted);font-size:13px;">Artifact/metadata checks verify file presence and recorded metadata only. Behavioral reviews are attestations, not automated proof or verified identities. Scope detection compares Git working trees and is not a filesystem sandbox.</p></div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">' +
                '<div class="drawer-box"><strong>1. Artifact Checks</strong><p style="margin:6px 0 0">' + (ca.ok ? 'Metadata Clean (' + esc(ca.checkedDoneTasks) + ' done tasks checked)' : esc(ca.gaps.length) + ' metadata gap(s) found') + '</p></div>' +
                '<div class="drawer-box"><strong>2. Behavioral Review (Attestation)</strong><p style="margin:6px 0 0">' + esc(brText) + '</p></div>' +
                '<div class="drawer-box"><strong>3. Test Evidence Breakdown</strong><p style="margin:6px 0 0">Executed: ' + esc(te.executed || 0) + ' · Reported: ' + esc(te.reported || 0) + ' · Skipped (Risk): ' + esc(te.skipped || 0) + ' · Legacy: ' + esc(te.legacy || 0) + '</p></div>' +
                '<div class="drawer-box"><strong>4. Requirement Traceability</strong><p style="margin:6px 0 0">Total Reqs: ' + esc(tr.requirementsTotal || 0) + ' · Unmapped: ' + esc((tr.requirementsWithoutTasks || []).length) + ' · No Valid Evidence: ' + esc((tr.requirementsWithoutEvidence || []).length) + ' · Broken Refs: ' + esc((tr.requirementsWithBrokenRefs || []).length) + ' · Inferred Only: ' + esc((tr.requirementsInferredOnly || []).length) + '</p></div>' +
                '<div class="drawer-box"><strong>5. Actual File Scope Check</strong><p style="margin:6px 0 0">Checked: ' + esc(sa.checkedTasks || 0) + ' · Violations: ' + esc((sa.violations || []).length) + ' · Undeclared: ' + esc((sa.undeclared || []).length) + ' · Unverifiable: ' + esc((sa.unverifiable || []).length) + '</p></div>' +
                '<div class="drawer-box"><strong>6. Definition of Ready &amp; Exceptions</strong><p style="margin:6px 0 0">Active Tasks: ' + esc(rd.totalEvaluated || 0) + ' (Ready: ' + esc((rd.counts && rd.counts.ready) || 0) + ', Blocked: ' + esc((rd.counts && rd.counts.blocked) || 0) + ', Unverifiable: ' + esc((rd.counts && rd.counts.unverifiable) || 0) + ') · Active Ex: ' + esc((br.activeExceptions || []).length) + ' · Legacy/Expired: ' + esc((br.expiredExceptions || []).length + (br.legacyIncompleteExceptions || []).length) + ' · Skipped: ' + esc(te.skipped || 0) + '</p></div>' +
              '</div>' +
              (tr.requirements && tr.requirements.length
                ? '<div><h3 style="margin:6px 0;">Requirement Matrix</h3><div style="overflow-x:auto;"><table><thead><tr><th>Req ID</th><th>Critical</th><th>Tasks</th><th>Mapping</th><th>Evidence / States</th><th>Behavioral Review</th></tr></thead><tbody>' +
                    tr.requirements.map((r) =>
                      '<tr><td><code>' + esc(r.id) + '</code></td><td>' + (r.critical ? 'YES' : 'no') + '</td><td>' + esc([...r.explicitTaskRefs, ...r.inferredTaskRefs].join(', ') || 'none') + '</td><td>' + esc(r.mappingMode) + '</td><td>' + esc((r.evidenceStates && r.evidenceStates.length ? r.evidenceStates.join(', ') : (r.evidenceKinds.join(', ') || (r.testRefs.length ? r.testRefs.join(', ') : 'none')))) + '</td><td>' + esc(r.reviewStatus) + '</td></tr>'
                    ).join('') +
                  '</tbody></table></div></div>'
                : '') +
            '</div>';
        } else {
          bodyEl.innerHTML = '<div class="doc-box">' + renderMarkdown(curTab.content, { highlightQuery: q }) + '</div>';
        }
      } else if (mode === "specs") {
        bodyEl.className = "prd-shell";
        const specDocs = (DATA.enterpriseSpecs && Array.isArray(DATA.enterpriseSpecs.docs)) ? DATA.enterpriseSpecs.docs : [];
        if (!specDocs.length) {
          bodyEl.innerHTML = renderEmptyGuideCard(
            "No Enterprise Specs (docs/specs/) Yet",
            "Enterprise Specs provide industry-standard BRD, SRS, SAD (STRIDE & 3-2-1-1-0 backup), API Spec, Test Plan, Deployment Plan, Operations Runbook, and DRP documents.",
            "Scaffold all enterprise specs with: node studio.mjs specs --init"
          );
          return;
        }
        if (activeWikiIndex >= specDocs.length) activeWikiIndex = 0;
        tabsEl.innerHTML = specDocs.map((s, i) =>
          '<button type="button" class="' + (i === activeWikiIndex ? "active" : "") + '" data-spec-tab="' + i + '">' + esc(s.fileName.replace(/\.md$/i, "")) + '</button>'
        ).join("");
        tabsEl.querySelectorAll("button[data-spec-tab]").forEach((b) => {
          b.addEventListener("click", () => { activeWikiIndex = Number(b.dataset.specTab); renderDocView("specs"); });
        });
        bodyEl.innerHTML = '<div class="doc-box">' + renderMarkdown(specDocs[activeWikiIndex].content, { highlightQuery: q }) + '</div>';
      }
    }

    /* ---------------- INSPECTOR DRAWER & ROUTER ---------------- */
    function openGenericDrawer(opts) {
      document.getElementById("drawerRef").textContent = opts.ref || "";
      document.getElementById("drawerTitle").textContent = opts.title || "";
      document.getElementById("drawerBody").innerHTML =
        '<div class="drawer-box"><strong>Plain-Language Explanation:</strong><p style="margin:6px 0 0">' + esc(opts.comment || "-") + '</p></div>' +
        (opts.extraHtml || "") +
        (opts.hideNote ? "" : noteEditorHtml(opts.noteKey, opts.noteLabel));
      if (!opts.hideNote) bindNoteEditor(opts.noteKey, opts.noteLabel);
      if (opts.onMount) opts.onMount();
      const backdrop = document.getElementById("drawerBackdrop");
      backdrop.classList.add("open");
      if (!activeDialogTrap || activeDialogTrap.backdrop !== backdrop) {
        activateDialogTrap(backdrop, closeDrawer);
      }
    }

    function openHelpDrawer() {
      openGenericDrawer({
        ref: "FULLSTACK STUDIO GUIDE",
        title: "Glossary & Keyboard Shortcuts",
        comment: "Fullstack Studio organizes every software engineering stage visually. Switch between Plain View, Motion toggle, and Themes in the side panel.",
        hideNote: true,
        extraHtml:
          '<div class="drawer-box"><strong>Industry-Standard Glossary:</strong>' +
            '<ul style="margin:6px 0 0;padding-left:18px;display:grid;gap:6px;">' +
              '<li><strong>PRD:</strong> Product Requirements Document describing business goals, users, Non-Goals, and flows.</li>' +
              '<li><strong>Roadmap (Epic x Milestone):</strong> Delivery matrix tracking Epics, User Stories, Revisions, and Sprint 0 foundations across Milestones.</li>' +
              '<li><strong>Workflow:</strong> Dual-Track Existing Flow (As-Is) and live code-scanned App Flow with Flow Graph and BPMN Lanes plus Run Flow tracing.</li>' +
              '<li><strong>Architecture:</strong> Connected system topology showing frontend, API, backend, database, and CI/CD layers.</li>' +
              '<li><strong>ERD:</strong> Entity-Relationship Diagram showing database tables, columns, primary/foreign keys, and DDL SQL.</li>' +
              '<li><strong>ADR:</strong> Architecture Decision Record documenting technical choices, alternatives, and trade-offs.</li>' +
              '<li><strong>Kanban (Sub-tasks):</strong> Execution board tracking To Do, In Progress, Done, and Failed Sub-tasks plus the Swarm Coordinator and running specialists.</li>' +
              '<li><strong>PRD, Design, Wiki, Governance &amp; Specs:</strong> Open full documents, FigCraft and Stitch UI prototypes, Scope/Checklists, and Enterprise Specs directly from the right Project Contents panel.</li>' +
            '</ul>' +
          '</div>' +
          '<div class="drawer-box"><strong>Keyboard Shortcuts:</strong>' +
            '<div class="cli-row"><span>1 to 5</span><span>Switch top tabs (Roadmap, Workflow, Architecture, ERD, Kanban)</span></div>' +
            '<div class="cli-row"><span>/</span><span>Focus project search</span></div>' +
            '<div class="cli-row"><span>] or Ctrl+B</span><span>Show or hide right panel</span></div>' +
            '<div class="cli-row"><span>Arrows / + / - / 0</span><span>Pan, zoom, or fit focused canvas</span></div>' +
            '<div class="cli-row"><span>Escape</span><span>Close active drawer, modal, or mobile menu</span></div>' +
          '</div>'
      });
    }

    function openTaskDrawer(ref) {
      const t = DATA.tasks.find((x) => x.ref === ref);
      if (!t) return;
      const rMeta = getClientSpecialistMeta(t);
      const rcVar = getRoleCssVar(rMeta.id);
      const files = Array.isArray(t.files) ? t.files : [];
      const logs = Array.isArray(t.log) ? t.log : [];
      const parentEpic = (DATA.features || []).find((f) => f.id === t.feature);
      const matchedStory = t.story && parentEpic && Array.isArray(parentEpic.stories)
        ? parentEpic.stories.find((s) => s.id === t.story || s.title === t.story)
        : null;
      const contextCmd = 'node studio.mjs context "' + t.ref + '"';
      const studioCmd = t.status === "todo"
        ? 'node studio.mjs start "' + t.ref + '" --parallel --role "' + rMeta.id + '"'
        : t.status === "failed"
          ? 'node studio.mjs retry "' + t.ref + '" --note "Fix the issue and retry" --role "' + rMeta.id + '"'
          : t.status === "doing"
            ? 'node studio.mjs complete "' + t.ref + '" --test-proof "Unit tests passed" --note "Done"'
            : 'node studio.mjs get "' + t.ref + '"';
      const retryPrompt = 'Sub-task "' + t.ref + '" failed. Analyze the root cause, run a retry to In Progress (node studio.mjs retry "' + t.ref + '"), fix the code, run tests, then complete it.';
      const kindBadge = t.kind === "revision"
        ? '<span class="rev-chip">Revision</span>'
        : t.kind === "foundation"
          ? '<span class="dep-chip">Foundation (Sprint 0)</span>'
          : '<span class="layer-tag">Feature Work</span>';

      openGenericDrawer({
        ref: t.ref + " · Milestone " + t.phase + " · " + t.layer,
        title: t.title,
        comment: t.description || "Implementation sub-task for Epic " + (parentEpic?.name || t.feature),
        noteKey: "task:" + t.ref,
        noteLabel: "Sub-task (" + t.ref + ") - " + t.title,
        extraHtml:
          '<div class="drawer-box" style="display:flex;align-items:center;gap:11px;">' +
            '<div class="crew-avatar sm" style="--rc:' + rcVar + '">' + renderCrewCharacterSvg(rMeta.id, t.status) + '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span class="crew-role-pill" style="--rc:' + rcVar + '">' + esc(rMeta.label) + '</span>' +
                '<span class="gate-tag ' + esc(t.status) + '">' + esc(t.status.toUpperCase()) + '</span>' +
                kindBadge +
                (t.exclusive ? '<span class="rev-chip">Exclusive Lock</span>' : '') +
              '</div>' +
              '<div style="font-size:12px;color:var(--muted);margin-top:4px;">' +
                'Worker: <strong>' + esc(t.assignedTo || "Unassigned yet") + '</strong>' +
                (t.status === "doing" && t.startedAt ? ' · Elapsed: <strong>' + formatElapsed(t.startedAt) + '</strong>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          (t.story ? '<div class="drawer-box"><strong>User Story:</strong><p style="margin:6px 0 0;color:var(--muted);">' + esc(matchedStory?.userStory || t.story) + '</p></div>' : '') +
          getTestProofDrawerHtml(t) +
          ((t.status === "failed") ? '<div class="drawer-box" style="border-color:var(--failed)"><strong>Automatic Recovery:</strong><p style="margin:6px 0 8px;color:var(--muted);font-size:12.5px;">Copy this instruction so the AI immediately analyzes the failure, moves the status back to In Progress, and fixes it.</p><button type="button" class="btn-sm primary" id="copyRetryPromptBtn">Copy Retry &amp; Fix Command</button></div>' : '') +
          '<div class="drawer-box"><strong>Acceptance Criteria:</strong>' +
            ((t.acceptanceCriteria && t.acceptanceCriteria.length)
              ? '<ul style="margin:6px 0 0;padding-left:18px">' + t.acceptanceCriteria.map((c) => '<li>' + esc(c) + '</li>').join("") + '</ul>'
              : '<p style="margin:6px 0 0">None.</p>') +
          '</div>' +
          '<div class="drawer-box"><strong>Fresh-Session Context Pack:</strong><p style="margin:6px 0 6px;color:var(--muted);font-size:12px;">Generate a self-contained PRD, ERD, ADR, and Acceptance Criteria brief for a clean AI session:</p><div class="cli-row"><span>' + esc(contextCmd) + '</span><button type="button" class="btn-sm" id="copyCtxBtn">Copy</button></div></div>' +
          '<details class="drawer-box"><summary style="font-weight:700;">Technical Details (Files, History &amp; CLI)</summary>' +
            '<div style="margin-top:10px;display:flex;flex-direction:column;gap:10px;">' +
              '<div><strong>Locked / Target Files (' + files.length + '):</strong>' +
                (files.length
                  ? '<div class="task-files-list">' + files.map((f) => '<span class="crew-file-chip">' + esc(f) + '</span>').join("") + '</div>'
                  : '<p style="margin:6px 0 0;color:var(--doing);font-size:12px;">No files[] declared. Add files[] in tasks.json so parallel subagents never collide on this sub-task.</p>') +
              '</div>' +
              ((t.dependsOn && t.dependsOn.length) ? '<div><strong>Dependencies:</strong> ' + esc(t.dependsOn.join(", ")) + '</div>' : '') +
              (logs.length
                ? '<div><strong>Activity Log (' + logs.length + '):</strong><div class="task-log-list">' +
                    logs.slice().reverse().slice(0, 12).map((l) =>
                      '<div class="task-log-item"><strong>[' + esc(l.action || "log") + ']</strong> ' +
                      (l.agent ? '(' + esc(l.agent) + ') ' : '') + esc(l.note || "") +
                      '<div style="font-size:12px;color:var(--muted);">' + esc(l.at || "") + '</div></div>'
                    ).join("") +
                  '</div></div>'
                : '') +
              '<div><strong>CLI Command:</strong><div class="cli-row"><span>' + esc(studioCmd) + '</span><button type="button" class="btn-sm" id="copyCliBtn">Copy</button></div></div>' +
            '</div>' +
          '</details>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn-sm primary" id="copyTaskPromptBtn">Copy Task Prompt</button>' +
            '<button type="button" class="btn-sm" id="jumpKanbanBtn">Open in Kanban</button>' +
            '<button type="button" class="btn-sm" id="jumpRoadmapBtn">Highlight in Roadmap</button>' +
          '</div>',
        onMount: () => {
          const tpBtn = document.getElementById("copyTaskPromptBtn");
          if (tpBtn) tpBtn.addEventListener("click", (e) => copyText(buildUniversalAgentPrompt(t), e.target));
          const ctxBtn = document.getElementById("copyCtxBtn");
          if (ctxBtn) ctxBtn.addEventListener("click", (e) => copyText(contextCmd, e.target));
          const cliBtn = document.getElementById("copyCliBtn");
          if (cliBtn) cliBtn.addEventListener("click", (e) => copyText(studioCmd, e.target));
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
      releaseDialogTrap();
    }

    function captureActiveInlineDrafts() {
      const focused = document.activeElement;
      const focusedKey = focused && focused.dataset ? focused.dataset.inlineInput : null;
      const selStart = focused && typeof focused.selectionStart === "number" ? focused.selectionStart : null;
      const selEnd = focused && typeof focused.selectionEnd === "number" ? focused.selectionEnd : null;
      document.querySelectorAll("[data-inline-input]").forEach((inp) => {
        if (inp.dataset.inlineInput) draftNotesMap.set(inp.dataset.inlineInput, inp.value);
      });
      return { focusedKey: focusedKey, selStart: selStart, selEnd: selEnd };
    }

    function restoreFocusedDraft(snap) {
      if (!snap || !snap.focusedKey) return;
      const inp = document.querySelector('[data-inline-input="' + cssEscapeAttr(snap.focusedKey) + '"]');
      if (inp) {
        inp.focus();
        if (snap.selStart !== null && snap.selEnd !== null) {
          try { inp.setSelectionRange(snap.selStart, snap.selEnd); } catch {}
        }
      }
    }

    function rerenderCurrentView() {
      const draftSnap = captureActiveInlineDrafts();
      switchView(currentView);
      restoreFocusedDraft(draftSnap);
    }

    function tocIcon(kind) {
      const icons = {
        chevron: '<svg class="toc-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
        folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
        file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
        droplet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
        database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
        layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
        layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/></svg>',
        map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></svg>',
        checkSquare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/></svg>',
        rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
        workflow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><path d="M9 6h6"/><path d="M6 9v6a3 3 0 0 0 3 3h6"/></svg>',
        flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>',
        brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 10 3 3"/><path d="M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z"/><path d="M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031"/></svg>',
        shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      };
      return icons[kind] || icons.file;
    }

    function renderSidebarRail() {
      const host = document.getElementById("sidebarRailItems");
      if (!host) return;
      const items = [
        { view: "prd", icon: "file", label: "PRD" },
        { view: "wiki", icon: "book", label: "Codebase Wiki" },
        { view: "workflow", icon: "workflow", label: "Workflow" },
        { view: "roadmap", icon: "map", label: "Roadmap" },
        { view: "kanban", icon: "checkSquare", label: "Kanban Sub-tasks" },
        { view: "design", icon: "brush", label: "Design" },
      ];
      host.innerHTML = items.map((it) =>
        '<button type="button" class="rail-btn' + (currentView === it.view ? " active" : "") + '" data-rail-view="' + it.view + '" aria-label="' + esc(it.label) + '" title="' + esc(it.label) + '"' + (currentView === it.view ? ' aria-current="page"' : '') + '>' + tocIcon(it.icon) + '</button>'
      ).join("");
      host.querySelectorAll("[data-rail-view]").forEach((b) => {
        b.addEventListener("click", () => {
          if (b.dataset.railView === "design") {
            designSubTab = "screens";
            try { localStorage.setItem(DESIGN_SUBTAB_KEY, "screens"); } catch {}
          }
          switchView(b.dataset.railView);
        });
      });
    }

    function renderSidebarToc() {
      const treeEl = document.getElementById("sidebarTocTree");
      if (!treeEl) return;
      const phases = new Set(DATA.tasks.map((t) => t.phase || 1));
      const maxPhase = Math.max(1, ...phases);
      const q = (document.getElementById("globalSearch")?.value || "").trim().toLowerCase();
      const pages = Array.isArray(DATA.designPages) ? DATA.designPages : [];
      const layers = (DATA.techStack && Array.isArray(DATA.techStack.layers)) ? DATA.techStack.layers : [];
      const deployLayers = layers.filter((l) => /deploy/i.test(String(l.id || "") + " " + String(l.title || "")));
      const stackLayersAll = layers.filter((l) => !deployLayers.includes(l));
      const stackLayers = stackLayersAll.length ? stackLayersAll : layers;
      const deployTasks = DATA.tasks.filter((t) => t.layer === "deploy" || t.layer === "infra");
      const deployTasksDone = deployTasks.filter((t) => t.status === "done").length;

      const isOpen = (key, forceOpen) => {
        if (forceOpen) return true;
        return Boolean(tocOpenState[key]);
      };

      const isActiveView = (navKey) => {
        if (navKey === "design-system") return currentView === "design" && designSubTab === "system";
        if (navKey === "design") return currentView === "design" && designSubTab !== "system";
        return currentView === navKey;
      };

      const leafCls = (navKey) => "toc-leaf" + (isActiveView(navKey) ? " active" : "");
      const designMdLabel = !DATA.designMd ? "Empty" : (DATA.designCheck && DATA.designCheck.ready ? "Ready" : "Draft");

      const designChildrenHtml = pages.length
        ? pages.map((p, idx) =>
            '<button type="button" class="toc-leaf toc-tech-item" data-toc-screen-idx="' + idx + '">' +
              '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("layout") + '</span><span class="toc-label">' + esc(p.title || p.id || ("Screen " + (idx + 1))) + '</span></span>' +
            '</button>'
          ).join("")
        : '<div class="toc-leaf" style="opacity:0.65;cursor:default;">No pages yet</div>';

      const stackGroupsHtml = stackLayers.map((l) => {
        const lid = String(l.id || l.title || "");
        const subKey = "ts:" + lid;
        const items = Array.isArray(l.items) ? l.items : [];
        const matchSelf = Boolean(q && (
          String(l.title || "").toLowerCase().includes(q) ||
          items.some((it) => String(it.name || "").toLowerCase().includes(q))
        ));
        const openSub = isOpen(subKey, matchSelf);
        const selLayer = currentView === "techstack" && selectedTechLayerId === l.id;
        const itemsHtml = items.length
          ? items.map((it) =>
              '<button type="button" class="toc-leaf toc-tech-item' + (selLayer ? " active" : "") + '" data-toc-ts-open="' + esc(l.id) + '">' +
                '<span class="toc-row-main"><span class="toc-brand-ico">' + techIcon(it.icon) + '</span><span class="toc-label">' + esc(it.name) + '</span></span>' +
              '</button>'
            ).join("")
          : '<div class="toc-leaf toc-tech-item" style="opacity:0.65;cursor:default;">No tools added</div>';

        return '<div class="toc-subgroup' + (openSub ? " open" : "") + '">' +
          '<div class="toc-row">' +
            '<button type="button" class="toc-chevron-btn" data-toc-toggle="' + esc(subKey) + '" aria-expanded="' + (openSub ? "true" : "false") + '" aria-label="Toggle ' + esc(l.title) + '">' + tocIcon("chevron") + '</button>' +
            '<button type="button" class="toc-leaf' + (selLayer ? " active" : "") + '" data-toc-ts-layer="' + esc(l.id) + '">' +
              '<span class="toc-row-main"><span class="toc-label">' + esc(l.title) + '</span></span>' +
              '<span class="toc-count">' + items.length + '</span>' +
            '</button>' +
          '</div>' +
          '<div class="toc-children">' + itemsHtml + '</div>' +
        '</div>';
      }).join("");

      const deployToolItems = [];
      for (const dl of deployLayers) {
        for (const it of dl.items || []) {
          deployToolItems.push({ layerId: dl.id, item: it });
        }
      }
      const deployToolsHtml = deployToolItems.map((entry) =>
        '<button type="button" class="toc-leaf toc-tech-item" data-toc-ts-open="' + esc(entry.layerId) + '">' +
          '<span class="toc-row-main"><span class="toc-brand-ico">' + techIcon(entry.item.icon) + '</span><span class="toc-label">' + esc(entry.item.name) + '</span></span>' +
        '</button>'
      ).join("");

      const planOpen = isOpen("plan", Boolean(q));
      const docsOpen = isOpen("plan:docs", Boolean(q));
      const designOpen = isOpen("plan:design", Boolean(q));
      const tsOpen = isOpen("techstack", Boolean(q));
      const deployOpen = isOpen("deploy", Boolean(q));

      treeEl.innerHTML =
        '<div class="toc-group' + (planOpen ? " open" : "") + '">' +
          '<div class="toc-row">' +
            '<button type="button" class="toc-section-btn" data-toc-toggle="plan" aria-expanded="' + (planOpen ? "true" : "false") + '">' +
              '<span class="toc-row-main">' + tocIcon("chevron") + '<span class="toc-label">Plan</span><span class="toc-phase-pill" id="sidebarPhasePill">Milestone ' + maxPhase + '</span></span>' +
            '</button>' +
          '</div>' +
          '<div class="toc-children">' +
            '<div class="toc-subgroup' + (docsOpen ? " open" : "") + '">' +
              '<div class="toc-row">' +
                '<button type="button" class="toc-section-btn" data-toc-toggle="plan:docs" aria-expanded="' + (docsOpen ? "true" : "false") + '">' +
                  '<span class="toc-row-main">' + tocIcon("chevron") + '<span class="toc-label">Documents</span></span>' +
                '</button>' +
              '</div>' +
              '<div class="toc-children">' +
                '<button type="button" class="' + leafCls("prd") + '" data-nav="prd"' + (isActiveView("prd") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("file") + '</span><span class="toc-label">PRD ' + esc(DATA.project || "App") + '</span></span>' +
                  '<span class="toc-count" id="cntPrd"></span>' +
                '</button>' +
                '<button type="button" class="' + leafCls("adr") + '" data-nav="adr" title="Architecture Decision Records (ADR)"' + (isActiveView("adr") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("layers") + '</span><span class="toc-label">ADR Decisions</span></span>' +
                  '<span class="toc-count" id="cntAdr">0</span>' +
                '</button>' +
                '<button type="button" class="' + leafCls("wiki") + '" data-nav="wiki"' + (isActiveView("wiki") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("book") + '</span><span class="toc-label">Codebase Wiki</span></span>' +
                  '<span class="toc-count" id="cntWiki">0</span>' +
                '</button>' +
                '<button type="button" class="' + leafCls("design-system") + '" data-nav="design-system"' + (isActiveView("design-system") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("droplet") + '</span><span class="toc-label">DESIGN.md</span></span>' +
                  '<span class="toc-count" id="cntDesignMd">' + esc(designMdLabel) + '</span>' +
                '</button>' +
                '<button type="button" class="' + leafCls("governance") + '" data-nav="governance" title="Scope Contract, Checklists, and Offline Handoffs"' + (isActiveView("governance") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("shield") + '</span><span class="toc-label">Governance &amp; Scope</span></span>' +
                  '<span class="toc-count" id="cntGovernance">0</span>' +
                '</button>' +
                '<button type="button" class="' + leafCls("specs") + '" data-nav="specs" title="Enterprise Specification Suite (docs/specs/)"' + (isActiveView("specs") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("book") + '</span><span class="toc-label">Enterprise Specs</span></span>' +
                  '<span class="toc-count" id="cntSpecs">0</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="' + leafCls("erd") + '" data-nav="erd"' + (isActiveView("erd") ? ' aria-current="page"' : '') + '>' +
              '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("database") + '</span><span class="toc-label">Database ERD</span></span>' +
              '<span class="toc-count" id="cntErd">0 tables</span>' +
            '</button>' +
            '<div class="toc-subgroup' + (designOpen ? " open" : "") + '">' +
              '<div class="toc-row">' +
                '<button type="button" class="toc-chevron-btn" data-toc-toggle="plan:design" aria-expanded="' + (designOpen ? "true" : "false") + '" aria-label="Toggle Design Pages">' + tocIcon("chevron") + '</button>' +
                '<button type="button" class="' + leafCls("design") + '" data-nav="design"' + (isActiveView("design") ? ' aria-current="page"' : '') + '>' +
                  '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("layout") + '</span><span class="toc-label">Design Pages</span></span>' +
                  '<span class="toc-count" id="cntDesign">0</span>' +
                '</button>' +
              '</div>' +
              '<div class="toc-children">' + designChildrenHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="toc-group' + (tsOpen ? " open" : "") + '">' +
          '<div class="toc-row">' +
            '<button type="button" class="toc-chevron-btn" data-toc-toggle="techstack" aria-expanded="' + (tsOpen ? "true" : "false") + '" aria-label="Toggle Architecture">' + tocIcon("chevron") + '</button>' +
            '<button type="button" class="' + leafCls("techstack") + ' toc-section-btn" data-nav="techstack"' + (isActiveView("techstack") ? ' aria-current="page"' : '') + '>' +
              '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("layers") + '</span><span class="toc-label">Architecture</span></span>' +
              '<span class="toc-count" id="cntTechStack">0 layers</span>' +
            '</button>' +
          '</div>' +
          '<div class="toc-children">' + (stackGroupsHtml || '<div class="toc-leaf" style="opacity:0.65;cursor:default;">No layers detected</div>') + '</div>' +
        '</div>' +

        '<button type="button" class="' + leafCls("workflow") + ' toc-section-btn" data-nav="workflow"' + (isActiveView("workflow") ? ' aria-current="page"' : '') + '>' +
          '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("workflow") + '</span><span class="toc-label">Workflow</span></span>' +
          '<span class="toc-count" id="cntWorkflow">0 nodes</span>' +
        '</button>' +

        '<button type="button" class="' + leafCls("roadmap") + ' toc-section-btn" data-nav="roadmap"' + (isActiveView("roadmap") ? ' aria-current="page"' : '') + '>' +
          '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("map") + '</span><span class="toc-label">Roadmap</span></span>' +
          '<span class="toc-count" id="cntRoadmap">0 milestones</span>' +
        '</button>' +

        '<button type="button" class="' + leafCls("kanban") + ' toc-section-btn" data-nav="kanban"' + (isActiveView("kanban") ? ' aria-current="page"' : '') + '>' +
          '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("checkSquare") + '</span><span class="toc-label">Kanban Sub-tasks</span></span>' +
          '<span class="toc-count" id="cntTasks">0</span>' +
        '</button>' +

        '<div class="toc-group' + (deployOpen ? " open" : "") + '">' +
          '<div class="toc-row">' +
            '<button type="button" class="toc-section-btn" data-toc-toggle="deploy" aria-expanded="' + (deployOpen ? "true" : "false") + '">' +
              '<span class="toc-row-main">' + tocIcon("chevron") + '<span class="toc-ico">' + tocIcon("rocket") + '</span><span class="toc-label">Deploy</span></span>' +
              '<span class="toc-count">' + deployTasksDone + '/' + deployTasks.length + '</span>' +
            '</button>' +
          '</div>' +
          '<div class="toc-children">' +
            '<button type="button" class="toc-leaf" data-toc-deploy-tasks="1">' +
              '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("checkSquare") + '</span><span class="toc-label">Deploy Tasks</span></span>' +
              '<span class="toc-count">' + deployTasks.length + '</span>' +
            '</button>' +
            deployToolsHtml +
            '<button type="button" class="toc-leaf" data-toc-milestones="1">' +
              '<span class="toc-row-main"><span class="toc-ico">' + tocIcon("flag") + '</span><span class="toc-label">Release Milestones</span></span>' +
            '</button>' +
          '</div>' +
        '</div>';

      treeEl.querySelectorAll("[data-toc-toggle]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const key = btn.dataset.tocToggle;
          if (!key) return;
          tocOpenState[key] = !tocOpenState[key];
          renderSidebarToc();
          syncHeaderAndCountsOnly();
        });
      });

      treeEl.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.nav;
          if (target === "design-system") {
            designSubTab = "system";
            try { localStorage.setItem(DESIGN_SUBTAB_KEY, "system"); } catch {}
            switchView("design");
            return;
          }
          if (target === "design") {
            designSubTab = "screens";
            try { localStorage.setItem(DESIGN_SUBTAB_KEY, "screens"); } catch {}
            switchView("design");
            return;
          }
          if (target === "kanban") {
            const fl = document.getElementById("filterLayer");
            if (fl) fl.value = "all";
          }
          switchView(target);
        });
      });

      treeEl.querySelectorAll("[data-toc-screen-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.tocScreenIdx);
          const page = pages[idx];
          if (!page) return;
          designSubTab = "screens";
          try { localStorage.setItem(DESIGN_SUBTAB_KEY, "screens"); } catch {}
          switchView("design");
          openDesignModal(page, pages, idx);
        });
      });

      treeEl.querySelectorAll("[data-toc-ts-layer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lid = btn.dataset.tocTsLayer;
          selectedTechLayerId = lid;
          tocOpenState["ts:" + lid] = true;
          switchView("techstack");
        });
      });

      treeEl.querySelectorAll("[data-toc-ts-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lid = btn.dataset.tocTsOpen;
          selectedTechLayerId = lid;
          switchView("techstack");
          const layer = layers.find((x) => x.id === lid);
          if (layer) openTechLayerDrawer(layer);
        });
      });

      treeEl.querySelectorAll("[data-toc-deploy-tasks]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const fl = document.getElementById("filterLayer");
          if (fl) {
            const hasDeploy = DATA.tasks.some((t) => t.layer === "deploy");
            const hasInfra = DATA.tasks.some((t) => t.layer === "infra");
            fl.value = hasDeploy ? "deploy" : (hasInfra ? "infra" : "all");
          }
          extraFiltersOpen = true;
          switchView("kanban");
        });
      });

      treeEl.querySelectorAll("[data-toc-milestones]").forEach((btn) => {
        btn.addEventListener("click", () => {
          switchView("prd");
          requestAnimationFrame(() => {
            const secs = [...document.querySelectorAll("#view-doc .prd-section")];
            const targetSec = secs.find((el) => /release|milestone|deploy/i.test(el.id)) || secs[secs.length - 1];
            if (targetSec) targetSec.scrollIntoView({ behavior: motionPaused ? "auto" : "smooth", block: "start" });
          });
        });
      });
    }

    function switchView(target) {
      const prevScrolls = {
        kanban: document.querySelector("#view-kanban .kanban-scroll")?.scrollTop || 0,
        design: document.querySelector("#view-design .page-scroll")?.scrollTop || 0,
        doc: document.querySelector("#view-doc .doc-scroll")?.scrollTop || 0,
      };
      const sameView = currentView === target;
      currentView = target;
      try { localStorage.setItem(VIEW_KEY, target); } catch {}
      renderSidebarRail();
      document.querySelectorAll("#sidebarTocTree [data-nav]").forEach((b) => {
        const nav = b.dataset.nav;
        const act = nav === "design-system"
          ? (target === "design" && designSubTab === "system")
          : (nav === "design" ? (target === "design" && designSubTab !== "system") : nav === target);
        b.classList.toggle("active", act);
        if (act) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
      document.querySelectorAll("#mainSwitch button").forEach((b) => {
        const act = b.dataset.view === target;
        b.classList.toggle("active", act);
        if (act) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
      if (target !== "workflow") stopWorkflowSimulation(false);
      document.querySelectorAll(".view-area").forEach((v) => v.classList.remove("active"));
      if (target === "roadmap") {
        document.getElementById("view-roadmap").classList.add("active");
        renderRoadmap();
      } else if (target === "workflow") {
        document.getElementById("view-workflow").classList.add("active");
        renderWorkflowView();
      } else if (target === "techstack") {
        document.getElementById("view-techstack").classList.add("active");
        renderTechStackView();
      } else if (target === "erd") {
        document.getElementById("view-erd").classList.add("active");
        renderErdView();
      } else if (target === "kanban") {
        document.getElementById("view-kanban").classList.add("active");
        renderKanban();
        if (sameView) {
          const ks = document.querySelector("#view-kanban .kanban-scroll");
          if (ks) ks.scrollTop = prevScrolls.kanban;
        }
      } else if (target === "design") {
        document.getElementById("view-design").classList.add("active");
        renderDesignView();
        if (sameView) {
          const ps = document.querySelector("#view-design .page-scroll");
          if (ps) ps.scrollTop = prevScrolls.design;
        }
      } else {
        document.getElementById("view-doc").classList.add("active");
        renderDocView(target);
        if (sameView) {
          const ds = document.querySelector("#view-doc .doc-scroll");
          if (ds) ds.scrollTop = prevScrolls.doc;
        }
      }
      if (window.innerWidth <= 960 && !sameView) applySidebar(true);
    }

    function syncHeaderAndCountsOnly() {
      const phases = new Set(DATA.tasks.map((t) => t.phase || 1));
      const done = DATA.tasks.filter((t) => t.status === "done").length;
      document.getElementById("projectTitle").textContent = DATA.project;
      document.getElementById("projectSub").textContent = DATA.features.length + " epics · " + done + "/" + DATA.tasks.length + " sub-tasks · " + ((DATA.erdData.tables || []).length) + " ERD tables";
      const phasePillEl = document.getElementById("sidebarPhasePill");
      if (phasePillEl) phasePillEl.textContent = "Milestone " + Math.max(1, ...phases);

      const searchQ = (document.getElementById("globalSearch").value || "").trim();
      const cntWorkflowEl = document.getElementById("cntWorkflow");
      if (cntWorkflowEl) {
        if (searchQ && DATA.workflowData) {
          const wfHits = countWorkflowMatches(DATA.workflowData, searchQ);
          cntWorkflowEl.textContent = wfHits + " hits";
          cntWorkflowEl.classList.toggle("has-hits", wfHits > 0);
        } else {
          cntWorkflowEl.textContent = ((DATA.workflowData && DATA.workflowData.totalNodes) || 0) + " nodes";
          cntWorkflowEl.classList.remove("has-hits");
        }
      }
      const cntRoadmapEl = document.getElementById("cntRoadmap");
      if (cntRoadmapEl) {
        if (searchQ && DATA.features.length) {
          const rmHits = countRoadmapMatches(buildFeaturesList(), searchQ);
          cntRoadmapEl.textContent = rmHits + " hits";
          cntRoadmapEl.classList.toggle("has-hits", rmHits > 0);
        } else {
          cntRoadmapEl.textContent = Math.max(1, phases.size) + " milestones";
          cntRoadmapEl.classList.remove("has-hits");
        }
      }
      const cntTechEl = document.getElementById("cntTechStack");
      if (cntTechEl) {
        if (searchQ && DATA.techStack) {
          const tsHits = countTechStackMatches(DATA.techStack, searchQ);
          cntTechEl.textContent = tsHits + " hits";
          cntTechEl.classList.toggle("has-hits", tsHits > 0);
        } else {
          cntTechEl.textContent = ((DATA.techStack.layers || []).length) + " layers";
          cntTechEl.classList.remove("has-hits");
        }
      }
      const cntErdEl = document.getElementById("cntErd");
      if (cntErdEl) {
        if (searchQ && DATA.erdData) {
          const eHits = countErdMatches(DATA.erdData, searchQ);
          cntErdEl.textContent = eHits + " hits";
          cntErdEl.classList.toggle("has-hits", eHits > 0);
        } else {
          cntErdEl.textContent = ((DATA.erdData.tables || []).length) + " tables";
          cntErdEl.classList.remove("has-hits");
        }
      }
      const cntTasksEl = document.getElementById("cntTasks");
      if (cntTasksEl) {
        if (searchQ && DATA.tasks.length) {
          const kHits = countKanbanMatches(DATA.tasks, searchQ);
          cntTasksEl.textContent = kHits + " hits";
          cntTasksEl.classList.toggle("has-hits", kHits > 0);
        } else {
          cntTasksEl.textContent = String(DATA.tasks.length);
          cntTasksEl.classList.remove("has-hits");
        }
      }
      const cntDesignEl = document.getElementById("cntDesign");
      if (cntDesignEl) {
        if (searchQ && DATA.designPages && DATA.designPages.length) {
          const dHits = countDesignMatches("", DATA.designPages, searchQ);
          cntDesignEl.textContent = dHits + " hits";
          cntDesignEl.classList.toggle("has-hits", dHits > 0);
        } else {
          cntDesignEl.textContent = String((DATA.designPages || []).length);
          cntDesignEl.classList.remove("has-hits");
        }
      }
      const cntDesignMdEl = document.getElementById("cntDesignMd");
      if (cntDesignMdEl) {
        if (searchQ && DATA.designMd) {
          const dmHits = countDesignMatches(DATA.designMd, [], searchQ);
          cntDesignMdEl.textContent = dmHits + " hits";
          cntDesignMdEl.classList.toggle("has-hits", dmHits > 0);
        } else {
          cntDesignMdEl.textContent = !DATA.designMd ? "Empty" : (DATA.designCheck && DATA.designCheck.ready ? "Ready" : "Draft");
          cntDesignMdEl.classList.remove("has-hits");
        }
      }
      const cntPrdEl = document.getElementById("cntPrd");
      if (cntPrdEl) {
        if (searchQ && DATA.prdMarkdown) {
          const hits = countPrdMatches(DATA.prdMarkdown, searchQ);
          cntPrdEl.textContent = hits + " hits";
          cntPrdEl.classList.toggle("has-hits", hits > 0);
        } else {
          cntPrdEl.textContent = !DATA.prdMarkdown ? "Empty" : ("v" + (DATA.appVersion || "1.0.0"));
          cntPrdEl.classList.remove("has-hits");
        }
      }
      const cntWikiEl = document.getElementById("cntWiki");
      if (cntWikiEl) cntWikiEl.textContent = String(DATA.wikiPages.length);
      const cntAdrEl = document.getElementById("cntAdr");
      if (cntAdrEl) cntAdrEl.textContent = String((DATA.adrDocs && Array.isArray(DATA.adrDocs.records)) ? DATA.adrDocs.records.length : 0);
      const cntGovEl = document.getElementById("cntGovernance");
      if (cntGovEl) {
        const govCount = 1 + (DATA.reviewsMd ? 1 : 0) + (DATA.scopeMd ? 1 : 0) + (DATA.governanceMd ? 1 : 0) + (DATA.handoffMd ? 1 : 0);
        cntGovEl.textContent = String(govCount);
      }
      const cntSpecsEl = document.getElementById("cntSpecs");
      if (cntSpecsEl) {
        const specCount = (DATA.enterpriseSpecs && Array.isArray(DATA.enterpriseSpecs.docs)) ? DATA.enterpriseSpecs.docs.length : 0;
        cntSpecsEl.textContent = String(specCount);
      }
    }

    function syncHeaderAndCounts() {
      populateFilters();
      renderSidebarToc();
      syncHeaderAndCountsOnly();
    }

    function setSseErrorBanner(visible, message, onRetry) {
      const banner = document.getElementById("sseErrorBanner");
      if (!banner) return;
      if (!visible) {
        banner.style.display = "none";
        banner.innerHTML = "";
        return;
      }
      banner.style.display = "flex";
      banner.innerHTML = '<span><strong>Live Watch Paused:</strong> ' + esc(message) + '</span>' +
        '<button type="button" class="btn-sm primary" id="sseRetrySyncBtn">Sync Now</button>';
      const retryBtn = document.getElementById("sseRetrySyncBtn");
      if (retryBtn && onRetry) retryBtn.addEventListener("click", onRetry);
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
        const markConnected = () => {
          setPill("connected", "Live", "Connected to local watch server: real-time auto-update active (Click to sync now)");
          setSseErrorBanner(false);
        };
        const syncStateNow = () => {
          setPill("reconnecting", "Syncing...", "Fetching latest workspace state...");
          fetch("/api/state", { cache: "no-store" })
            .then((r) => {
              if (!r.ok) throw new Error("HTTP " + r.status);
              return r.json();
            })
            .then((next) => {
              DATA = next;
              mergeWorkspaceNotes(DATA.workspaceNotes); refreshDesk();
              syncHeaderAndCounts();
              rerenderCurrentView();
              markConnected();
              announce("Workspace synced.");
            })
            .catch((err) => {
              setPill("reconnecting", "Offline", "Could not reach watch server: " + String(err.message || err));
              setSseErrorBanner(true, "Watch server did not respond. Your unsaved notes stay safe in this tab.", syncStateNow);
            });
        };
        es.addEventListener("connected", markConnected);
        es.onopen = markConnected;
        es.addEventListener("state", (ev) => {
          try {
            DATA = JSON.parse(ev.data);
            mergeWorkspaceNotes(DATA.workspaceNotes); refreshDesk();
            syncHeaderAndCounts();
            rerenderCurrentView();
            markConnected();
          } catch {}
        });
        es.onerror = () => {
          setPill("reconnecting", "Reconnecting...", "Watch server paused or restarting: retrying...");
          setSseErrorBanner(true, "Connection dropped while server restarts. Unsaved notes stay safe in memory.", syncStateNow);
        };
        btn.addEventListener("click", syncStateNow);
      } else {
        let autoTimer = null;
        const hasOpenDraft = () => {
          if (draftNotesMap.size > 0) return true;
          const dOpen = document.getElementById("drawerBackdrop")?.classList.contains("open");
          const mOpen = document.getElementById("designModalBackdrop")?.classList.contains("open");
          return Boolean(dOpen || mOpen);
        };
        const applyAuto = (enabled) => {
          if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
          try { localStorage.setItem(AUTO_RELOAD_KEY, enabled ? "1" : "0"); } catch {}
          if (enabled) {
            autoTimer = setInterval(() => {
              if (hasOpenDraft()) {
                setPill("auto-on", "Auto Paused", "Auto-reload paused while a note draft or dialog is open.");
                return;
              }
              window.location.reload();
            }, 5000);
            setPill("auto-on", "Auto 5s", "Auto-reload every 5s is ON (Run node studio.mjs watch for flicker-free SSE updates)");
          } else {
            setPill("", "Offline", "Offline: click to toggle 5s auto-reload, or run node studio.mjs watch for real-time updates");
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
      initLens();
      initMotionToggle();
      const toggleSidebar = initSidebarToggle();
      updateNoteCountUI();
      syncHeaderAndCounts();

      bindCanvas("roadmap", "roadmapViewport", "roadmapStage", "roadmap", drawRoadmapWires, ROADMAP_POS_KEY);
      bindCanvas("workflow", "workflowViewport", "workflowStage", "workflow", drawWorkflowWires, WORKFLOW_POS_KEY);
      bindCanvas("techstack", "techStackViewport", "techStackStage", "techStack", drawTechStackWires, TECHSTACK_POS_KEY);
      bindCanvas("erd", "erdViewport", "erdStage", "erd", drawErdWires, ERD_POS_KEY);

      setInterval(tickWorkerTimers, 1000);
      initLiveSync();

      document.querySelectorAll("#mainSwitch button").forEach((b) => b.addEventListener("click", () => {
        if (b.dataset.view === "design") {
          designSubTab = "screens";
          try { localStorage.setItem(DESIGN_SUBTAB_KEY, "screens"); } catch {}
        }
        switchView(b.dataset.view);
      }));

      document.getElementById("globalSearch").addEventListener("input", () => {
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
          searchDebounceTimer = 0;
          syncHeaderAndCounts();
          rerenderCurrentView();
        }, 180);
      });

      const extraBtn = document.getElementById("toggleExtraFiltersBtn");
      if (extraBtn) {
        extraBtn.addEventListener("click", () => {
          extraFiltersOpen = !extraFiltersOpen;
          renderKanban();
        });
      }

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
        selectedKanbanStatus = "all";
        selectedSpecialistRole = "all";
        document.getElementById("globalSearch").value = "";
        syncHeaderAndCounts();
        rerenderCurrentView();
      });
      const copyBuildBtn = document.getElementById("copyBuildPromptBtn");
      if (copyBuildBtn) {
        copyBuildBtn.addEventListener("click", () => {
          copyText(buildUniversalAgentPrompt(null), copyBuildBtn);
        });
      }

      document.getElementById("brandLogoBtn").addEventListener("click", () => {
        const done = DATA.tasks.filter((t) => t.status === "done").length;
        openGenericDrawer({
          ref: "FULLSTACK STUDIO · LOCAL & OFFLINE",
          title: DATA.project || "Project",
          comment: "A visual workspace to track your project's PRD, Roadmap, Tech Stack, ERD, Kanban, and Stitch Design prototypes.",
          noteKey: "studio:project",
          noteLabel: "General Project Note",
          extraHtml:
            '<div class="drawer-box"><strong>Project Summary:</strong>' +
              '<ul style="margin:6px 0 0;padding-left:18px">' +
                '<li>Features &amp; Tasks: ' + DATA.features.length + ' features, ' + done + '/' + DATA.tasks.length + ' done</li>' +
                '<li>Tech Stack Layers: ' + ((DATA.techStack.layers || []).length) + ' nodes</li>' +
                '<li>ERD Tables: ' + ((DATA.erdData.tables || []).length) + ' tables, ' + ((DATA.erdData.relations || []).length) + ' relations</li>' +
                '<li>Design Prototype Pages: ' + ((DATA.designPages || []).length) + ' screens</li>' +
              '</ul>' +
            '</div>' +
            '<div class="drawer-box"><button type="button" class="btn-sm" id="openHelpFromBrandBtn">Open Glossary &amp; Shortcuts (?)</button></div>',
          onMount: () => {
            const hb = document.getElementById("openHelpFromBrandBtn");
            if (hb) hb.addEventListener("click", openHelpDrawer);
          }
        });
      });

      const helpBtn = document.getElementById("helpBtn");
      if (helpBtn) helpBtn.addEventListener("click", openHelpDrawer);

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
        if (activeDialogTrap) {
          if (e.key === "Escape") {
            e.preventDefault();
            activeDialogTrap.closeFn();
            return;
          }
          if (e.key === "Tab") {
            const focusables = getFocusableElements(activeDialogTrap.dialog);
            if (focusables.length) {
              const first = focusables[0];
              const last = focusables[focusables.length - 1];
              if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              }
            }
            return;
          }
          if (activeDialogTrap.backdrop.id === "designModalBackdrop" && document.activeElement?.tagName !== "TEXTAREA") {
            if (e.key === "ArrowLeft") { e.preventDefault(); stepDesignModal(-1); return; }
            if (e.key === "ArrowRight") { e.preventDefault(); stepDesignModal(1); return; }
          }
          return;
        }

        if (e.key === "Escape" && window.innerWidth <= 960 && !document.getElementById("appShell").classList.contains("sidebar-collapsed")) {
          applySidebar(true);
          return;
        }

        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
        if (tag === "input" || tag === "textarea" || tag === "select") return;

        if (e.key === "]" || (e.key.toLowerCase() === "b" && (e.ctrlKey || e.metaKey))) {
          e.preventDefault();
          toggleSidebar();
          return;
        }
        if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          if (document.getElementById("appShell").classList.contains("sidebar-collapsed")) applySidebar(false);
          const sb = document.getElementById("globalSearch");
          if (sb) { sb.focus(); sb.select(); }
          return;
        }
        if (e.key === "?" && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          openHelpDrawer();
          return;
        }
        const viewOrder = ["roadmap", "workflow", "techstack", "erd", "kanban"];
        const num = Number(e.key);
        if (!e.ctrlKey && !e.metaKey && !e.altKey && num >= 1 && num <= 5) {
          e.preventDefault();
          switchView(viewOrder[num - 1]);
        }
      });

      let resizeTimer = 0;
      window.addEventListener("resize", () => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          resizeTimer = 0;
          redrawActiveCanvas();
          if (currentView === "design") rescaleDesignCardIframes();
        }, 120);
      });

      let savedSub = "screens";
      try { savedSub = localStorage.getItem(DESIGN_SUBTAB_KEY) === "system" ? "system" : "screens"; } catch {}
      designSubTab = savedSub;

      let initialView = "roadmap";
      try {
        const lastView = localStorage.getItem(VIEW_KEY);
        if (["roadmap", "workflow", "techstack", "erd", "kanban", "design", "prd", "wiki", "adr", "governance", "specs"].includes(lastView)) {
          initialView = lastView;
        }
      } catch {}
      switchView(initialView);
    }

    boot();
    ${workspaceScript}
  </script>
</body>
</html>
`;
}
