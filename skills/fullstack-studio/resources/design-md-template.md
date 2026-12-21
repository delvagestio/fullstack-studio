# Design System: <Project Name>

> Semantic Anti-Slop & Business-Aligned Design System for **FigCraft MCP** (local `.figcraft/` frames) and **Google Stitch MCP** (`upload_design_md` + `create_design_system_from_design_md`). Every visual decision below serves business outcomes, user trust, readability, or WCAG accessibility without generic AI templates. Read token-efficiently with `node $STUDIO design --outline` and apply tracked edits with `node $STUDIO design --revise <id> --content "..."`.

## 1. Visual Theme, Atmosphere & Business Purpose
- **Business & Conversion Goal:** ... (state the primary business outcome, operational efficiency target, or revenue action this UI drives from PRD Chapter 1)
- **Target Persona Fit:** ... (match information density and tone to the personas and roles defined in PRD Chapter 2)
- **Trust & Credibility Signals:** ... (clear confirmation states, transparent pricing/metrics, predictable navigation, zero dark patterns)
- **Product Personality & Mood:** ...
- **Visual References (Likes):** ... (optional local image/screenshot, scanned public website URL, or app names; used strictly as layout/mood inspiration, never copied 1:1, with colors adapted to user request)
- **Anti-References (Dislikes):** ... (visual styles, layouts, or clichés the user wants to avoid)
- **Device & Real-World Context:** ... (primary devices, field vs. desk ergonomics, and usage cadence)
- **Theme Mode (Optional):** ... (Light only, Dark only, Light + Dark + System toggle, or Single fixed theme if no switcher is needed)
- **Calibrated Taste Dials:** Density `[1-10]` · Variance `[1-10]` · Motion `[1-10]`
- **Purpose & Logo-Swap Test:** ...

## 2. Color Palette & Functional Roles
> If the user chooses Light + Dark + System theme switching, define Light Canvas / Light Primary Ink and Dark Canvas / Dark Primary Ink tokens separately so WCAG AA contrast is verified per mode.
- **Canvas Background** (`#F8FAFC`): Primary page surface (never use pure black `#000000` in dark surfaces; use `#0B0F17` or `#18181B`)
- **Elevated Card Surface** (`#FFFFFF`): Content containers and modals
- **Primary Ink** (`#0F172A`): High-contrast primary copy (>= 4.5:1 WCAG AA ratio against Canvas and Card surfaces)
- **Muted Steel** (`#475569`): Secondary labels, metadata, and table captions (>= 4.5:1 WCAG AA contrast)
- **Hairline Border** (`#E2E8F0`): Structural 1px dividers and input frames
- **[Accent Name]** (`#XXXXXX`): Single deliberate accent (< 80% saturation, zero neon purple/blue glow) for primary CTAs and focus rings

## 3. Typography Rules
- **Display & Headings:** ... (distinctive typeface; avoid generic defaults; track slightly tight, weight-led hierarchy)
- **Body Copy:** ... (minimum `14px`/`1rem`, relaxed line height `1.5–1.65`, `65ch` max measure)
- **Monospace / Numeric Data:** ... (`tabular-nums` for dashboards, financial figures, and status timestamps)

## 4. Component Stylings & Interactive States
- **UI Library & Icon Set:** ... (chosen component kit & icon library aligned with Phase 1B stack, e.g., shadcn/ui + Radix + Lucide)
- **Buttons:** Primary CTA with clear tactile active feedback, keyboard `:focus-visible` ring, and consistent radius hierarchy (avoid uniform pill shapes on every control)
- **Cards & Tables:** Crisp 1px structural borders with restrained elevation used only where hierarchy demands it; no smeared heavy drop shadows
- **Forms & Inputs:** Visible label above input, helpful validation error message below, clear focus ring
- **Required Interactive States:** Skeletal loading placeholders matching layout bounds, helpful empty states with recovery action, and inline actionable error states (no dead buttons)

## 5. Layout, Rhythm & Mobile Responsiveness
- **Grid & Containment:** Content-driven composition with max-width container (`1200px`–`1400px`) and asymmetric or varied section rhythm (avoid identical 3-column feature cards everywhere)
- **Mobile Reflow (`< 768px`):** Multi-column grids collapse cleanly to single column with zero horizontal overflow
- **Touch Targets & Contrast:** Minimum `44x44px` interactive tap targets and verified WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text) across all themes

## 6. Motion & Micro-Interactions
- **Physics & Properties:** Animate only `transform` and `opacity` with natural easing; never animate layout geometry (`width`, `height`, `top`, `left`)
- **Reduced Motion & Non-Interactive Elements:** Honor `prefers-reduced-motion: reduce`; keep decorative logos and status badges non-interactive (`cursor: default`)

## 7. Anti-Slop Guardrails (Never-Do Rules)
- No pure black `#000000` surfaces, no neon purple/blue gradients, and no outer glow clutter
- No invented statistics, placeholder company names, fake testimonials, or generic copy clichés
- No em dash punctuation in visible UI strings; use commas, periods, or colons cleanly
- No decorative grid/glassmorphism everywhere without clear functional hierarchy
- No orphaned links, non-functional buttons, or horizontal mobile scroll

## 8. Core Screen Inventory & Business Flows (PRD -> Stitch / FigCraft)
- ... (list each screen from PRD Chapter 4 & 5 with `deviceType`, primary business KPI/user goal, main CTA, and required loading/empty/error states)
