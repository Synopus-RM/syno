// Syno Sigma's gates (PRD §4.3, S-13). The done gate stops a task counting as
// done; the release gate stops a Chronicle release being cut. Each failing item
// has an id, so the owner can override exactly those items with a reason.
// Overrides live in .syno/sigma/overrides/ (committed). A release override is
// used once: the release that passes because of it lists it in `overrides`.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readJson } from "../fsutil.js";
import { loadReleases } from "../chronicle/records.js";
import { RUNS } from "./measure.js";

export const OVERRIDES = ".syno/sigma/overrides";
// The default rules (PRD §4.3). config.sigma.gates can drop any of them.
export const RULES = { done: ["acceptance", "tests", "audit", "security"], release: ["tests", "audit", "security", "compliance"] };

export function loadOverrides(root) {
  let names = [];
  try {
    names = readdirSync(join(root, OVERRIDES)).filter((n) => n.endsWith(".json")).sort();
  } catch {}
  return names.map((n) => readJson(join(root, OVERRIDES, n), {}));
}

const leavesOf = (nodes) => (nodes ?? []).flatMap((n) => (n.children?.length ? leavesOf(n.children) : [n]));

function lastRun(root, kind) {
  try {
    const lines = readFileSync(join(root, RUNS), "utf8").split("\n").filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      const r = JSON.parse(lines[i]);
      if (r.kind === kind) return r;
    }
  } catch {}
  return null;
}

async function testItems(root, task) {
  const out = [];
  const run = lastRun(root, "test");
  if (run?.ok === false) {
    const named = run.failing?.length ? `: ${run.failing.join("; ")}` : "";
    out.push({ id: "tests:last-run", text: `The last test run failed (${run.failed ?? "some"} failing${named}). Run the tests again once they are fixed.` });
  }
  const { latestTestFor } = await import("../testguide/cli.js");
  const breakdown = readJson(join(root, ".syno/tasks/breakdown.json"));
  const ids = task ? [task.id] : leavesOf(breakdown?.tree).map((t) => t.id);
  for (const id of ids) {
    const guide = latestTestFor(root, id);
    if (guide?.totals.fail) out.push({ id: `guide:${id}`, text: `Test guide "${guide.title}" had ${guide.totals.fail} step(s) that didn't match. Fix them and test again.` });
  }
  return out;
}

async function auditItems(root) {
  const { openFindings } = await import("../audit/cli.js");
  return openFindings(root, "critical").map((f) => ({ id: `audit:${f.id}`, text: `Critical audit finding still open: ${f.title}.` }));
}

/** Syno Security, Compliance, App Store, Design and Motion add their items when installed (S-15, S-16, S-19, S-20, S-21). */
async function moduleItems(root, name, kind) {
  const path = fileURLToPath(new URL(`../${name}/cli.js`, import.meta.url));
  if (!existsSync(path)) return [];
  const mod = await import(pathToFileURL(path).href);
  return typeof mod.gateItems === "function" ? mod.gateItems(root, kind) : [];
}

async function autoModuleGate(root, name, kind, rules, explicit) {
  if (kind !== "release") return [];
  if (rules.includes(name)) return moduleItems(root, name, kind);
  if (explicit) return [];
  const path = fileURLToPath(new URL(`../${name}/cli.js`, import.meta.url));
  if (!existsSync(path)) return [];
  const mod = await import(pathToFileURL(path).href);
  return typeof mod.shouldAutoGate === "function" && mod.shouldAutoGate(root) && typeof mod.gateItems === "function" ? mod.gateItems(root, kind) : [];
}

// Syno 3D (skills/3d): a project with 3d/assets.json must pass its 3D gates
// (skills/3d/scripts/gates.mjs --record) before a release, on fresh results.
export const THREE_D = { manifest: "3d/assets.json", record: ".syno/reports/3d/gates.json" };

export function threeDItems(root) {
  const record = readJson(join(root, THREE_D.record));
  if (!record) return [{ id: "3d:not-run", text: "The 3D gates haven't been run. Run /syno:3d check." }];
  const out = (record.items ?? []).filter((i) => i.level === "fail").map((i) => ({ id: `3d:${i.id}`, text: `3D: ${i.text}` }));
  try {
    if (statSync(join(root, THREE_D.manifest)).mtime > new Date(record.checkedOn)) out.push({ id: "3d:stale", text: "3D assets changed after the last 3D check. Run /syno:3d check again." });
  } catch {}
  return out;
}

async function items(root, kind, rules, task, want3d = false, explicit = false) {
  const out = [];
  if (rules.includes("acceptance") && task) {
    (task.acceptance ?? []).map((a) => (typeof a === "string" ? { text: a } : a)).forEach((a, i) => !a.done && out.push({ id: `acceptance:${task.id}:${i + 1}`, text: `Acceptance not met yet: ${a.text}` }));
  }
  if (rules.includes("tests")) out.push(...(await testItems(root, task)));
  if (rules.includes("audit")) out.push(...(await auditItems(root)));
  if (rules.includes("security")) out.push(...(await moduleItems(root, "security", kind)));
  if (rules.includes("compliance") && kind === "release") out.push(...(await moduleItems(root, "compliance", kind)));
  if (want3d && kind === "release") out.push(...threeDItems(root));
  for (const mod of ["app-store", "design", "motion"]) out.push(...(await autoModuleGate(root, mod, kind, rules, explicit)));
  return out;
}

/** Overrides that still apply: a done override for this task, or a release override no release has used. */
function liveOverrides(root, kind, task) {
  const used = new Set(loadReleases(root).flatMap((r) => r.overrides ?? []));
  return loadOverrides(root).filter((o) => o.gate === kind && (kind === "done" ? !task || o.task === task.id : !used.has(o.id)));
}

/**
 * Runs a gate. Returns { status: "pass" | "fail", reasons, items, overridden, text }:
 * `items` are what still fails; `overridden` the ids of the overrides that let others through.
 */
export async function gate(root, config, kind, { task = null } = {}) {
  const rules = config?.sigma?.gates?.[kind] ?? RULES[kind];
  const explicit = Boolean(config?.sigma?.gates?.[kind]);
  // The 3D rule is on by default whenever the project has a 3D asset manifest; config.sigma.gates can name or drop it.
  const want3d = rules.includes("3d") || (!explicit && existsSync(join(root, THREE_D.manifest)));
  const found = await items(root, kind, rules, task, want3d, explicit);
  const overrides = liveOverrides(root, kind, task);
  const covering = (item) => overrides.find((o) => o.items.includes(item.id));
  const failing = found.filter((i) => !covering(i));
  const overridden = [...new Set(found.map(covering).filter(Boolean).map((o) => o.id))];
  const name = kind === "done" ? "done gate" : "release gate";
  const text = failing.length ? `The ${name} didn't pass (${failing.length} ${failing.length === 1 ? "problem" : "problems"}).` : overridden.length ? `The ${name} passes with ${overridden.length} recorded override(s).` : `The ${name} passes.`;
  return { status: failing.length ? "fail" : "pass", reasons: failing.map((i) => i.text), items: failing, overridden, text };
}
