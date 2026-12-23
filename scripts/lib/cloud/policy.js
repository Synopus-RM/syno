// Cloud Governor default budgets, concurrency limits & 429 pacing rules (PRD S-26).
// Leaves local laptop Workload Governor (scripts/governor/) completely untouched.

export const CLOUD_DEFAULTS = Object.freeze({
  warnAtPct: 75,
  byLevel: Object.freeze({
    console: { maxTokens: 400000, maxCostUsd: 25, maxTurns: 80, maxReworks: 3 },
    phase: { maxTokens: 250000, maxCostUsd: 15, maxTurns: 60, maxReworks: 3 },
    milestone: { maxTokens: 160000, maxCostUsd: 8, maxTurns: 45, maxReworks: 3 },
    task: { maxTokens: 90000, maxCostUsd: 4, maxTurns: 30, maxReworks: 3 },
  }),
  limits: Object.freeze({
    maxActiveSessions: 8,
    maxFrontierSessions: 2,
    maxConcurrentPerProvider: 4,
  }),
  rateLimitBackoff: Object.freeze({ baseMs: 2000, maxRetries: 4, jitter: true }),
});

/** Detects repeated identical error hashes indicating a rework/ping-pong loop. */
export function hasRepeatedErrorHash(hashes = []) {
  const counts = new Map();
  for (const h of hashes ?? []) {
    const key = String(h ?? "").trim();
    if (!key) continue;
    const next = (counts.get(key) ?? 0) + 1;
    if (next >= 2) return key;
    counts.set(key, next);
  }
  return null;
}

/** Sums recorded node tokens or returns a rough char/4 estimate when absent. */
export function nodeTokens(node) {
  const u = node?.usage;
  if (u && (u.inputTokens != null || u.outputTokens != null)) {
    return { total: Number(u.inputTokens ?? 0) + Number(u.outputTokens ?? 0), cached: Number(u.cachedTokens ?? 0), estimated: Boolean(u.estimated) };
  }
  const approx = Math.ceil(JSON.stringify({ name: node?.name, lane: node?.lane, deliveries: node?.deliveries }).length / 4);
  return { total: approx, cached: 0, estimated: true };
}
