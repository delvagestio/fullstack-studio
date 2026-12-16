export const COORDINATOR_ROLE = {
  id: "coordinator",
  label: "Studio Coordinator",
  shortLabel: "Coordinator",
  color: "#ff8b7b",
  lightColor: "#c42e1b",
  description: "Splits work into independent atomic tasks, guards file locks, and delegates to specialist engineers.",
};

export const SPECIALIST_ROLES = [
  {
    id: "frontend",
    label: "Frontend Engineer",
    shortLabel: "Frontend",
    color: "#7dd3fc",
    lightColor: "#0369a1",
    description: "Builds web UI layouts, components, styling, client state, accessibility, and browser API integration.",
  },
  {
    id: "mobile",
    label: "Mobile Engineer",
    shortLabel: "Mobile",
    color: "#fdba74",
    lightColor: "#9a3412",
    description: "Builds native and cross-platform Android and iOS apps with Flutter, React Native, Swift, or Kotlin.",
  },
  {
    id: "backend",
    label: "Backend Engineer",
    shortLabel: "Backend",
    color: "#4ade80",
    lightColor: "#0f7644",
    description: "Builds server business logic, REST/GraphQL/RPC APIs, auth, relational database schemas, and integrations.",
  },
  {
    id: "data",
    label: "Data & Analytics Engineer",
    shortLabel: "Data & BI",
    color: "#5eead4",
    lightColor: "#0f766e",
    description: "Builds ETL/ELT pipelines, SQL/dbt warehouse models, business analytics, and BI reporting dashboards.",
  },
  {
    id: "ai-ml",
    label: "AI / ML Engineer",
    shortLabel: "AI / ML",
    color: "#c4b5fd",
    lightColor: "#6b21a8",
    description: "Builds LLM workflows, RAG systems, embeddings, vector search, model training, and inference pipelines.",
  },
  {
    id: "qa",
    label: "QA / Test Engineer",
    shortLabel: "QA / Test",
    color: "#f9a8d4",
    lightColor: "#9d174d",
    description: "Designs and runs automated unit, integration, E2E, load, and regression tests to verify behavior.",
  },
  {
    id: "devops",
    label: "DevOps / Cloud Engineer",
    shortLabel: "DevOps",
    color: "#fbbf24",
    lightColor: "#9a4a00",
    description: "Manages infrastructure, Docker/Kubernetes containers, CI/CD pipelines, monitoring, and cloud deployments.",
  },
];

const ROLE_MAP = new Map(SPECIALIST_ROLES.map((r) => [r.id, r]));

const ROLE_ALIASES = new Map([
  ["frontend", "frontend"],
  ["frontend-engineer", "frontend"],
  ["fe", "frontend"],
  ["ui", "frontend"],
  ["web", "frontend"],
  ["game", "frontend"],
  ["game-engineer", "frontend"],
  ["mobile", "mobile"],
  ["mobile-engineer", "mobile"],
  ["android", "mobile"],
  ["ios", "mobile"],
  ["backend", "backend"],
  ["backend-engineer", "backend"],
  ["be", "backend"],
  ["api", "backend"],
  ["server", "backend"],
  ["db", "backend"],
  ["fullstack", "backend"],
  ["full-stack", "backend"],
  ["full-stack-engineer", "backend"],
  ["fullstack-engineer", "backend"],
  ["data", "data"],
  ["data-engineer", "data"],
  ["data-analytics", "data"],
  ["data-analyst", "data"],
  ["analyst", "data"],
  ["analytics", "data"],
  ["analytics-engineer", "data"],
  ["dbt", "data"],
  ["bi", "data"],
  ["bi-developer", "data"],
  ["bi-engineer", "data"],
  ["business-intelligence", "data"],
  ["etl", "data"],
  ["elt", "data"],
  ["warehouse", "data"],
  ["ai", "ai-ml"],
  ["ml", "ai-ml"],
  ["ai-ml", "ai-ml"],
  ["ai-engineer", "ai-ml"],
  ["ml-engineer", "ai-ml"],
  ["qa", "qa"],
  ["test", "qa"],
  ["tester", "qa"],
  ["qa-engineer", "qa"],
  ["test-engineer", "qa"],
  ["devops", "devops"],
  ["cloud", "devops"],
  ["devops-engineer", "devops"],
  ["cloud-engineer", "devops"],
  ["infra", "devops"],
]);

/**
 * Normalizes a role string or alias to one of the 7 non-overlapping specialist role IDs.
 */
export function normalizeRoleId(raw) {
  const key = String(raw || "").trim().toLowerCase().replace(/[\s_/]+/g, "-");
  if (!key) return "";
  if (ROLE_MAP.has(key)) return key;
  return ROLE_ALIASES.get(key) || "backend";
}

/**
 * Looks up metadata (label, shortLabel, color, lightColor, description) for a role ID.
 */
export function getSpecialistMeta(roleId) {
  const normalized = normalizeRoleId(roleId || "backend") || "backend";
  return ROLE_MAP.get(normalized) || ROLE_MAP.get("backend");
}

