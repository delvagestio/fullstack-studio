export function renderStudioStyles() {
  return `    :root {
      color-scheme: dark light;
      --bg: #1b1b22;
      --sidebar: #15151b;
      --surface: #23242e;
      --surface-hover: #2d2f3c;
      --card: #262732;
      --border: #373a4b;
      --control-border: #7a809c;
      --border-strong: #858ba8;
      --canvas-dot: rgba(255, 255, 255, 0.14);
      --text: #f3f4f8;
      --muted: #a9aec4;
      --accent: #ff6d5a;
      --accent-fg: #ff8b7b;
      --accent-soft: rgba(255, 109, 90, 0.16);
      --focus-ring: #ff9b8d;
      --phase-bg: rgba(255, 109, 90, 0.16);
      --phase-fg: #ff9b8d;
      --todo: #93c5fd;
      --doing: #fbbf24;
      --done: #4ade80;
      --failed: #fca5a5;
      --note: #fbbf24;
      --note-soft: rgba(251, 191, 36, 0.14);
      --stale: #fbbf24;
      --stale-soft: rgba(251, 191, 36, 0.14);
      --wire: #6d738d;
      --wire-active: #ff8b7b;
      --scrim: rgba(11, 11, 16, 0.74);
      --preview-frame-bg: #f8fafc;
      --highlight-bg: rgba(251, 191, 36, 0.28);
      --shadow: 0 4px 16px rgba(0, 0, 0, 0.36), 0 1px 3px rgba(0, 0, 0, 0.24);
      --r-sm: 6px;
      --r-md: 8px;
      --r-lg: 12px;
      --r-pill: 999px;
      --role-coordinator: #ff8b7b;
      --role-frontend: #7dd3fc;
      --role-mobile: #fdba74;
      --role-backend: #4ade80;
      --role-data: #5eead4;
      --role-ai-ml: #c4b5fd;
      --role-qa: #f9a8d4;
      --role-devops: #fbbf24;
      --role-deploy: #fda4af;
      --erd-c-0: #ff8b7b;
      --erd-c-1: #4ade80;
      --erd-c-2: #a5b4fc;
      --erd-c-3: #fbbf24;
      --erd-c-4: #f9a8d4;
      --erd-c-5: #5eead4;
    }
    html[data-theme="light"] {
      color-scheme: light;
      --bg: #f6f6f9;
      --sidebar: #ffffff;
      --surface: #ffffff;
      --surface-hover: #efeef4;
      --card: #ffffff;
      --border: #dcdde6;
      --control-border: #6f748d;
      --border-strong: #686d85;
      --canvas-dot: rgba(82, 88, 112, 0.22);
      --text: #181924;
      --muted: #52566b;
      --accent: #d93b27;
      --accent-fg: #c42e1b;
      --accent-soft: rgba(217, 59, 39, 0.10);
      --focus-ring: #b82b1a;
      --phase-bg: rgba(217, 59, 39, 0.11);
      --phase-fg: #b82b1a;
      --todo: #1d4ed8;
      --doing: #9a4a00;
      --done: #0f7644;
      --failed: #b42318;
      --note: #9a4a00;
      --note-soft: rgba(154, 74, 0, 0.10);
      --stale: #9a4a00;
      --stale-soft: rgba(154, 74, 0, 0.12);
      --wire: #72778e;
      --wire-active: #c42e1b;
      --scrim: rgba(24, 24, 34, 0.45);
      --preview-frame-bg: #ffffff;
      --highlight-bg: rgba(251, 191, 36, 0.35);
      --shadow: 0 2px 10px rgba(24, 24, 34, 0.08), 0 1px 2px rgba(24, 24, 34, 0.05);
      --role-coordinator: #c42e1b;
      --role-frontend: #0369a1;
      --role-mobile: #9a3412;
      --role-backend: #0f7644;
      --role-data: #0f766e;
      --role-ai-ml: #6b21a8;
      --role-qa: #9d174d;
      --role-devops: #9a4a00;
      --role-deploy: #9f1239;
      --erd-c-0: #c42e1b;
      --erd-c-1: #0f7644;
      --erd-c-2: #3730a3;
      --erd-c-3: #9a4a00;
      --erd-c-4: #9d174d;
      --erd-c-5: #0f766e;
    }
    @media (prefers-color-scheme: light) {
      html[data-theme="system"] {
        color-scheme: light;
        --bg: #f6f6f9;
        --sidebar: #ffffff;
        --surface: #ffffff;
        --surface-hover: #efeef4;
        --card: #ffffff;
        --border: #dcdde6;
        --control-border: #6f748d;
        --border-strong: #686d85;
        --canvas-dot: rgba(82, 88, 112, 0.22);
        --text: #181924;
        --muted: #52566b;
        --accent: #d93b27;
        --accent-fg: #c42e1b;
        --accent-soft: rgba(217, 59, 39, 0.10);
        --focus-ring: #b82b1a;
        --phase-bg: rgba(217, 59, 39, 0.11);
        --phase-fg: #b82b1a;
        --todo: #1d4ed8;
        --doing: #9a4a00;
        --done: #0f7644;
        --failed: #b42318;
        --note: #9a4a00;
        --note-soft: rgba(154, 74, 0, 0.10);
        --stale: #9a4a00;
        --stale-soft: rgba(154, 74, 0, 0.12);
        --wire: #72778e;
        --wire-active: #c42e1b;
        --scrim: rgba(24, 24, 34, 0.45);
        --preview-frame-bg: #ffffff;
        --highlight-bg: rgba(251, 191, 36, 0.35);
        --shadow: 0 2px 10px rgba(24, 24, 34, 0.08), 0 1px 2px rgba(24, 24, 34, 0.05);
        --role-coordinator: #c42e1b;
        --role-frontend: #0369a1;
        --role-mobile: #9a3412;
        --role-backend: #0f7644;
        --role-data: #0f766e;
        --role-ai-ml: #6b21a8;
        --role-qa: #9d174d;
        --role-devops: #9a4a00;
        --role-deploy: #9f1239;
        --erd-c-0: #c42e1b;
        --erd-c-1: #0f7644;
        --erd-c-2: #3730a3;
        --erd-c-3: #9a4a00;
        --erd-c-4: #9d174d;
        --erd-c-5: #0f766e;
      }
    }

    * { box-sizing: border-box; scrollbar-color: var(--border-strong) transparent; }
    ::selection { background: var(--accent-soft); color: var(--text); }
    html, body {
      height: 100%; margin: 0;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg); color: var(--text); overflow: hidden;
      font-size: 14px;
    }
    button, input, select, textarea { font: inherit; color: inherit; }
    a[href], button, summary, select, label[for], [role="button"] { cursor: pointer; }
    button:disabled, [aria-disabled="true"] { cursor: not-allowed !important; opacity: 0.48; }
    :is(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
      outline: 2px solid var(--focus-ring);
      outline-offset: 2px;
    }

    .skip-link {
      position: fixed; left: 12px; top: -120px; z-index: 60;
      background: var(--surface); color: var(--text);
      border: 2px solid var(--focus-ring); border-radius: var(--r-md);
      padding: 10px 14px; font-weight: 700; text-decoration: none;
      box-shadow: var(--shadow);
    }
    .skip-link:focus { top: 12px; }
    .sr-only {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }

    .app {
      display: grid;
      grid-template-columns: 1fr 312px;
      height: 100dvh;
      width: 100%;
      transition: grid-template-columns 0.2s ease;
    }
    .app.sidebar-collapsed { grid-template-columns: 1fr 56px; }

    .main { position: relative; overflow: hidden; display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 16px; border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--sidebar) 92%, transparent);
      backdrop-filter: blur(8px); z-index: 8; flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .brand-mark {
      width: 36px; height: 36px; border: 1px solid transparent; background: transparent; padding: 0;
      border-radius: var(--r-md); display: grid; place-items: center;
      flex-shrink: 0; transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .brand-mark:hover { transform: scale(1.04); border-color: var(--control-border); }
    .brand-mark:active { transform: scale(0.96); }
    .brand-logo-svg { width: 34px; height: 34px; display: block; overflow: visible; }
    .fs-layer-top, .fs-layer-mid, .fs-layer-bot { transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
    .brand-mark:hover .fs-layer-top { transform: translateY(-2.2px); }
    .brand-mark:hover .fs-layer-mid { transform: translateY(0.5px); }
    .brand-mark:hover .fs-layer-bot { transform: translateY(2.2px); }
    .brand-title-row { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
    .brand-title { margin: 0; font-weight: 700; font-size: 15px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .brand-sub { font-size: 12px; color: var(--muted); }
    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .segmented {
      display: inline-flex; background: var(--bg); border: 1px solid var(--control-border);
      border-radius: var(--r-md); padding: 3px; gap: 2px; flex-wrap: wrap;
    }
    .segmented button {
      border: 0; background: transparent; padding: 6px 10px; border-radius: var(--r-sm);
      font-size: 12.5px; font-weight: 600; color: var(--muted); min-height: 32px;
      transition: background 0.12s ease, color 0.12s ease;
    }
    .segmented button:hover { color: var(--text); }
    .segmented button.active { background: var(--surface); color: var(--text); border: 1px solid var(--control-border); padding: 5px 9px; }
    .icon-btn {
      display: inline-flex; align-items: center; gap: 6px;
      border: 1px solid var(--control-border); background: var(--surface); border-radius: var(--r-sm);
      padding: 6px 10px; font-size: 12.5px; font-weight: 600; color: var(--text); min-height: 34px;
      transition: border-color 0.12s ease, color 0.12s ease, background 0.12s ease;
    }
    .icon-btn:hover { border-color: var(--accent-fg); color: var(--accent-fg); }
    .icon-btn.active { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); }
    .live-pill {
      display: inline-flex; align-items: center; gap: 5px;
      border: 0; background: transparent; border-radius: var(--r-sm);
      padding: 2px 7px; font-size: 12px; font-weight: 600; color: var(--muted); min-height: 26px;
      flex-shrink: 0; transition: color 0.14s ease, background 0.14s ease;
    }
    .live-pill:hover { background: var(--surface-hover); color: var(--text); }
    .live-dot { width: 7px; height: 7px; border-radius: var(--r-pill); background: var(--muted); flex-shrink: 0; }
    .live-pill.connected { color: var(--done); }
    .live-pill.connected .live-dot { background: var(--done); }
    .live-pill.reconnecting { color: var(--doing); }
    .live-pill.reconnecting .live-dot { background: var(--doing); }
    .live-pill.auto-on { color: var(--accent-fg); }
    .live-pill.auto-on .live-dot { background: var(--accent-fg); }

    .sse-error-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 8px 16px; border-bottom: 1px solid var(--doing);
      background: color-mix(in srgb, var(--doing) 12%, var(--surface));
      color: var(--text); font-size: 12.5px; z-index: 7;
    }
    .search-active-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 8px 14px; margin-bottom: 12px;
      background: var(--accent-soft); border: 1px solid var(--accent-fg);
      border-radius: var(--r-md); font-size: 13px; color: var(--text);
    }
    .canvas-subbar .search-active-banner { width: 100%; margin-bottom: 0; }

    .view-area { position: relative; flex: 1; overflow: hidden; display: none; min-height: 0; }
    .view-area.active { display: flex; flex-direction: column; }

    /* Shared Canvas Toolbar & Viewport */
    .canvas-subbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 16px; border-bottom: 1px solid var(--border);
      background: var(--surface);
      flex-wrap: wrap; z-index: 6;
    }
    .pill-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .phase-chip {
      display: inline-flex; align-items: center; gap: 7px;
      border: 1px solid var(--control-border); background: var(--card); border-radius: var(--r-md);
      padding: 5px 11px; font-size: 12.5px; font-weight: 600; min-height: 32px;
      transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
    }
    .phase-chip:hover { border-color: var(--accent-fg); }
    .phase-chip.active { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); }
    .gate-tag {
      display: inline-flex; align-items: center; justify-content: center; gap: 4px;
      font-size: 11.5px; font-weight: 700; line-height: 1.2; padding: 3px 9px;
      border-radius: var(--r-pill); white-space: nowrap; flex-shrink: 0;
      background: var(--surface-hover); color: var(--muted);
    }
    .gate-tag.done { background: color-mix(in srgb, var(--done) 14%, var(--surface)); color: var(--done); }
    .gate-tag.doing { background: color-mix(in srgb, var(--doing) 14%, var(--surface)); color: var(--doing); }
    .gate-tag.failed { background: color-mix(in srgb, var(--failed) 14%, var(--surface)); color: var(--failed); }
    .gate-tag.todo { background: color-mix(in srgb, var(--todo) 14%, var(--surface)); color: var(--todo); }
    .gate-tag.note { background: var(--note-soft); color: var(--note); }

    .canvas-viewport {
      position: relative; flex: 1; overflow: hidden; cursor: grab;
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
      user-select: none;
      touch-action: none;
    }
    .canvas-viewport.dragging { cursor: grabbing; }
    .canvas-stage {
      position: absolute; top: 0; left: 0; transform-origin: 0 0;
      padding: 40px 56px; min-width: 1080px;
    }
    .canvas-svg {
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      pointer-events: none; overflow: visible; z-index: 1;
    }
    .canvas-svg-labels { z-index: 5; pointer-events: none; }
    .wire-label-group.dim { opacity: 0.22; }
    .wire { fill: none; stroke: var(--wire); stroke-width: 1.8; transition: stroke 0.15s ease, opacity 0.15s ease, stroke-width 0.15s ease; }
    .wire.active { stroke: var(--wire-active); stroke-width: 2.5; }
    .wire.dim { opacity: 0.22; }
    .wire-flow {
      fill: none; stroke: var(--accent-fg); stroke-width: 2.1; stroke-dasharray: 7 10;
      animation: techFlowMove 1.45s linear infinite; opacity: 0.68; pointer-events: none;
    }
    .wire-flow.active { opacity: 1; stroke-width: 2.6; stroke: var(--wire-active); }
    .wire-flow.dim { opacity: 0.14; }
    .wire-label-bg { fill: var(--surface); stroke: var(--control-border); stroke-width: 1; rx: 5; }
    .wire-label-txt { fill: var(--muted); font-size: 12px; font-weight: 600; font-family: system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; }
    .wire-label-txt.active { fill: var(--accent-fg); }

    .draggable-node { cursor: grab; position: relative; z-index: 2; touch-action: none; }
    .draggable-node.node-dragging { cursor: grabbing; z-index: 20; box-shadow: var(--shadow); border-color: var(--accent-fg); }
    .align-animating .draggable-node { transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); }

    .zoom-controls {
      position: absolute; left: 16px; bottom: 16px; z-index: 7;
      display: flex; flex-direction: column; padding: 0; gap: 0;
      background: var(--surface); border: 1px solid var(--control-border); border-radius: var(--r-md); box-shadow: var(--shadow);
    }
    .zoom-controls button {
      width: 38px; height: 38px; border: 0; background: transparent; border-radius: 0;
      display: grid; place-items: center; color: var(--text); padding: 0;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .zoom-controls button:first-child { border-radius: var(--r-md) var(--r-md) 0 0; }
    .zoom-controls button:last-child { border-radius: 0 0 var(--r-md) var(--r-md); }
    .zoom-controls button + button { border-top: 1px solid var(--control-border); }
    .zoom-controls button:hover { background: var(--surface-hover); color: var(--accent-fg); }
    .zoom-controls button svg { width: 16px; height: 16px; display: block; }
    .zoom-controls button.align-btn { color: var(--accent-fg); }

    /* Roadmap Horizontal Feature x Phase Matrix Canvas */
    .roadmap-grid {
      position: relative; z-index: 2;
      display: grid; grid-template-columns: 225px 1fr; gap: 64px; align-items: start;
    }
    .root-node {
      background: var(--card); border: 1.5px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 14px 16px;
    }
    .root-node .title { font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; }
    .root-node .sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .root-bar { height: 6px; background: var(--border); border-radius: var(--r-pill); overflow: hidden; margin-top: 10px; }
    .root-bar > div { height: 100%; background: var(--done); }
    .roadmap-matrix { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
    .rm-matrix-head {
      display: grid; gap: 54px; align-items: stretch;
    }
    .rm-col-head-feature {
      background: var(--surface);
      border: 1px dashed var(--border-strong); border-radius: var(--r-md); padding: 9px 13px;
      font-size: 12px; font-weight: 700; letter-spacing: 0.04em; color: var(--muted);
      display: flex; align-items: center; justify-content: space-between;
    }
    .rm-phase-col-head {
      background: var(--surface);
      border: 1px dashed var(--border-strong); border-radius: var(--r-md); padding: 8px 12px;
      display: flex; flex-direction: column; gap: 5px;
    }
    .rm-feature-row { display: grid; gap: 54px; align-items: start; }
    .rm-phase-cell { min-width: 0; }
    .rm-cell-empty {
      min-height: 76px; border: 1px dashed var(--border-strong); border-radius: var(--r-md);
      background: color-mix(in srgb, var(--surface) 45%, transparent);
      display: grid; place-items: center; color: var(--muted); font-size: 12.5px;
    }
    .rm-phase-card { display: flex; flex-direction: column; gap: 7px; }
    .rev-chip {
      font-size: 12px; font-weight: 700; padding: 2px 7px; border-radius: var(--r-sm);
      background: color-mix(in srgb, var(--doing) 14%, var(--card));
      color: var(--doing); border: 1px solid color-mix(in srgb, var(--doing) 40%, transparent);
      flex-shrink: 0;
    }
    .rm-status-filters { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
    .node-card {
      background: var(--card); border: 1.5px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 12px 14px; transition: border-color 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
    }
    .node-card:hover { border-color: var(--accent-fg); box-shadow: var(--shadow); }
    .node-card.selected { border-color: var(--accent-fg); box-shadow: 0 0 0 2.5px var(--accent-soft); }
    .node-card.dim { opacity: 0.38; }
    .node-head { display: flex; justify-content: space-between; align-items: start; gap: 8px; margin-bottom: 6px; }
    .node-title { font-weight: 700; font-size: 13.5px; line-height: 1.35; }
    .node-inspect-btn { cursor: pointer; }
    .phase-pill {
      font-size: 12px; font-weight: 700; letter-spacing: 0.03em;
      padding: 2px 8px; border-radius: var(--r-sm); background: var(--phase-bg); color: var(--phase-fg); flex-shrink: 0;
    }
    .comment-snippet {
      margin-top: 7px; font-size: 12px; line-height: 1.45; color: var(--muted);
      background: color-mix(in srgb, var(--surface-hover) 62%, transparent);
      border: 1px solid var(--border); padding: 6px 9px; border-radius: var(--r-sm);
    }
    .user-note-pill {
      display: inline-flex; align-items: center; gap: 5px; margin-top: 7px;
      font-size: 12px; font-weight: 600; color: var(--note); background: var(--note-soft);
      border: 1px solid color-mix(in srgb, var(--note) 40%, transparent);
      border-radius: var(--r-sm); padding: 3px 8px;
    }
    .status-line { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); margin-top: 6px; }
    .dot { width: 8px; height: 8px; border-radius: var(--r-pill); display: inline-block; flex-shrink: 0; }
    .dot.done { background: var(--done); }
    .dot.doing { background: var(--doing); }
    .dot.todo { background: var(--todo); }
    .dot.failed { background: var(--failed); }
    .sub-head {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 12px; font-weight: 700; letter-spacing: 0.04em; color: var(--muted);
      margin-bottom: 8px; text-transform: uppercase;
    }
    .mini-list { display: flex; flex-direction: column; gap: 6px; }
    .mini-item {
      display: flex; align-items: center; gap: 7px; text-align: left; width: 100%;
      background: color-mix(in srgb, var(--surface-hover) 72%, transparent);
      border: 1px solid var(--control-border); border-radius: var(--r-sm); padding: 6px 9px;
      font-size: 12px; line-height: 1.35; min-height: 32px;
    }
    .mini-item:hover { border-color: var(--accent-fg); background: var(--surface-hover); }
    .mini-item span.lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
    .dep-chip { font-size: 12px; color: var(--muted); border: 1px solid var(--border); border-radius: var(--r-sm); padding: 1px 6px; flex-shrink: 0; }
    .more-btn {
      margin-top: 7px; width: 100%; border: 1px solid var(--control-border); background: var(--surface);
      color: var(--text); font-size: 12px; font-weight: 600; border-radius: var(--r-sm);
      padding: 5px 10px; min-height: 30px; text-align: center;
    }
    .more-btn:hover { border-color: var(--accent-fg); color: var(--accent-fg); }

    /* Architecture Flow Canvas & Nodes */
    .page-scroll {
      flex: 1; overflow-y: auto; padding: 22px 26px;
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
    }
    .page-wrap { max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .hero-card {
      background: var(--card); border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap;
    }
    @keyframes techFlowMove {
      from { stroke-dashoffset: 36; }
      to { stroke-dashoffset: 0; }
    }
    .ts-wire-base { fill: none; stroke: var(--wire); stroke-width: 2; opacity: 0.6; }
    .ts-wire-flow {
      fill: none; stroke: var(--accent-fg); stroke-width: 2.4; stroke-dasharray: 8 10;
      animation: techFlowMove 1.4s linear infinite; opacity: 0.8;
    }
    .ts-wire-base.active, .ts-wire-flow.active { opacity: 1; stroke-width: 3; }
    .ts-wire-base.dim, .ts-wire-flow.dim { opacity: 0.16; }

    .wf-cols { position: relative; z-index: 2; display: flex; align-items: center; gap: 148px; }
    .wf-col { display: flex; flex-direction: column; gap: 36px; min-width: 270px; max-width: 310px; }
    .wf-node {
      --nc: var(--accent-fg);
      position: relative;
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--nc) 45%, var(--border-strong));
      border-radius: var(--r-lg); padding: 14px 15px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
    }
    .wf-node:hover { border-color: var(--nc); box-shadow: var(--shadow); }
    .wf-node.selected { border-color: var(--nc); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--nc) 25%, transparent); }
    .wf-node.dim { opacity: 0.36; }
    .wf-port {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 13px; height: 13px; border-radius: var(--r-pill);
      background: var(--surface); border: 2.5px solid var(--nc); z-index: 4;
    }
    .wf-port.in { left: -7px; }
    .wf-port.out { right: -7px; }
    .wf-top { display: flex; align-items: center; gap: 11px; margin-bottom: 10px; }
    .wf-icon-box {
      width: 44px; height: 44px; border-radius: var(--r-md); display: grid; place-items: center;
      background: color-mix(in srgb, var(--nc) 12%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--nc) 45%, transparent);
      flex-shrink: 0;
    }
    .wf-icon-box svg { width: 26px; height: 26px; display: block; }
    .wf-sub { font-size: 12px; font-weight: 800; letter-spacing: 0.02em; color: var(--nc); }
    .wf-title { font-weight: 700; font-size: 14px; line-height: 1.25; margin-top: 2px; }
    .wf-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
    .wf-pill {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 12px; font-weight: 600; padding: 4px 9px; border-radius: var(--r-pill);
      background: color-mix(in srgb, var(--surface-hover) 82%, transparent);
      border: 1px solid var(--border);
    }
    .wf-pill svg { width: 15px; height: 15px; flex-shrink: 0; display: block; }
    .wf-stack-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
    .wf-stack-row {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 6px 8px; border-radius: var(--r-sm);
      background: color-mix(in srgb, var(--surface-hover) 72%, transparent);
      border: 1px solid var(--border);
    }
    .wf-stack-icon {
      width: 24px; height: 24px; border-radius: var(--r-xs, 6px);
      display: grid; place-items: center; flex-shrink: 0;
      background: color-mix(in srgb, var(--nc) 10%, var(--surface));
    }
    .wf-stack-icon svg { width: 15px; height: 15px; display: block; }
    .wf-stack-info { min-width: 0; flex: 1; }
    .wf-stack-name { font-size: 12px; font-weight: 700; line-height: 1.25; color: var(--text); }
    .wf-stack-role { font-size: 11.5px; line-height: 1.32; color: var(--muted); margin-top: 1px; }
    .wf-explain {
      font-size: 12px; line-height: 1.45; color: var(--muted);
      border-top: 1px solid var(--border); padding: 8px 0 0; margin-top: 2px;
    }
    .ts-arch-layout { position: relative; z-index: 2; display: flex; flex-direction: column; gap: 36px; align-items: stretch; }
    .ts-runtime-zone { display: flex; flex-direction: column; gap: 16px; }
    .ts-zone-label {
      font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
      color: var(--muted); display: inline-flex; align-items: center; gap: 8px;
    }
    .ts-zone-label-foundation { color: var(--role-deploy); }
    .ts-foundation-band {
      position: relative; z-index: 2; padding: 16px 18px 18px; border-radius: var(--r-lg);
      border: 1.5px dashed color-mix(in srgb, var(--role-deploy) 42%, var(--border-strong));
      background: color-mix(in srgb, var(--surface) 78%, var(--bg));
      display: flex; flex-direction: column; gap: 12px;
    }
    .ts-foundation-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .wf-node-foundation { cursor: pointer; max-width: none; width: 100%; }
    .wf-stack-list-wide { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin-bottom: 10px; }

    /* Node-Graph + BPMN Application Workflow Canvas */
    #workflowViewport {
      background-image: radial-gradient(color-mix(in srgb, var(--border-strong) 72%, transparent) 1.2px, transparent 1.2px);
      background-size: 20px 20px;
    }
    .flow-cols { position: relative; z-index: 2; display: flex; align-items: center; gap: 112px; padding: 12px 10px 44px; }
    .flow-col { display: flex; flex-direction: column; gap: 36px; min-width: 224px; max-width: 268px; align-items: stretch; }
    @keyframes wfSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes wfEdgeDraw {
      from { stroke-dashoffset: 32; }
      to { stroke-dashoffset: 0; }
    }
    .flow-node {
      --fc: var(--role-frontend);
      position: relative;
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--fc) 38%, var(--border-strong));
      border-radius: 10px; padding: 12px 14px;
      display: flex; flex-direction: column; gap: 6px;
      box-shadow: inset 3.5px 0 0 var(--fc), 0 2px 8px color-mix(in srgb, var(--text) 5%, transparent);
      transition: border-color 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
    }
    .flow-node.kind-trigger { --fc: #10b981; border-radius: 26px 10px 10px 26px; box-shadow: inset 4px 0 0 var(--fc), 0 2px 8px color-mix(in srgb, var(--text) 5%, transparent); }
    .flow-node.kind-decision {
      --fc: #f59e0b;
      background: transparent; border: none; box-shadow: none;
      align-items: center; text-align: center; padding: 8px 6px 6px;
    }
    .flow-node.kind-database { --fc: #0f7b6c; border-radius: 12px; }
    .flow-node.kind-external { --fc: #6366f1; border-style: dashed; }
    .flow-node.kind-endpoint { --fc: #1e293b; border-radius: 24px; border-width: 2.5px; box-shadow: 0 2px 8px color-mix(in srgb, var(--text) 5%, transparent); }
    :root[data-theme="dark"] .flow-node.kind-endpoint { --fc: #cbd5e1; }
    .flow-node:hover { border-color: var(--fc); box-shadow: 0 6px 18px color-mix(in srgb, var(--fc) 14%, transparent); }
    .flow-node.kind-decision:hover { box-shadow: none; }
    .flow-node.selected { border-color: var(--fc); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--fc) 26%, transparent); }
    .flow-node.kind-decision.selected .bpmn-diamond { box-shadow: 0 0 0 3px color-mix(in srgb, var(--fc) 32%, transparent); }
    .flow-node.dim { opacity: 0.3; }
    .flow-node.is-running { border-color: #10b981; box-shadow: 0 0 0 2.5px rgba(16, 185, 129, 0.24); }
    .flow-node.kind-decision.is-running { box-shadow: none; }
    .flow-node.kind-decision.is-running .bpmn-diamond { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.28); }
    .flow-node.is-visited { border-color: #10b981; }
    .flow-node.kind-decision.is-visited { box-shadow: none; }
    .flow-node.kind-decision.is-visited .bpmn-diamond { border-color: #10b981; }
    .bpmn-diamond-wrap { position: relative; width: 62px; height: 62px; display: grid; place-items: center; margin: 2px auto 4px; }
    .bpmn-diamond {
      width: 44px; height: 44px; transform: rotate(45deg);
      border-radius: 6px; background: color-mix(in srgb, var(--fc) 14%, var(--card));
      border: 2.5px solid var(--fc); display: grid; place-items: center;
      transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .bpmn-diamond-glyph {
      transform: rotate(-45deg); color: var(--fc); display: grid; place-items: center;
      font-weight: 800; font-size: 16px; line-height: 1;
    }
    .bpmn-gw-label {
      background: var(--card); border: 1px solid var(--border); border-radius: 8px;
      padding: 5px 9px; max-width: 210px;
    }
    .flow-exec-badge {
      position: absolute; top: -9px; right: 10px;
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: var(--r-pill);
      background: #10b981; color: #052e16; z-index: 6;
    }
    .flow-exec-badge.is-active { background: #0f172a; color: #f8fafc; border: 1.5px solid #10b981; }
    .wf-spinner {
      width: 9px; height: 9px; border-radius: 50%;
      border: 1.8px solid rgba(16, 185, 129, 0.3); border-top-color: #10b981;
      display: inline-block; animation: wfSpin 0.75s linear infinite;
    }
    .flow-port {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 11px; height: 11px; border-radius: 50%;
      background: var(--card); border: 2px solid var(--fc); z-index: 4;
      transition: background 0.16s ease, border-color 0.16s ease;
    }
    .flow-node.is-running .flow-port, .flow-node.is-visited .flow-port { background: #10b981; border-color: #10b981; }
    .flow-port.in { left: -6px; }
    .flow-port.out { right: -6px; }
    .flow-node.kind-decision .flow-port { top: 39px; }
    .flow-node.kind-decision .flow-port.in { left: calc(50% - 36px); }
    .flow-node.kind-decision .flow-port.out { right: calc(50% - 36px); }
    .flow-top { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .flow-ico {
      width: 34px; height: 34px; border-radius: 8px; display: grid; place-items: center; flex-shrink: 0;
      background: color-mix(in srgb, var(--fc) 12%, var(--surface)); color: var(--fc);
    }
    .flow-node.kind-trigger .flow-ico { border-radius: 50%; border: 1.5px solid var(--fc); }
    .flow-node.kind-endpoint .flow-ico { border-radius: 50%; border: 2.5px solid var(--fc); }
    .flow-ico svg { width: 17px; height: 17px; display: block; }
    .flow-meta { min-width: 0; flex: 1; }
    .flow-kind { font-size: 11px; font-weight: 700; color: var(--fc); line-height: 1.2; text-transform: uppercase; letter-spacing: 0.03em; }
    .flow-title { font-size: 13.5px; font-weight: 700; line-height: 1.3; color: var(--text); overflow-wrap: anywhere; }
    .flow-group { font-size: 11px; color: var(--muted); border-top: 1px solid var(--border); padding-top: 5px; margin-top: 2px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .flow-file-pill {
      font-size: 10.5px; font-weight: 700; padding: 1px 6px; border-radius: var(--r-pill);
      background: color-mix(in srgb, var(--fc) 10%, var(--surface)); color: var(--fc); white-space: nowrap;
    }
    /* BPMN Swimlane Pool Layout */
    .bpmn-lanes { position: relative; z-index: 2; display: flex; flex-direction: column; min-width: max-content; border: 1.5px solid var(--border-strong); border-radius: 10px; overflow: hidden; background: color-mix(in srgb, var(--surface) 46%, transparent); margin: 10px 8px 44px; }
    .bpmn-lane { display: flex; align-items: stretch; border-bottom: 1px dashed var(--border-strong); min-height: 126px; }
    .bpmn-lane:last-child { border-bottom: none; }
    .bpmn-lane-head {
      width: 156px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; text-align: center;
      padding: 12px 10px; font-size: 11.5px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
      color: var(--text); background: color-mix(in srgb, var(--surface) 92%, var(--bg)); border-right: 1.5px solid var(--border-strong);
    }
    .bpmn-lane-track { display: flex; align-items: center; gap: 84px; padding: 18px 28px; flex: 1; }
    .bpmn-lane-cell { width: 236px; display: flex; flex-direction: column; gap: 18px; justify-content: center; flex-shrink: 0; }
    /* Smooth Node-Graph / BPMN Wires (calm at rest, crisp emerald during execution) */
    .flow-wire-base { fill: none; stroke: var(--wire); stroke-width: 2; stroke-linejoin: round; opacity: 0.72; transition: stroke 0.16s ease, opacity 0.16s ease; }
    .flow-wire-base.dashed { stroke-dasharray: 6 5; opacity: 0.65; }
    .flow-wire-base.back { stroke: #f59e0b; stroke-dasharray: 5 4; opacity: 0.7; }
    .flow-wire-flow { fill: none; stroke: #10b981; stroke-width: 2.6; stroke-linejoin: round; opacity: 0; pointer-events: none; transition: opacity 0.18s ease; }
    .flow-wire-flow.active { opacity: 0.92; stroke: var(--accent-fg); stroke-width: 2.6; }
    .flow-wire-flow.is-done { opacity: 1; stroke: #10b981; stroke-width: 2.4; }
    .flow-wire-flow.is-hot { opacity: 1; stroke: #10b981; stroke-width: 3; stroke-dasharray: 10 6; animation: wfEdgeDraw 0.6s linear 1 forwards; }
    .flow-wire-base.dim, .flow-wire-flow.dim { opacity: 0.14; }
    .flow-packet { fill: #10b981; stroke: var(--card); stroke-width: 1.5; pointer-events: none; }
    .wf-label-bg { fill: var(--card); stroke: var(--border-strong); stroke-width: 1; rx: 5; ry: 5; }
    .wf-label-txt { font-size: 10.5px; font-weight: 700; fill: var(--muted); text-anchor: middle; dominant-baseline: central; }
    .wf-label-txt.active { fill: #10b981; }
    @media (prefers-reduced-motion: reduce) {
      .wf-spinner, .flow-wire-flow.is-hot { animation: none !important; }
    }
    .ts-items { display: flex; flex-direction: column; gap: 7px; }
    .ts-item {
      display: flex; align-items: center; gap: 10px;
      background: color-mix(in srgb, var(--surface-hover) 72%, transparent);
      border: 1px solid var(--border); border-radius: var(--r-md); padding: 7px 10px;
    }
    .ts-icon {
      width: 30px; height: 30px; border-radius: var(--r-sm); display: grid; place-items: center;
      background: var(--surface-hover); border: 1px solid var(--border); flex-shrink: 0;
    }
    .ts-icon svg { width: 19px; height: 19px; display: block; }
    .ts-item-name { font-weight: 700; font-size: 12.5px; line-height: 1.25; }
    .ts-item-role { font-size: 12px; color: var(--muted); line-height: 1.3; margin-top: 1px; }

    /* ERD Canvas */
    .erd-wire-base { fill: none; stroke: var(--wire); stroke-width: 2; opacity: 0.5; transition: stroke 0.15s ease, opacity 0.15s ease; }
    .erd-wire-flow {
      fill: none; stroke: var(--accent-fg); stroke-width: 2.3; stroke-dasharray: 8 10;
      animation: techFlowMove 1.4s linear infinite; opacity: 0.78; pointer-events: none;
    }
    .erd-wire-base.active, .erd-wire-flow.active { opacity: 1; stroke-width: 2.8; }
    .erd-wire-base.dim, .erd-wire-flow.dim { opacity: 0.14; }
    .erd-port-dot { fill: var(--surface); stroke: var(--accent-fg); stroke-width: 2.2; }
    .erd-legend-chip {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 12px; padding: 3px 9px; border-radius: var(--r-pill);
      background: var(--card); border: 1px solid var(--border); color: var(--muted);
    }
    .erd-cols {
      position: relative; z-index: 2;
      display: flex; align-items: flex-start; gap: 108px;
    }
    .erd-col { display: flex; flex-direction: column; gap: 64px; min-width: 265px; max-width: 305px; }
    .erd-table {
      --tc: var(--accent-fg);
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--tc) 42%, var(--border-strong));
      border-top: 3.5px solid var(--tc); border-radius: var(--r-lg);
      overflow: hidden; transition: border-color 0.15s ease, opacity 0.15s ease;
    }
    .erd-table.isolated { border-color: var(--border-strong); border-top: 1.5px solid var(--border-strong); }
    .erd-table:hover { border-color: var(--tc); }
    .erd-table.isolated:hover { border-color: var(--accent-fg); }
    .erd-table.selected { border-color: var(--tc); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--tc) 25%, transparent); }
    .erd-table.dim { opacity: 0.34; }
    .erd-head {
      padding: 10px 12px; background: color-mix(in srgb, var(--tc) 14%, var(--surface));
      border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .erd-table.isolated .erd-head { background: color-mix(in srgb, var(--surface-hover) 72%, var(--surface)); }
    .erd-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .erd-tbl-ico {
      width: 26px; height: 26px; border-radius: var(--r-sm); display: grid; place-items: center;
      background: color-mix(in srgb, var(--tc) 18%, var(--surface)); color: var(--tc); flex-shrink: 0;
    }
    .erd-table.isolated .erd-tbl-ico { background: var(--surface-hover); color: var(--muted); }
    .erd-tbl-ico svg { width: 14px; height: 14px; }
    .erd-name { font-family: ui-monospace, Consolas, monospace; font-weight: 700; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .erd-plain-label {
      padding: 6px 12px; font-size: 12px; line-height: 1.35; color: var(--muted);
      background: color-mix(in srgb, var(--surface-hover) 45%, var(--card));
      border-bottom: 1px solid var(--border);
    }
    .erd-rows { padding: 4px 0; }
    .erd-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 5px 12px; font-size: 12px; border-bottom: 1px solid color-mix(in srgb, var(--border) 50%, transparent);
    }
    .erd-row:last-child { border-bottom: 0; }
    .erd-col-left { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .key-badge { font-size: 12px; font-weight: 800; padding: 1px 6px; border-radius: var(--r-sm); flex-shrink: 0; }
    .key-pk { background: color-mix(in srgb, var(--doing) 15%, var(--card)); color: var(--doing); }
    .key-fk { background: var(--accent-soft); color: var(--accent-fg); }
    .key-uq { background: color-mix(in srgb, var(--done) 14%, var(--card)); color: var(--done); }
    .erd-col-name { font-family: ui-monospace, Consolas, monospace; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .erd-type-pill {
      font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: var(--muted);
      background: var(--bg); border: 1px solid var(--border); border-radius: var(--r-sm); padding: 1px 6px; flex-shrink: 0;
    }

    /* Kanban View & One-Shot Status Transition Animations */
    @keyframes kCardMove {
      0% { opacity: 0.4; transform: translateY(10px) scale(0.97); }
      65% { transform: translateY(-2px) scale(1.01); }
      100% { opacity: 1; transform: none; }
    }
    @keyframes kDonePop {
      0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--done) 45%, transparent); }
      100% { box-shadow: 0 0 0 12px transparent; }
    }
    @keyframes kFailedShake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-3px); }
      40%, 80% { transform: translateX(3px); }
    }
    .kanban-scroll {
      flex: 1; overflow-y: auto; padding: 20px;
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
    }
    .stats-row { display: grid; grid-template-columns: repeat(4, minmax(130px, 1fr)); gap: 12px; margin-bottom: 14px; }
    @media (max-width: 720px) { .stats-row { grid-template-columns: repeat(2, 1fr); } }
    .stat-card {
      background: var(--surface); border: 1px solid var(--control-border); border-radius: var(--r-lg);
      padding: 12px 14px; text-align: left; width: 100%;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .stat-card:hover { border-color: var(--accent-fg); }
    .stat-card.active { border-color: var(--accent-fg); background: var(--accent-soft); }
    .stat-card strong { display: block; font-size: 22px; margin-bottom: 2px; font-variant-numeric: tabular-nums; }
    .stat-card span { font-size: 12px; color: var(--muted); }
    .progress-panel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 12px 16px; margin-bottom: 14px; }
    .progress-meta { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 8px; font-variant-numeric: tabular-nums; }
    .progress-track { height: 8px; background: var(--border); border-radius: var(--r-pill); overflow: hidden; }
    .progress-fill { height: 100%; background: var(--done); transition: width 0.25s ease; }
    .filter-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; align-items: center; }
    .filter-bar select, .filter-bar input {
      background: var(--surface); border: 1px solid var(--control-border); border-radius: var(--r-md);
      padding: 6px 10px; font-size: 12.5px; min-height: 34px;
    }
    .filter-extra-group { display: inline-flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .kanban-cols { display: grid; grid-template-columns: repeat(4, minmax(230px, 1fr)); gap: 12px; align-items: start; }
    @media (max-width: 1180px) { .kanban-cols { grid-template-columns: repeat(2, minmax(220px, 1fr)); } }
    @media (max-width: 640px) { .kanban-cols { grid-template-columns: 1fr; } }
    .k-col { background: color-mix(in srgb, var(--surface) 92%, transparent); border: 1px solid var(--border-strong); border-radius: var(--r-lg); padding: 12px; min-height: 220px; }
    .k-col-head {
      display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 13px;
      padding-bottom: 9px; margin-bottom: 10px; border-bottom: 2px solid var(--border);
    }
    .k-col-todo .k-col-head { border-bottom-color: var(--todo); color: var(--todo); }
    .k-col-doing .k-col-head { border-bottom-color: var(--doing); color: var(--doing); }
    .k-col-done .k-col-head { border-bottom-color: var(--done); color: var(--done); }
    .k-col-failed .k-col-head { border-bottom-color: var(--failed); color: var(--failed); }
    .k-card {
      background: var(--card); border: 1px solid var(--border-strong);
      border-radius: var(--r-md); padding: 11px; margin-bottom: 9px; cursor: pointer;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .k-card:hover { border-color: var(--accent-fg); transform: translateY(-1px); }
    .k-card.doing { border-color: var(--doing); }
    .k-card.failed { border-color: var(--failed); }
    .k-card.just-moved { animation: kCardMove 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    .k-card.just-moved.done { animation: kCardMove 0.42s ease, kDonePop 0.9s ease; }
    .k-card.just-moved.failed { animation: kFailedShake 0.45s ease; }
    .k-card-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 5px; }
    .ref-txt { font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: var(--muted); word-break: break-word; }
    .layer-tag {
      font-size: 12px; font-weight: 700;
      padding: 2px 8px; border-radius: var(--r-pill); border: 1px solid var(--border); color: var(--muted);
    }
    .k-card h3 { margin: 0 0 6px; font-size: 13.5px; line-height: 1.35; }
    .k-fail-banner {
      font-size: 12px; line-height: 1.35; color: var(--failed);
      background: color-mix(in srgb, var(--failed) 12%, var(--card));
      border: 1px solid color-mix(in srgb, var(--failed) 40%, transparent);
      border-radius: var(--r-sm); padding: 6px 8px; margin-bottom: 7px;
    }
    .k-card-foot { font-size: 12px; color: var(--muted); display: flex; justify-content: space-between; gap: 6px; align-items: center; flex-wrap: wrap; }
    .worker-timer {
      font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 700;
      font-variant-numeric: tabular-nums;
      padding: 2px 8px; border-radius: var(--r-pill);
      background: color-mix(in srgb, var(--doing) 14%, var(--card)); color: var(--doing);
    }
    .worker-task-title { font-size: 13px; font-weight: 600; line-height: 1.35; margin-bottom: 4px; }
    .worker-pill {
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700;
      padding: 2px 8px; border-radius: var(--r-pill);
      background: color-mix(in srgb, var(--doing) 14%, var(--card));
      border: 1px solid color-mix(in srgb, var(--doing) 38%, transparent); color: var(--doing);
    }

    /* Design Prototypes Showcase View */
    .design-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr)); gap: 16px; }
    .design-card {
      background: var(--card); border: 1.5px solid var(--border-strong); border-radius: var(--r-lg);
      overflow: hidden; display: flex; flex-direction: column;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .design-card:hover { border-color: var(--accent-fg); box-shadow: var(--shadow); }
    .design-card-head {
      padding: 11px 14px; border-bottom: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
    }
    .design-card-meta { min-width: 0; flex: 1; }
    .design-card-title { font-weight: 700; font-size: 13.5px; line-height: 1.3; overflow-wrap: anywhere; }
    .design-frame-wrap {
      position: relative; height: 340px; overflow: hidden; background: var(--bg);
      display: flex; justify-content: center; align-items: flex-start;
      border-bottom: 1px solid var(--border);
    }
    .design-iframe-scaler {
      flex-shrink: 0; transform-origin: top center; pointer-events: none;
      border: 1px solid var(--border); background: var(--preview-frame-bg);
    }
    .design-preview-img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; aspect-ratio: 4 / 3; }
    .design-empty-preview {
      padding: 24px; text-align: center; color: var(--muted); font-size: 12.5px;
      display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; gap: 8px;
    }
    .design-card-foot {
      padding: 9px 14px; border-top: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .design-modal-backdrop {
      position: fixed; inset: 0; background: var(--scrim); z-index: 40;
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .design-modal-backdrop.open { display: flex; }
    .design-modal {
      width: min(1120px, 96vw); height: min(88dvh, 920px); background: var(--sidebar);
      border: 1px solid var(--border-strong); border-radius: var(--r-lg); overflow: hidden;
      display: flex; flex-direction: column; box-shadow: var(--shadow);
    }
    .design-modal-head {
      padding: 12px 16px; border-bottom: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
    }
    .design-modal-body { flex: 1; background: var(--bg); display: flex; justify-content: center; overflow: auto; padding: 14px; }
    .design-modal-iframe {
      border: 1px solid var(--border-strong); border-radius: var(--r-md);
      background: var(--preview-frame-bg); height: 100%; max-width: 100%; aspect-ratio: 9 / 16;
    }
    .design-sync-banner {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
      padding: 12px 16px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 8px;
    }
    .design-sync-banner.synced { border-color: var(--done); }
    .design-sync-banner.warn { border-color: var(--doing); }
    .design-sync-banner.error { border-color: var(--failed); }
    .design-sync-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .design-filter-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; align-items: center; }
    .design-filter-btn {
      border: 1px solid var(--control-border); background: var(--surface); border-radius: var(--r-md);
      padding: 6px 12px; font-size: 12.5px; font-weight: 600; color: var(--muted); min-height: 34px;
    }
    .design-filter-btn:hover { border-color: var(--accent-fg); color: var(--text); }
    .design-filter-btn.active { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); }
    .design-card-notes { padding: 0 14px 10px; }
    .design-note-btn {
      border: 1px solid var(--control-border); background: var(--bg); border-radius: var(--r-sm);
      padding: 5px 10px; font-size: 12px; font-weight: 600; color: var(--text); min-height: 30px;
    }
    .design-note-btn:hover { border-color: var(--accent-fg); color: var(--accent-fg); }
    .design-note-btn.active { border-color: var(--note); background: var(--accent-soft); color: var(--accent-fg); }
    .design-swatches {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 10px; margin-bottom: 14px;
    }
    /* Studio Prototype Canvas (v2.2.1 Stitch/BikinPakeAI whiteboard) */
    .canvas-toolbar {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
      margin-bottom: 12px; padding: 8px 12px; background: var(--card); border: 1px solid var(--border-strong);
      border-radius: var(--r-lg);
    }
    .canvas-toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .proto-canvas-stage {
      position: relative; overflow: hidden; border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
    }
    .proto-canvas-stage.mode-canvas {
      height: clamp(580px, 78dvh, 900px); touch-action: none; user-select: none;
    }
    .proto-canvas-stage.mode-canvas.tool-hand { cursor: grab; }
    .proto-canvas-stage.mode-canvas.tool-select { cursor: default; }
    .proto-canvas-stage.mode-canvas.dragging { cursor: grabbing; }
    .proto-canvas-stage.mode-canvas .proto-canvas-inner {
      position: absolute; top: 0; left: 0; transform-origin: 0 0;
      display: flex; flex-direction: row; align-items: flex-start; gap: 72px; padding: 96px 120px;
      width: max-content; will-change: transform;
    }
    .proto-artboard {
      position: relative; display: flex; flex-direction: column; gap: 10px; width: max-content;
    }
    .proto-artboard-label {
      display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600;
      color: var(--text); opacity: 0.92; white-space: nowrap; cursor: grab; padding: 2px 0;
      user-select: none;
    }
    .proto-canvas-stage.dragging .proto-artboard-label { cursor: grabbing; }
    .proto-artboard-dot {
      width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; background: var(--border-strong);
    }
    .proto-artboard-dot.approved { background: var(--done); }
    .proto-artboard-dot.has-note { background: var(--note); }
    .proto-artboard-actions-float {
      position: absolute; top: -42px; right: 0; display: none; align-items: center; gap: 6px;
      padding: 4px 8px; background: var(--surface); border: 1px solid var(--control-border);
      border-radius: var(--r-pill); box-shadow: var(--shadow); z-index: 6;
    }
    .proto-artboard.selected .proto-artboard-actions-float { display: flex; }
    .proto-artboard-head {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 6px 10px; background: var(--card); border: 1px solid var(--border-strong);
      border-radius: var(--r-md); box-shadow: var(--shadow-sm); user-select: text;
    }
    .proto-artboard-meta { min-width: 0; flex: 1; }
    .proto-artboard-title { font-weight: 700; font-size: 13.5px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 320px; }
    .proto-artboard-actions { display: flex; gap: 5px; align-items: center; flex-wrap: nowrap; }
    .proto-artboard-frame {
      position: relative; overflow: hidden; border: 1.5px solid var(--border-strong);
      border-radius: var(--r-md); background: var(--preview-frame-bg, #ffffff);
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .proto-artboard-frame:hover {
      border-color: color-mix(in srgb, var(--accent-fg) 65%, var(--border-strong));
      box-shadow: 0 16px 40px rgba(15, 23, 42, 0.22);
    }
    .proto-artboard.selected .proto-artboard-frame {
      border-color: var(--accent-fg);
      box-shadow: 0 0 0 2px var(--accent-fg), 0 18px 44px rgba(15, 23, 42, 0.28);
    }
    .proto-artboard-frame .design-iframe-scaler {
      position: absolute; top: 0; left: 0; transform-origin: top left; border: 0; pointer-events: none;
    }
    .proto-artboard-frame .design-preview-img {
      width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; pointer-events: none;
    }
    .proto-artboard-notes { max-width: 100%; user-select: text; }
    .proto-artboard-notes:empty { display: none; }
    .proto-zoom-pill {
      position: absolute; left: 60px; bottom: 16px; z-index: 7;
      padding: 6px 10px; border-radius: var(--r-md); font-size: 12px; font-weight: 700;
      background: var(--surface); border: 1px solid var(--control-border); color: var(--text);
      box-shadow: var(--shadow); font-variant-numeric: tabular-nums; pointer-events: none;
    }
    .proto-tool-dock {
      position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 8;
      display: flex; align-items: center; gap: 4px; padding: 5px 8px;
      background: color-mix(in srgb, var(--surface) 94%, transparent);
      border: 1px solid var(--control-border); border-radius: var(--r-pill);
      box-shadow: var(--shadow); backdrop-filter: blur(8px);
    }
    .proto-tool-btn {
      min-width: 34px; height: 34px; padding: 0 10px; border: 0; border-radius: var(--r-pill);
      background: transparent; color: var(--muted); cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      font-size: 12px; font-weight: 600; transition: background 0.14s ease, color 0.14s ease;
    }
    .proto-tool-btn svg { width: 16px; height: 16px; display: block; }
    .proto-tool-btn:hover { background: var(--surface-hover); color: var(--text); }
    .proto-tool-btn.active { background: var(--accent-soft); color: var(--accent-fg); }
    .proto-tool-sep { width: 1px; height: 18px; background: var(--border-strong); margin: 0 3px; }
    .proto-minimap {
      position: absolute; right: 16px; bottom: 16px; z-index: 8;
      width: 164px; height: 64px; border-radius: var(--r-md);
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      border: 1px solid var(--control-border); box-shadow: var(--shadow);
      overflow: hidden; cursor: pointer; backdrop-filter: blur(8px);
    }
    .proto-minimap-strip {
      position: relative; width: 100%; height: 100%; display: flex; align-items: center; gap: 4px;
      padding: 10px 8px; box-sizing: border-box;
    }
    .proto-minimap-block {
      flex: 1; min-width: 6px; height: 22px; border-radius: 2px;
      background: var(--border-strong); opacity: 0.72; transition: background 0.15s ease, opacity 0.15s ease;
    }
    .proto-minimap-block.approved { background: var(--done); opacity: 0.85; }
    .proto-minimap-block.selected { background: var(--accent-fg); opacity: 1; }
    .proto-minimap-vp {
      position: absolute; top: 4px; bottom: 4px; left: 4px; width: 32px;
      border: 1.5px solid var(--accent-fg);
      background: color-mix(in srgb, var(--accent-fg) 14%, transparent);
      border-radius: 3px; pointer-events: none;
    }
    .proto-canvas-stage.mode-focus {
      overflow: auto; min-height: 620px; max-height: none; padding: 24px;
      display: flex; flex-direction: column; align-items: center; gap: 16px;
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
    }
    .proto-focus-shell {
      width: 100%; max-width: 1480px; display: flex; flex-direction: column; gap: 12px; align-items: center;
    }
    .proto-focus-shell .proto-artboard-head { width: 100%; max-width: 100%; box-sizing: border-box; }
    .proto-focus-shell .proto-artboard-notes { width: 100%; }
    .proto-focus-frame {
      position: relative; overflow: hidden; border: 1.5px solid var(--border-strong);
      border-radius: var(--r-md); background: #ffffff;
      box-shadow: 0 16px 42px rgba(15, 23, 42, 0.16);
    }
    .proto-focus-frame .proto-focus-iframe {
      position: absolute; top: 0; left: 0; transform-origin: top left; border: 0; pointer-events: auto;
      background: #ffffff;
    }
    .proto-focus-frame .design-preview-img {
      width: 100%; height: auto; display: block;
    }
    .proto-approve-btn {
      border: 1px solid var(--control-border); background: var(--bg); border-radius: var(--r-pill);
      padding: 3px 9px; font-size: 11.5px; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .proto-approve-btn.approved {
      border-color: var(--done); color: var(--done);
      background: color-mix(in srgb, var(--done) 14%, var(--card));
    }
    .token-editor-panel {
      background: var(--card); border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 14px 16px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 10px;
    }
    .token-editor-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px;
    }
    .token-edit-row {
      display: flex; align-items: center; gap: 8px; padding: 6px 8px;
      border: 1px solid var(--border); border-radius: var(--r-md); background: var(--bg);
    }
    .token-edit-row input[type="color"] { width: 28px; height: 28px; border: 0; padding: 0; background: none; cursor: pointer; }
    .token-edit-row input[type="text"] {
      width: 78px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px;
      padding: 3px 6px; border: 1px solid var(--control-border); border-radius: var(--r-sm);
      background: var(--surface); color: var(--text);
    }
    /* PRD Diff & Inline Editor (v2.2.0) */
    .prd-diff-panel, .prd-editor-panel {
      background: var(--card); border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 14px 16px; display: flex; flex-direction: column; gap: 10px;
    }
    .prd-diff-lines {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.5;
      max-height: 380px; overflow: auto; border: 1px solid var(--border); border-radius: var(--r-md);
      background: var(--bg); padding: 8px;
    }
    .prd-diff-line { white-space: pre-wrap; word-break: break-word; padding: 1px 6px; border-radius: 3px; }
    .prd-diff-line.add { background: color-mix(in srgb, var(--done) 16%, transparent); color: var(--text); }
    .prd-diff-line.del { background: color-mix(in srgb, var(--failed) 16%, transparent); color: var(--text); text-decoration: line-through; }
    .prd-diff-line.same { color: var(--muted); }
    .prd-editor-textarea {
      width: 100%; min-height: 340px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px; line-height: 1.55; padding: 12px; border: 1px solid var(--control-border);
      border-radius: var(--r-md); background: var(--bg); color: var(--text); resize: vertical;
    }
    .design-swatch-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-md);
      overflow: hidden; display: flex; flex-direction: column;
    }
    .design-swatch-color { height: 42px; border-bottom: 1px solid var(--border); }
    .design-swatch-meta { padding: 9px 11px; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }
    .design-contrast-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .design-advisory-box {
      border: 1px solid var(--border); background: var(--surface); border-radius: var(--r-md);
      padding: 8px 12px; font-size: 12px; color: var(--muted); margin-bottom: 12px;
      display: flex; flex-direction: column; gap: 4px;
    }
    .design-live-preview-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 12px; margin-bottom: 14px;
    }
    .design-live-card {
      border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .design-live-card-head {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .design-live-surface {
      border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px;
    }
    .design-live-cta {
      display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 6px;
      font-size: 12px; font-weight: 600; cursor: default; user-select: none;
    }
    .design-live-pill {
      display: inline-flex; align-items: center; padding: 5px 10px; border-radius: 6px;
      font-size: 12px; font-weight: 600; border: 1px solid var(--border); cursor: default; user-select: none;
    }
    .design-modal-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .design-modal-note-bar {
      padding: 12px 16px; border-bottom: 1px solid var(--border); background: var(--surface);
    }
    .design-toc { border-color: var(--border); }

    /* Docs Viewer */
    .doc-scroll {
      flex: 1; overflow-y: auto; padding: 24px 30px;
      background-color: var(--bg);
      background-image: radial-gradient(circle, var(--canvas-dot) 1.25px, transparent 1.25px);
      background-size: 20px 20px;
    }
    .doc-box {
      max-width: 900px; margin: 0 auto; background: var(--card);
      border: 1px solid var(--border-strong); border-radius: var(--r-lg); padding: 24px 28px;
      line-height: 1.6; font-size: 14px;
    }
    .doc-box h1, .doc-box h2, .doc-box h3, .doc-box h4 { margin-top: 1.2em; margin-bottom: 0.5em; }
    .doc-box h1:first-child { margin-top: 0; }
    .doc-box pre { background: var(--bg); border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px; overflow-x: auto; font-size: 12.5px; }
    .doc-box code { font-family: ui-monospace, Consolas, monospace; font-size: 0.9em; background: var(--bg); padding: 1px 5px; border-radius: 4px; }
    .doc-box pre code { background: transparent; padding: 0; }
    .doc-box blockquote {
      margin: 12px 0; padding: 10px 14px; border: 1px solid var(--border);
      background: var(--bg); border-radius: var(--r-md); color: var(--muted);
    }
    .doc-box blockquote p { margin: 0; }
    .doc-box hr { border: 0; border-top: 1px solid var(--border); margin: 18px 0; }
    .table-scroll { width: 100%; overflow-x: auto; margin: 14px 0; border: 1px solid var(--border); border-radius: var(--r-md); background: var(--bg); }
    .table-scroll table { margin: 0; border: 0; border-radius: 0; }
    .doc-box table {
      width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;
      background: var(--bg); border: 1px solid var(--border); border-radius: var(--r-md);
    }
    .doc-box th, .doc-box td { padding: 8px 11px; border-bottom: 1px solid var(--border); text-align: left; }
    .doc-box th { background: var(--surface-hover); font-weight: 700; color: var(--text); }
    .doc-box a { color: var(--accent-fg); text-decoration: underline; text-underline-offset: 2px; }
    .doc-box ul.task-list { list-style: none; padding-left: 4px; }
    .doc-box .task-item { display: flex; align-items: flex-start; gap: 8px; margin: 5px 0; }
    .md-check {
      display: inline-grid; place-items: center; width: 18px; height: 18px; flex-shrink: 0;
      margin-top: 2px; border-radius: 4px; border: 1px solid var(--control-border);
      font-size: 12px; font-weight: 800; background: var(--bg); color: var(--muted);
    }
    .md-check.checked { border-color: var(--done); color: var(--done); background: color-mix(in srgb, var(--done) 14%, var(--bg)); }
    .doc-tabs { display: flex; flex-wrap: wrap; gap: 8px; max-width: 900px; margin: 0 auto 14px; }
    .doc-tabs button {
      border: 1px solid var(--control-border); background: var(--surface); border-radius: var(--r-md);
      padding: 6px 12px; font-size: 12.5px; min-height: 34px;
    }
    .doc-tabs button.active { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); font-weight: 600; }
    .doc-hl { background: var(--highlight-bg); color: var(--text); padding: 0 2px; border-radius: 3px; }
    .nav-count.has-hits { color: var(--accent-fg); font-weight: 700; }

    /* Interactive PRD Workspace */
    .prd-shell { max-width: 1180px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .prd-shell .doc-box { max-width: none; width: 100%; margin: 0; padding: 18px 22px; }
    .prd-version-bar {
      background: var(--card); border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 10px 14px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
    }
    .prd-version-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .prd-version-title { font-size: 12.5px; font-weight: 700; color: var(--text); }
    .prd-ver-select {
      min-height: 34px; min-width: 170px; max-width: 100%;
      border: 1px solid var(--control-border); background: var(--bg);
      color: var(--text); border-radius: var(--r-md); padding: 5px 10px;
      font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .prd-ver-select:hover { border-color: var(--accent-fg); }
    .prd-ver-select:focus-visible { outline: 2px solid var(--accent-fg); outline-offset: 2px; }
    .prd-ver-select option { background: var(--surface); color: var(--text); }
    .prd-ver-meta {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      font-size: 12px; color: var(--muted);
    }
    .prd-check-banner {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
      padding: 14px 18px; display: flex; flex-direction: column; gap: 10px;
    }
    .prd-check-banner.ready { border-color: var(--done); }
    .prd-check-banner.warn { border-color: var(--doing); }
    .prd-check-banner.error { border-color: var(--failed); }
    .prd-check-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .prd-check-issues {
      margin: 0; padding-left: 18px; font-size: 12.5px; color: var(--muted);
      display: grid; gap: 4px; max-height: 180px; overflow-y: auto;
    }
    .prd-search-bar {
      background: var(--accent-soft); border: 1px solid var(--accent-fg); border-radius: var(--r-md);
      padding: 9px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;
      font-size: 13px; flex-wrap: wrap;
    }
    .prd-layout { display: grid; grid-template-columns: 268px minmax(0, 1fr); gap: 18px; align-items: start; }
    .prd-toc {
      position: sticky; top: 12px; background: var(--card); border: 1px solid var(--border-strong);
      border-radius: var(--r-lg); padding: 14px; display: flex; flex-direction: column; gap: 8px;
      max-height: calc(100dvh - 130px); overflow-y: auto;
    }
    .prd-toc-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
    .prd-toc-list { display: flex; flex-direction: column; gap: 4px; }
    .prd-toc-item {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      width: 100%; border: 1px solid transparent; background: transparent; border-radius: var(--r-md);
      padding: 7px 9px; font-size: 12.5px; color: var(--muted); text-align: left; min-height: 34px;
    }
    .prd-toc-item:hover { background: var(--surface-hover); color: var(--text); }
    .prd-toc-item.active { background: var(--accent-soft); border-color: var(--accent-fg); color: var(--text); font-weight: 600; }
    .prd-toc-badges { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .prd-dot-warn { width: 8px; height: 8px; border-radius: var(--r-pill); background: var(--doing); display: inline-block; }
    .prd-dot-note { width: 8px; height: 8px; border-radius: var(--r-pill); background: var(--accent-fg); display: inline-block; }
    .prd-content { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .prd-intro-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
      padding: 20px 24px;
    }
    .prd-section {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
      padding: 18px 22px; transition: border-color 0.16s ease;
    }
    .prd-section.has-note { border-color: var(--note); }
    .prd-section.search-hit { border-color: var(--accent-fg); }
    .prd-sec-head {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
      padding-bottom: 10px; margin-bottom: 12px; border-bottom: 1px solid var(--border);
    }
    .prd-sec-head h2 { margin: 0; font-size: 17px; }
    .prd-sec-actions { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .prd-note-btn {
      border: 1px solid var(--control-border); background: var(--bg); border-radius: var(--r-sm);
      padding: 5px 10px; font-size: 12px; font-weight: 600; color: var(--text); min-height: 30px;
    }
    .prd-note-btn:hover { border-color: var(--accent-fg); color: var(--accent-fg); }
    .prd-note-btn.active { border-color: var(--note); background: var(--accent-soft); color: var(--accent-fg); }
    .prd-saved-note {
      margin: 10px 0; padding: 10px 12px; border-radius: var(--r-md);
      border: 1px solid var(--note); background: var(--bg); font-size: 12.5px;
    }
    .prd-inline-note-editor {
      margin: 10px 0 12px; padding: 12px; border-radius: var(--r-md);
      border: 1px solid var(--note); background: var(--bg);
    }
    .prd-note-input {
      width: 100%; min-height: 76px; margin-top: 6px; padding: 8px 10px;
      background: var(--surface); border: 1px solid var(--control-border); border-radius: var(--r-md);
      color: var(--text); font-size: 12.5px; line-height: 1.45; resize: vertical;
    }
    .prd-history-box {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
      padding: 14px 18px; font-size: 12.5px;
    }
    @media (max-width: 960px) {
      .prd-layout { grid-template-columns: 1fr; }
      .prd-toc { position: static; max-height: none; }
    }

    /* Right Collapsible Sidebar (shadcn/ui Zinc-Slate TOC & Preferences) */
    .sidebar-backdrop {
      display: none; position: fixed; inset: 0; background: var(--scrim); z-index: 24;
    }
    .sidebar {
      background: var(--sidebar); border-left: 1px solid var(--border);
      display: flex; flex-direction: column; overflow: hidden;
      padding: 12px; gap: 10px;
      transition: opacity 0.16s ease, padding 0.2s ease;
    }
    .app.sidebar-collapsed .sidebar { padding: 10px 6px; }
    .sidebar-full { display: flex; flex-direction: column; gap: 10px; flex: 1; min-height: 0; }
    .sidebar-rail { display: none; flex-direction: column; align-items: center; gap: 8px; padding-top: 2px; }
    .app.sidebar-collapsed .sidebar-rail { display: flex; }
    .app.sidebar-collapsed .sidebar-full { display: none; }
    .rail-items { display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .rail-divider { width: 28px; height: 1px; background: var(--border); }
    .rail-btn {
      width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid transparent; background: transparent; border-radius: var(--r-md); color: var(--muted);
      transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .rail-btn svg { width: 18px; height: 18px; display: block; }
    .rail-btn:hover { background: var(--surface-hover); color: var(--text); }
    .rail-btn.active { background: var(--surface-hover); border-color: var(--control-border); color: var(--accent-fg); }
    .segmented.icon-only button { width: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
    .segmented.icon-only button.active { padding: 0; }
    .segmented.icon-only svg { width: 16px; height: 16px; display: block; }
    .sidebar-top {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 2px 4px; flex-shrink: 0;
    }
    .sidebar-title {
      font-size: 14px; font-weight: 600; letter-spacing: -0.01em; color: var(--text);
    }
    .sidebar-top-actions { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .sidebar-collapse-icon, .sidebar-top-icon {
      width: 32px; height: 32px; min-height: 32px; padding: 0; justify-content: center;
      border-color: transparent; background: transparent; color: var(--muted);
    }
    .sidebar-collapse-icon:hover, .sidebar-top-icon:hover {
      background: var(--surface-hover); border-color: var(--control-border); color: var(--text);
    }
    .sidebar-toc-card {
      padding: 2px 0 0; flex: 1; min-height: 0;
      display: flex; flex-direction: column; gap: 10px; overflow: hidden;
    }
    .sidebar-search-wrap { position: relative; display: flex; align-items: center; flex-shrink: 0; }
    .sidebar-search-icon {
      position: absolute; left: 10px; width: 15px; height: 15px; color: var(--muted);
      pointer-events: none;
    }
    .search-box {
      width: 100%; background: var(--bg); border: 1px solid var(--control-border);
      border-radius: var(--r-md); padding: 7px 10px 7px 32px; font-size: 13px;
      margin-bottom: 0; min-height: 36px;
    }
    .toc-tree {
      flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden;
      display: flex; flex-direction: column; gap: 2px; padding-right: 2px;
    }
    .toc-group, .toc-subgroup { display: flex; flex-direction: column; }
    .toc-children {
      padding-left: 14px; display: flex; flex-direction: column; gap: 2px;
      border-left: 1px solid var(--border); margin-left: 10px; margin-top: 2px; margin-bottom: 4px;
    }
    .toc-group:not(.open) > .toc-children,
    .toc-subgroup:not(.open) > .toc-children { display: none; }
    .toc-row { display: flex; align-items: center; gap: 4px; width: 100%; }
    .toc-section-btn, .toc-leaf {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      border: 1px solid transparent; background: transparent; border-radius: var(--r-sm);
      padding: 6px 8px; font-size: 13px; text-align: left; color: var(--muted); min-height: 32px;
      transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .toc-section-btn { font-weight: 600; color: var(--text); }
    .toc-leaf:hover, .toc-section-btn:hover { background: var(--surface-hover); color: var(--text); }
    .toc-leaf.active, .toc-section-btn.active {
      background: var(--surface-hover); border-color: var(--control-border); color: var(--text); font-weight: 600;
    }
    .toc-row-main { display: inline-flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
    .toc-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .toc-chevron-btn {
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      width: 24px; height: 28px; padding: 0; border: 1px solid transparent; background: transparent;
      border-radius: var(--r-sm); color: var(--muted);
    }
    .toc-chevron-btn:hover { background: var(--surface-hover); color: var(--text); }
    .toc-chevron {
      width: 14px; height: 14px; flex-shrink: 0; color: var(--muted);
      transition: transform 0.15s ease;
    }
    .toc-group.open > .toc-row .toc-chevron,
    .toc-subgroup.open > .toc-row .toc-chevron,
    .toc-group.open > .toc-section-btn .toc-chevron,
    .toc-subgroup.open > .toc-section-btn .toc-chevron { transform: rotate(90deg); }
    .toc-ico, .toc-brand-ico {
      width: 15px; height: 15px; flex-shrink: 0; color: var(--muted);
      display: inline-flex; align-items: center; justify-content: center;
    }
    .toc-ico svg, .toc-brand-ico svg { width: 15px; height: 15px; display: block; }
    .toc-leaf.active .toc-ico, .toc-section-btn.active .toc-ico { color: var(--accent-fg); }
    .toc-phase-pill {
      font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: var(--r-pill);
      background: var(--phase-bg); color: var(--phase-fg);
      border: 1px solid color-mix(in srgb, var(--phase-fg) 35%, transparent); flex-shrink: 0;
    }
    .toc-count { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .toc-count.has-hits { color: var(--accent-fg); font-weight: 600; }
    .toc-tech-item { font-size: 12.5px; padding: 5px 8px; min-height: 30px; }
    .sidebar-notes-card {
      border-top: 1px solid var(--border);
      padding: 10px 2px 0; margin-bottom: 0; font-size: 12px; flex-shrink: 0;
    }
    .sidebar-notes-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .sidebar-bottom-panel {
      border-top: 1px solid var(--border);
      padding: 10px 2px 2px; display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
    }
    .sidebar-bottom-row {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: nowrap;
    }
    .sidebar-bottom-row #themeSwitch { flex-shrink: 0; }
    .sidebar-bottom-row #detailLensBtn { flex: 1; justify-content: center; min-width: 0; white-space: nowrap; }
    .sidebar-motion-btn {
      width: 34px; min-height: 34px; padding: 0; justify-content: center; flex-shrink: 0;
    }
    .sidebar-motion-btn svg { width: 15px; height: 15px; display: block; }

    @media (max-width: 960px) {
      .app { grid-template-columns: 1fr; }
      .app.sidebar-collapsed { grid-template-columns: 1fr 56px; }
      .app:not(.sidebar-collapsed) .sidebar-backdrop { display: block; }
      .app:not(.sidebar-collapsed) .sidebar {
        position: fixed; top: 0; right: 0; bottom: 0; width: min(310px, 88vw); z-index: 25;
        box-shadow: var(--shadow);
      }
    }

    @media (max-width: 640px) {
      .topbar { padding: 8px 12px; }
      .page-scroll, .kanban-scroll, .doc-scroll { padding: 14px 12px; }
      .doc-box { padding: 16px 14px; }
      .canvas-subbar { padding: 8px 12px; }
      .design-modal-backdrop { padding: 8px; }
    }

    @media (pointer: coarse), (max-width: 960px) {
      .segmented button, .icon-btn, .btn-sm, .live-pill, .phase-chip,
      .toc-leaf, .toc-section-btn, .erd-jump-btn, .erd-reason-chip, .more-btn, .drawer-close,
      .prd-note-btn, .prd-ver-select, .design-note-btn, .design-filter-btn, .prd-toc-item,
      .doc-tabs button {
        min-height: 44px;
      }
      .sidebar-collapse-icon, .sidebar-top-icon, .sidebar-motion-btn { min-width: 44px; min-height: 44px; }
      .zoom-controls button { width: 44px; height: 44px; }
      .segmented.icon-only button { width: 44px; }
    }

    /* Detail & Comment Drawer */
    .drawer-backdrop {
      position: fixed; inset: 0; background: var(--scrim); z-index: 30; display: none;
      justify-content: flex-end;
    }
    .drawer-backdrop.open { display: flex; }
    .drawer {
      width: min(480px, 100vw); height: 100%; background: var(--sidebar);
      border-left: 1px solid var(--border-strong); padding: 20px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow);
    }
    .drawer-head { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
    .drawer-close {
      border: 1px solid var(--control-border); background: var(--surface);
      border-radius: var(--r-md); padding: 6px 12px; font-weight: 600; min-height: 34px;
    }
    .drawer-close:hover { border-color: var(--accent-fg); color: var(--accent-fg); }
    .drawer-box { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px; font-size: 13px; line-height: 1.5; }
    .drawer-textarea {
      width: 100%; min-height: 82px; margin-top: 8px; padding: 8px 10px;
      background: var(--bg); border: 1px solid var(--control-border); border-radius: var(--r-md);
      resize: vertical; font-size: 12.5px; line-height: 1.45;
    }
    .cli-row {
      display: flex; gap: 8px; align-items: center; justify-content: space-between; flex-wrap: wrap;
      font-family: ui-monospace, Consolas, monospace; font-size: 12px;
      background: var(--bg); border: 1px solid var(--border); border-radius: var(--r-md); padding: 8px 10px; margin-top: 6px;
    }
    .btn-sm {
      border: 1px solid var(--control-border); background: var(--surface); border-radius: var(--r-sm);
      padding: 5px 10px; font-size: 12.5px; font-weight: 600; min-height: 32px;
    }
    .btn-sm:hover { border-color: var(--accent-fg); color: var(--accent-fg); }
    .btn-sm.primary { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); }
    .btn-sm.active { border-color: var(--accent-fg); background: var(--accent-soft); color: var(--accent-fg); }

    /* ERD Bar Enhancements, SQL Preview, & Jump Chips */
    .erd-filter-row { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
    .erd-reason-chip {
      font-size: 12px; color: var(--muted); max-width: 300px;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      padding: 4px 10px; border-radius: var(--r-pill); border: 1px dashed var(--control-border);
      background: var(--bg); min-height: 30px;
    }
    .erd-reason-chip:hover { border-color: var(--accent-fg); color: var(--text); }
    .erd-sql-pre {
      margin: 8px 0 0; padding: 12px; border-radius: var(--r-md);
      background: var(--bg); border: 1px solid var(--border);
      font-family: ui-monospace, Consolas, monospace; font-size: 12px; line-height: 1.5;
      overflow-x: auto; max-height: 460px; white-space: pre;
    }
    .erd-jump-btn {
      display: inline-flex; align-items: center; gap: 5px;
      font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 700;
      padding: 4px 9px; border-radius: var(--r-sm); border: 1px solid var(--control-border);
      background: var(--bg); color: var(--accent-fg); min-height: 28px;
    }
    .erd-jump-btn:hover { background: var(--accent-soft); border-color: var(--accent-fg); }
    .erd-idx-chip {
      display: inline-flex; align-items: center; gap: 5px;
      font-family: ui-monospace, Consolas, monospace; font-size: 12px;
      padding: 3px 8px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--bg);
    }

    /* Interactive Swarm Studio Crew Arena */
    .swarm-arena {
      background: var(--surface); border: 1px solid var(--border-strong); border-radius: var(--r-lg);
      padding: 13px 16px; margin-bottom: 14px;
    }
    .crew-head {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      flex-wrap: wrap; margin-bottom: 10px;
    }
    .crew-head-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .crew-head-title { font-size: 13.5px; font-weight: 800; letter-spacing: 0.01em; }
    .crew-head-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .swarm-stage {
      position: relative;
      display: grid; grid-template-columns: minmax(195px, 220px) 1fr; gap: 56px;
      align-items: center; padding: 10px 4px;
    }
    .swarm-stage.is-standby { grid-template-columns: 1fr; gap: 12px; padding: 4px 2px; }
    .swarm-core-wrap {
      position: relative; z-index: 2;
      display: flex; align-items: center; gap: 14px; min-width: 0;
    }
    .swarm-stage:not(.is-standby) .swarm-core-wrap {
      flex-direction: column; align-items: center; text-align: center; gap: 9px;
    }
    .swarm-stage:not(.is-standby) .swarm-core-actions { justify-content: center; }
    @media (max-width: 900px) {
      .swarm-stage { grid-template-columns: 1fr; gap: 16px; }
      .swarm-beam-svg { display: none; }
    }
    .swarm-beam-svg {
      position: absolute; inset: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 1; overflow: visible;
    }
    .swarm-beam-base { fill: none; stroke: var(--wire); stroke-width: 1.8; opacity: 0.34; transition: opacity 0.16s ease; }
    .swarm-beam-flow {
      fill: none; stroke-width: 2.5; stroke-dasharray: 8 10;
      animation: techFlowMove 1.05s linear infinite; opacity: 0.88; transition: opacity 0.16s ease, stroke-width 0.16s ease;
    }
    .swarm-beam-base.dim, .swarm-beam-flow.dim { opacity: 0.14; }
    .swarm-beam-flow.is-hot { opacity: 1; stroke-width: 3.4; animation-duration: 0.65s; }
    .swarm-packet { pointer-events: none; }
    .swarm-core-btn {
      position: relative; width: 74px; height: 74px; border-radius: 50%; flex-shrink: 0;
      border: 2px solid color-mix(in srgb, var(--role-coordinator) 58%, var(--border-strong));
      background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--role-coordinator) 22%, var(--surface)), var(--card));
      display: grid; place-items: center; padding: 0;
      transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease;
    }
    .swarm-core-btn:hover { transform: scale(1.06); border-color: var(--role-coordinator); }
    .swarm-core-btn:active { transform: scale(0.95); }
    .swarm-core-btn .rbot-svg { width: 42px; height: 42px; display: block; overflow: visible; }
    .swarm-orbit-svg {
      position: absolute; inset: -9px; width: 92px; height: 92px; pointer-events: none; overflow: visible;
    }
    .swarm-orbit-ring {
      fill: none; stroke: var(--role-coordinator); stroke-width: 1.4; stroke-dasharray: 6 6; opacity: 0.45;
      transform-origin: center; animation: rbotSpin 18s linear infinite;
    }
    .swarm-core-btn.is-active .swarm-orbit-ring { opacity: 0.85; animation-duration: 7.5s; }
    @keyframes swarmRadarRipple {
      0% { transform: scale(0.9); opacity: 0.72; }
      100% { transform: scale(1.65); opacity: 0; }
    }
    .swarm-radar-ring {
      position: absolute; inset: -4px; border-radius: 50%;
      border: 2px solid var(--role-coordinator); opacity: 0; pointer-events: none;
    }
    .swarm-core-btn.is-pulsing .swarm-radar-ring { animation: swarmRadarRipple 0.7s cubic-bezier(0.22, 1, 0.36, 1) 1; }
    .swarm-core-copy { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .swarm-core-title { font-size: 13.5px; font-weight: 700; color: var(--text); }
    .swarm-core-sub { font-size: 12px; color: var(--muted); line-height: 1.38; }
    .swarm-core-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
    .swarm-satellites {
      position: relative; z-index: 2;
      display: flex; flex-direction: column; gap: 12px; align-items: stretch;
    }
    @keyframes swarmFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }
    .swarm-agent-node {
      --rc: var(--doing);
      position: relative; width: 100%; max-width: 460px; flex: none;
      display: flex; align-items: center; gap: 11px; cursor: pointer;
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--rc) 52%, var(--border-strong));
      border-radius: 36px var(--r-lg) var(--r-lg) 36px; padding: 9px 13px 9px 9px;
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    @media (max-width: 900px) { .swarm-agent-node { max-width: none; } }
    .swarm-agent-node.is-working { animation: swarmFloat 3.4s ease-in-out infinite; animation-delay: var(--bob-delay, 0s); }
    .swarm-agent-node:hover { border-color: var(--rc); transform: translateY(-3px); }
    .swarm-agent-node.stale { border-color: var(--stale); }
    .swarm-emblem {
      position: relative; width: 46px; height: 46px; border-radius: 50%; flex-shrink: 0;
      display: grid; place-items: center;
      background: color-mix(in srgb, var(--rc) 15%, var(--surface));
      border: 1.5px solid color-mix(in srgb, var(--rc) 55%, transparent);
    }
    .swarm-emblem svg { width: 32px; height: 32px; display: block; overflow: visible; }
    .swarm-agent-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .swarm-agent-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
    .swarm-agent-meta { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .swarm-dispatch-tray {
      margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-strong);
      display: flex; flex-direction: column; gap: 7px;
    }
    .swarm-dispatch-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .swarm-dispatch-chip {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 6px 10px; border-radius: var(--r-md);
      background: var(--card); border: 1px solid var(--border); font-size: 12px;
    }
    .swarm-dispatch-chip:hover { border-color: var(--accent-fg); }
    .crew-port {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 10px; height: 10px; border-radius: var(--r-pill);
      background: var(--surface); border: 2px solid var(--rc, var(--accent-fg)); z-index: 4;
    }
    .crew-port.in { left: -6px; }
    @media (max-width: 900px) { .crew-port { display: none; } }
    .crew-avatar {
      width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
      display: grid; place-items: center; overflow: hidden;
      background: color-mix(in srgb, var(--rc, var(--accent-fg)) 13%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--rc, var(--accent-fg)) 44%, transparent);
      color: var(--rc, var(--accent-fg));
    }
    .crew-avatar.sm { width: 38px; height: 38px; border-radius: 50%; }
    .crew-avatar svg { width: 28px; height: 28px; display: block; overflow: visible; }
    .crew-avatar.idle svg { opacity: 0.94; }
    @keyframes rbotBob {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-1.8px); }
    }
    @keyframes rbotBlink {
      0%, 42%, 46%, 100% { transform: scaleY(1); }
      44% { transform: scaleY(0.14); }
    }
    @keyframes rbotScan {
      0%, 100% { transform: translateX(-2.6px); }
      50% { transform: translateX(2.6px); }
    }
    @keyframes rbotPulse {
      0%, 100% { opacity: 0.48; transform: scale(0.92); }
      50% { opacity: 1; transform: scale(1.14); }
    }
    @keyframes rbotSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes rbotWave {
      0%, 100% { transform: scaleY(0.62); opacity: 0.65; }
      50% { transform: scaleY(1.12); opacity: 1; }
    }
    @keyframes rbotCheer {
      0% { transform: translateY(0) rotate(0deg) scale(1); }
      30% { transform: translateY(-3px) rotate(-6deg) scale(1.08); }
      65% { transform: translateY(-1px) rotate(6deg) scale(1.06); }
      100% { transform: translateY(0) rotate(0deg) scale(1); }
    }
    .rbot-body {
      transform-box: fill-box; transform-origin: center;
      animation: rbotBob 2.8s ease-in-out infinite;
      animation-delay: var(--bob-delay, 0s);
    }
    .crew-avatar.is-working .rbot-body { animation-duration: 1.5s; }
    .rbot-eye {
      transform-box: fill-box; transform-origin: center;
      animation: rbotBlink 4.4s ease-in-out infinite;
      animation-delay: var(--bob-delay, 0s);
    }
    .rbot-scan {
      transform-box: fill-box; transform-origin: center;
      animation: rbotScan 2.2s ease-in-out infinite;
    }
    .rbot-pulse {
      transform-box: fill-box; transform-origin: center;
      animation: rbotPulse 1.8s ease-in-out infinite;
    }
    .rbot-spin {
      transform-box: fill-box; transform-origin: center;
      animation: rbotSpin 7.5s linear infinite;
    }
    .rbot-led-a { animation: rbotPulse 1.3s ease-in-out infinite; }
    .rbot-led-b { animation: rbotPulse 1.3s ease-in-out 0.65s infinite; }
    .rbot-bar-1 { transform-box: fill-box; transform-origin: bottom center; animation: rbotWave 1.4s ease-in-out infinite; }
    .rbot-bar-2 { transform-box: fill-box; transform-origin: bottom center; animation: rbotWave 1.4s ease-in-out 0.3s infinite; }
    .rbot-bar-3 { transform-box: fill-box; transform-origin: bottom center; animation: rbotWave 1.4s ease-in-out 0.6s infinite; }
    .rbot-wave { transform-box: fill-box; transform-origin: center; animation: rbotPulse 2s ease-in-out infinite; }
    .swarm-core-btn:hover .rbot-svg,
    .swarm-agent-node:hover .rbot-svg,
    .crew-roster-card:hover .rbot-svg,
    .crew-roster-card:focus-visible .rbot-svg,
    .rbot-svg.is-pinged {
      animation: rbotCheer 0.56s cubic-bezier(0.22, 1, 0.36, 1) 1;
    }
    .crew-role-pill {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 12px; font-weight: 700; letter-spacing: 0.02em;
      padding: 2px 8px; border-radius: var(--r-pill);
      color: var(--rc, var(--accent-fg));
      background: color-mix(in srgb, var(--rc, var(--accent-fg)) 12%, var(--card));
      border: 1px solid color-mix(in srgb, var(--rc, var(--accent-fg)) 36%, transparent);
    }
    .crew-files-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
    .crew-file-chip {
      font-family: ui-monospace, Consolas, monospace; font-size: 12px;
      padding: 2px 7px; border-radius: var(--r-sm);
      background: var(--bg); border: 1px solid var(--border); color: var(--muted);
    }
    .crew-file-chip.warn { color: var(--doing); border-color: color-mix(in srgb, var(--doing) 45%, transparent); }
    .crew-stale-badge {
      font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: var(--r-pill);
      background: var(--stale-soft); color: var(--stale);
      border: 1px solid color-mix(in srgb, var(--stale) 45%, transparent);
    }
    .crew-failed-strip {
      margin-top: 12px; padding-top: 11px; border-top: 1px dashed var(--border-strong);
      display: flex; flex-direction: column; gap: 7px;
    }
    .crew-failed-card {
      width: 100%; text-align: left;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      background: color-mix(in srgb, var(--failed) 8%, var(--card));
      border: 1px solid color-mix(in srgb, var(--failed) 40%, transparent);
      border-radius: var(--r-md); padding: 9px 12px;
    }
    .crew-failed-card:hover { border-color: var(--failed); }
    .crew-roster-grid {
      margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border);
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 9px;
    }
    .crew-roster-card {
      width: 100%; text-align: left;
      --rc: var(--accent-fg);
      background: var(--card); border: 1px solid color-mix(in srgb, var(--rc) 32%, var(--border));
      border-radius: var(--r-md); padding: 10px; display: flex; gap: 10px; align-items: start;
      transition: transform 0.16s ease, border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
    }
    .crew-roster-card:hover {
      transform: translateY(-2px);
      border-color: var(--rc);
      background: var(--surface-hover);
    }
    .crew-roster-card.active {
      border-color: var(--rc);
      background: color-mix(in srgb, var(--rc) 10%, var(--card));
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--rc) 24%, transparent);
    }
    .crew-roster-title { font-size: 12.5px; font-weight: 700; line-height: 1.25; }
    .crew-roster-desc { font-size: 12px; color: var(--muted); line-height: 1.4; margin-top: 3px; }
    .task-files-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .task-log-list { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; max-height: 220px; overflow-y: auto; }
    .task-log-item {
      font-size: 12px; line-height: 1.4; padding: 6px 8px; border-radius: var(--r-sm);
      background: var(--bg); border: 1px solid var(--border);
    }

    html[data-motion="paused"] .wire-flow,
    html[data-motion="paused"] .ts-wire-flow,
    html[data-motion="paused"] .flow-wire-flow,
    html[data-motion="paused"] .flow-node.is-running,
    html[data-motion="paused"] .erd-wire-flow,
    html[data-motion="paused"] .swarm-beam-flow,
    html[data-motion="paused"] .swarm-orbit-ring,
    html[data-motion="paused"] .swarm-agent-node.is-working,
    html[data-motion="paused"] .rbot-body,
    html[data-motion="paused"] .rbot-eye,
    html[data-motion="paused"] .rbot-scan,
    html[data-motion="paused"] .rbot-pulse,
    html[data-motion="paused"] .rbot-spin,
    html[data-motion="paused"] .rbot-led-a,
    html[data-motion="paused"] .rbot-led-b,
    html[data-motion="paused"] .rbot-bar-1,
    html[data-motion="paused"] .rbot-bar-2,
    html[data-motion="paused"] .rbot-bar-3,
    html[data-motion="paused"] .rbot-wave,
    html[data-motion="paused"] .rbot-svg {
      animation-play-state: paused !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .wire-flow, .ts-wire-flow, .flow-wire-flow, .flow-node.is-running, .erd-wire-flow,
      .swarm-beam-flow, .swarm-orbit-ring, .swarm-radar-ring, .swarm-agent-node.is-working,
      .rbot-body, .rbot-eye, .rbot-scan, .rbot-pulse, .rbot-spin,
      .rbot-led-a, .rbot-led-b, .rbot-bar-1, .rbot-bar-2, .rbot-bar-3, .rbot-wave, .rbot-svg,
      .k-card.just-moved, .k-card.just-moved.done, .k-card.just-moved.failed {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
      }
      html { scroll-behavior: auto !important; }
    }

    /* Quick Search (Ctrl+K) & Stale Prototype Approval */
    .quick-search-trigger {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 10px; border-radius: 8px;
      border: 1px solid var(--border); background: var(--surface);
      color: var(--ink-muted); font-size: 12.5px; cursor: pointer;
    }
    .quick-search-trigger:hover { color: var(--ink); border-color: var(--accent, #0f7b6c); }
    .quick-search-trigger kbd, .quick-search-foot kbd {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 10.5px; padding: 1px 5px; border-radius: 4px;
      border: 1px solid var(--border); background: var(--surface-2, var(--bg));
      color: var(--ink-muted);
    }
    .quick-search-backdrop {
      position: fixed; inset: 0; z-index: 900; display: none;
      align-items: flex-start; justify-content: center; padding-top: 12vh;
      background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(2px);
    }
    .quick-search-backdrop.open { display: flex; }
    .quick-search-dialog {
      width: min(620px, calc(100vw - 24px));
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 12px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      overflow: hidden;
    }
    .quick-search-head {
      display: flex; align-items: center; gap: 8px;
      padding: 12px 14px; border-bottom: 1px solid var(--border);
    }
    .quick-search-head input {
      flex: 1; border: none; background: transparent; color: var(--ink);
      font-size: 14px; outline: none;
    }
    .quick-search-results {
      max-height: 360px; overflow-y: auto; padding: 6px;
    }
    .quick-search-item {
      width: 100%; display: flex; align-items: center; gap: 10px;
      padding: 8px 10px; border: none; border-radius: 8px;
      background: transparent; color: var(--ink); text-align: left; cursor: pointer;
    }
    .quick-search-item:hover, .quick-search-item.active {
      background: color-mix(in srgb, var(--accent, #0f7b6c) 14%, transparent);
    }
    .quick-search-type {
      min-width: 58px; font-size: 10.5px; font-weight: 600; text-transform: uppercase;
      padding: 2px 6px; border-radius: 999px; text-align: center;
      border: 1px solid var(--border); color: var(--ink-muted);
    }
    .quick-search-main { display: flex; flex-direction: column; min-width: 0; }
    .quick-search-title { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .quick-search-sub { font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .quick-search-empty { padding: 20px; text-align: center; color: var(--ink-muted); font-size: 13px; }
    .quick-search-foot {
      display: flex; gap: 14px; padding: 8px 14px;
      border-top: 1px solid var(--border); font-size: 11px; color: var(--ink-muted);
    }
    .proto-approve-btn.stale {
      background: #FEF3C7; border-color: #D97706; color: #92400E;
    }
    .proto-artboard-dot.stale, .proto-minimap-block.stale {
      background: #D97706 !important;
    }`;
}
