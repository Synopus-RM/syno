// Abstract tier x effort model router, rework escalation ladder & cache-safe
// family brief formatter (PRD S-24). Pure & self-contained (cloud-copy safe).

export const TIERS = ["fast", "balanced", "frontier"];
export const EFFORTS = ["low", "medium", "high"];
export const FAMILIES = ["claude", "gpt", "reasoning", "gemini", "generic"];

export const DEFAULT_MATRIX = Object.freeze({
  console: { tier: "frontier", effort: "high", reason: "Top-level architecture, conflicts & owner synthesis" },
  "console-routing": { tier: "balanced", effort: "medium", reason: "Routine status routing & record checks" },
  phase: { tier: "balanced", effort: "high", reason: "Milestone decomposition & cross-module trade-offs" },
  milestone: { tier: "balanced", effort: "medium", reason: "Task splitting, lane checks & child merges" },
  "task-critical": { tier: "frontier", effort: "high", reason: "High-risk lane (auth, payments, security, compliance, migrations)" },
  "task-standard": { tier: "balanced", effort: "medium", reason: "Standard feature, API or UI implementation" },
  "task-mechanical": { tier: "fast", effort: "low", reason: "Mechanical docs, renames, scaffolds or lint fixes" },
  verifier: { tier: "balanced", effort: "high", reason: "Independent cross-model verification for critical merges" },
});

const CRITICAL_KIND = /^(?:critical|auth|payments?|security|compliance|store|migration|architecture|debug)$/i;
const MECHANICAL_KIND = /^(?:mechanical|docs?|rename|scaffold|lint|format|chore|status)$/i;

/** Infers task class from explicit --kind / --risk flags and lane globs. */
export function classifyRoute({ level = "task", kind = "", risk = "", lane = [] } = {}) {
  const k = String(kind ?? "").trim().toLowerCase();
  const r = String(risk ?? "").trim().toLowerCase();
  if (k === "verifier") return "verifier";
  if (level === "console") return MECHANICAL_KIND.test(k) ? "console-routing" : "console";
  if (level === "phase") return "phase";
  if (level === "milestone") return "milestone";
  if (r === "critical" || r === "high" || CRITICAL_KIND.test(k)) return "task-critical";
  if (MECHANICAL_KIND.test(k) || (lane.length > 0 && lane.every((g) => /\.(?:md|txt)$/i.test(g)))) return "task-mechanical";
  return "task-standard";
}

/** Bumps effort -> tier -> halt across repeated rework cycles (AC-RT.2). */
export function escalateRoute(base, reworkCount = 0, maxReworks = 3) {
  const n = Math.max(0, Number(reworkCount) || 0);
  if (n >= maxReworks) {
    return { ...base, reworkCount: n, halt: true, escalatedFrom: `${base.tier}/${base.effort}`, reason: `Rework limit reached (${n}/${maxReworks}): halt and escalate to parent or owner.` };
  }
  if (n === 0) return { ...base, reworkCount: 0, halt: false, escalatedFrom: null };
  const eIdx = EFFORTS.indexOf(base.effort);
  const tIdx = TIERS.indexOf(base.tier);
  if (n === 1) {
    const nextEffort = EFFORTS[Math.min(eIdx + 1, EFFORTS.length - 1)];
    return { ...base, effort: nextEffort, reworkCount: n, halt: false, escalatedFrom: `${base.tier}/${base.effort}`, reason: `Rework #1: bumped effort ${base.effort} -> ${nextEffort}.` };
  }
  const nextTier = TIERS[Math.min(tIdx + 1, TIERS.length - 1)];
  const nextEffort = EFFORTS[Math.min(Math.max(eIdx, 1), EFFORTS.length - 1)];
  return { ...base, tier: nextTier, effort: nextEffort, reworkCount: n, halt: false, escalatedFrom: `${base.tier}/${base.effort}`, reason: `Rework #${n}: escalated tier ${base.tier} -> ${nextTier} (${nextEffort}).` };
}

/** Picks a concrete configured model entry from cfg.routing.models, or null when unconfigured. */
function resolveConfiguredModel(cfg, tier, authorFamily = null, isVerifier = false) {
  const models = cfg?.routing?.models ?? {};
  const list = Array.isArray(models[tier]) ? models[tier] : models[tier] ? [models[tier]] : [];
  if (!list.length) return { provider: null, model: null, family: null };
  const norm = (m) => (typeof m === "string" ? { provider: null, model: m, family: inferFamily(m) } : { provider: m.provider ?? null, model: m.model ?? null, family: m.family ?? inferFamily(m.model ?? "") });
  const parsed = list.map(norm);
  if (isVerifier && authorFamily) {
    const other = parsed.find((m) => m.family && m.family !== authorFamily);
    if (other) return other;
  }
  return parsed[0];
}

export function inferFamily(modelId = "") {
  const low = String(modelId).toLowerCase();
  if (low.includes("claude") || low.includes("anthropic")) return "claude";
  if (low.includes("gemini") || low.includes("google")) return "gemini";
  if (/^o\d|deepseek-r|reasoning/.test(low)) return "reasoning";
  if (low.includes("gpt") || low.includes("openai") || low.includes("codex")) return "gpt";
  return "generic";
}

/** Deterministic zero-token route selector (AC-RT.1). */
export function routeNode({ level = "task", kind = "", risk = "", lane = [], reworkCount = 0, authorFamily = null, cfg = {} } = {}) {
  const key = classifyRoute({ level, kind, risk, lane });
  const override = cfg?.routing?.matrix?.[key];
  const base = { ...(DEFAULT_MATRIX[key] ?? DEFAULT_MATRIX["task-standard"]), ...(override ?? {}) };
  const maxReworks = Number(cfg?.budgets?.byLevel?.[level]?.maxReworks ?? 3);
  const esc = escalateRoute(base, reworkCount, maxReworks);
  const picked = resolveConfiguredModel(cfg, esc.tier, authorFamily, key === "verifier");
  const hostFormat = picked.family && FAMILIES.includes(picked.family) ? picked.family : "generic";
  return {
    key,
    tier: esc.tier,
    effort: esc.effort,
    provider: picked.provider,
    model: picked.model,
    family: hostFormat,
    hostFormat,
    halt: esc.halt,
    reworkCount: esc.reworkCount,
    escalatedFrom: esc.escalatedFrom,
    reason: esc.reason,
  };
}

/** Cache-safe brief formatting: static invariants/constraints FIRST, dynamic task LAST (AC-RT.3). */
export function formatBriefForFamily({ invariants = "", dynamic = "", family = "generic" } = {}) {
  const fam = FAMILIES.includes(family) ? family : "generic";
  if (fam === "claude") return `<constraints>\n${invariants.trim()}\n</constraints>\n\n<task>\n${dynamic.trim()}\n</task>\n`;
  if (fam === "gpt") return `## Constraints\n${invariants.trim()}\n\n## Goal & Done\n${dynamic.trim()}\n`;
  if (fam === "reasoning") return `${invariants.trim()}\n\nOutcome only:\n${dynamic.trim()}\n`;
  if (fam === "gemini") return `Base all claims strictly on provided context; mark uncertainty [uncertain].\n\n## Constraints\n${invariants.trim()}\n\n## Task\n${dynamic.trim()}\n`;
  return `## Constraints\n${invariants.trim()}\n\n## Task\n${dynamic.trim()}\n`;
}