const KEYWORD_RULES = [
  {
    role: "data",
    terms: [
      "dbt",
      "transformation pipeline",
      "data mart",
      "warehouse model",
      "analytics engineer",
      "powerbi",
      "tableau",
      "looker",
      "metabase",
      "kpi report",
      "executive dashboard",
      "bi dashboard",
      "bi developer",
      "etl",
      "elt",
      "data lake",
      "airflow",
      "spark",
      "kafka",
      "streaming pipeline",
      "data pipeline",
      "scala",
      "data analyst",
      "cohort",
      "business insight",
      "exploratory analysis",
      "funnel report",
    ],
  },
  { role: "ai-ml", terms: ["llm", "rag", "embedding", "pytorch", "tensorflow", "machine learning", "model training", "inference", "ai agent", "vector"] },
  { role: "mobile", terms: ["android", "ios", "flutter", "react native", "expo", "swift", "kotlin", "mobile app"] },
  { role: "devops", terms: ["docker", "kubernetes", "ci/cd", "github actions", "terraform", "cloud deploy", "nginx", "vercel", "cloudflare"] },
  { role: "qa", terms: ["playwright", "cypress", "vitest", "jest", "k6", "pentest", "e2e", "regression test", "unit test", "qa "] },
];

/**
 * Infers the best-fit non-overlapping specialist role from explicit task.role, task keywords, or task.layer.
 */
export function inferSpecialistRole(task) {
  if (task?.role) {
    const explicit = normalizeRoleId(task.role);
    if (explicit) return explicit;
  }
  const haystack = `${task?.title || ""} ${task?.description || ""} ${(task?.files || []).join(" ")}`.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.terms.some((term) => haystack.includes(term))) {
      return rule.role;
    }
  }
  switch (String(task?.layer || "").toLowerCase()) {
    case "prototype":
    case "frontend":
      return "frontend";
    case "backend":
    case "integration":
      return "backend";
    case "testing":
      return "qa";
    case "deploy":
    case "infra":
      return "devops";
    default:
      return "backend";
  }
}

/**
 * Normalizes a workspace file path for consistent parallel file-lock comparisons.
 */
export function normalizeFilePath(filePath) {
  return String(filePath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/\/+/g, "/")
    .toLowerCase();
}

/**
 * Checks whether starting `candidateTask` in parallel conflicts with currently `doing` tasks.
 */
export function checkFileCollision(activeTasks, candidateTask, options = {}) {
  const active = Array.isArray(activeTasks) ? activeTasks : [];
  const allowUnspecified = Boolean(options?.allowUnspecifiedFiles);
  const candidateExclusive = Boolean(candidateTask?.exclusive);
  const candidateFiles = Array.isArray(candidateTask?.files)
    ? candidateTask.files.map(normalizeFilePath).filter(Boolean)
    : [];

  for (const a of active) {
    if (a?.exclusive) {
      return {
        blocked: true,
        reason: "exclusive lock active",
        conflictingRef: a.ref,
        overlappingFiles: [],
      };
    }
    if (candidateExclusive) {
      return {
        blocked: true,
        reason: "candidate requires exclusive lock while another worker is active",
        conflictingRef: a.ref,
        overlappingFiles: [],
      };
    }
    const activeFiles = new Set(
      (Array.isArray(a?.files) ? a.files : []).map(normalizeFilePath).filter(Boolean),
    );
    if (!allowUnspecified && active.length > 0 && (candidateFiles.length === 0 || activeFiles.size === 0)) {
      return {
        blocked: true,
        unspecifiedFiles: true,
        reason: "unspecified files[] cannot run concurrently without --allow-unspecified-files or --force",
        conflictingRef: a.ref,
        overlappingFiles: [],
      };
    }
    const overlaps = candidateFiles.filter((f) => activeFiles.has(f));
    if (overlaps.length > 0) {
      return {
        blocked: true,
        reason: "file collision",
        conflictingRef: a.ref,
        overlappingFiles: overlaps,
      };
    }
  }

  if (candidateFiles.length === 0) {
    return {
      blocked: false,
      unspecifiedFiles: true,
      warning: "No files[] declared — declare files[] for strict parallel file-lock protection",
    };
  }

  return { blocked: false, unspecifiedFiles: false, overlappingFiles: [] };
}

/**
 * Builds a live summary of active, stale, and failed specialist workers for CLI or dashboard display.
 */
export function buildWorkersSummary(tasks, staleMinutes = 20) {
  const list = Array.isArray(tasks) ? tasks : [];
  const thresholdMs = Math.max(1, Number(staleMinutes) || 20) * 60 * 1000;
  const now = Date.now();

  const active = list
    .filter((t) => t.status === "doing")
    .map((t) => {
      const role = inferSpecialistRole(t);
      const roleMeta = getSpecialistMeta(role);
      const startedMs = t.startedAt ? new Date(t.startedAt).getTime() : NaN;
      const elapsedMs = Number.isFinite(startedMs) ? Math.max(0, now - startedMs) : 0;
      const elapsedMinutes = Math.floor(elapsedMs / 60000);
      return {
        ref: t.ref,
        title: t.title,
        layer: t.layer,
        phase: t.phase,
        kind: t.kind || "feature",
        assignedTo: t.assignedTo || "main-agent",
        role,
        roleMeta,
        startedAt: t.startedAt || null,
        elapsedMinutes,
        isStale: Boolean(t.startedAt) && elapsedMs >= thresholdMs,
        files: Array.isArray(t.files) ? t.files : [],
        exclusive: Boolean(t.exclusive),
      };
    });

  const failed = list
    .filter((t) => t.status === "failed")
    .map((t) => {
      const lastFail = (t.log || []).slice().reverse().find((l) => l.action === "fail");
      const role = inferSpecialistRole(t);
      return {
        ref: t.ref,
        title: t.title,
        assignedTo: t.assignedTo || "main-agent",
        role,
        roleMeta: getSpecialistMeta(role),
        reason: lastFail?.note || "Task failed",
      };
    });

  return {
    coordinator: COORDINATOR_ROLE,
    active,
    failed,
    staleCount: active.filter((w) => w.isStale).length,
    roles: SPECIALIST_ROLES,
  };
}
