// Tests for Sigma modelEffectiveness, syno tokens audit/estimate & prompt cache warnings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { modelEffectiveness } from "../scripts/lib/sigma/effectiveness.js";
import { auditPluginTokens, estimateText } from "../scripts/lib/tokens/audit.js";
import { checkPrompt } from "../scripts/lib/prompt/check.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

test("AC-SM.1 modelEffectiveness computes FPY, rework rate, waste %, cache % and cost/merged", () => {
  const nodes = [
    { status: "merged", execution: { tier: "balanced", effort: "medium", model: "m1" }, usage: { inputTokens: 800, outputTokens: 200, cachedTokens: 400, costUsd: 0.5 }, rework: { count: 0 } },
    { status: "merged", execution: { tier: "balanced", effort: "medium", model: "m1" }, usage: { inputTokens: 1600, outputTokens: 400, cachedTokens: 500, costUsd: 1.0 }, rework: { count: 1 } },
  ];
  const [row] = modelEffectiveness(nodes);
  assert.equal(row.nodes, 2);
  assert.equal(row.merged, 2);
  assert.equal(row.firstPassYield, 50);
  assert.equal(row.reworkRate, 50);
  assert.equal(row.avgTokensPerTask, 1500);
  assert.equal(row.cacheHitRatio, 30);
  assert.equal(row.costPerMergedTask, 0.75);
});

test("AC-TK.6 & AC-TK.7 syno tokens estimator and prompt cache/budget warnings", () => {
  const audit = auditPluginTokens(ROOT);
  assert.equal(audit.skillCount, 26);
  assert.ok(audit.totals.descTokens > 0);
  assert.equal(estimateText("12345678", "x").tokens, 2);

  const badOrder = checkPrompt("## Goal\nDo X and output JSON. Done when tests pass.\n## Rules\n" + "rule text ".repeat(500));
  const ids = new Set(badOrder.findings.map((f) => f.id));
  assert.ok(ids.has("PT-CACHE-001"));
  assert.ok(ids.has("PT-BUDGET-001"));
});
