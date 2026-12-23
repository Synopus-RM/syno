// Syno Motion Web CLI & Sigma gate integration (PRD S-21).
//   syno motion check [--json] [--confirm]
//   syno motion status [--json]
//   syno motion storyboard-check [--file <path>] [--json]
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { WritePlan, jsonText, readJson, usage } from "../fsutil.js";
import { describePlan, notifyPulse, nowOf } from "../chronicle/docs.js";
import { planReport } from "../reports.js";
import { check as checkStoryboard } from "../../../skills/3d/scripts/storyboard.mjs";
import { checkMotion, findStoryboard } from "./check.js";
import { motionPulse, motionReport } from "./report.js";

export const REPORT_PATH = ".syno/reports/motion/check.json";

export function shouldAutoGate(root) {
  return existsSync(join(root, "motion/assets.json"))
    || existsSync(join(root, "motion/storyboard.json"))
    || existsSync(join(root, REPORT_PATH));
}

export function gateItems(root, kind) {
  if (kind !== "release") return [];
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return [{ id: "motion:not-run", text: "Motion Web check hasn't been run. Run /syno:motion check." }];
  return (rec.findings ?? [])
    .filter((f) => f.severity === "critical")
    .map((f) => ({ id: `motion:${f.id}`, text: `Motion blocker: ${f.message}` }));
}

export function sigmaInput(root) {
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return { opportunities: 0, defects: [] };
  const defects = (rec.findings ?? [])
    .filter((f) => f.severity !== "minor")
    .map((f) => ({ source: "motion", unit: null, title: `${f.severity} motion issue: ${f.id}`, date: rec.date }));
  return { opportunities: Math.max(rec.filesScanned, rec.findings.length), defects };
}

async function checkCmd(ctx) {
  const rec = checkMotion(ctx.repo, { nowIso: nowOf(ctx).toISOString() });
  const project = readJson(join(ctx.repo, ".syno/config.json"))?.project?.name ?? "This project";
  const report = motionReport(rec, { project });
  const plan = new WritePlan(ctx.repo).write(REPORT_PATH, jsonText(rec));
  const out = planReport(plan, "motion", report);
  const applied = plan.apply({ confirm: ctx.confirm });
  if (applied.applied) await notifyPulse(ctx.repo, "motion.result", motionPulse(rec));
  if (ctx.flags.compact === true) return { code: rec.verdict === "red" ? 1 : 0, text: `${rec.verdict.toUpperCase()} c=${rec.summary.critical} m=${rec.summary.major} n=${rec.summary.minor} engines=${rec.enginesDetected.length}`, data: { verdict: rec.verdict, summary: rec.summary } };
  const lines = [
    `${rec.verdict.toUpperCase()}: ${report.verdict.text}`,
    `Engines: ${rec.enginesDetected.join(", ") || "none"} · Files scanned: ${rec.filesScanned}`,
    ...rec.findings.map((f) => `  [${f.severity.toUpperCase()}] ${f.file}:${f.line} — ${f.message}`),
    describePlan(plan, applied.applied),
  ];
  return { code: rec.verdict === "red" ? 1 : 0, text: lines.join("\n"), data: { ...rec, applied: applied.applied, paths: out.paths } };
}

function statusCmd(ctx) {
  const rec = readJson(join(ctx.repo, REPORT_PATH));
  if (!rec) return { code: 0, text: "No Motion Web check recorded yet. Run /syno:motion check.", data: { checked: false, applicable: shouldAutoGate(ctx.repo) } };
  const text = `${rec.verdict.toUpperCase()}: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor (checked ${rec.date}).`;
  return { code: 0, text, data: { checked: true, verdict: rec.verdict, summary: rec.summary, date: rec.date } };
}

function storyboardCheckCmd(ctx) {
  const rel = typeof ctx.flags.file === "string" ? ctx.flags.file : findStoryboard(ctx.repo);
  if (!rel) throw usage("No storyboard found (checked motion/storyboard.json and 3d/storyboard.json). Pass --file <path>.");
  const abs = resolve(ctx.repo, rel);
  const sb = readJson(abs, null);
  if (!sb) throw usage(`Cannot read JSON storyboard at ${rel}.`);
  const problems = checkStoryboard(sb);
  const ok = problems.length === 0 && Boolean(sb.approvedOn);
  const lines = [
    ok ? `PASS: ${rel} is valid and approved (${sb.approvedOn}).` : `FAIL: ${rel}`,
    ...(!sb.approvedOn ? ["  - Storyboard is not approved yet."] : []),
    ...problems.map((p) => `  - ${p}`),
  ];
  return { code: ok ? 0 : 1, text: lines.join("\n"), data: { path: rel, approved: Boolean(sb.approvedOn), problems } };
}

export async function run(ctx) {
  const [sub = "status"] = ctx.args;
  if (sub === "check") return checkCmd(ctx);
  if (sub === "status") return statusCmd(ctx);
  if (sub === "storyboard-check") return storyboardCheckCmd(ctx);
  throw usage("motion takes: check, status, storyboard-check.");
}
