# Phase 1C — Intensive Design Interview & Anti-Slop `DESIGN.md` (PRD Ch. 5)

Skip only on `--no-ui` / `--api-only` projects or existing-repo changes with zero UI edits.

1. **Preflight & Init:** Run `node $STUDIO doctor --compact` and `node $STUDIO design --init --compact` (on existing UI repos, run `design --detect --compact` first or `stitch::extract-design-md`). Read cheaply with `design --outline --compact` / `design --section <id>`.
2. **4-Cluster Intensive Design Interview (2–3 Rounds, 2–3 Questions/Round):**
   Never keep default template tokens without asking the user first. Load [resources/design-consultation-guide.md](../resources/design-consultation-guide.md) for WCAG-AA color mood starters, taste dial definitions, component library tables, and icon sets.
   - **Cluster 1 — Visual References, Anti-References & Theme Mode (Optional):** Ask for a **local image or screenshot**, a **public website URL** (inspiration only, never clone 1:1; no auth/anti-bot bypass), or text style preferences; plus anti-references and product personality. Offer `Light only`, `Dark only`, `Light + Dark + System`, or single fixed theme (optional).
   - **Cluster 2 — Palette, Typography, Taste Dials, UI Component Library & Icon Set:** Offer 3–4 moods from `design-consultation-guide.md` or custom brand colors (separate Light/Dark tokens if dual-theme). Ask plain-language Density/Variance/Motion dials, typeface pairing, copy tone, plus stack-aligned **UI Component Library & Icon Set**.
   - **Cluster 3 — Device & Real-World Context:** Confirm target frames (`DESKTOP`, `MOBILE`, `TABLET`), field vs. desk ergonomics, WCAG AA (`>= 4.5:1`), `44px` tap targets, and `prefers-reduced-motion`.
   - **Cluster 4 — Core Screens & Summary Approval:** For each PRD Ch. 4 screen, confirm first-glance metric, single primary CTA, and `loading`/`empty`/`error` states. Present a concise **Design Direction Summary** for approval before finalizing `DESIGN.md`.
3. **Author & Verify `DESIGN.md`:** Fill all 8 sections of [resources/design-md-template.md](../resources/design-md-template.md) (applying `anti-slop` / `taste-design` if installed, else built-in anti-slop rules). Run `node $STUDIO design --check --strict --compact` until 0 errors and 0 warnings.
4. **Sync PRD Ch. 5:** Run `node $STUDIO prd --revise 5 --compact` with high-level UX direction and core Stitch screen list only (`DESIGN.md` stays single source of truth).

Next: [stage-1d-backlog.md](./stage-1d-backlog.md).
