# Fullstack Studio Prompt Guide — <Project Name>

Use the prompts below in order so the AI agent works cleanly, asks before making major decisions, and always verifies its work.

## Stage 1 — Planning, Discovery Interview & Locking Specs
> "Use the fullstack-studio skill, Stage 1. Run the 5-cluster PRD discovery interview (and confirm my Discovery Brief first), run the interactive layer-by-layer tech stack, database, and hosting consultation with commented ERD and ADRs, run the 4-cluster intensive DESIGN.md interview (including optional screenshot/URL visual references as inspiration, optional Light/Dark/System theme choice, plain-language taste dials, and UI library/icon options), complete the Vibe Pack and Kanban backlog, wait for my Stage 1 sign-off, and pass Gate 2A before any coding."

## Stage 2A — Frontend Prototype (Approved DESIGN.md -> Stitch)
> "Stage 1 planning and DESIGN.md are approved. Enter Stage 2A: verify DESIGN.md with design --check --strict, push it to Stitch MCP to generate prototypes of the core screens, download all screens into .stitch/designs/, and wait for my visual approval."

## Stage 2B — Frontend Code (Mock Data)
> "The Stitch prototype looks right. Enter Stage 2B: install the framework for our chosen tech stack, build all pages with mock data and no backend yet, then stop at a checkpoint so I can review the UI."

## Stage 3 — Backend Development
> "The frontend looks good. Enter Stage 3: explain the database schema design, table layout, migrations, API layer, and secure authentication along with your recommendations, wait for my approval, then work on the backend tasks."

## Stage 4 — Integration (Real / Production Data)
> "Enter Stage 4. Offer integration options that fit our tech stack, wait for my choice, then connect all UI to real endpoints, remove all dummy data, and stop any fake seeding."

## Stage 5 — Testing & Quality Gate
> "Enter Stage 5. Ask me for the testing scope (automated tests, web quality audit, browser QA, and basic k6 or pentest if needed), then run the verification based on my choices."

## Stage 6 — Deploy & Save to Supermemory
> "Enter Stage 6. Recommend a suitable deploy target, verify the production build, sync all documentation, save the project summary to Supermemory, then ask for permission before git push."
