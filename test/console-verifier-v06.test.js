// Tests for cross-model verifier gate & compact handoff validator (PRD S-25, S-27).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkVerifier } from "../skills/console/scripts/verify.mjs";
import { validateHandoffPayload } from "../skills/console/scripts/slice.mjs";

test("AC-HM.4 risk-tiered cross-model verifier and single-provider fallback", () => {
  assert.equal(checkVerifier({ files: ["README.md"] }).red.length, 0);
  assert.equal(checkVerifier({ files: ["src/auth/login.ts"], node: {} }).red.length, 1);

  const multiCfg = { routing: { models: { balanced: [{ family: "claude" }, { family: "gpt" }] } } };
  const sameMulti = checkVerifier({
    files: ["src/payments.ts"],
    cfg: multiCfg,
    node: { execution: { family: "claude", effort: "medium" }, sessionId: "s1", verification: { verifierModel: "c2", verifierFamily: "claude", verifierSession: "s2", verifierEffort: "high", verdict: "green" } },
  });
  assert.ok(sameMulti.amber.some((r) => r.includes("different model family")));

  const cross = checkVerifier({
    files: ["src/payments.ts"],
    cfg: multiCfg,
    node: { execution: { family: "claude" }, verification: { verifierModel: "g1", verifierFamily: "gpt", verdict: "green" } },
  });
  assert.deepEqual(cross.red, []);
  assert.deepEqual(cross.amber, []);

  const singleCfg = { routing: { models: { balanced: [{ family: "claude" }] } } };
  const freshHigher = checkVerifier({
    files: ["src/auth.ts"],
    cfg: singleCfg,
    node: { sessionId: "s1", execution: { family: "claude", effort: "medium" }, verification: { verifierModel: "c1", verifierFamily: "claude", verifierSession: "s2", verifierEffort: "high", verdict: "green" } },
  });
  assert.deepEqual(freshHigher.amber, []);
});

test("AC-TK.3 validateHandoffPayload blocks bloated prose & raw log dumps", () => {
  assert.equal(validateHandoffPayload("[SYNO handoff] A.M1.T1 -> A.M1 · done").ok, true);
  assert.equal(validateHandoffPayload("x".repeat(2500)).ok, false);
  const logs = Array.from({ length: 30 }, (_, i) => `    at fn${i} (src/a.js:${i}:1)`).join("\n");
  assert.equal(validateHandoffPayload(logs).ok, false);
});
