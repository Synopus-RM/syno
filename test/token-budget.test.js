// Hard AI token-budget ceilings across Syno (PRD S-25, AC-TK.9).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { auditPluginTokens } from "../scripts/lib/tokens/audit.js";
import { dispatch } from "../scripts/hooks/run.js";
import { roleCard } from "../skills/console/scripts/cards.mjs";
import { STANDING_RULES, withDefaults, namesFor } from "../skills/console/scripts/model.mjs";
import { sliceContext } from "../skills/console/scripts/slice.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

test("AC-TK.9 skill descriptions stay <= 380 each and <= 10,500 chars total", () => {
  const audit = auditPluginTokens(ROOT);
  assert.ok(audit.totals.descChars <= 10500, `descChars=${audit.totals.descChars}`);
  for (const s of audit.skills) {
    assert.ok(s.descChars <= 380, `${s.name}: ${s.descChars} > 380`);
  }
});

test("AC-TK.4 rendered role-card.md puts static prefix first and stays <= 2,200 chars", () => {
  const cfg = withDefaults({ project: "Demo", syno: { branch: "claude/syno" } });
  const names = namesFor("A.M1.T1", "Totals row", cfg);
  const template = readFileSync(join(ROOT, "skills/console/references/role-card.md"), "utf8");
  const card = roleCard({ cfg, names, parent: { id: "A.M1", session: "s-m1", branch: "claude/syno-pha-m1" }, consoleSession: "s-con", lane: ["src/totals.ts"], rules: STANDING_RULES, template });
  assert.ok(card.startsWith("SYNO ROLE CARD"), "MARKER must be line 1");
  assert.ok(card.indexOf("## Static Rules") < card.indexOf("## Assignment & Dynamic Context"), "static prefix must come first for caching");
  assert.ok(card.length <= 2200, `rendered role card is ${card.length} chars (> 2200)`);
});

test("AC-TK.5 SessionStart hook brief stays <= 1,500 chars", async () => {
  const res = await dispatch("SessionStart", { cwd: ROOT }, undefined, { pluginRoot: ROOT });
  const text = res?.hookSpecificOutput?.additionalContext ?? "";
  assert.ok(text.length <= 1500, `SessionStart brief is ${text.length} chars (> 1500)`);
});

test("AC-TK.1 sliceContext is strictly smaller than full rules + decisions + PRD", () => {
  const decisions = Array.from({ length: 20 }, (_, i) => ({ id: `D-${i + 1}`, scope: i === 0 ? "project" : i === 1 ? "A.M1.T1" : `B.M${i}`, question: `Long question ${i}?`, chosen: `Chosen option ${i} with extra explanation text.` }));
  const prdText = "## F-01 Auth\nLogin flow.\n\n" + Array.from({ length: 15 }, (_, i) => `## F-0${i + 2} Other ${i}\nLots of unrelated specification text about another module.\n`).join("\n");
  const r = sliceContext({ nodeId: "A.M1.T1", rules: STANDING_RULES.slice(0, 4), decisions, prdText, refId: "F-01", lane: ["src/auth.ts"] });
  assert.equal(r.counts.decisions, 2);
  assert.equal(r.counts.hasPrdSlice, true);
  assert.ok(r.tokens < r.fullTokens, `expected slice (${r.tokens}) < full (${r.fullTokens})`);
  assert.ok(r.savedPct >= 50, `expected >= 50% savings, got ${r.savedPct}%`);
});
