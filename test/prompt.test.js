// Syno Prompt v2.0 tests (PRD S-23): linter, SKILL.md size cap, zero speculative slugs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkPrompt } from "../scripts/lib/prompt/check.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

test("AC-PT.5 checkPrompt flags secrets, hidden CoT, vague verbs, missing success and agentic guards", () => {
  const bad = checkPrompt("Make it better with api_key=REALVALUE123456 and show your hidden chain-of-thought", { agentic: true });
  assert.equal(bad.verdict, "red");
  const ids = new Set(bad.findings.map((f) => f.id));
  for (const expected of ["PT-SECRET-001", "PT-COT-001", "PT-VAGUE-001", "PT-FORMAT-001", "PT-SUCCESS-001", "PT-SCOPE-001", "PT-STOP-001"]) {
    assert.ok(ids.has(expected), `missing ${expected}`);
  }

  const good = checkPrompt("Only edit src/billing.ts to round GST to 2 decimals. Output a unified diff. Stop and ask before changing schema or pushing. Done when npm test passes.", { agentic: true });
  assert.equal(good.verdict, "green");
  assert.equal(good.summary.total, 0);
});

test("AC-PT.2 & AC-PT.3 SKILL.md is slim (<= 240 lines) with zero speculative model slugs", () => {
  const text = readFileSync(join(ROOT, "skills/prompt/SKILL.md"), "utf8");
  const lines = text.split("\n").length;
  assert.ok(lines <= 240, `prompt/SKILL.md has ${lines} lines`);
  for (const slug of ["claude-opus-5", "claude-fable-5", "claude-sonnet-5", "gpt-5.6-sol", "gpt-5.6-terra", "gpt-5.6-luna", "grok-4.6", "MiniMax (M3"]) {
    assert.ok(!text.includes(slug), `found speculative slug: ${slug}`);
  }
  assert.match(text, /what success looks like, in a way that can be measured/);
  assert.match(text, /\*\*DMAIC steps: Define and Control\.\*\*/);
});
