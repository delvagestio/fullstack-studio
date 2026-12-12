export const COORDINATOR_ROLE = {
  id: "coordinator",
  label: "Studio Coordinator",
  shortLabel: "Coordinator",
  color: "#7dd3fc",
  lightColor: "#0369a1",
  description: "Splits work into independent atomic tasks, guards file locks, and delegates to specialist engineers.",
};

export const SPECIALIST_ROLES = [
  {
    id: "frontend",
    label: "Frontend Engineer",
    shortLabel: "Frontend",
    color: "#7dd3fc",
    lightColor: "#0369a1",
    description: "Develops user-facing layouts, components, and client interactions on web or app interfaces.",
  },
  {
    id: "backend",
    label: "Backend Engineer",
    shortLabel: "Backend",
    color: "#6ee7b7",
    lightColor: "#047857",
    description: "Builds business logic, APIs, server workflows, and database management behind the scenes.",
  },
  {
    id: "fullstack",
    label: "Full-Stack Engineer",
    shortLabel: "Full-Stack",
    color: "#a5b4fc",
    lightColor: "#3730a3",
    description: "Delivers end-to-end features across frontend interfaces, backend APIs, and live data integration.",
  },
  {
    id: "mobile",
    label: "Mobile Engineer",
    shortLabel: "Mobile",
    color: "#fdba74",
    lightColor: "#9a3412",
    description: "Builds native and cross-platform applications for Android and iOS devices.",
  },
  {
    id: "devops",
    label: "DevOps / Cloud Engineer",
    shortLabel: "DevOps",
    color: "#c4b5fd",
    lightColor: "#5b21b6",
    description: "Manages infrastructure, automated CI/CD pipelines, containers, and cloud deployments.",
  },
  {
    id: "qa",
    label: "QA / Test Engineer",
    shortLabel: "QA / Test",
    color: "#f9a8d4",
    lightColor: "#9d174d",
    description: "Designs and runs automated verification suites to guarantee product quality and catch bugs early.",
  },
  {
    id: "ai-ml",
    label: "AI & Machine Learning Engineer",
    shortLabel: "AI / ML",
    color: "#d8b4fe",
    lightColor: "#6b21a8",
    description: "Builds large-scale AI workflows, machine learning models, embeddings, and inference pipelines.",
  },
  {
    id: "game",
    label: "Game Engineer",
    shortLabel: "Game",
    color: "#fca5a5",
    lightColor: "#991b1b",
    description: "Develops gameplay loops, physics, rendering, and interactive systems using a game engine.",
  },
  {
    id: "data-analyst",
    label: "Data Analyst",
    shortLabel: "Data Analyst",
    color: "#67e8f9",
    lightColor: "#0e7490",
    description: "Explores datasets, uncovers business insights, and builds analytical summaries and reports.",
  },
  {
    id: "analytics",
    label: "Analytics Engineer",
    shortLabel: "Analytics",
    color: "#5eead4",
    lightColor: "#0f766e",
    description: "Builds SQL and dbt transformation pipelines, models clean data warehouses, and enforces Git and testing discipline.",
  },
  {
    id: "bi",
    label: "BI Developer / Engineer",
    shortLabel: "BI Dev",
    color: "#fcd34d",
    lightColor: "#92400e",
    description: "Architects executive dashboards, automated reporting, and data models for real-time stakeholder metrics.",
  },
  {
    id: "data",
    label: "Data Engineer",
    shortLabel: "Data Eng",
    color: "#93c5fd",
    lightColor: "#1d4ed8",
    description: "Builds and maintains end-to-end data infrastructure (ETL/ELT, data lakes, warehouses, streaming) in Python, Scala, or Go.",
  },
];

const ROLE_MAP = new Map(SPECIALIST_ROLES.map((r) => [r.id, r]));

