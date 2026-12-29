export function renderPromptHelpersScript() {
  return `    function buildUniversalAgentPrompt(singleTask) {
      const studioCmd = 'node "$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"';
      const baseContext = [
        "You are executing tasks inside a Fullstack Studio project (" + (DATA.project || "App") + ").",
        "Sources of truth: .studio/PRD.md, DESIGN.md, .studio/erd.json, .studio/techstack.json, and .studio/tasks.json.",
        "Rules: keep changes strictly inside the task's declared files[], never touch .env/secrets or live auth/account schemas without explicit approval, and keep .studio/tasks.json updated after every task.",
        "Context-rot hygiene: if session context reaches ~60-70%, save a baton via " + studioCmd + " handoff add and continue in a fresh session using " + studioCmd + " context <ref>.",
      ];
      if (singleTask) {
        return [
          ...baseContext,
          "",
          "Task to execute now: " + singleTask.ref + " - " + singleTask.title,
          "Layer: " + (singleTask.layer || "feature") + " | Milestone: " + (singleTask.phase || 1) + (singleTask.files && singleTask.files.length ? " | Files: " + singleTask.files.join(", ") : ""),
          "Workflow:",
          "1. Run: " + studioCmd + " context " + singleTask.ref + " --compact",
          "2. Run: " + studioCmd + " start " + singleTask.ref + " --compact",
          "3. Implement only this task, following DESIGN.md / .studio/erd.json / PRD acceptance criteria.",
          "4. Run verification (typecheck/lint/tests), then close via: " + studioCmd + " complete " + singleTask.ref + ' --test-proof "<summary>" --compact',
          "5. Refresh the live board via: " + studioCmd + " board --compact",
        ].join("\\n");
      }
      const nextTodo = (DATA.tasks || []).find((t) => t.status === "todo" || t.status === "doing");
      return [
        ...baseContext,
        "",
        "Resume the project build queue:",
        "1. Run: " + studioCmd + " status --compact && " + studioCmd + " next --compact",
        nextTodo ? ("Next pending task: " + nextTodo.ref + " - " + nextTodo.title) : "Check remaining tasks via status --compact.",
        "2. For each task: run context <ref> -> start <ref> -> implement cleanly -> verify tests -> complete <ref> --test-proof \\"<summary>\\" --compact.",
        "3. Stop and ask the user if a task fails twice after retry, requires auth/schema changes, or needs deployment approval.",
      ].join("\\n");
    }

    function buildDesignCanvasPrompt() {
      const studioCmd = 'node "$HOME/.gemini/config/plugins/fullstack-studio/skills/fullstack-studio/scripts/studio.mjs"';
      return [
        "Stage 2A Design Canvas task for " + (DATA.project || "App") + ".",
        "Read .studio/PRD.md (Ch. 4 & 5), DESIGN.md, and .studio/prototypes/tokens.css + shell.css before generating any screen.",
        "Mandatory 1-Anchor-Screen-First rule:",
        "1. Ask the user for 1 domain-matched visual reference (screenshot or mood) if none exists in DESIGN.md.",
        "2. Generate ONLY the single primary anchor screen first as standalone HTML inside .studio/prototypes/ linked to tokens.css and shell.css.",
        "3. Run " + studioCmd + " board --compact and STOP for explicit user approval of Screen 1 before generating any remaining screens (saves tokens and prevents generic AI-slop UI).",
        "4. After Screen 1 is approved, generate the remaining PRD Ch. 4 screens in .studio/prototypes/ using the same design tokens and run " + studioCmd + " board --compact.",
        "5. Honor prefers-reduced-motion, WCAG AA contrast (>= 4.5:1), and 44px tap targets on mobile screens.",
        "Context-rot hygiene: switch to a fresh session (handoff add) if context exceeds ~60-70% or when moving from UI prototyping to Stage 3 backend coding.",
      ].join("\\n");
    }

    function buildAutomatedTestPrompt() {
      const studioCmd = 'node "$HOME/.gemini/config/plugins/fullstack-studio/scripts/studio.mjs"';
      return [
        "Stage 5 Automated Testing & Pre-Manual QA Readiness for " + (DATA.project || "App") + ".",
        "1. Run automated checks first: typecheck, lint, unit/integration tests, and production build.",
        "2. Derive concrete desktop (1280px) and mobile viewport (390px) test scenarios directly from .studio/PRD.md Ch. 4 acceptance criteria.",
        "3. Ask user permission before running automated browser QA. Once approved, test every critical flow (empty, loading, validation error, happy path, auth redirect).",
        "4. Fix discovered bugs within scope, re-verify affected flows, and log proofs with " + studioCmd + " audit --converge --compact.",
        "5. Prepare Pre-Manual QA readiness (dev-only, excluded from production boot): confirm a local demo account, run dev-only dummy seed (npm run seed:dev or scripts/seed-dev.sql), and provide a LAN Wi-Fi preview URL (HOST=0.0.0.0 / dev:lan) so the user can test on a real phone.",
        "6. Report clearly what passed automatically versus what still awaits manual QA.",
      ].join("\\n");
    }`;
}
