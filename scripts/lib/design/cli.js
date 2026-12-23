// Syno UI & UX Design CLI & Sigma gate hook (PRD S-20).
//   syno design lookup "<query>" [--stack <s>] [--kind all|styles|palettes|typography|stacks] [--json]
//   syno design check [--json] [--confirm]
//   syno design status [--json]
import { existsSync } from "node:fs";
import { join } from "node:path";
import { WritePlan, jsonText, readJson, usage } from "../fsutil.js";
import { describePlan, notifyPulse, nowOf } from "../chronicle/docs.js";
import { planReport } from "../reports.js";
import { checkDesign } from "./check.js";
import { lookup } from "./lookup.js";
import { designPulse, designReport } from "./report.js";

export const REPORT_PATH = ".syno/reports/design/check.json";

export function shouldAutoGate(root) {
  return existsSync(join(root, REPORT_PATH));
}

export function gateItems(root, kind) {
  if (kind !== "release") return [];
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return [];
  return (rec.findings ?? [])
    .filter((f) => f.severity === "critical")
    .map((f) => ({ id: `design:${f.id}`, text: `UI/UX blocker (${f.pass}): ${f.message}` }));
}

export function sigmaInput(root) {
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return { opportunities: 0, defects: [] };
  const defects = (rec.findings ?? [])
    .filter((f) => f.severity !== "minor")
    .map((f) => ({ source: "design", unit: null, title: `${f.severity} UI/UX issue: ${f.id}`, date: rec.date }));
  return { opportunities: Math.max(rec.filesScanned, rec.findings.length), defects };
}

function lookupCmd(ctx) {
  const query = ctx.args.slice(1).join(" ").trim();
  if (!query) throw usage('lookup needs a query, e.g. syno design lookup "editorial dark studio".');
  const kind = typeof ctx.flags.kind === "string" ? ctx.flags.kind : "all";
  const stack = typeof ctx.flags.stack === "string" ? ctx.flags.stack : null;
  const results = lookup(query, { kind, stack, limit: ctx.flags.limit ?? 6 });
  const lines = results.length
    ? results.map((r) => `[${r.kind}] ${r.item.name} (${r.score}): ${r.item.layout ?? r.item.contrastNote ?? r.item.scale ?? r.item.rules}`)
    : ["No design-system entries matched that query. Try broader terms like dark, editorial, saas, mobile or astryx."];
  return { code: 0, text: lines.join("\n"), data: { query, kind, stack, results } };
}

async function checkCmd(ctx) {
  const rec = checkDesign(ctx.repo, { nowIso: nowOf(ctx).toISOString() });
  const project = readJson(join(ctx.repo, ".syno/config.json"))?.project?.name ?? "This project";
  const report = designReport(rec, { project });
  const plan = new WritePlan(ctx.repo).write(REPORT_PATH, jsonText(rec));
  const out = planReport(plan, "design", report);
  const applied = plan.apply({ confirm: ctx.confirm });
  if (applied.applied) await notifyPulse(ctx.repo, "design.result", designPulse(rec));
  if (ctx.flags.compact === true) return { code: rec.verdict === "red" ? 1 : 0, text: `${rec.verdict.toUpperCase()} c=${rec.summary.critical} m=${rec.summary.major} n=${rec.summary.minor} files=${rec.filesScanned}`, data: { verdict: rec.verdict, summary: rec.summary } };
  const lines = [
    `${rec.verdict.toUpperCase()}: ${report.verdict.text}`,
    `Stacks: ${rec.stacks.join(", ")} · Files scanned: ${rec.filesScanned}`,
    ...rec.findings.map((f) => `  [${f.severity.toUpperCase()}] (${f.pass}) ${f.file}:${f.line} — ${f.message}`),
    describePlan(plan, applied.applied),
  ];
  return { code: rec.verdict === "red" ? 1 : 0, text: lines.join("\n"), data: { ...rec, applied: applied.applied, paths: out.paths } };
}

function statusCmd(ctx) {
  const rec = readJson(join(ctx.repo, REPORT_PATH));
  if (!rec) return { code: 0, text: "No UI/UX design check recorded yet. Run /syno:design check.", data: { checked: false } };
  const text = `${rec.verdict.toUpperCase()}: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor (checked ${rec.date}).`;
  return { code: 0, text, data: { checked: true, verdict: rec.verdict, summary: rec.summary, date: rec.date } };
}

export async function run(ctx) {
  const [sub = "status"] = ctx.args;
  if (sub === "lookup") return lookupCmd(ctx);
  if (sub === "check") return checkCmd(ctx);
  if (sub === "status") return statusCmd(ctx);
  throw usage("design takes: lookup, check, status.");
}