const ROLE_ALIASES = new Map([
  ["frontend", "frontend"],
  ["frontend-engineer", "frontend"],
  ["fe", "frontend"],
  ["ui", "frontend"],
  ["backend", "backend"],
  ["backend-engineer", "backend"],
  ["be", "backend"],
  ["api", "backend"],
  ["fullstack", "fullstack"],
  ["full-stack", "fullstack"],
  ["full-stack-engineer", "fullstack"],
  ["fullstack-engineer", "fullstack"],
  ["mobile", "mobile"],
  ["mobile-engineer", "mobile"],
  ["android", "mobile"],
  ["ios", "mobile"],
  ["devops", "devops"],
  ["cloud", "devops"],
  ["devops-engineer", "devops"],
  ["cloud-engineer", "devops"],
  ["infra", "devops"],
  ["qa", "qa"],
  ["test", "qa"],
  ["tester", "qa"],
  ["qa-engineer", "qa"],
  ["test-engineer", "qa"],
  ["ai", "ai-ml"],
  ["ml", "ai-ml"],
  ["ai-ml", "ai-ml"],
  ["ai-engineer", "ai-ml"],
  ["ml-engineer", "ai-ml"],
  ["game", "game"],
  ["game-engineer", "game"],
  ["data-analyst", "data-analyst"],
  ["analyst", "data-analyst"],
  ["analytics", "analytics"],
  ["analytics-engineer", "analytics"],
  ["dbt", "analytics"],
  ["bi", "bi"],
  ["bi-developer", "bi"],
  ["bi-engineer", "bi"],
  ["business-intelligence", "bi"],
  ["data", "data"],
  ["data-engineer", "data"],
  ["etl", "data"],
]);

/**
 * Normalizes a role string or alias to one of the 12 canonical specialist role IDs.
 */
export function normalizeRoleId(raw) {
  const key = String(raw || "").trim().toLowerCase().replace(/[\s_/]+/g, "-");
  if (!key) return "";
  if (ROLE_MAP.has(key)) return key;
  return ROLE_ALIASES.get(key) || "fullstack";
}

/**
 * Looks up metadata (label, shortLabel, color, description) for a role ID.
 */
export function getSpecialistMeta(roleId) {
  const normalized = normalizeRoleId(roleId || "fullstack") || "fullstack";
  return ROLE_MAP.get(normalized) || ROLE_MAP.get("fullstack");
}

const KEYWORD_RULES = [
  { role: "analytics", terms: ["dbt", "transformation pipeline", "data mart", "warehouse model", "analytics engineer"] },
  { role: "bi", terms: ["powerbi", "tableau", "looker", "metabase", "kpi report", "executive dashboard", "bi dashboard", "bi developer"] },
  { role: "data", terms: ["etl", "elt", "data lake", "airflow", "spark", "kafka", "streaming pipeline", "data pipeline", "scala"] },
  { role: "data-analyst", terms: ["data analyst", "cohort", "business insight", "exploratory analysis", "funnel report"] },
  { role: "ai-ml", terms: ["llm", "rag", "embedding", "pytorch", "tensorflow", "machine learning", "model training", "inference", "ai agent", "vector"] },
  { role: "game", terms: ["unity", "godot", "unreal", "shader", "game engine", "gameplay", "physics loop", "sprite"] },
  { role: "mobile", terms: ["android", "ios", "flutter", "react native", "expo", "swift", "kotlin", "mobile app"] },
  { role: "devops", terms: ["docker", "kubernetes", "ci/cd", "github actions", "terraform", "cloud deploy", "nginx", "vercel", "cloudflare"] },
  { role: "qa", terms: ["playwright", "cypress", "vitest", "jest", "k6", "pentest", "e2e", "regression test", "unit test", "qa "] },
];

/**
 * Infers the best-fit specialist role from explicit task.role, task keywords, or task.layer.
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
      return "backend";
    case "integration":
      return "fullstack";
    case "testing":
      return "qa";
    case "deploy":
    case "infra":
      return "devops";
    default:
      return "fullstack";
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
