// Syno Plan CLI tests (PRD S-22): scaffold, lint, status, compliance staleness, handoff.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { renderTemplate, PLAN_TYPES } from "../scripts/lib/plan/templates.js";
import { detectDocType, lintPlan } from "../scripts/lib/plan/lint.js";
import { parsePrdToBreakdown } from "../scripts/lib/plan/handoff.js";
import { run } from "../scripts/lib/plan/cli.js";

const tmp = () => mkdtempSync(join(tmpdir(), "syno-plan-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

test("AC-PL.3 all five templates render cleanly and prd-template has no duplicate line in Security", () => {
  for (const type of Object.keys(PLAN_TYPES)) {
    const out = renderTemplate(type, { title: "Demo App", date: "2026-12-24", owner: "Rishi" });
    assert.match(out, /Demo App/);
    assert.match(out, /2026-12-24/);
  }
  const prd = renderTemplate("prd", { title: "Demo App", date: "2026-12-24" });
  const secCount = (prd.match(/Login method, sessions, role enforcement/g) ?? []).length;
  assert.equal(secCount, 1);
  assert.match(prd, /## 11\. App Store Readiness/);
  assert.match(prd, /## 13\. UI\/UX Direction & Anti-Slop/);
  assert.match(prd, /## 14\. Motion \/ 3D Plan/);
  assert.match(prd, /## 15\. Licensing & Third-Party Constraints/);
});

test("AC-PL.4 scaffold previews first, writes on --confirm, and refuses overwrite", async () => {
  const root = tmp();
  const dry = await run({ repo: root, args: ["scaffold"], flags: { type: "rfc", title: "Auth Split" }, confirm: false });
  assert.equal(dry.code, 0);
  assert.equal(existsSync(join(root, "RFC.md")), false);
  const done = await run({ repo: root, args: ["scaffold"], flags: { type: "rfc", title: "Auth Split" }, confirm: true });
  assert.equal(done.code, 0);
  assert.match(readFileSync(join(root, "RFC.md"), "utf8"), /Auth Split/);
  await assert.rejects(() => run({ repo: root, args: ["scaffold"], flags: { type: "rfc" }, confirm: true }), /already exists/);
});

test("AC-PL.5 lintPlan catches missing sections, duplicate lines, TBDs, empty CTQ and missing ACs", () => {
  const bad = [
    "# Sample — PRD",
    "Version: 0.1 · Status: Approved",
    "## Overview",
    "Same long duplicated sentence goes right here.",
    "Same long duplicated sentence goes right here.",
    "## Quality",
    "| Req | Why | | Target |",
    "TBD value",
  ].join("\n");
  const r = lintPlan(bad, { file: "PRD.md" });
  assert.equal(r.verdict, "red");
  assert.equal(r.docType, "prd");
  assert.equal(r.approvalStatus, "Approved");
  const ids = new Set(r.findings.map((f) => f.id));
  assert.ok(ids.has("PL-SEC-SECURITY"));
  assert.ok(ids.has("PL-DUP-LINE"));
  assert.ok(ids.has("PL-TBD-001"));
  assert.ok(ids.has("PL-CTQ-EMPTY"));
  assert.ok(ids.has("PL-AC-MISSING"));

  const good = [
    "# Demo — PRD",
    "Version: 1.0 · Status: Approved",
    "## At a glance", "Summary.",
    "## Overview", "Goals.",
    "## Scope", "MVP.",
    "## Features", "- **F-01 Login**\n  - AC-01.1: Given valid credentials, when submitting, then sign in.",
    "## Quality", "| Latency | Fast | p95 | < 200ms |",
    "## Security", "RBAC enforced.",
    "## Compliance", "DPDP Act checked.",
    "## Assumptions", "Single region (assumed).",
  ].join("\n");
  assert.equal(lintPlan(good).verdict, "green");
  assert.equal(detectDocType("RFC — Storage", "RFC.md"), "rfc");
});

test("AC-PL.7 handoff parses F-xx and AC-xx cleanly into breakdown starter", () => {
  const prd = [
    "# Demo — PRD",
    "- **F-01 Checkout** — user payment flow",
    "  - AC-01.1: Given a cart, when paying, then create order.",
    "  - [ ] Handles failed payment retry",
    "### F-02 Receipts",
    "- AC-02.1: Generates GST invoice PDF.",
  ].join("\n");
  const bd = parsePrdToBreakdown(prd, { project: "Shop", date: "2026-12-24" });
  assert.equal(bd.tree[0].children.length, 2);
  assert.equal(bd.tree[0].children[0].acceptance.length, 2);
  assert.equal(bd.tree[0].children[0].prdRef, "F-01");
  assert.equal(bd.tree[0].children[1].acceptance[0].text, "AC-02.1: Generates GST invoice PDF.");
});

test("AC-PL.6 status detects existing doc and TBDs", async () => {
  const root = tmp();
  put(root, "BRIEF.md", "# Campaign — Project Brief\nVersion: 0.2 · Status: Draft\n## Objective\nTBD\n");
  const st = await run({ repo: root, args: ["status"], flags: {}, confirm: false });
  assert.equal(st.code, 0);
  assert.equal(st.data.docType, "brief");
  assert.equal(st.data.tbdCount, 1);
});
