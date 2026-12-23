// Pure Cloud Governor evaluator: rolls up budgets, concurrency, spend & loops (PRD S-26).
import { CLOUD_DEFAULTS, hasRepeatedErrorHash, nodeTokens } from "./policy.js";

const ACTIVE = new Set(["running", "handed-off", "rework"]);
const bump = (cur, next) => (next === "hold" || cur === "hold" ? "hold" : next === "warn" || cur === "warn" ? "warn" : "green");

function budgetFor(node, cfg) {
  const levelDef = cfg?.budgets?.byLevel?.[node.level] ?? CLOUD_DEFAULTS.byLevel[node.level] ?? CLOUD_DEFAULTS.byLevel.task;
  return {
    maxTokens: node.budget?.maxTokens ?? levelDef.maxTokens,
    maxCostUsd: node.budget?.maxCostUsd ?? levelDef.maxCostUsd,
    maxTurns: node.budget?.maxTurns ?? levelDef.maxTurns,
    maxReworks: node.budget?.maxReworks ?? levelDef.maxReworks,
  };
}

function checkNode(node, warnAtPct, cfg, alerts) {
  const b = budgetFor(node, cfg);
  const tok = nodeTokens(node);
  const cost = Number(node.usage?.costUsd ?? 0);
  const turns = Number(node.usage?.turns ?? 0);
  const reworks = Number(node.rework?.count ?? 0);
  let status = "green";

  const checkCap = (label, used, cap) => {
    if (!(cap > 0)) return;
    const pct = (used / cap) * 100;
    if (pct >= 100) { status = bump(status, "hold"); alerts.push({ level: "hold", nodeId: node.id, reason: `${label} limit reached (${used}/${cap}). Hold and ask owner.` }); }
    else if (pct >= warnAtPct) { status = bump(status, "warn"); alerts.push({ level: "warn", nodeId: node.id, reason: `${label} at ${Math.round(pct)}% (${used}/${cap}). Checkpoint soon.` }); }
  };

  checkCap("tokens", tok.total, b.maxTokens);
  checkCap("costUsd", cost, b.maxCostUsd);
  checkCap("turns", turns, b.maxTurns);
  if (reworks >= b.maxReworks) {
    status = bump(status, "hold");
    alerts.push({ level: "hold", nodeId: node.id, reason: `Rework circuit breaker (${reworks}/${b.maxReworks}). Halt & escalate.` });
  }
  const dupHash = hasRepeatedErrorHash(node.rework?.errorHashes);
  if (dupHash) {
    status = bump(status, "hold");
    alerts.push({ level: "hold", nodeId: node.id, reason: `Loop detected: repeated error hash "${dupHash}". Halt & escalate.` });
  }
  return { id: node.id, level: node.level, status, tokens: tok.total, cachedTokens: tok.cached, estimated: tok.estimated, costUsd: cost, turns, reworks, tier: node.execution?.tier ?? null, provider: node.execution?.provider ?? null };
}

export function evaluateCloud(nodes = [], cfg = {}) {
  const warnAtPct = Number(cfg?.budgets?.warnAtPct ?? CLOUD_DEFAULTS.warnAtPct);
  const maxActive = Number(cfg?.limits?.maxActiveSessions ?? CLOUD_DEFAULTS.limits.maxActiveSessions);
  const maxFrontier = Number(cfg?.limits?.maxFrontierSessions ?? CLOUD_DEFAULTS.limits.maxFrontierSessions);
  const maxProv = Number(cfg?.limits?.maxConcurrentPerProvider ?? CLOUD_DEFAULTS.limits.maxConcurrentPerProvider);

  const alerts = [];
  let verdict = "green";
  const rows = nodes.map((n) => {
    const row = checkNode(n, warnAtPct, cfg, alerts);
    verdict = bump(verdict, row.status);
    return row;
  });

  const active = nodes.filter((n) => ACTIVE.has(n.status));
  const frontierActive = active.filter((n) => n.execution?.tier === "frontier").length;
  const byProvider = {};
  for (const n of active) {
    const p = n.execution?.provider ?? "unset";
    byProvider[p] = (byProvider[p] ?? 0) + 1;
  }
  if (active.length > maxActive) { verdict = bump(verdict, "hold"); alerts.push({ level: "hold", nodeId: "tree", reason: `Active sessions ${active.length} exceeds maxActiveSessions (${maxActive}).` }); }
  if (frontierActive > maxFrontier) { verdict = bump(verdict, "hold"); alerts.push({ level: "hold", nodeId: "tree", reason: `Frontier sessions ${frontierActive} exceeds maxFrontierSessions (${maxFrontier}).` }); }
  for (const [p, count] of Object.entries(byProvider)) {
    if (p !== "unset" && count > maxProv) { verdict = bump(verdict, "warn"); alerts.push({ level: "warn", nodeId: "tree", reason: `Provider "${p}" has ${count} active sessions (> ${maxProv}). Pace requests (429 backoff).` }); }
  }

  const totalTokens = rows.reduce((s, r) => s + r.tokens, 0);
  const totalCached = rows.reduce((s, r) => s + r.cachedTokens, 0);
  const totalCostUsd = Number(rows.reduce((s, r) => s + r.costUsd, 0).toFixed(4));
  const anyEstimated = rows.some((r) => r.estimated);
  return {
    verdict,
    nodesChecked: rows.length,
    activeSessions: active.length,
    frontierActive,
    byProvider,
    totals: { tokens: totalTokens, cachedTokens: totalCached, costUsd: totalCostUsd, estimated: anyEstimated },
    alerts,
    rows,
    rateLimitBackoff: CLOUD_DEFAULTS.rateLimitBackoff,
  };
}
