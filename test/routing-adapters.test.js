// Tests for model/effort routing, escalation ladder, family briefs & 4 host adapters (PRD S-24, S-27).
import { test } from "node:test";
import assert from "node:assert/strict";
import { escalateRoute, formatBriefForFamily, routeNode } from "../skills/console/scripts/routing.mjs";
import { buildSpawnPayload, normalizeEvent } from "../skills/console/scripts/adapters.mjs";
import { judge } from "../skills/console/scripts/guard.mjs";
import { checkSpawn, withDefaults, namesFor } from "../skills/console/scripts/model.mjs";

test("AC-RT.1 & AC-RT.2 routing matrix and rework escalation ladder", () => {
  const cfg = withDefaults({
    routing: {
      models: {
        frontier: [{ provider: "anthropic", model: "f-1", family: "claude" }],
        balanced: [{ provider: "openai", model: "b-1", family: "gpt" }, { provider: "google", model: "b-2", family: "gemini" }],
        fast: [{ provider: "anthropic", model: "s-1", family: "claude" }],
      },
    },
  });
  assert.equal(routeNode({ level: "task", kind: "docs", cfg }).tier, "fast");
  assert.equal(routeNode({ level: "task", risk: "critical", cfg }).tier, "frontier");
  assert.equal(routeNode({ level: "task", kind: "verifier", authorFamily: "gpt", cfg }).family, "gemini");

  const base = { tier: "fast", effort: "low", reason: "base" };
  assert.equal(escalateRoute(base, 1).effort, "medium");
  assert.equal(escalateRoute(base, 2).tier, "balanced");
  assert.equal(escalateRoute(base, 3).halt, true);
});

test("AC-RT.3 family-specific brief formatting places static invariants first", () => {
  assert.match(formatBriefForFamily({ invariants: "No secrets", dynamic: "Fix login", family: "claude" }), /^<constraints>/);
  assert.match(formatBriefForFamily({ invariants: "No secrets", dynamic: "Fix login", family: "gpt" }), /^## Constraints/);
  assert.match(formatBriefForFamily({ invariants: "No secrets", dynamic: "Fix login", family: "reasoning" }), /Outcome only:/);
  assert.match(formatBriefForFamily({ invariants: "No secrets", dynamic: "Fix login", family: "gemini" }), /mark uncertainty \[uncertain\]/);
});

test("AC-HM.2 & AC-HM.3 host adapters normalize actions identically for guard.mjs", () => {
  const cfg = withDefaults({ syno: { branch: "claude/syno" } });
  const role = { level: "task", id: "A.M1.T1", branch: "claude/syno-pha-m1-t1", inferred: false };
  for (const host of ["codex", "antigravity", "generic"]) {
    const ev = normalizeEvent(host, { action: "push", command: "git push origin main" });
    const d = judge(ev, { host, role, cfg, nodes: [], currentBranch: role.branch, isPushed: () => false });
    assert.equal(d?.permissionDecision, "deny", `${host} must block push to main`);
  }
  const names = namesFor("A.M1.T1", "API", cfg);
  assert.equal(buildSpawnPayload("codex", { names, card: "SYNO ROLE CARD", brief: "b", cfg, route: { effort: "medium" } }).host, "codex");
  assert.equal(buildSpawnPayload("antigravity", { names, card: "SYNO ROLE CARD", brief: "b", cfg, route: {} }).TypeName, "self");
});

test("AC-CG.4 checkSpawn enforces tree-wide maxActiveSessions & maxFrontierSessions", () => {
  const cfg = withDefaults({ limits: { maxTasks: 5, maxMilestones: 5, maxActiveSessions: 2, maxFrontierSessions: 1, maxConcurrentPerProvider: 2 } });
  const role = { level: "milestone", id: "A.M1", branch: "claude/syno-pha-m1" };
  const nodes = [
    { id: "A.M1.T1", parentId: "A.M1", status: "running", lane: ["a.ts"], execution: { tier: "frontier", provider: "anthropic" } },
    { id: "B.M1.T1", parentId: "B.M1", status: "running", lane: ["b.ts"], execution: { tier: "balanced", provider: "openai" } },
  ];
  const r = checkSpawn({ role, childId: "A.M1.T2", lane: ["c.ts"], nodes, cfg, route: { tier: "frontier", provider: "anthropic" } });
  assert.equal(r.ok, false);
  assert.ok(r.reasons.some((x) => x.includes("maxActiveSessions")));
  assert.ok(r.reasons.some((x) => x.includes("maxFrontierSessions")));
});
