# Phase 1C — Intensive Design Interview & Anti-Slop `DESIGN.md` (PRD Ch. 5)

Skip only on `--no-ui` / `--api-only` projects or existing-repo changes with zero UI edits.

1. **Preflight & Init:** Run `node $STUDIO doctor --compact` and `node $STUDIO design --init --compact` (on existing UI repos, run `design --detect --compact` first, FigCraft `design_documents`/`design_context`, or `stitch::extract-design-md`). Read cheaply with `design --outline --compact` / `design --section <id>`.
2. **4-Cluster Design Interview (2–3 Rounds, 2–3 Questions/Round):** Never keep blank template tokens without user approval.
   - **Cluster 1 — References, Anti-References & Theme Mode:** Ask for a local image/screenshot, public website URL (inspiration only; no auth/anti-bot bypass), or text mood; plus anti-references and theme mode (`Light only`, `Dark only`, or `Light + Dark + System`).
   - **Cluster 2 — Palette, Typography, Taste Dials, UI Library & Icons:** Offer 3–4 moods from the tables below (or custom brand colors; separate Light/Dark tokens if dual-theme), plain-language Density/Variance/Motion dials, typeface pairing, copy tone, and stack-aligned component library + icon set.
   - **Cluster 3 — Device & Real-World Context:** Confirm target frames (`DESKTOP`, `MOBILE`, `TABLET`), WCAG AA (`>= 4.5:1`), `44px` tap targets, and `prefers-reduced-motion`.
   - **Cluster 4 — Core Screens, Prototype Tool & Approval:** For each PRD Ch. 4 screen, confirm primary metric, single CTA, and `loading`/`empty`/`error` states. Default to **Studio Prototype Canvas (`canvas`)** in `.studio/prototypes/` (optionally accelerated with **Foldline MCP** `list_designs`/`install_design` using explicit `as-is` vs `reference` mode and `list_backgrounds`/`install_background` honoring `prefers-reduced-motion`). Keep `FigCraft MCP` (local) and `Google Stitch MCP` (cloud) as optional fallbacks. Save via `node $STUDIO design --provider canvas|foldline|figcraft|stitch|manual --compact`. Present a **Design Direction Summary** before finalizing `DESIGN.md`.
3. **Author & Sync Tokens:** Complete all 8 sections of [resources/design-md-template.md](../resources/design-md-template.md), run `node $STUDIO design --check --strict --compact`, then `node $STUDIO design --sync-tokens --compact` to emit `.studio/prototypes/tokens.css`, `shell.css`, and `manifest.json`.
4. **6 Canvas Rules, Anchor-Screen-First & Foldline Licensing:** (1) Isolate prototypes in sandboxed iframes, (2) lazy-load + Canvas/Focus switch, (3) share `tokens.css` + `shell.css` to cut tokens, (4) review via inline notes + SHA-256 `Approve` toggle (editing HTML invalidates approval to `Changed · Re-approve`), (5) keep semantic CSS vars/classes aligned with Stage 2B code, (6) never bundle or redistribute Foldline proprietary prompts/code—invoke only the user's own Foldline MCP dynamically. **Anchor-Screen-First Rule:** prototype and get user approval on **1 primary anchor screen** paired with a domain-matched visual reference before batch-generating remaining screens, saving tokens and preventing generic AI-slop UI.
5. **Sync PRD Ch. 5:** Run `node $STUDIO prd --revise 5 --compact` with UX direction, core screens, and chosen provider (`DESIGN.md` stays single source of truth).

## Plain-Language Taste Dials (`1–10`)

| Dial | Low (`1–3`) | Balanced (`4–6`) | High (`7–10`) |
| --- | --- | --- | --- |
| **Density** | Spacious / airy (`2–3`, docs/landing) | Balanced (`5`, Stripe/Shopify admin) | Data-dense (`7–9`, Linear/ops consoles) |
| **Variance** | Uniform grids & tables (`2–3`) | Structured + hero strip (`5`) | Editorial / asymmetric (`7–9`) |
| **Motion** | Calm / instant hover (`2–3`) | Crisp micro-interactions (`5`) | Expressive (`7–8`, honors reduced motion) |

## WCAG-AA Color Mood Starters (`>= 4.5:1`)

| Mood | Canvas | Surface | Ink | Muted | Border | Accent CTA | CTA Ink |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Warm Editorial Stone** | `#FAFAF9` | `#FFFFFF` | `#1C1917` | `#57534E` | `#E7E5E4` | `#C2410C` | `#FFFFFF` |
| **Executive Ledger Blue** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#475569` | `#CBD5E1` | `#1D4ED8` | `#FFFFFF` |
| **Calm Botanical Forest** | `#F7FAF8` | `#FFFFFF` | `#14261C` | `#3F5548` | `#D8E4DC` | `#15803D` | `#FFFFFF` |
| **Warm Ochre Craft** | `#FDFBF7` | `#FFFFFF` | `#1F1A14` | `#5C5346` | `#E6DFD3` | `#B45309` | `#FFFFFF` |
| **Midnight Console (Dark)** | `#0B1120` | `#111827` | `#F1F5F9` | `#94A3B8` | `#1E293B` | `#14B8A6` | `#0F172A` |

## UI Component Libraries & Icon Sets

| Stack | Recommended UI Libraries | Trade-Offs |
| --- | --- | --- |
| **Next.js / React + Vite** | `shadcn/ui` + Radix + Tailwind (rec), Headless UI, MUI/Ant Design, custom CSS | `shadcn/ui` gives full `DESIGN.md` token control; MUI/Ant speeds dense grids; custom CSS stays zero-dep. |
| **Vue / Nuxt / SvelteKit** | `shadcn-vue` / `Nuxt UI`, `shadcn-svelte` / `Bits UI`, PrimeVue | Owned primitives map cleanly to tokens; PrimeVue offers prebuilt tables. |
| **Flutter / Expo** | Material 3 + Cupertino, NativeWind + RN Reusables, Tamagui | Native widgets preserve 60fps gestures and OS tap ergonomics. |

| Icon Set | Character | Best Fit |
| --- | --- | --- |
| **Lucide** | Uniform `2px` geometric strokes | SaaS dashboards, forms, shadcn apps |
| **Phosphor** | 6 weights (`thin` to `fill`/`duotone`) | Brand-forward products with warmer tone |
| **Tabler Icons** | Compact `1.5px`, 5,000+ glyphs | ERP, warehouse, homelab, dense tables |
| **Heroicons** | Tailwind-native outline/solid pairs | Minimal Tailwind toolbars |
| **Material Symbols** | Variable optical weights | Flutter, Android-first mobile |

Next: [stage-1d-backlog.md](./stage-1d-backlog.md).
