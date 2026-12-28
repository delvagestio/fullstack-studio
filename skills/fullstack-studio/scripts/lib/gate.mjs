import { prototypeReadiness } from "./prototype-review.mjs";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { isDefaultBaselineAdr } from "./adr.mjs";
import { formatJsonOutput, printVisualCard, readOptionalJson } from "./common.mjs";
import { summarizeGovernance } from "./governance.mjs";

function countLayer(tasks, layerName) {
  const list = (tasks || []).filter((t) => t.layer === layerName);
  const done = list.filter((t) => t.status === "done").length;
  return { total: list.length, done, pending: list.length - done };
}

/**
 * Evaluates transition readiness across all 6 workflow gates using real workspace artifacts and task status.
 */
export function evaluateStageGates(paths, data, extras, validateErrors = [], options = {}) {
  const projectType = data?.projectType === "existing" ? "existing" : "new";
  const docProfile = data?.docProfile === "enterprise" ? "enterprise" : "standard";
  const hasUi = data?.hasUi !== false;
  const skipUi = Boolean(options?.skipUi);
  const features = Array.isArray(data?.features) ? data.features : [];
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const failedTasks = tasks.filter((t) => t.status === "failed");

  const prdCheck = extras?.prdCheck || { ready: false, score: 0 };
  const designCheck = extras?.designCheck || { ready: false, score: 0 };
  const designPages = Array.isArray(extras?.designPages) ? extras.designPages : [];
  const designSync = extras?.designSync || { missingScreens: [] };
  const erdCheck = extras?.erdCheck || { ready: false, errors: ["ERD check unavailable"] };
  const wikiPagesCount = Array.isArray(extras?.wikiPages) ? extras.wikiPages.length : 0;
  const adrRecords = Array.isArray(extras?.adrDocs?.records) ? extras.adrDocs.records : [];
  const realAdrCount = adrRecords.filter((r) => !isDefaultBaselineAdr(r)).length;
  const indexProgress = extras?.indexProgress || { pendingFiles: 0, summarizedFiles: 0, coveragePct: 0 };
  const consistencyAudit = extras?.consistencyAudit || { ok: true, criticalBlockers: [], warnings: [], secretLeaks: [], unmappedRequirements: [] };
  const convergeAudit = extras?.convergeAudit || { ok: true, gaps: [] };
  const traceability = extras?.traceabilityReport || null;
  const behavioralReview = extras?.behavioralReviewSummary || convergeAudit?.behavioralReview || null;
  const scopeData = extras?.scopeData || null;
  const governanceData = extras?.governanceData || null;
  const govSummary = governanceData ? summarizeGovernance(governanceData) : null;
  const specsAudit = extras?.specsAudit || { exists: false, ready: true, errors: [], warnings: [] };

  const proto = countLayer(tasks, "prototype");
  const frontend = countLayer(tasks, "frontend");
  const backend = countLayer(tasks, "backend");
  const integration = countLayer(tasks, "integration");
  const testing = countLayer(tasks, "testing");
  const nonDeployPending = tasks.filter((t) => t.layer !== "deploy" && t.status !== "done").length;
  const doneCodeWithoutProof = tasks.filter(
    (t) => t.status === "done" && ["frontend", "backend", "integration", "testing"].includes(t.layer) && !t.testProof && !t.testsSkippedReason,
  ).length;
  const readmeExists = existsSync(join(paths.root, "README.md"));
  const hasUiTasks = proto.total > 0 || frontend.total > 0;
  const hasExistingDesign = Boolean(String(extras?.designMd || "").trim());
  const review = prototypeReadiness(paths);
  const hasCanvas = review.screens.length > 0 || review.blockers.length > 0 || designPages.some(p => ["canvas", "foldline"].includes(p.provider));
  const needsUiDesign = hasUi && !skipUi && (projectType === "new" || hasUiTasks || hasExistingDesign || hasCanvas);

  const buildGate = (id, title, checks, advisory = []) => {
    const passedCount = checks.filter((c) => c.ok).length;
    const blockers = checks.filter((c) => !c.ok).map((c) => c.message);
    return {
      id,
      title,
      ready: blockers.length === 0,
      passedCount,
      totalCount: checks.length,
      blockers,
      advisory,
    };
  };

  const persistedTechstack = readOptionalJson(paths.techstackJson, { layers: [] });
  const hasTechstackLayers = Array.isArray(persistedTechstack?.layers) && persistedTechstack.layers.length > 0;
  const vibePackCheck = extras?.vibePackCheck || { ready: false, missingFiles: ["AGENTS.md"], placeholderFiles: [], errors: ["Vibe Pack check unavailable"], warnings: [] };
  const stage1SignedOff = Boolean(data?.signoffs?.stage1?.approvedAt);
  const epicsMissingStories = features.filter((f) => {
    const hasFeatureTask = tasks.some((t) => t.feature === f.id && t.kind !== "foundation");
    const hasStories = (Array.isArray(f.stories) && f.stories.length > 0) || (Array.isArray(f.subFeatures) && f.subFeatures.length > 0);
    return hasFeatureTask && !hasStories;
  });
  const codeTasksMissingFiles = tasks.filter(
    (t) => ["prototype", "frontend", "backend", "integration", "testing"].includes(t.layer) &&
      (!Array.isArray(t.files) || t.files.length === 0),
  );
  const tasksWithDefaultAc = tasks.filter(
    (t) => Array.isArray(t.acceptanceCriteria) && t.acceptanceCriteria.length === 1 && t.acceptanceCriteria[0] === "Verify implemented behavior and automated tests",
  );

  const prdTopWarn = !prdCheck.ready && Array.isArray(prdCheck.warnings) && prdCheck.warnings[0] ? `: ${prdCheck.warnings[0]}` : "";
  const vibeTopIssue = vibePackCheck.errors?.[0] || vibePackCheck.warnings?.[0] || "";
  const gate2aChecks = [
    { ok: Boolean(prdCheck.ready), message: `PRD completeness check is ${prdCheck.score}/100 (run prd --check --strict)${prdTopWarn}` },
    { ok: (erdCheck.errors || []).length === 0, message: `ERD has ${(erdCheck.errors || []).length} error(s) (run erd --check --strict)` },
    { ok: realAdrCount > 0, message: "At least 1 real Architecture Decision Record is required (run adr add, not only the default baseline template)" },
    { ok: hasTechstackLayers, message: "7-layer Architecture Map is empty (run techstack --sync after updating PRD Chapter 6)" },
    { ok: validateErrors.length === 0, message: `tasks.json validation has ${validateErrors.length} error(s)` },
    { ok: features.length > 0 && tasks.length > 0, message: "At least 1 Epic and 1 Sub-task are required in tasks.json" },
    { ok: epicsMissingStories.length === 0, message: `${epicsMissingStories.length} Epic(s) with feature work lack User Stories (run story add)` },
    { ok: codeTasksMissingFiles.length === 0, message: `${codeTasksMissingFiles.length} code-layer Sub-task(s) lack target files[] for parallel locking` },
    { ok: Boolean(consistencyAudit.ok), message: `Document consistency check has ${(consistencyAudit.criticalBlockers || []).length} blocker(s) (run audit --consistency --strict)` },
    { ok: stage1SignedOff, message: "Final Stage 1 user sign-off is not recorded yet (present board.html for user approval, then run: signoff --stage 1)" },
  ];
  const gate2aAdvisory = [];
  if (docProfile === "enterprise") {
    const scopeReady = Boolean(scopeData && Array.isArray(scopeData.inScope) && scopeData.inScope.length > 0 && Array.isArray(scopeData.forbiddenActions) && scopeData.forbiddenActions.length > 0);
    gate2aChecks.push(
      { ok: Boolean(vibePackCheck.ready), message: `Vibe Pack root AI contract (AGENTS.md or GEMINI.md) incomplete${vibeTopIssue ? `: ${vibeTopIssue}` : " (run vibepack --init && vibepack --check --strict)"}` },
      { ok: scopeReady, message: "Enterprise profile requires Scope Contract (.studio/scope.json) with inScope[] and forbiddenActions[]" },
      { ok: Boolean(specsAudit.ready), message: `Enterprise specs check incomplete (${specsAudit.errors?.[0] || specsAudit.warnings?.[0] || "run specs --check --strict"})` },
      { ok: Boolean(govSummary?.requirementsQuality?.ready), message: `Requirements Quality checklist (RQ-01..RQ-06, reviewer-owned) incomplete (${govSummary ? `${govSummary.requirementsQuality.passed + govSummary.requirementsQuality.na}/${govSummary.requirementsQuality.total}` : "run checklist --init"})` },
      { ok: Boolean(govSummary?.securityDesign?.ready), message: `Security Design checklist incomplete (${govSummary ? `${govSummary.securityDesign.passed + govSummary.securityDesign.na}/${govSummary.securityDesign.total}` : "run checklist --init"})` },
    );
    if ((consistencyAudit.unmappedRequirements || []).length > 0 && tasks.length > 0) {
      gate2aChecks.push({
        ok: false,
        message: `${consistencyAudit.unmappedRequirements.length} requirement ID(s) in PRD/SRS are not mapped to any Story or Sub-task`,
      });
    }
  } else {
    if (!vibePackCheck.ready) {
      gate2aAdvisory.push("Optional: run `studio.mjs vibepack --init` for the Vibe Pack root AI contract (AGENTS.md or existing GEMINI.md).");
    }
    if (!scopeData) {
      gate2aAdvisory.push("Optional: run `studio.mjs scope --init` to lock read-only paths and change requests (CR-xx).");
    }
    if (!governanceData) {
      gate2aAdvisory.push("Optional: run `studio.mjs checklist --init` to enable requirements quality, security design, and web launch checklists.");
    } else if (!govSummary?.requirementsQuality?.ready) {
      gate2aAdvisory.push("Requirements Quality checklist (RQ-01..RQ-06) is still pending human review (checklist --pass all-rq --reviewer \"<human-name>\" --evidence \"...\").");
    }
  }
  if (Array.isArray(prdCheck.advisories) && prdCheck.advisories.length > 0) {
    for (const adv of prdCheck.advisories.slice(0, 3)) {
      gate2aAdvisory.push(adv);
    }
  }
  if (tasksWithDefaultAc.length > 0) {
    gate2aAdvisory.push(`${tasksWithDefaultAc.length} Sub-task(s) still use the default generic Acceptance Criterion; replace with concrete PRD AC IDs (--ac).`);
  }
  if (projectType === "existing") {
    const minNeeded = indexProgress.pendingFiles === 0
      ? 0
      : Math.min(indexProgress.pendingFiles, Math.max(1, Math.ceil(indexProgress.pendingFiles * 0.5)));
    gate2aChecks.push({
      ok: wikiPagesCount > 0 && indexProgress.summarizedFiles >= minNeeded,
      message: `Existing project requires .studio/wiki/ pages and >= 50% codebase index summaries (${indexProgress.summarizedFiles}/${indexProgress.pendingFiles}, ${indexProgress.coveragePct}%)`,
    });
    if (indexProgress.pendingFiles > 0 && indexProgress.coveragePct >= 50 && indexProgress.coveragePct < 100) {
      gate2aAdvisory.push(`Codebase index coverage is ${indexProgress.coveragePct}% (${indexProgress.summarizedFiles}/${indexProgress.pendingFiles}); summarize remaining files for full context.`);
    }
  }
  if (needsUiDesign) {
    gate2aChecks.splice(1, 0, {
      ok: Boolean(designCheck.ready),
      message: `DESIGN.md anti-slop check is ${designCheck.score}/100 (run design --check --strict)`,
    });
    if (Array.isArray(designCheck.advisories) && designCheck.advisories.length > 0) {
      for (const adv of designCheck.advisories.slice(0, 2)) {
        gate2aAdvisory.push(adv);
      }
    }
  } else {
    gate2aAdvisory.push("Skipped DESIGN.md check (non-UI or backend-only existing project).");
  }
  const gate2a = buildGate("2a", "Quality Gate 2A: Stage 1 Planning -> Stage 2A Prototype (FigCraft / Stitch)", gate2aChecks, gate2aAdvisory);

  const stage2aManualSignoff = data?.signoffs?.stage2aManual || null;
  const manual2aAllowed = Boolean(stage2aManualSignoff?.approvedAt) && Boolean(designCheck.ready) && (designSync.missingScreens || []).length === 0;

  const protoOk = hasCanvas ? review.ready : (proto.total > 0 ? proto.pending === 0 : designPages.length > 0) || manual2aAllowed;
  const gate2bAdvisory = [];
  if (!hasCanvas && manual2aAllowed && (proto.total > 0 ? proto.pending > 0 : designPages.length === 0)) {
    gate2bAdvisory.push(`Manual/local Stage 2A prototype sign-off recorded by ${stage2aManualSignoff.approvedBy}; external prototype screens remain absent and are NOT marked verified.`);
  }
  const gate2b = needsUiDesign
    ? buildGate("2b", "Quality Gate 2B: Stage 2A Prototype -> Stage 2B Frontend Code", [
        { ok: gate2a.ready, message: "Stage 2A Planning prerequisites must pass first" },
        { ok: protoOk, message: hasCanvas ? `Canvas review required: ${review.blockers.join(", ") || "no verifiable screens"}` : proto.total > 0 ? `${proto.pending} prototype sub-task(s) remain unfinished (or approve screens in Studio Prototype Canvas / signoff --stage 2a-manual)` : 'Create prototypes in .studio/prototypes/ (Studio Prototype Canvas / Foldline MCP), export FigCraft/Stitch screens, or record manual sign-off via: signoff --stage 2a-manual --by "<human-name>" --note "..."' },
        { ok: (designSync.missingScreens || []).length === 0, message: `${(designSync.missingScreens || []).length} prototype screen(s) listed in metadata.json are missing on disk` },
      ], gate2bAdvisory)
    : buildGate(
        "2b",
        "Quality Gate 2B: Stage 2A Prototype -> Stage 2B Frontend Code",
        [{ ok: gate2a.ready, message: "Stage 2A Planning prerequisites must pass first" }],
        ["Skipped Stage 2A prototype screen gate (non-UI or backend-only existing project)."],
      );

  const gate3 = buildGate(
    "3",
    "Quality Gate 3: Stage 2B Frontend Code -> Stage 3 Backend",
    [
      { ok: frontend.pending === 0, message: `${frontend.pending} frontend sub-task(s) are not done yet` },
      { ok: failedTasks.length === 0, message: `${failedTasks.length} failed sub-task(s) must be retried and resolved` },
    ],
    frontend.total === 0 ? ["No sub-tasks with layer='frontend' were found yet."] : [],
  );

  const gate4 = buildGate(
    "4",
    "Quality Gate 4: Stage 3 Backend -> Stage 4 Integration",
    [
      { ok: backend.pending === 0, message: `${backend.pending} backend sub-task(s) are not done yet` },
      { ok: (erdCheck.errors || []).length === 0, message: `ERD has ${(erdCheck.errors || []).length} integrity error(s)` },
      { ok: failedTasks.length === 0, message: `${failedTasks.length} failed sub-task(s) remain unresolved` },
    ],
    backend.total === 0 ? ["No sub-tasks with layer='backend' were found yet."] : [],
  );

  const gate5 = buildGate(
    "5",
    "Quality Gate 5: Stage 4 Integration -> Stage 5 Testing",
    [
      { ok: integration.pending === 0, message: `${integration.pending} integration sub-task(s) are not done yet` },
      { ok: failedTasks.length === 0, message: `${failedTasks.length} failed sub-task(s) remain unresolved` },
    ],
    integration.total === 0 ? ["No sub-tasks with layer='integration' were found yet."] : [],
  );

  const gate6Advisory = [];
  if (testing.total === 0) gate6Advisory.push("Add and run at least one testing sub-task before deployment.");
  if (doneCodeWithoutProof > 0) {
    gate6Advisory.push(`${doneCodeWithoutProof} completed code sub-task(s) lack recorded testProof (re-complete with --test-proof or verify in Stage 5).`);
  }
  const gate6Checks = [
    { ok: testing.pending === 0, message: `${testing.pending} testing sub-task(s) are not done yet` },
    { ok: nonDeployPending === 0, message: `${nonDeployPending} non-deploy sub-task(s) remain unfinished` },
    { ok: failedTasks.length === 0, message: `${failedTasks.length} failed sub-task(s) remain unresolved` },
    { ok: readmeExists, message: "Project root README.md is missing before release" },
    { ok: (consistencyAudit.secretLeaks || []).length === 0, message: `Potential secret leak(s) detected in documentation (run audit --security)` },
    { ok: (consistencyAudit.trackedEnvFiles || []).length === 0, message: `Tracked .env secret file(s) found in Git (run audit --security)` },
  ];
  if (docProfile === "enterprise" || Boolean(governanceData)) {
    gate6Checks.push({
      ok: Boolean(govSummary?.preDeploy?.ready),
      message: `Pre-Deploy security checklist incomplete (${govSummary ? `${govSummary.preDeploy.passed + govSummary.preDeploy.na}/${govSummary.preDeploy.total}` : "run checklist --init"})`,
    });
    if (hasUi && !skipUi) {
      gate6Checks.push({
        ok: Boolean(govSummary?.webLaunch?.ready),
        message: `Web Launch checklist (WL-01..WL-20) incomplete (${govSummary ? `${govSummary.webLaunch.passed + govSummary.webLaunch.na}/${govSummary.webLaunch.total}` : "run checklist --init"})`,
      });
    }
    gate6Checks.push({
      ok: Boolean(convergeAudit.ok),
      message: `Docs-to-code artifact convergence has ${(convergeAudit.gaps || []).length} gap(s) (run audit --converge --create-tasks)`,
    });
  } else {
    gate6Advisory.push("Recommended: run `studio.mjs checklist --init` and `studio.mjs audit --converge` before production release.");
  }

  if (docProfile === "enterprise") {
    const needsBehavioral = Boolean(traceability ? (traceability.requirementsTotal > 0 || tasks.length > 0) : tasks.length > 0);
    if (needsBehavioral) {
      const hasCatalogReviews = traceability && traceability.requirementsTotal > 0
        ? Boolean(behavioralReview?.catalogReviewCount > 0)
        : Boolean(behavioralReview?.hasReviews);
      gate6Checks.push({
        ok: hasCatalogReviews,
        message: "Behavioral convergence review not recorded for cataloged requirements (legacy/new enterprise projects are never auto-reviewed; run: studio.mjs review add --req <ID> --status satisfied ...)",
      });
      const critOpen = behavioralReview?.criticalOpen || [];
      gate6Checks.push({
        ok: critOpen.length === 0,
        message: `${critOpen.length} critical behavioral review item(s) open or unreviewed (${critOpen.map((c) => `${c.requirementId}:${c.status}`).join(", ") || "resolve or record studio.mjs review exception"})`,
      });
    }
    if ((behavioralReview?.orphanedReviews || []).length > 0) {
      gate6Advisory.push(`${behavioralReview.orphanedReviews.length} out-of-catalog behavioral review(s) ignored for catalog coverage (${behavioralReview.orphanedReviews.map((o) => o.requirementId).join(", ")}).`);
    }
    if ((behavioralReview?.legacyIncompleteExceptions || []).length > 0) {
      gate6Advisory.push(`${behavioralReview.legacyIncompleteExceptions.length} legacy/incomplete behavioral exception(s) require --owner, named human --by, and explicit --expires or --no-expiry.`);
    }
    if (traceability) {
      const critMissingTask = traceability.requirements.filter((r) => r.critical && !r.hasTask).map((r) => r.id);
      const critMissingEv = traceability.requirements.filter((r) => r.critical && !r.hasValidEvidence).map((r) => r.id);
      if (critMissingTask.length > 0) {
        gate6Checks.push({
          ok: false,
          message: `Critical requirement(s) lack mapped tasks: ${critMissingTask.join(", ")} (run studio.mjs link <ref> --reqs "...")`,
        });
      }
      if (critMissingEv.length > 0) {
        gate6Checks.push({
          ok: false,
          message: `Critical requirement(s) lack valid test/evidence refs (broken local refs do not count): ${critMissingEv.join(", ")}`,
        });
      }
    }
    const unoverriddenScopeViolations = tasks.filter(
      (t) => t.status === "done" && t.scopeCheck?.status === "violation" && !t.scopeCheck?.override,
    );
    if (unoverriddenScopeViolations.length > 0) {
      gate6Checks.push({
        ok: false,
        message: `${unoverriddenScopeViolations.length} completed task(s) have unaddressed Scope Contract violations (${unoverriddenScopeViolations.map((t) => t.ref).join(", ")})`,
      });
    }
  } else {
    if (!behavioralReview?.hasReviews && (tasks.length > 0 || (traceability?.requirementsTotal || 0) > 0)) {
      gate6Advisory.push("Behavioral review not recorded (artifact checks do not prove acceptance criteria; optionally run: studio.mjs review add).");
    } else if ((behavioralReview?.criticalOpen || []).length > 0) {
      gate6Advisory.push(`${behavioralReview.criticalOpen.length} critical behavioral review item(s) open/unreviewed (${behavioralReview.criticalOpen.map((c) => `${c.requirementId}:${c.status}`).join(", ")}).`);
    }
    if (traceability && traceability.requirementsWithoutEvidence.length > 0) {
      gate6Advisory.push(`Traceability: ${traceability.requirementsWithoutEvidence.length} requirement(s) lack valid test/evidence refs (${traceability.requirementsWithoutEvidence.slice(0, 4).join(", ")}).`);
    }
    if (traceability && (traceability.requirementsWithBrokenRefs || []).length > 0) {
      gate6Advisory.push(`Traceability warning: broken local test refs on ${traceability.requirementsWithBrokenRefs.join(", ")}.`);
    }
  }

  const skippedCount = convergeAudit?.testExecutionSummary?.skipped || 0;
  if (skippedCount > 0) {
    gate6Advisory.push(`Risk/Exception: ${skippedCount} task(s) skipped tests (skipped tests are NOT counted as passed).`);
  }
  const gate6 = buildGate(
    "6",
    "Quality Gate 6: Stage 5 Testing -> Stage 6 Deploy & Push",
    gate6Checks,
    gate6Advisory,
  );

  const gatePostDeploy = buildGate(
    "post-deploy",
    "Quality Gate 6B: Post-Deploy Verification & Restore Drill",
    [
      { ok: gate6.ready, message: "Pre-deploy Gate 6 must pass first" },
      { ok: Boolean(governanceData), message: "Governance checklists are not initialized (run checklist --init)" },
      {
        ok: Boolean(govSummary?.postDeploy?.ready),
        message: `Post-Deploy checklist incomplete (${govSummary ? `${govSummary.postDeploy.passed + govSummary.postDeploy.na}/${govSummary.postDeploy.total}` : "run checklist --init"})`,
      },
    ],
    hasUi ? ["Verify live meta/OG, robots.txt, sitemap.xml, analytics, and restore drill with 0 errors (PD-01..PD-05)."] : ["Non-UI mode: PD-05 auto-marked N/A; verify PD-01..PD-04."],
  );

  const gates = [gate2a, gate2b, gate3, gate4, gate5, gate6];
  const nextBlocked = gates.find((g) => !g.ready) || null;
  const readyUpTo = nextBlocked ? nextBlocked.id : "release-ready";

  return {
    projectType,
    docProfile,
    hasUi,
    needsUiDesign,
    readyUpTo,
    allPassed: gates.every((g) => g.ready),
    indexProgress,
    notesCount: Object.keys(extras?.workspaceNotes || {}).length,
    gates,
    postDeployGate: gatePostDeploy,
  };
}

