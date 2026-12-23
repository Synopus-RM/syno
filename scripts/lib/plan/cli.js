// Syno Plan CLI (PRD S-22). Pure Node stdlib; zero Pulse events added.
//   syno plan scaffold --type prd|brief|addendum|rfc|creative [--title "..."] [--out <p>] [--dry-run|--confirm]
//   syno plan check [--file <p>] [--json]
//   syno plan status [--file <p>] [--json]
//   syno plan handoff [--file <p>] [--out <p>] [--json] [--confirm]
import { existsSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { WritePlan, jsonText, readJson, readText, refusal, usage } from "../fsutil.js";
import { describePlan, nowOf } from "../chronicle/docs.js";
import { today } from "../chronicle/records.js";
import { isStale as complianceStale } from "../compliance/cli.js";
import { parsePrdToBreakdown } from "./handoff.js";
import { lintPlan } from "./lint.js";
import { PLAN_TYPES, renderTemplate } from "./templates.js";

const DEFAULT_DOCS = ["PRD.md", "BRIEF.md", "PRD-ADDENDUM.md", "RFC.md", "CREATIVE-BRIEF.md"];

export function findPlanDoc(root, flagFile) {
  if (typeof flagFile === "string") return flagFile;
  for (const rel of DEFAULT_DOCS) {
    if (existsSync(join(root, rel))) return rel;
  }
  return null;
}

function scaffoldCmd(ctx) {
  const type = typeof ctx.flags.type === "string" ? ctx.flags.type : "prd";
  const spec = PLAN_TYPES[type];
  if (!spec) throw usage(`--type takes: ${Object.keys(PLAN_TYPES).join(", ")}.`);
  const rel = typeof ctx.flags.out === "string" ? ctx.flags.out : spec.out;
  if (existsSync(resolve(ctx.repo, rel))) throw refusal(`${rel} already exists. Refusing to overwrite; pass --out <new-file> or use --type addendum.`);
  const project = readJson(join(ctx.repo, ".syno/config.json"))?.project?.name;
  const title = typeof ctx.flags.title === "string" ? ctx.flags.title : project ?? "Project";
  const content = renderTemplate(type, { title, date: today(nowOf(ctx)) });
  const plan = new WritePlan(ctx.repo).write(rel, content);
  const applied = plan.apply({ confirm: ctx.confirm });
  return { code: 0, text: [`Prepared ${spec.label} at ${rel}.`, describePlan(plan, applied.applied)].join("\n"), data: { type, path: rel, applied: applied.applied } };
}

function checkCmd(ctx) {
  const rel = findPlanDoc(ctx.repo, ctx.flags.file);
  if (!rel) throw usage("No plan document found (checked PRD.md, BRIEF.md, RFC.md). Pass --file <path> or run syno plan scaffold.");
  const text = readText(resolve(ctx.repo, rel));
  if (text === null) throw usage(`Cannot read ${rel}.`);
  const res = lintPlan(text, { file: rel, type: typeof ctx.flags.type === "string" ? ctx.flags.type : null });
  if (ctx.flags.compact === true) return { code: res.verdict === "red" ? 1 : 0, text: `${res.verdict.toUpperCase()} ${rel} c=${res.summary.critical} m=${res.summary.major} tbd=${res.tbdCount}`, data: res };
  const lines = [
    `${res.verdict.toUpperCase()}: ${rel} (${res.docType}, status: ${res.approvalStatus}, v${res.version ?? "?"}) — ${res.summary.critical} critical, ${res.summary.major} major.`,
    ...res.findings.map((f) => `  [${f.severity.toUpperCase()}] ${f.id}: ${f.message}`),
  ];
  return { code: res.verdict === "red" ? 1 : 0, text: lines.join("\n"), data: res };
}

function statusCmd(ctx) {
  const rel = findPlanDoc(ctx.repo, ctx.flags.file);
  if (!rel) return { code: 0, text: "No plan document found yet. Run /syno:plan or syno plan scaffold.", data: { exists: false } };
  const text = readText(resolve(ctx.repo, rel), "") ?? "";
  const res = lintPlan(text, { file: rel });
  const stale = rel === "PRD.md" ? complianceStale(ctx.repo) : false;
  if (ctx.flags.compact === true) return { code: 0, text: `${res.verdict.toUpperCase()} ${rel} v=${res.version ?? "?"} ${res.approvalStatus} tbd=${res.tbdCount}${stale ? " STALE" : ""}`, data: { exists: true, ...res, complianceStale: stale } };
  const line = `${res.verdict.toUpperCase()}: ${rel} (${res.docType}, v${res.version ?? "?"}, ${res.approvalStatus}), ${res.tbdCount} TBD(s)${stale ? ", compliance check out of date" : ""}.`;
  return { code: 0, text: line, data: { exists: true, ...res, complianceStale: stale } };
}

function handoffCmd(ctx) {
  const rel = findPlanDoc(ctx.repo, ctx.flags.file);
  if (!rel) throw usage("No PRD found. Pass --file <path>.");
  const text = readText(resolve(ctx.repo, rel));
  if (text === null) throw usage(`Cannot read ${rel}.`);
  const project = readJson(join(ctx.repo, ".syno/config.json"))?.project?.name ?? basename(ctx.repo);
  const breakdown = parsePrdToBreakdown(text, { project, date: today(nowOf(ctx)) });
  const count = breakdown.tree[0].children.length;
  const outRel = typeof ctx.flags.out === "string" ? ctx.flags.out : ".syno/local/plan/handoff.json";
  if (existsSync(resolve(ctx.repo, outRel)) && !ctx.flags.overwrite) {
    throw refusal(`${outRel} already exists. Pass --out <new-file> or keep existing breakdown via syno tasks import-plan.`);
  }
  const plan = new WritePlan(ctx.repo).write(outRel, jsonText(breakdown));
  const applied = plan.apply({ confirm: ctx.confirm });
  return { code: 0, text: [`Parsed ${count} feature(s) from ${rel} into ${outRel}.`, describePlan(plan, applied.applied)].join("\n"), data: { count, out: outRel, applied: applied.applied, breakdown } };
}

export async function run(ctx) {
  const [sub = "status"] = ctx.args;
  if (sub === "scaffold") return scaffoldCmd(ctx);
  if (sub === "check") return checkCmd(ctx);
  if (sub === "status") return statusCmd(ctx);
  if (sub === "handoff") return handoffCmd(ctx);
  throw usage("plan takes: scaffold, check, status, handoff.");
}
