# Phase 1C Design Consultation Guide (Non-Tech Friendly)

> Use this on-demand guide during the Phase 1C design interview so users can make informed visual, component, and theme choices in plain language without needing hex codes or UI jargon.

## 1. Plain-Language Taste Dials (Translate Everyday Feel -> `1–10`)

Never ask the user to guess raw abstract numbers first. Offer 3 everyday options per dial, then write the chosen numeric range into `DESIGN.md`:

| Taste Dial | Low (`1–3`) | Balanced (`4–6`) | High (`7–10`) |
| --- | --- | --- | --- |
| **Density** *(Screen breathing room)* | **Spacious / Airy** (`2–3`) — wide whitespace and large cards (like Notion docs or Apple landing pages). | **Balanced** (`5`) — comfortable reading rhythm (like Stripe or Shopify admin). | **Compact / Data-Dense** (`7–9`) — lots of rows, filters, and metrics at once (like Linear or trading consoles). |
| **Variance** *(Layout variety)* | **Uniform & Predictable** (`2–3`) — consistent grids, tables, and forms for fast daily work. | **Balanced Rhythm** (`5`) — structured panels with a hero summary strip on top. | **Editorial / Asymmetric** (`7–9`) — bold split hero sections and varied visual storytelling. |
| **Motion** *(Animation energy)* | **Calm / Minimal** (`2–3`) — instant feel with crisp hover and focus states only. | **Crisp Micro-Interactions** (`5`) — smooth drawers, tab indicators, and gentle transitions. | **Expressive** (`7–8`) — tactile motion sequences (always honoring `prefers-reduced-motion`). |

---

## 2. WCAG-AA-Verified Color Mood Starters

When the user wants palette suggestions (or has no custom brand color yet), offer 3–4 moods from below—every starter achieves `>= 4.5:1` WCAG AA contrast for text and CTA buttons. Never reuse the blank `design-md-template.md` starter palette verbatim unless the user explicitly approves it.

| Color Mood | Canvas | Card Surface | Primary Ink | Muted Ink | Border | Accent CTA | CTA Label |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Warm Editorial Stone** *(Clean daylight docs/SaaS)* | `#FAFAF9` | `#FFFFFF` | `#1C1917` | `#57534E` | `#E7E5E4` | **Terracotta** `#C2410C` | `#FFFFFF` |
| **Executive Ledger Blue** *(Finance, B2B, operations)* | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#475569` | `#CBD5E1` | **Cobalt** `#1D4ED8` | `#FFFFFF` |
| **Calm Botanical Forest** *(Health, wellness, sustainability)* | `#F7FAF8` | `#FFFFFF` | `#14261C` | `#3F5548` | `#D8E4DC` | **Forest** `#15803D` | `#FFFFFF` |
| **Warm Ochre Craft** *(Marketplace, creator, hospitality)* | `#FDFBF7` | `#FFFFFF` | `#1F1A14` | `#5C5346` | `#E6DFD3` | **Amber** `#B45309` | `#FFFFFF` |
| **Midnight Console** *(Dark operations & dev tools)* | `#0B1120` | `#111827` | `#F1F5F9` | `#94A3B8` | `#1E293B` | **Teal** `#14B8A6` | `#0F172A` |

If the user opts into **Light + Dark + System** switching, combine a Light mood above with Midnight Console (or custom Dark tokens) and list them separately in Section 2 of `DESIGN.md`.

---

## 3. UI Component Library & Icon Set Consultation (Aligned to Phase 1B Stack)

Present 2–4 UI component approaches and 2–3 icon sets compatible with the Frontend stack chosen in Phase 1B, explaining pros, cons, and why one fits Stitch + Stage 2B cleanly:

### UI Component Libraries
| Frontend Stack | Recommended Options | Best Fit & Trade-Offs |
| --- | --- | --- |
| **Next.js / React + Vite** | **`shadcn/ui` + Radix + Tailwind** *(Primary Rec)*, `Tailwind CSS + Headless UI`, `MUI / Ant Design`, or `Custom Semantic CSS / Modules` | `shadcn/ui` lives in your own codebase (full token control from `DESIGN.md`, built-in Radix keyboard accessibility); `MUI / Ant Design` speeds up dense enterprise grids but takes more styling overrides; `Custom Semantic CSS` keeps Chrome Extensions or lightweight widgets dependency-free. |
| **Vue / Nuxt / SvelteKit** | **`shadcn-vue` / `Nuxt UI`** or **`shadcn-svelte` / `Bits UI`**, `PrimeVue`, or `Tailwind + custom` | Owned accessible primitives adapt cleanly to custom `DESIGN.md` colors; `PrimeVue` adds rich prebuilt data tables when speed beats bespoke styling. |
| **Flutter / React Native Expo** | **`Flutter Material 3` + Cupertino adaptive**, **`NativeWind` + `React Native Reusables`**, or `Tamagui` | Native platform widgets preserve smooth 60fps gestures and OS-familiar tap ergonomics. |

### Icon Sets
| Icon Set | Visual Character | Best Fit |
| --- | --- | --- |
| **Lucide** *(Default All-Rounder)* | Clean, uniform `2px` geometric strokes; huge React/Vue/Svelte support. | SaaS dashboards, forms, and shadcn-based web apps. |
| **Phosphor** | Crisp character with 6 weights (`thin` to `fill` + `duotone`). | Brand-forward products wanting warmer personality than generic line icons. |
| **Tabler Icons** | Compact `1.5px` strokes with 5,000+ admin/finance/device glyphs. | ERP, warehouse, homelab, and dense backoffice tables. |
| **Heroicons** | Polished Tailwind-native outline & solid icon pairs. | Minimal Tailwind interfaces and compact toolbars. |
| **Material Symbols** | Rounded/sharp variable optical weights native to Google/Android. | Flutter, Android-first mobile, or Material-based consoles. |
