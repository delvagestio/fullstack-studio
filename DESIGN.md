# Design System: Fullstack Studio

## 1. Visual Theme, Atmosphere & Business Purpose
- Business & Conversion Goal: help product owners and developers inspect a flow and hand off the correct version without losing task context. Trust signal: explicit review status and approval invalidation.
- Visual References (Likes): spatial artboards and linked workflow maps.
- Anti-References (Dislikes): generic card walls and invisible approval state.
- Device & Real-World Context: desktop first, mouse or trackpad in office lighting; mobile for quick reviews. Theme Mode: Light only inside the workspace; Classic retains its own themes.
- Calibrated Taste Dials: Density: 6/10, Variance: 3/10, Motion: 1/10.

## 2. Color Palette & Functional Roles
| Token | Color | Role |
| --- | --- | --- |
| Background | #f7f8f6 | Token | Color | Role |
| --- | --- | --- |
| Background |
| Surface | #ffffff | Surface |
| Primary text | #23332f | Primary text |
| Accent | #147768 | Accent |
| On accent | #ffffff | On accent |
| Selection outline | #148575 | Selection outline |
| Border | #dde4de | Border |
- WCAG AA: 4.5:1 normal text, 3:1 controls. Never use color as the only status.

## 3. Typography Rules
Use 14px system sans at 1.5 line height. Short screen names use weight 600; keep details in the panel, not over the preview.

## 4. Component Stylings & Interactive States
Buttons have 8px radii, green hover and keyboard focus. Use a 3px selection ring, descriptive text status, Escape and Close. Keep a Classic fallback.

## 5. Layout, Rhythm & Mobile Responsiveness
Use full viewport, 268px left panel, 18px grid, 550px cards with 14px radius and 480px lanes. Mobile below 760px moves controls under the canvas. Aim for 44px tap targets during manual device review.

## 6. Motion & Micro-Interactions
Apply pan and zoom directly, without animation. Drag titles, not the preview. A click marks relative coordinates. Fit re-centers the project.

## 7. Anti-Slop Guardrails (Never-Do Rules)
Never substitute counts for gate evidence. Never run scripts in the Design preview. Never claim an agent processed a queued note. Keep copy, save and approval distinct.

## 8. Core Screen Inventory & Business Flows (PRD -> Stitch / FigCraft)
- Home | Desktop 1440x900 | Primary CTA: Open canvas. Plan links PRD, workflow and architecture. Build links tasks. Ship links governance.
- Design | Desktop 1440x900 | Primary CTA: Copy agent brief. Compare snapshots before explicit review. Approval is bound to current content, not the reference.
- Preview | Mobile 390x844 | Primary CTA: Next. Follow saved screen links without executing application logic.
