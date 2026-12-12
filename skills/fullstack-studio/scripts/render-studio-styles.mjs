export function renderStudioStyles() {
  return `    :root {
      color-scheme: dark light;
      --bg: #080d1a;
      --bg-dot: rgba(148, 163, 184, 0.16);
      --sidebar: #0d1424;
      --surface: #111a2e;
      --surface-hover: #17233d;
      --card: #131e36;
      --border: #233152;
      --border-strong: #354975;
      --text: #e6edf9;
      --muted: #8fa3c7;
      --accent: #3b82f6;
      --accent-soft: rgba(59, 130, 246, 0.16);
      --phase-bg: rgba(239, 68, 68, 0.16);
      --phase-fg: #f87171;
      --todo: #60a5fa;
      --doing: #fbbf24;
      --done: #34d399;
      --failed: #f87171;
      --note: #f59e0b;
      --note-soft: rgba(245, 158, 11, 0.16);
      --wire: #3b4f78;
      --wire-active: #60a5fa;
      --shadow: 0 12px 30px rgba(2, 6, 23, 0.48);
    }
    html[data-theme="light"] {
      color-scheme: light;
      --bg: #f3f6fb;
      --bg-dot: rgba(71, 85, 105, 0.18);
      --sidebar: #ffffff;
      --surface: #ffffff;
      --surface-hover: #f1f5f9;
      --card: #ffffff;
      --border: #dbe3f0;
      --border-strong: #b8c7e0;
      --text: #0f172a;
      --muted: #475569;
      --accent: #2563eb;
      --accent-soft: rgba(37, 99, 235, 0.10);
      --phase-bg: rgba(220, 38, 38, 0.10);
      --phase-fg: #dc2626;
      --todo: #2563eb;
      --doing: #d97706;
      --done: #059669;
      --failed: #dc2626;
      --note: #d97706;
      --note-soft: rgba(217, 119, 6, 0.12);
      --wire: #9eb1cf;
      --wire-active: #2563eb;
      --shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
    }
    @media (prefers-color-scheme: light) {
      html[data-theme="system"] {
        color-scheme: light;
        --bg: #f3f6fb;
        --bg-dot: rgba(71, 85, 105, 0.18);
        --sidebar: #ffffff;
        --surface: #ffffff;
        --surface-hover: #f1f5f9;
        --card: #ffffff;
        --border: #dbe3f0;
        --border-strong: #b8c7e0;
        --text: #0f172a;
        --muted: #475569;
        --accent: #2563eb;
        --accent-soft: rgba(37, 99, 235, 0.10);
        --phase-bg: rgba(220, 38, 38, 0.10);
        --phase-fg: #dc2626;
        --todo: #2563eb;
        --doing: #d97706;
        --done: #059669;
        --failed: #dc2626;
        --note: #d97706;
        --note-soft: rgba(217, 119, 6, 0.12);
        --wire: #9eb1cf;
        --wire-active: #2563eb;
        --shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
      }
    }

    * { box-sizing: border-box; }
    html, body { height: 100%; margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--text); overflow: hidden; }
    button, input, select, textarea { font: inherit; color: inherit; }

    .app {
      display: grid;
      grid-template-columns: 1fr 300px;
      height: 100vh;
      width: 100vw;
      transition: grid-template-columns 0.2s ease;
    }
    .app.sidebar-collapsed { grid-template-columns: 1fr 0px; }

    .main { position: relative; overflow: hidden; display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 16px; border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--sidebar) 90%, transparent);
      backdrop-filter: blur(8px); z-index: 8; flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .brand-mark {
      width: 34px; height: 34px; border: 0; background: transparent; padding: 0;
      border-radius: 9px; display: grid; place-items: center;
      cursor: pointer; flex-shrink: 0; transition: transform 0.16s ease, filter 0.18s ease;
    }
    .brand-mark:hover { transform: scale(1.06); filter: drop-shadow(0 4px 12px rgba(56, 189, 248, 0.35)); }
    .brand-mark:active { transform: scale(0.95); }
    .brand-logo-svg { width: 34px; height: 34px; display: block; overflow: visible; }
    .fs-layer-top, .fs-layer-mid, .fs-layer-bot { transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
    .brand-mark:hover .fs-layer-top { transform: translateY(-2.2px); }
    .brand-mark:hover .fs-layer-mid { transform: translateY(0.5px); }
    .brand-mark:hover .fs-layer-bot { transform: translateY(2.2px); }
    .brand-title { font-weight: 700; font-size: 14.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .brand-sub { font-size: 11.5px; color: var(--muted); }
    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .segmented {
      display: inline-flex; background: var(--bg); border: 1px solid var(--border);
      border-radius: 9px; padding: 3px; gap: 2px; flex-wrap: wrap;
    }
    .segmented button {
      border: 0; background: transparent; padding: 5px 10px; border-radius: 6px;
      font-size: 12px; font-weight: 600; cursor: pointer; color: var(--muted);
    }
    .segmented button.active { background: var(--surface); color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,0.18); }
    .icon-btn {
      display: inline-flex; align-items: center; gap: 6px;
      border: 1px solid var(--border); background: var(--surface); border-radius: 8px;
      padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer; color: var(--text);
    }
    .icon-btn:hover { border-color: var(--accent); color: var(--accent); }
    .icon-btn.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
    .live-pill {
      display: inline-flex; align-items: center; gap: 6px;
      border: 1px solid var(--border); background: var(--surface); border-radius: 999px;
      padding: 5px 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; color: var(--muted);
      transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
    }
    .live-pill:hover { border-color: var(--accent); color: var(--text); }
    .live-dot { width: 7px; height: 7px; border-radius: 999px; background: var(--muted); flex-shrink: 0; }
    .live-pill.connected {
      border-color: color-mix(in srgb, var(--done) 45%, transparent);
      background: color-mix(in srgb, var(--done) 14%, var(--surface));
      color: var(--done);
    }
    .live-pill.connected .live-dot { background: var(--done); animation: liveBeacon 1.8s ease-in-out infinite; }
    .live-pill.reconnecting {
      border-color: color-mix(in srgb, var(--doing) 45%, transparent);
      color: var(--doing);
    }
    .live-pill.reconnecting .live-dot { background: var(--doing); }
    .live-pill.auto-on {
      border-color: color-mix(in srgb, var(--accent) 45%, transparent);
      background: var(--accent-soft);
      color: var(--accent);
    }
    .live-pill.auto-on .live-dot { background: var(--accent); animation: liveBeacon 1.8s ease-in-out infinite; }
    @keyframes liveBeacon {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.8); }
    }

    .view-area { position: relative; flex: 1; overflow: hidden; display: none; min-height: 0; }
    .view-area.active { display: flex; flex-direction: column; }

    /* Shared Canvas Toolbar & Viewport */
    .canvas-subbar {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 16px; border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface) 88%, transparent);
      flex-wrap: wrap; z-index: 6;
    }
    .pill-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .phase-chip {
      display: inline-flex; align-items: center; gap: 7px;
      border: 1px solid var(--border); background: var(--card); border-radius: 9px;
      padding: 5px 10px; font-size: 12px; cursor: pointer; font-weight: 600;
    }
    .phase-chip:hover { border-color: var(--accent); }
    .phase-chip.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
    .gate-tag {
      font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px;
      background: var(--surface-hover); color: var(--muted);
    }
    .gate-tag.done { background: color-mix(in srgb, var(--done) 18%, transparent); color: var(--done); }
    .gate-tag.doing { background: color-mix(in srgb, var(--doing) 18%, transparent); color: var(--doing); }
    .gate-tag.failed { background: color-mix(in srgb, var(--failed) 18%, transparent); color: var(--failed); }
    .gate-tag.note { background: var(--note-soft); color: var(--note); }

    .canvas-viewport {
      position: relative; flex: 1; overflow: hidden; cursor: grab;
      background-color: var(--bg);
      background-image: radial-gradient(var(--bg-dot) 1.25px, transparent 1.25px);
      background-size: 22px 22px;
      user-select: none;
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
    .wire { fill: none; stroke: var(--wire); stroke-width: 1.8; transition: stroke 0.15s ease, opacity 0.15s ease, stroke-width 0.15s ease; }
    .wire.active { stroke: var(--wire-active); stroke-width: 2.5; }
    .wire.dim { opacity: 0.22; }
    .wire-flow {
      fill: none; stroke: var(--accent); stroke-width: 2.1; stroke-dasharray: 7 10;
      animation: techFlowMove 1.45s linear infinite; opacity: 0.68; pointer-events: none;
    }
    .wire-flow.active { opacity: 1; stroke-width: 2.6; stroke: var(--wire-active); }
    .wire-flow.dim { opacity: 0.14; }
    .wire-label-bg { fill: var(--surface); stroke: var(--border); stroke-width: 1; rx: 5; }
    .wire-label-txt { fill: var(--muted); font-size: 10.5px; font-weight: 600; font-family: system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; }
    .wire-label-txt.active { fill: var(--accent); }

    .draggable-node { cursor: grab; position: relative; z-index: 2; }
    .draggable-node.node-dragging { cursor: grabbing; z-index: 20; box-shadow: 0 18px 40px rgba(2, 6, 23, 0.55); border-color: var(--accent); }
    .align-animating .draggable-node { transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); }

    .zoom-controls {
      position: absolute; left: 16px; bottom: 16px; z-index: 7;
      display: flex; flex-direction: column; padding: 0; gap: 0; overflow: hidden;
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px; box-shadow: var(--shadow);
    }
    .zoom-controls button {
      width: 36px; height: 36px; border: 0; background: transparent; border-radius: 0;
      display: grid; place-items: center; cursor: pointer; color: var(--text); padding: 0;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .zoom-controls button + button { border-top: 1px solid var(--border); }
    .zoom-controls button:hover { background: var(--surface-hover); color: var(--accent); }
    .zoom-controls button svg { width: 16px; height: 16px; display: block; }
    .zoom-controls button.align-btn { color: var(--accent); }
    .canvas-hint {
      position: absolute; left: 64px; bottom: 18px; z-index: 6; font-size: 11.5px;
      color: var(--muted); background: color-mix(in srgb, var(--surface) 88%, transparent);
      border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; pointer-events: none;
    }

    /* Roadmap Horizontal Feature x Phase Matrix Canvas */
    .roadmap-grid {
      position: relative; z-index: 2;
      display: grid; grid-template-columns: 225px 1fr; gap: 64px; align-items: start;
    }
    .root-node {
      background: var(--card); border: 1px solid var(--border-strong); border-radius: 12px;
      padding: 14px 16px; box-shadow: var(--shadow);
    }
    .root-node .title { font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; }
    .root-node .sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .root-bar { height: 5px; background: var(--border); border-radius: 999px; overflow: hidden; margin-top: 10px; }
    .root-bar > div { height: 100%; background: var(--done); }
    .roadmap-matrix { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
    .rm-matrix-head {
      display: grid; gap: 54px; align-items: stretch;
    }
    .rm-col-head-feature {
      background: color-mix(in srgb, var(--surface) 78%, transparent);
      border: 1px dashed var(--border-strong); border-radius: 10px; padding: 9px 13px;
      font-size: 11.5px; font-weight: 700; letter-spacing: 0.05em; color: var(--muted);
      display: flex; align-items: center; justify-content: space-between;
    }
    .rm-phase-col-head {
      background: color-mix(in srgb, var(--surface) 78%, transparent);
      border: 1px dashed var(--border-strong); border-radius: 10px; padding: 8px 12px;
      display: flex; flex-direction: column; gap: 5px;
    }
    .rm-feature-row { display: grid; gap: 54px; align-items: start; }
    .rm-phase-cell { min-width: 0; }
    .rm-cell-empty {
      min-height: 76px; border: 1px dashed var(--border); border-radius: 12px;
      background: color-mix(in srgb, var(--surface) 38%, transparent);
      display: grid; place-items: center; color: var(--muted); font-size: 13px;
    }
    .rm-phase-card { display: flex; flex-direction: column; gap: 7px; }
    .rev-chip {
      font-size: 9.5px; font-weight: 700; padding: 1px 6px; border-radius: 5px;
      background: color-mix(in srgb, var(--doing) 18%, transparent);
      color: var(--doing); border: 1px solid color-mix(in srgb, var(--doing) 40%, transparent);
      flex-shrink: 0;
    }
    .rm-status-filters { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
    .ts-source-badge {
      font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
      border: 1px solid var(--border); background: var(--surface); color: var(--muted);
    }
    .layer-badges { display: flex; gap: 5px; flex-wrap: wrap; }
    .layer-mini { font-size: 10px; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--border); color: var(--muted); }
    .node-card {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 12px 14px; box-shadow: var(--shadow); transition: border-color 0.15s ease, opacity 0.15s ease;
    }
    .node-card:hover { border-color: var(--border-strong); }
    .node-card.selected { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft), var(--shadow); }
    .node-card.dim { opacity: 0.35; }
    .node-head { display: flex; justify-content: space-between; align-items: start; gap: 8px; margin-bottom: 6px; }
    .node-title { font-weight: 700; font-size: 13px; line-height: 1.35; }
    .phase-pill {
      font-size: 10px; font-weight: 700; letter-spacing: 0.04em;
      padding: 2px 7px; border-radius: 6px; background: var(--phase-bg); color: var(--phase-fg); flex-shrink: 0;
    }
    .comment-snippet {
      margin-top: 7px; font-size: 11.5px; line-height: 1.4; color: var(--muted);
      background: color-mix(in srgb, var(--surface-hover) 55%, transparent);
      border-left: 2px solid var(--accent); padding: 5px 8px; border-radius: 0 6px 6px 0;
    }
    .user-note-pill {
      display: inline-flex; align-items: center; gap: 5px; margin-top: 7px;
      font-size: 11px; font-weight: 600; color: var(--note); background: var(--note-soft);
      border: 1px solid color-mix(in srgb, var(--note) 40%, transparent);
      border-radius: 6px; padding: 3px 7px;
    }
    .status-line { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); margin-top: 6px; }
    .dot { width: 7px; height: 7px; border-radius: 999px; display: inline-block; flex-shrink: 0; }
    .dot.done { background: var(--done); }
    .dot.doing { background: var(--doing); }
    .dot.todo { background: var(--todo); }
    .dot.failed { background: var(--failed); }
    .sub-head {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 10px; font-weight: 700; letter-spacing: 0.06em; color: var(--muted);
      margin-bottom: 8px; text-transform: uppercase;
    }
    .mini-list { display: flex; flex-direction: column; gap: 5px; }
    .mini-item {
      display: flex; align-items: center; gap: 7px; text-align: left; width: 100%;
      background: color-mix(in srgb, var(--surface-hover) 72%, transparent);
      border: 1px solid var(--border); border-radius: 7px; padding: 6px 8px;
      font-size: 11.5px; line-height: 1.3; cursor: pointer;
    }
    .mini-item:hover { border-color: var(--accent); background: var(--surface-hover); }
    .mini-item span.lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
    .dep-chip { font-size: 9.5px; color: var(--muted); border: 1px solid var(--border); border-radius: 4px; padding: 1px 4px; flex-shrink: 0; }
    .more-btn {
      margin-top: 7px; width: 100%; border: 0; background: transparent;
      color: var(--muted); font-size: 11px; font-weight: 600; cursor: pointer; padding: 3px 0; text-align: center;
    }
    .more-btn:hover { color: var(--accent); }

    /* Tech Stack n8n Workflow Canvas & Nodes */
    .page-scroll { flex: 1; overflow-y: auto; padding: 22px 26px; }
    .page-wrap { max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .hero-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
      padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap;
    }
    @keyframes techFlowMove {
      from { stroke-dashoffset: 36; }
      to { stroke-dashoffset: 0; }
    }
    .ts-wire-base { fill: none; stroke: var(--wire); stroke-width: 2; opacity: 0.55; }
    .ts-wire-flow {
      fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-dasharray: 8 10;
      animation: techFlowMove 1.4s linear infinite; opacity: 0.78;
    }
    .ts-wire-base.active, .ts-wire-flow.active { opacity: 1; stroke-width: 3; }
    .ts-wire-base.dim, .ts-wire-flow.dim { opacity: 0.16; }

    .n8n-cols { position: relative; z-index: 2; display: flex; align-items: center; gap: 82px; }
    .n8n-col { display: flex; flex-direction: column; gap: 36px; min-width: 255px; max-width: 275px; }
    .n8n-node {
      --nc: var(--accent);
      position: relative;
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--nc) 45%, var(--border-strong));
      border-radius: 16px; padding: 14px 15px; box-shadow: var(--shadow);
      transition: border-color 0.15s ease, opacity 0.15s ease;
    }
    .n8n-node:hover { border-color: var(--nc); }
    .n8n-node.selected { border-color: var(--nc); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--nc) 28%, transparent), var(--shadow); }
    .n8n-node.dim { opacity: 0.34; }
    .n8n-port {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 13px; height: 13px; border-radius: 999px;
      background: var(--surface); border: 2.5px solid var(--nc); z-index: 4;
    }
    .n8n-port.in { left: -7px; }
    .n8n-port.out { right: -7px; }
    .n8n-top { display: flex; align-items: center; gap: 11px; margin-bottom: 10px; }
    .n8n-icon-box {
      width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center;
      background: color-mix(in srgb, var(--nc) 12%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--nc) 45%, transparent);
      flex-shrink: 0;
    }
    .n8n-icon-box svg { width: 26px; height: 26px; display: block; }
    .n8n-sub { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--nc); }
    .n8n-title { font-weight: 700; font-size: 14px; line-height: 1.25; margin-top: 1px; }
    .n8n-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
    .n8n-pill {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 999px;
      background: color-mix(in srgb, var(--surface-hover) 82%, transparent);
      border: 1px solid var(--border);
    }
    .n8n-pill svg { width: 15px; height: 15px; flex-shrink: 0; display: block; }
    .n8n-explain {
      font-size: 11.8px; line-height: 1.45; color: var(--muted);
      background: color-mix(in srgb, var(--surface-hover) 55%, transparent);
      border-left: 2.5px solid var(--nc); padding: 7px 9px; border-radius: 0 8px 8px 0;
    }
    .ts-items { display: flex; flex-direction: column; gap: 7px; }
    .ts-item {
      display: flex; align-items: center; gap: 10px;
      background: color-mix(in srgb, var(--surface-hover) 72%, transparent);
      border: 1px solid var(--border); border-radius: 9px; padding: 7px 10px;
    }
    .ts-icon {
      width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
      background: var(--surface-hover); border: 1px solid var(--border); flex-shrink: 0;
    }
    .ts-icon svg { width: 19px; height: 19px; display: block; }
    .ts-item-name { font-weight: 700; font-size: 12.5px; line-height: 1.25; }
    .ts-item-role { font-size: 11px; color: var(--muted); line-height: 1.3; margin-top: 1px; }

    /* ERD Canvas (Animated Relations + Relationship Cluster Colors + Clean Tables) */
    .erd-wire-base { fill: none; stroke: var(--wire); stroke-width: 2; opacity: 0.45; transition: stroke 0.15s ease, opacity 0.15s ease; }
    .erd-wire-flow {
      fill: none; stroke: var(--accent); stroke-width: 2.3; stroke-dasharray: 8 10;
      animation: techFlowMove 1.4s linear infinite; opacity: 0.78; pointer-events: none;
    }
    .erd-wire-base.active, .erd-wire-flow.active { opacity: 1; stroke-width: 2.8; }
    .erd-wire-base.dim, .erd-wire-flow.dim { opacity: 0.14; }
    .erd-port-dot { fill: var(--surface); stroke: var(--accent); stroke-width: 2.2; }
    .erd-legend-chip {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 11px; padding: 3px 8px; border-radius: 999px;
      background: var(--card); border: 1px solid var(--border); color: var(--muted);
    }
    .erd-cols {
      position: relative; z-index: 2;
      display: flex; align-items: flex-start; gap: 76px;
    }
    .erd-col { display: flex; flex-direction: column; gap: 22px; min-width: 265px; max-width: 305px; }
    .erd-table {
      --tc: var(--accent);
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--tc) 42%, var(--border-strong));
      border-top: 3.5px solid var(--tc); border-radius: 12px;
      overflow: hidden; box-shadow: var(--shadow);
      transition: border-color 0.15s ease, opacity 0.15s ease;
    }
    .erd-table.isolated { border-color: var(--border-strong); border-top: 1.5px solid var(--border-strong); }
    .erd-table:hover { border-color: var(--tc); }
    .erd-table.isolated:hover { border-color: var(--accent); }
    .erd-table.selected { border-color: var(--tc); box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--tc) 25%, transparent), var(--shadow); }
    .erd-table.dim { opacity: 0.3; }
    .erd-head {
      padding: 10px 12px; background: color-mix(in srgb, var(--tc) 14%, var(--surface));
      border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .erd-table.isolated .erd-head { background: color-mix(in srgb, var(--surface-hover) 72%, var(--surface)); }
    .erd-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .erd-tbl-ico {
      width: 24px; height: 24px; border-radius: 6px; display: grid; place-items: center;
      background: color-mix(in srgb, var(--tc) 20%, var(--surface)); color: var(--tc); flex-shrink: 0;
    }
    .erd-table.isolated .erd-tbl-ico { background: var(--surface-hover); color: var(--muted); }
    .erd-tbl-ico svg { width: 13px; height: 13px; }
    .erd-name { font-family: ui-monospace, Consolas, monospace; font-weight: 700; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .erd-rows { padding: 4px 0; }
    .erd-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 5px 12px; font-size: 12px; border-bottom: 1px solid color-mix(in srgb, var(--border) 50%, transparent);
    }
    .erd-row:last-child { border-bottom: 0; }
    .erd-col-left { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .key-badge { font-size: 9.5px; font-weight: 800; padding: 1px 5px; border-radius: 4px; flex-shrink: 0; }
    .key-pk { background: color-mix(in srgb, var(--doing) 22%, transparent); color: var(--doing); }
    .key-fk { background: var(--accent-soft); color: var(--accent); }
    .key-uq { background: color-mix(in srgb, var(--done) 18%, transparent); color: var(--done); }
    .erd-col-name { font-family: ui-monospace, Consolas, monospace; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .erd-type-pill {
      font-family: ui-monospace, Consolas, monospace; font-size: 10.5px; color: var(--muted);
      background: var(--bg); border: 1px solid var(--border); border-radius: 5px; padding: 1px 6px; flex-shrink: 0;
    }

    /* Kanban View & Status Transition Animations */
    @keyframes kCardMove {
      0% { opacity: 0.4; transform: translateY(10px) scale(0.97); }
      65% { transform: translateY(-2px) scale(1.01); }
      100% { opacity: 1; transform: none; }
    }
    @keyframes kDoingPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.24); }
      50% { box-shadow: 0 0 0 5px rgba(251, 191, 36, 0.06); }
    }
    @keyframes kDonePop {
      0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.52); }
      100% { box-shadow: 0 0 0 12px rgba(52, 211, 153, 0); }
    }
    @keyframes kFailedShake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-3px); }
      40%, 80% { transform: translateX(3px); }
    }
    .kanban-scroll { flex: 1; overflow-y: auto; padding: 20px; }
    .stats-row { display: grid; grid-template-columns: repeat(4, minmax(130px, 1fr)); gap: 12px; margin-bottom: 14px; }
    @media (max-width: 720px) { .stats-row { grid-template-columns: repeat(2, 1fr); } }
    .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
    .stat-card strong { display: block; font-size: 22px; margin-bottom: 2px; }
    .stat-card span { font-size: 12px; color: var(--muted); }
    .progress-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 16px; margin-bottom: 14px; }
    .progress-meta { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
    .progress-track { height: 8px; background: var(--border); border-radius: 999px; overflow: hidden; }
    .progress-fill { height: 100%; background: var(--done); transition: width 0.25s ease; }
    .filter-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; align-items: center; }
    .filter-bar select, .filter-bar input {
      background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; font-size: 12.5px;
    }
    .kanban-cols { display: grid; grid-template-columns: repeat(4, minmax(230px, 1fr)); gap: 12px; align-items: start; }
    @media (max-width: 1180px) { .kanban-cols { grid-template-columns: repeat(2, minmax(220px, 1fr)); } }
    @media (max-width: 640px) { .kanban-cols { grid-template-columns: 1fr; } }
    .k-col { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px; min-height: 240px; }
    .k-col-head {
      display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 13px;
      padding-bottom: 9px; margin-bottom: 10px; border-bottom: 2px solid var(--border);
    }
    .k-col-todo .k-col-head { border-bottom-color: var(--todo); color: var(--todo); }
    .k-col-doing .k-col-head { border-bottom-color: var(--doing); color: var(--doing); }
    .k-col-done .k-col-head { border-bottom-color: var(--done); color: var(--done); }
    .k-col-failed .k-col-head { border-bottom-color: var(--failed); color: var(--failed); }
    .k-card {
      background: var(--card); border: 1px solid var(--border); border-left-width: 4px;
      border-radius: 10px; padding: 11px; margin-bottom: 9px; cursor: pointer;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .k-card:hover { border-color: var(--accent); transform: translateY(-1px); }
    .k-card.todo { border-left-color: var(--todo); }
    .k-card.doing { border-left-color: var(--doing); animation: kDoingPulse 2.4s ease-in-out infinite; }
    .k-card.done { border-left-color: var(--done); }
    .k-card.failed { border-left-color: var(--failed); }
    .k-card.just-moved { animation: kCardMove 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    .k-card.just-moved.done { animation: kCardMove 0.42s ease, kDonePop 0.9s ease; }
    .k-card.just-moved.failed { animation: kFailedShake 0.45s ease; }
    .k-card-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 5px; }
    .ref-txt { font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: var(--muted); word-break: break-all; }
    .layer-tag {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      padding: 2px 7px; border-radius: 999px; border: 1px solid var(--border); color: var(--muted);
    }
    .k-card h4 { margin: 0 0 6px; font-size: 13.5px; line-height: 1.35; }
    .k-fail-banner {
      font-size: 11px; line-height: 1.35; color: var(--failed);
      background: color-mix(in srgb, var(--failed) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--failed) 35%, transparent);
      border-radius: 7px; padding: 5px 8px; margin-bottom: 7px;
    }
    .k-card-foot { font-size: 11.5px; color: var(--muted); display: flex; justify-content: space-between; gap: 6px; align-items: center; }
    .subagent-panel {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 12px 15px; margin-bottom: 14px;
    }
    .subagent-head {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      flex-wrap: wrap; margin-bottom: 10px; font-size: 13px; font-weight: 700;
    }
    .subagent-idle {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      flex-wrap: wrap; font-size: 12px; color: var(--muted);
    }
    .worker-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; }
    .worker-card {
      background: var(--card); border: 1px solid color-mix(in srgb, var(--doing) 45%, var(--border));
      border-left: 4px solid var(--doing); border-radius: 10px; padding: 10px 12px; cursor: pointer;
      animation: kDoingPulse 2.4s ease-in-out infinite; transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .worker-card:hover { border-color: var(--accent); transform: translateY(-1px); }
    .worker-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 5px; }
    .worker-name {
      display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: var(--doing);
    }
    .worker-timer {
      font-family: ui-monospace, Consolas, monospace; font-size: 11px; font-weight: 700;
      padding: 2px 7px; border-radius: 999px;
      background: color-mix(in srgb, var(--doing) 16%, transparent); color: var(--doing);
    }
    .worker-task-title { font-size: 13px; font-weight: 600; line-height: 1.35; margin-bottom: 4px; }
    .worker-badge {
      display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 700;
      padding: 2px 7px; border-radius: 999px; margin-bottom: 6px;
      background: color-mix(in srgb, var(--doing) 15%, transparent);
      border: 1px solid color-mix(in srgb, var(--doing) 35%, transparent); color: var(--doing);
    }

    /* Design Prototypes Showcase View */
    .design-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 16px; }
    .design-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 13px;
      overflow: hidden; display: flex; flex-direction: column; box-shadow: var(--shadow);
    }
    .design-card-head {
      padding: 11px 14px; border-bottom: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: start; gap: 8px;
    }
    .design-card-title { font-weight: 700; font-size: 13.5px; line-height: 1.3; }
    .design-frame-wrap {
      position: relative; height: 340px; overflow: hidden; background: var(--bg);
      display: flex; justify-content: center; align-items: flex-start;
    }
    .design-iframe-scaler { flex-shrink: 0; transform-origin: top center; pointer-events: none; border: 0; background: #ffffff; }
    .design-preview-img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
    .design-empty-preview {
      padding: 24px; text-align: center; color: var(--muted); font-size: 12.5px;
      display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; gap: 8px;
    }
    .design-card-foot {
      padding: 9px 14px; border-top: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .design-modal-backdrop {
      position: fixed; inset: 0; background: rgba(2, 6, 23, 0.72); z-index: 40;
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .design-modal-backdrop.open { display: flex; }
    .design-modal {
      width: min(1120px, 96vw); height: min(88vh, 920px); background: var(--sidebar);
      border: 1px solid var(--border-strong); border-radius: 14px; overflow: hidden;
      display: flex; flex-direction: column; box-shadow: var(--shadow);
    }
    .design-modal-head {
      padding: 12px 16px; border-bottom: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
    }
    .design-modal-body { flex: 1; background: var(--bg); display: flex; justify-content: center; overflow: auto; padding: 14px; }
    .design-modal-iframe { border: 1px solid var(--border); border-radius: 10px; background: #ffffff; height: 100%; }
    .design-sync-banner {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 12px 16px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 8px;
    }
    .design-sync-banner.synced { border-color: rgba(16, 185, 129, 0.45); }
    .design-sync-banner.warn { border-color: rgba(245, 158, 11, 0.55); }
    .design-sync-banner.error { border-color: rgba(239, 68, 68, 0.55); }
    .design-sync-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .design-filter-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; align-items: center; }
    .design-filter-btn {
      border: 1px solid var(--border); background: var(--surface); border-radius: 8px;
      padding: 5px 11px; font-size: 12px; font-weight: 600; color: var(--muted); cursor: pointer;
    }
    .design-filter-btn:hover { border-color: var(--accent); color: var(--text); }
    .design-filter-btn.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
    .design-card-notes { padding: 0 14px 10px; }
    .design-note-btn {
      border: 1px solid var(--border); background: var(--bg); border-radius: 7px;
      padding: 4px 10px; font-size: 12px; cursor: pointer; font-weight: 600; color: var(--text);
    }
    .design-note-btn:hover { border-color: var(--accent); color: var(--accent); }
    .design-note-btn.active { border-color: var(--note); background: var(--accent-soft); color: var(--accent); }
    .design-swatches {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 10px; margin-bottom: 14px;
    }
    .design-swatch-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
      overflow: hidden; display: flex; flex-direction: column;
    }
    .design-swatch-color { height: 42px; border-bottom: 1px solid var(--border); }
    .design-swatch-meta { padding: 9px 11px; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }
    .design-contrast-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .design-modal-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .design-modal-note-bar {
      padding: 12px 16px; border-bottom: 1px solid var(--border); background: var(--surface);
    }
    .design-toc { border-color: var(--border); }

    /* Docs Viewer */
    .doc-scroll { flex: 1; overflow-y: auto; padding: 24px 30px; }
    .doc-box {
      max-width: 900px; margin: 0 auto; background: var(--surface);
      border: 1px solid var(--border); border-radius: 14px; padding: 24px 28px;
      line-height: 1.6; font-size: 14px;
    }
    .doc-box h1, .doc-box h2, .doc-box h3, .doc-box h4 { margin-top: 1.2em; margin-bottom: 0.5em; }
    .doc-box h1:first-child { margin-top: 0; }
    .doc-box pre { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 12px; overflow-x: auto; font-size: 12.5px; }
    .doc-box code { font-family: ui-monospace, Consolas, monospace; font-size: 0.9em; background: var(--bg); padding: 1px 5px; border-radius: 4px; }
    .doc-box pre code { background: transparent; padding: 0; }
    .doc-box blockquote {
      margin: 12px 0; padding: 10px 14px; border-left: 3px solid var(--accent);
      background: var(--bg); border-radius: 0 8px 8px 0; color: var(--muted);
    }
    .doc-box blockquote p { margin: 0; }
    .doc-box hr { border: 0; border-top: 1px solid var(--border); margin: 18px 0; }
    .doc-box table {
      width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;
      background: var(--bg); border: 1px solid var(--border); border-radius: 8px; overflow: hidden;
    }
    .doc-box th, .doc-box td { padding: 8px 11px; border-bottom: 1px solid var(--border); text-align: left; }
    .doc-box th { background: var(--surface-hover); font-weight: 700; color: var(--text); }
    .doc-box a { color: var(--accent); text-decoration: underline; }
    .doc-box ul.task-list { list-style: none; padding-left: 4px; }
    .doc-box .task-item { display: flex; align-items: flex-start; gap: 8px; margin: 5px 0; }
    .doc-box .task-item input[type="checkbox"] { margin-top: 4px; accent-color: var(--accent); }
    .doc-tabs { display: flex; flex-wrap: wrap; gap: 8px; max-width: 900px; margin: 0 auto 14px; }
    .doc-tabs button {
      border: 1px solid var(--border); background: var(--surface); border-radius: 8px;
      padding: 6px 12px; font-size: 12.5px; cursor: pointer;
    }
    .doc-tabs button.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); font-weight: 600; }
    .doc-hl { background: rgba(251, 191, 36, 0.35); color: var(--text); padding: 0 2px; border-radius: 3px; }
    .nav-count.has-hits { color: var(--accent); font-weight: 700; }

    /* Interactive PRD Workspace */
    .prd-shell { max-width: 1180px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .prd-shell .doc-box { max-width: none; width: 100%; margin: 0; padding: 18px 22px; }
    .prd-check-banner {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 14px 18px; display: flex; flex-direction: column; gap: 10px;
    }
    .prd-check-banner.ready { border-color: rgba(16, 185, 129, 0.45); }
    .prd-check-banner.warn { border-color: rgba(245, 158, 11, 0.5); }
    .prd-check-banner.error { border-color: rgba(239, 68, 68, 0.55); }
    .prd-check-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .prd-check-issues {
      margin: 0; padding-left: 18px; font-size: 12.5px; color: var(--muted);
      display: grid; gap: 4px; max-height: 180px; overflow-y: auto;
    }
    .prd-search-bar {
      background: var(--accent-soft); border: 1px solid var(--accent); border-radius: 10px;
      padding: 9px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;
      font-size: 13px;
    }
    .prd-layout { display: grid; grid-template-columns: 268px minmax(0, 1fr); gap: 18px; align-items: start; }
    .prd-toc {
      position: sticky; top: 12px; background: var(--surface); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 8px;
      max-height: calc(100vh - 130px); overflow-y: auto;
    }
    .prd-toc-title { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
    .prd-toc-list { display: flex; flex-direction: column; gap: 4px; }
    .prd-toc-item {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      width: 100%; border: 1px solid transparent; background: transparent; border-radius: 8px;
      padding: 7px 9px; font-size: 12.5px; color: var(--muted); text-align: left; cursor: pointer;
    }
    .prd-toc-item:hover { background: var(--surface-hover); color: var(--text); }
    .prd-toc-item.active { background: var(--accent-soft); border-color: var(--accent); color: var(--text); font-weight: 600; }
    .prd-toc-badges { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .prd-dot-warn { width: 7px; height: 7px; border-radius: 999px; background: #f59e0b; display: inline-block; }
    .prd-dot-note { width: 7px; height: 7px; border-radius: 999px; background: var(--accent); display: inline-block; }
    .prd-content { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .prd-intro-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 20px 24px;
    }
    .prd-section {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 18px 22px; transition: border-color 0.16s ease;
    }
    .prd-section.has-note { border-color: var(--note); }
    .prd-section.search-hit { border-color: var(--accent); }
    .prd-sec-head {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
      padding-bottom: 10px; margin-bottom: 12px; border-bottom: 1px solid var(--border);
    }
    .prd-sec-head h2 { margin: 0; font-size: 17px; }
    .prd-sec-actions { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .prd-note-btn {
      border: 1px solid var(--border); background: var(--bg); border-radius: 7px;
      padding: 4px 10px; font-size: 12px; cursor: pointer; font-weight: 600; color: var(--text);
    }
    .prd-note-btn:hover { border-color: var(--accent); color: var(--accent); }
    .prd-note-btn.active { border-color: var(--note); background: var(--accent-soft); color: var(--accent); }
    .prd-saved-note {
      margin: 10px 0; padding: 10px 12px; border-radius: 8px;
      border: 1px solid var(--note); background: var(--bg); font-size: 12.5px;
    }
    .prd-inline-note-editor {
      margin: 10px 0 12px; padding: 12px; border-radius: 10px;
      border: 1px solid var(--note); background: var(--bg);
    }
    .prd-note-input {
      width: 100%; min-height: 76px; margin-top: 6px; padding: 8px 10px;
      background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
      color: var(--text); font-size: 12.5px; line-height: 1.45; resize: vertical;
    }
    .prd-history-box {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
      padding: 14px 18px; font-size: 12.5px;
    }
    @media (max-width: 960px) {
      .prd-layout { grid-template-columns: 1fr; }
      .prd-toc { position: static; max-height: none; }
    }

    /* Right Collapsible Sidebar */
    .sidebar {
      background: var(--sidebar); border-left: 1px solid var(--border);
      display: flex; flex-direction: column; overflow-y: auto; overflow-x: hidden;
      padding: 14px; transition: opacity 0.16s ease, padding 0.2s ease;
    }
    .app.sidebar-collapsed .sidebar {
      padding: 0; border-left: 0; opacity: 0; pointer-events: none; overflow: hidden;
    }
    .sidebar-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
    .search-box {
      width: 100%; background: var(--bg); border: 1px solid var(--border);
      border-radius: 9px; padding: 8px 11px; font-size: 12.5px; margin-bottom: 14px;
    }
    .nav-group { margin-bottom: 14px; }
    .nav-group-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 12px; font-weight: 700; margin-bottom: 6px; color: var(--text);
    }
    .nav-btn {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      border: 1px solid transparent; background: transparent; border-radius: 8px;
      padding: 7px 9px; font-size: 12.5px; cursor: pointer; text-align: left; color: var(--muted);
    }
    .nav-btn:hover { background: var(--surface-hover); color: var(--text); }
    .nav-btn.active { background: var(--surface-hover); border-color: var(--border-strong); color: var(--text); font-weight: 600; }
    .nav-count { font-size: 11px; color: var(--muted); }
    .sidebar-notes-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
      padding: 10px; margin-bottom: 12px; font-size: 12px;
    }
    .sidebar-foot { margin-top: auto; padding-top: 10px; border-top: 1px solid var(--border); font-size: 11px; color: var(--muted); }

    @media (max-width: 960px) {
      .app, .app.sidebar-collapsed { grid-template-columns: 1fr; }
      .sidebar {
        position: fixed; top: 0; right: 0; bottom: 0; width: min(300px, 88vw); z-index: 25;
        box-shadow: var(--shadow); transform: translateX(0); transition: transform 0.2s ease;
      }
      .app.sidebar-collapsed .sidebar {
        transform: translateX(100%); opacity: 1; padding: 14px; border-left: 1px solid var(--border);
      }
    }

    /* Detail & Comment Drawer */
    .drawer-backdrop {
      position: fixed; inset: 0; background: rgba(2, 6, 23, 0.55); z-index: 30; display: none;
      justify-content: flex-end;
    }
    .drawer-backdrop.open { display: flex; }
    .drawer {
      width: min(460px, 100vw); height: 100%; background: var(--sidebar);
      border-left: 1px solid var(--border); padding: 20px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 12px;
    }
    .drawer-head { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
    .drawer-close { border: 1px solid var(--border); background: var(--surface); border-radius: 8px; padding: 5px 10px; cursor: pointer; }
    .drawer-box { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 12px; font-size: 13px; line-height: 1.5; }
    .drawer-textarea {
      width: 100%; min-height: 82px; margin-top: 8px; padding: 8px 10px;
      background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
      resize: vertical; font-size: 12.5px; line-height: 1.45;
    }
    .cli-row {
      display: flex; gap: 8px; align-items: center; justify-content: space-between;
      font-family: ui-monospace, Consolas, monospace; font-size: 11.5px;
      background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; margin-top: 6px;
    }
    .btn-sm {
      border: 1px solid var(--border); background: var(--surface); border-radius: 7px;
      padding: 5px 10px; font-size: 12px; cursor: pointer; font-weight: 600;
    }
    .btn-sm:hover { border-color: var(--accent); color: var(--accent); }
    .btn-sm.primary { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
    .btn-sm.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }

    /* ERD Bar Enhancements, SQL Preview, & Jump Chips */
    .erd-filter-row { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
    .erd-reason-chip {
      font-size: 11px; color: var(--muted); max-width: 300px;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      padding: 3px 9px; border-radius: 999px; border: 1px dashed var(--border-strong);
      background: var(--bg); cursor: pointer;
    }
    .erd-reason-chip:hover { border-color: var(--accent); color: var(--text); }
    .erd-sql-pre {
      margin: 8px 0 0; padding: 12px; border-radius: 9px;
      background: var(--bg); border: 1px solid var(--border);
      font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; line-height: 1.5;
      overflow-x: auto; max-height: 460px; white-space: pre;
    }
    .erd-jump-btn {
      display: inline-flex; align-items: center; gap: 5px;
      font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; font-weight: 700;
      padding: 3px 8px; border-radius: 6px; border: 1px solid var(--border-strong);
      background: var(--bg); color: var(--accent); cursor: pointer;
    }
    .erd-jump-btn:hover { background: var(--accent-soft); border-color: var(--accent); }
    .erd-idx-chip {
      display: inline-flex; align-items: center; gap: 5px;
      font-family: ui-monospace, Consolas, monospace; font-size: 11px;
      padding: 3px 7px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg);
    }

    /* Animated Studio Crew Arena & Swarm Delegation Stage */
    @keyframes crewFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }
    @keyframes crewBlink {
      0%, 92%, 100% { transform: scaleY(1); }
      96% { transform: scaleY(0.15); }
    }
    @keyframes crewAura {
      0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--rc, var(--accent)) 28%, transparent); }
      50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--rc, var(--accent)) 6%, transparent); }
    }
    @keyframes crewStalePulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.38); }
      50% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0.08); }
    }
    .crew-arena {
      background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
      padding: 14px 16px; margin-bottom: 14px;
    }
    .crew-head {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      flex-wrap: wrap; margin-bottom: 12px;
    }
    .crew-head-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .crew-head-title { font-size: 13.5px; font-weight: 800; letter-spacing: 0.01em; }
    .crew-head-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .crew-stage {
      position: relative;
      display: grid; grid-template-columns: minmax(225px, 260px) 1fr; gap: 52px;
      align-items: start; padding: 6px 2px;
    }
    @media (max-width: 900px) {
      .crew-stage { grid-template-columns: 1fr; gap: 16px; }
      .crew-beam-svg { display: none; }
    }
    .crew-beam-svg {
      position: absolute; inset: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 1; overflow: visible;
    }
    .crew-beam-base { fill: none; stroke: var(--wire); stroke-width: 2; opacity: 0.35; }
    .crew-beam-flow {
      fill: none; stroke-width: 2.5; stroke-dasharray: 8 10;
      animation: techFlowMove 1.15s linear infinite; opacity: 0.88;
    }
    .crew-coordinator {
      position: relative; z-index: 2; --rc: #38bdf8;
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--rc) 50%, var(--border-strong));
      border-radius: 14px; padding: 12px 13px; box-shadow: var(--shadow);
      display: flex; flex-direction: column; gap: 8px;
      animation: crewAura 2.8s ease-in-out infinite;
    }
    .crew-coord-top { display: flex; align-items: center; gap: 10px; }
    .crew-port {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 11px; height: 11px; border-radius: 999px;
      background: var(--surface); border: 2.5px solid var(--rc, var(--accent)); z-index: 4;
    }
    .crew-port.out { right: -6px; }
    .crew-port.in { left: -6px; }
    @media (max-width: 900px) { .crew-port { display: none; } }
    .crew-avatar {
      width: 52px; height: 52px; border-radius: 13px; flex-shrink: 0;
      display: grid; place-items: center;
      background: color-mix(in srgb, var(--rc, var(--accent)) 14%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--rc, var(--accent)) 44%, transparent);
    }
    .crew-avatar.sm { width: 34px; height: 34px; border-radius: 9px; }
    .crew-avatar svg { width: 42px; height: 42px; display: block; animation: crewFloat 2.6s ease-in-out infinite; }
    .crew-avatar.sm svg { width: 26px; height: 26px; animation: none; }
    .crew-avatar.idle svg { animation-duration: 4.2s; opacity: 0.88; }
    .crew-eye { transform-box: fill-box; transform-origin: center; animation: crewBlink 4.4s ease-in-out infinite; }
    .crew-workers {
      position: relative; z-index: 2;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 11px;
    }
    .crew-card {
      position: relative; --rc: var(--doing);
      background: var(--card); border: 1.5px solid color-mix(in srgb, var(--rc) 48%, var(--border));
      border-left: 4px solid var(--rc); border-radius: 13px; padding: 11px 12px; cursor: pointer;
      animation: crewAura 2.5s ease-in-out infinite;
      transition: transform 0.15s ease, border-color 0.15s ease;
    }
    .crew-card:hover { transform: translateY(-2px); border-color: var(--rc); }
    .crew-card.stale {
      border-color: #f59e0b; border-left-color: #f59e0b;
      animation: crewStalePulse 1.8s ease-in-out infinite;
    }
    .crew-card-top { display: flex; align-items: start; gap: 10px; margin-bottom: 7px; }
    .crew-role-pill {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
      padding: 2px 7px; border-radius: 999px;
      color: var(--rc, var(--accent));
      background: color-mix(in srgb, var(--rc, var(--accent)) 14%, transparent);
      border: 1px solid color-mix(in srgb, var(--rc, var(--accent)) 36%, transparent);
    }
    .crew-files-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
    .crew-file-chip {
      font-family: ui-monospace, Consolas, monospace; font-size: 10px;
      padding: 1px 6px; border-radius: 5px;
      background: var(--bg); border: 1px solid var(--border); color: var(--muted);
    }
    .crew-file-chip.warn { color: var(--doing); border-color: color-mix(in srgb, var(--doing) 45%, transparent); }
    .crew-stale-badge {
      font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 999px;
      background: color-mix(in srgb, #f59e0b 20%, transparent); color: #f59e0b;
      border: 1px solid color-mix(in srgb, #f59e0b 45%, transparent);
    }
    .crew-standby {
      grid-column: 1 / -1;
      background: color-mix(in srgb, var(--bg) 72%, var(--surface));
      border: 1px dashed var(--border-strong); border-radius: 12px;
      padding: 14px 16px; display: flex; justify-content: space-between; align-items: center;
      gap: 12px; flex-wrap: wrap; font-size: 12.5px; color: var(--muted);
    }
    .crew-failed-strip {
      margin-top: 12px; padding-top: 11px; border-top: 1px dashed var(--border-strong);
      display: flex; flex-direction: column; gap: 7px;
    }
    .crew-failed-card {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      background: color-mix(in srgb, var(--failed) 8%, var(--card));
      border: 1px solid color-mix(in srgb, var(--failed) 40%, transparent);
      border-radius: 10px; padding: 8px 11px; cursor: pointer;
    }
    .crew-failed-card:hover { border-color: var(--failed); }
    .crew-roster-grid {
      margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border);
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 9px;
    }
    .crew-roster-card {
      --rc: var(--accent);
      background: var(--card); border: 1px solid color-mix(in srgb, var(--rc) 32%, var(--border));
      border-radius: 11px; padding: 9px 10px; display: flex; gap: 9px; align-items: start;
    }
    .crew-roster-title { font-size: 12px; font-weight: 700; line-height: 1.25; }
    .crew-roster-desc { font-size: 11px; color: var(--muted); line-height: 1.35; margin-top: 3px; }
    .task-files-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .task-log-list { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; max-height: 220px; overflow-y: auto; }
    .task-log-item {
      font-size: 11.5px; line-height: 1.4; padding: 6px 8px; border-radius: 7px;
      background: var(--bg); border: 1px solid var(--border);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition: none !important; animation: none !important; }
    }`;
}
