// Pure model/effort effectiveness roll-up for Syno Sigma (PRD v0.6.0, AC-SM.1).
// Groups Console node outcomes by (tier, effort, model) with zero side effects.

export function modelEffectiveness(nodes = []) {
  const groups = new Map();
  for (const n of nodes ?? []) {
    const tier = n.execution?.tier ?? "unset";
    const effort = n.execution?.effort ?? "unset";
    const model = n.execution?.model ?? "unset";
    const key = `${tier}|${effort}|${model}`;
    const g = groups.get(key) ?? {
      tier,
      effort,
      model,
      nodes: 0,
      merged: 0,
      firstPass: 0,
      reworkNodes: 0,
      reworkCount: 0,
      tokens: 0,
      cachedTokens: 0,
      reworkTokens: 0,
      costUsd: 0,
    };
    const tok = Number(n.usage?.inputTokens ?? 0) + Number(n.usage?.outputTokens ?? 0);
    const rw = Number(n.rework?.count ?? 0);
    g.nodes += 1;
    if (["merged", "archived"].includes(n.status)) {
      g.merged += 1;
      if (rw === 0) g.firstPass += 1;
    }
    if (rw > 0) {
      g.reworkNodes += 1;
      g.reworkCount += rw;
      g.reworkTokens += tok * (rw / (rw + 1));
    }
    g.tokens += tok;
    g.cachedTokens += Number(n.usage?.cachedTokens ?? 0);
    g.costUsd += Number(n.usage?.costUsd ?? 0);
    groups.set(key, g);
  }

  return [...groups.values()]
    .map((g) => ({
      tier: g.tier,
      effort: g.effort,
      model: g.model,
      nodes: g.nodes,
      merged: g.merged,
      firstPassYield: g.merged ? Number(((g.firstPass / g.merged) * 100).toFixed(1)) : null,
      reworkRate: g.nodes ? Number(((g.reworkNodes / g.nodes) * 100).toFixed(1)) : 0,
      avgTokensPerTask: g.nodes ? Math.round(g.tokens / g.nodes) : 0,
      reworkTokenWastePct: g.tokens ? Number(((g.reworkTokens / g.tokens) * 100).toFixed(1)) : 0,
      cacheHitRatio: g.tokens ? Number(((g.cachedTokens / g.tokens) * 100).toFixed(1)) : 0,
      costPerMergedTask: g.merged ? Number((g.costUsd / g.merged).toFixed(4)) : null,
    }))
    .sort((a, b) => a.tier.localeCompare(b.tier) || a.effort.localeCompare(b.effort) || a.model.localeCompare(b.model));
}
