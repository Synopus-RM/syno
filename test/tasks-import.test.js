// Tests for `syno tasks import-plan` (append without renumbering existing IDs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergePlanIntoBreakdown } from "../scripts/lib/tasks/import-plan.js";

test("import-plan appends only new PRD features and preserves existing IDs", () => {
  const existing = {
    version: 1,
    tree: [
      { id: "P1", title: "Phase 1", children: [{ id: "P1.1", title: "Existing Auth", prdRef: "F-01", status: "done", acceptance: [{ text: "Login works", done: true }] }] },
    ],
  };
  const handoff = {
    version: 1,
    tree: [
      {
        id: "P1",
        title: "Phase 1 — PRD Features",
        children: [
          { id: "P1.1", title: "Deliver F-01 Auth", prdRef: "F-01", status: "todo", acceptance: [{ text: "Duplicate", done: false }] },
          { id: "P1.2", title: "Deliver F-02 Billing", prdRef: "F-02", status: "todo", acceptance: [{ text: "AC-02.1: GST calculated once", done: false }] },
        ],
      },
    ],
  };
  const { breakdown, added, skipped } = mergePlanIntoBreakdown(existing, handoff);
  assert.deepEqual(skipped, ["F-01"]);
  assert.equal(added.length, 1);
  assert.equal(added[0].id, "P1.2");
  assert.equal(breakdown.tree[0].children[0].status, "done");
  assert.equal(breakdown.tree[0].children[0].id, "P1.1");
  assert.equal(breakdown.tree[0].children[1].prdRef, "F-02");
});
