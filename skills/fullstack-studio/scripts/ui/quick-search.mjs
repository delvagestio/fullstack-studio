export function renderQuickSearchMarkup() {
  return `  <div class="quick-search-backdrop" id="quickSearchBackdrop" role="dialog" aria-modal="true" aria-label="Quick search across workspace" aria-hidden="true">
    <div class="quick-search-dialog">
      <div class="quick-search-head">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="search" id="quickSearchInput" placeholder="Search epics, tasks, ERD tables, PRD chapters, screens, stack, ADRs..." autocomplete="off" aria-label="Quick search query" />
        <button type="button" class="btn-sm" id="quickSearchCloseBtn" aria-label="Close quick search">Esc</button>
      </div>
      <div class="quick-search-results" id="quickSearchResults" role="listbox"></div>
      <div class="quick-search-foot">
        <span><kbd>&uarr;&darr;</kbd> Navigate</span>
        <span><kbd>Enter</kbd> Open</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </div>
  </div>`;
}

export function renderQuickSearchScript() {
  return `    let quickSearchActiveIdx = 0;
    let quickSearchItems = [];

    function queryStudioIndex(rawQ) {
      const q = String(rawQ || "").trim().toLowerCase();
      const hits = [];
      const pushHit = (hit) => {
        if (!q || (hit.searchText || "").toLowerCase().includes(q)) hits.push(hit);
      };

      (DATA.features || []).forEach((f) => {
        pushHit({
          type: "Epic",
          title: f.name || f.id,
          sub: "Milestone " + (f.phase || 1) + " · " + (f.id || ""),
          searchText: [f.id, f.name, f.description].join(" "),
          action: () => { selectedFeatureId = f.id; switchView("roadmap"); },
        });
      });
      (DATA.tasks || []).forEach((t) => {
        pushHit({
          type: "Task",
          title: t.title || t.ref,
          sub: (t.ref || "") + " · " + (t.status || "todo") + " · " + (t.layer || ""),
          searchText: [t.ref, t.title, t.feature, t.layer, t.status, (t.files || []).join(" ")].join(" "),
          action: () => { openTaskDrawer(t.ref); },
        });
      });
      ((DATA.erdData && DATA.erdData.tables) || []).forEach((tbl) => {
        const cols = (tbl.columns || []).map((c) => c.name).join(", ");
        pushHit({
          type: "ERD",
          title: tbl.name || tbl.id,
          sub: (tbl.comment || cols || "Table").slice(0, 80),
          searchText: [tbl.id, tbl.name, tbl.comment, cols].join(" "),
          action: () => { switchView("erd"); },
        });
      });
      const prdText = String(DATA.prdMarkdown || "");
      if (prdText) {
        prdText.split(/\\r?\\n/).forEach((line) => {
          const m = /^##\\s+(.+)$/.exec(line.trim());
          if (!m) return;
          pushHit({
            type: "PRD",
            title: m[1],
            sub: "Product Requirements chapter",
            searchText: "prd " + m[1],
            action: () => { switchView("prd"); },
          });
        });
      }
      (DATA.designPages || []).forEach((p, idx) => {
        pushHit({
          type: "Screen",
          title: p.title || p.id,
          sub: (p.provider || "canvas") + " · " + (p.staleApproval ? "Changed · Re-approve" : p.approved ? "Approved" : "Pending"),
          searchText: [p.id, p.title, p.provider, p.deviceType].join(" "),
          action: () => { selectedProtoId = p.id; designFocusIndex = idx; switchView("design"); },
        });
      });
      ((DATA.techStack && DATA.techStack.layers) || []).forEach((layer) => {
        const itemNames = (layer.items || []).map((i) => i.name).join(", ");
        pushHit({
          type: "Stack",
          title: layer.title || layer.id,
          sub: itemNames || layer.subtitle || "",
          searchText: [layer.id, layer.title, layer.subtitle, itemNames].join(" "),
          action: () => { switchView("techstack"); },
        });
      });
      (((DATA.adrDocs && DATA.adrDocs.records) || [])).forEach((adr) => {
        pushHit({
          type: "ADR",
          title: (adr.id ? adr.id + ": " : "") + (adr.title || adr.file || "Decision"),
          sub: adr.status || "accepted",
          searchText: [adr.id, adr.title, adr.file, adr.status].join(" "),
          action: () => { switchView("adr"); },
        });
      });
      (DATA.wikiPages || []).forEach((w) => {
        pushHit({
          type: "Wiki",
          title: w.title || w.file || "Wiki",
          sub: w.file || "",
          searchText: [w.title, w.file].join(" "),
          action: () => { switchView("wiki"); },
        });
      });

      return hits.slice(0, 30);
    }

    function renderQuickSearchResults() {
      const box = document.getElementById("quickSearchResults");
      const input = document.getElementById("quickSearchInput");
      if (!box) return;
      quickSearchItems = queryStudioIndex(input ? input.value : "");
      if (quickSearchActiveIdx >= quickSearchItems.length) quickSearchActiveIdx = 0;
      if (quickSearchItems.length === 0) {
        box.innerHTML = '<div class="quick-search-empty">No matching artifacts found.</div>';
        return;
      }
      box.innerHTML = quickSearchItems.map((it, i) => (
        '<button type="button" role="option" aria-selected="' + (i === quickSearchActiveIdx ? "true" : "false") + '" class="quick-search-item' + (i === quickSearchActiveIdx ? " active" : "") + '" data-qs-idx="' + i + '">' +
          '<span class="quick-search-type">' + esc(it.type) + '</span>' +
          '<span class="quick-search-main">' +
            '<span class="quick-search-title">' + esc(it.title) + '</span>' +
            (it.sub ? '<span class="quick-search-sub">' + esc(it.sub) + '</span>' : '') +
          '</span>' +
        '</button>'
      )).join("");
      box.querySelectorAll("[data-qs-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.qsIdx);
          const item = quickSearchItems[idx];
          closeQuickSearch();
          if (item && typeof item.action === "function") item.action();
        });
      });
    }

    function openQuickSearch() {
      const bd = document.getElementById("quickSearchBackdrop");
      const input = document.getElementById("quickSearchInput");
      if (!bd) return;
      bd.classList.add("open");
      bd.setAttribute("aria-hidden", "false");
      quickSearchActiveIdx = 0;
      renderQuickSearchResults();
      if (input) {
        input.focus();
        input.select();
      }
    }

    function closeQuickSearch() {
      const bd = document.getElementById("quickSearchBackdrop");
      if (!bd) return;
      bd.classList.remove("open");
      bd.setAttribute("aria-hidden", "true");
    }

    function initQuickSearch() {
      const trigger = document.getElementById("quickSearchTriggerBtn");
      const bd = document.getElementById("quickSearchBackdrop");
      const closeBtn = document.getElementById("quickSearchCloseBtn");
      const input = document.getElementById("quickSearchInput");
      if (trigger) trigger.addEventListener("click", openQuickSearch);
      if (closeBtn) closeBtn.addEventListener("click", closeQuickSearch);
      if (bd) {
        bd.addEventListener("click", (e) => {
          if (e.target === bd) closeQuickSearch();
        });
      }
      if (input) {
        input.addEventListener("input", () => {
          quickSearchActiveIdx = 0;
          renderQuickSearchResults();
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Escape") { e.preventDefault(); closeQuickSearch(); return; }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (quickSearchItems.length) {
              quickSearchActiveIdx = (quickSearchActiveIdx + 1) % quickSearchItems.length;
              renderQuickSearchResults();
            }
            return;
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            if (quickSearchItems.length) {
              quickSearchActiveIdx = (quickSearchActiveIdx - 1 + quickSearchItems.length) % quickSearchItems.length;
              renderQuickSearchResults();
            }
            return;
          }
          if (e.key === "Enter" && quickSearchItems[quickSearchActiveIdx]) {
            e.preventDefault();
            const item = quickSearchItems[quickSearchActiveIdx];
            closeQuickSearch();
            if (typeof item.action === "function") item.action();
          }
        });
      }
    }`;
}