/**
 * CLI handler for `studio.mjs gate [--stage 2a|2b|3|4|5|6] [--skip-ui] [--strict] [--json]`.
 */
import {inspect} from "./engineering.mjs";
export function cmdGate(paths, flags, helpers) {
  const data = helpers.readTasks(paths);
  const validateErrors = helpers.validateData(data);
  const extras = helpers.loadWorkspaceExtras(paths, data);
  const summary = evaluateStageGates(paths, data, extras, validateErrors, {
    skipUi: Boolean(flags["skip-ui"]),
  });

  const rawStage = typeof flags.stage === "string" ? flags.stage.trim().toLowerCase() : "";
  const normalizedStage = rawStage === "1" ? "2a" : rawStage === "2" ? "2b" : rawStage === "6b" ? "post-deploy" : rawStage;
  const allGates = [...summary.gates, summary.postDeployGate].filter(Boolean);
  const focused = normalizedStage ? allGates.find((g) => g.id === normalizedStage) : null;

  if (normalizedStage === "6" || !rawStage) {
    const scan = inspect(paths.root, flags.base);
    const release = summary.gates.find(g => g.id === "6");
    const optional = !flags.base && scan.blockers[0]?.startsWith("GIT_SCAN") && !existsSync(join(paths.root,".git"));
    summary.premerge = scan;
    release.advisory = [...(release.advisory || []), ...scan.warnings];
    if (optional) release.advisory.push("No Git checkout: premerge unavailable");
    else if (scan.blockers.length) {
      release.totalCount += scan.blockers.length;
      release.blockers.push(...scan.blockers);
      release.ready = false;
      summary.allPassed = false;
    }
  }
  if (rawStage && !focused) {
    helpers.failExit(`Unknown --stage '${rawStage}'. Valid gates: 2a, 2b, 3, 4, 5, 6, post-deploy (6b).`);
  }

  if (flags.json) {
    console.log(formatJsonOutput(focused ? { targetGate: focused, ...summary } : summary));
  } else if (focused) {
    printVisualCard(
      focused.ready ? "GATE READY" : "GATE BLOCKED",
      focused.title,
      [
        `Mode     : ${summary.projectType} | UI: ${summary.hasUi ? (summary.needsUiDesign ? "required" : "optional") : "disabled"}`,
        `Checks   : ${focused.passedCount}/${focused.totalCount} passed`,
        `Notes    : ${summary.notesCount} synced board note(s)`,
        ...(focused.blockers.length > 0 ? focused.blockers.map((b) => `Blocker  : ${b}`) : ["Status   : Ready to proceed to next stage"]),
        ...focused.advisory.map((a) => `Advisory : ${a}`),
      ],
    );
  } else {
    printVisualCard(
      summary.allPassed ? "ALL GATES READY" : "WORKFLOW GATES",
      `${paths.dirName}/ readiness (next blocker: ${summary.readyUpTo})`,
      [
        `Mode     : ${summary.projectType} | UI: ${summary.hasUi ? (summary.needsUiDesign ? "required" : "optional") : "disabled"}`,
        `Indexing : ${summary.indexProgress.summarizedFiles}/${summary.indexProgress.pendingFiles} file summaries (${summary.indexProgress.coveragePct}%)`,
        `Notes    : ${summary.notesCount} synced board note(s)`,
        ...summary.gates.map((g) => `[${g.ready ? "PASS" : "WAIT"}] ${g.id.padEnd(2)} ${g.title} (${g.passedCount}/${g.totalCount})`),
      ],
    );
  }

  if (flags.strict) {
    const isReady = focused ? focused.ready : summary.allPassed;
    if (!isReady) process.exit(1);
  }
}
