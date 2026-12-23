// Tests for Cloud Governor budgets, warn/hold, loop breaker & char/4 fallback (PRD S-26).
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateCloud } from "../scripts/lib/cloud/evaluate.js";

test("AC-CG.1–3 evaluates green, warn (75%), hold (100%), rework breaker & repeated error hash", () => {
  const green = evaluateCloud([{ id: "A.M1.T1", level: "task", status: "running", usage: { inputTokens: 1000, outputTokens: 500, costUsd: 0.1, turns: 2 } }]);
  assert.equal(green.verdict, "green");

  const warn = evaluateCloud([{ id: "A.M1.T1", level: "task", status: "running", budget: { maxTokens: 1000 }, usage: { inputTokens: 800, outputTokens: 0 } }]);
  assert.equal(warn.verdict, "warn");
  assert.ok(warn.alerts.some((a) => a.level === "warn" && a.reason.includes("80%")));

  const hold = evaluateCloud([
    { id: "A.M1.T2", level: "task", status: "rework", rework: { count: 3, errorHashes: ["e1", "e2", "e1"] } },
  ]);
  assert.equal(hold.verdict, "hold");
  assert.ok(hold.alerts.some((a) => a.reason.includes("Rework circuit breaker")));
  assert.ok(hold.alerts.some((a) => a.reason.includes("Loop detected")));

  const est = evaluateCloud([{ id: "A.M1.T3", level: "task", status: "running", name: "Docs", lane: ["README.md"], deliveries: [] }]);
  assert.equal(est.totals.estimated, true);
  assert.ok(est.totals.tokens > 0);
});
