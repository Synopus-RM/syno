// Syno App Store Compliance CLI & Sigma gate integration (PRD S-19).
//   syno app-store scan [--json] [--confirm]
//   syno app-store status [--json]
//   syno app-store checklist [--store apple|google|desktop] [--json]
//   syno app-store appeal --text "..." | --file <path> [--json]
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { WritePlan, jsonText, readJson, readText, usage } from "../fsutil.js";
import { describePlan, notifyPulse, nowOf } from "../chronicle/docs.js";
import { planReport } from "../reports.js";
import { detectProject, hasStoreTargets } from "./detect.js";
import { appStorePulse, appStoreReport, diagnoseRejection } from "./report.js";
import { DISCLAIMER, REGULATORY_ITEMS, STALE_DAYS, STORE_CHECKLISTS } from "./rules.js";
import { scanProject } from "./scan.js";

export const REPORT_PATH = ".syno/reports/app-store/scan.json";

export function isStale(root, rec = readJson(join(root, REPORT_PATH)), nowMs = Date.now()) {
  if (!rec?.checkedAt) return false;
  const checkedMs = new Date(rec.checkedAt).getTime();
  if (Number.isNaN(checkedMs)) return true;
  if ((nowMs - checkedMs) / 86_400_000 > STALE_DAYS) return true;
  const info = detectProject(root);
  for (const m of info.manifestsChecked) {
    if (m.mtimeMs > checkedMs) return true;
  }
  for (const prev of rec.manifestsChecked ?? []) {
    try {
      if (statSync(join(root, prev.path)).mtimeMs > checkedMs) return true;
    } catch {}
  }
  return false;
}

export function shouldAutoGate(root) {
  return hasStoreTargets(root) || existsSync(join(root, REPORT_PATH));
}

export function gateItems(root, kind) {
  if (kind !== "release") return [];
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return [{ id: "app-store:not-run", text: "App Store Compliance hasn't been run. Run /syno:app-store scan." }];
  const out = (rec.findings ?? [])
    .filter((f) => f.severity === "critical")
    .map((f) => ({ id: `app-store:${f.id}`, text: `App Store blocker (${f.guideline}): ${f.message}` }));
  if (isStale(root, rec)) {
    out.push({ id: "app-store:stale", text: "App Store Compliance check is out of date (>60 days old or native manifest changed). Run /syno:app-store scan." });
  }
  return out;
}

export function sigmaInput(root) {
  const rec = readJson(join(root, REPORT_PATH));
  if (!rec) return { opportunities: 0, defects: [] };
  const defects = (rec.findings ?? [])
    .filter((f) => f.severity !== "minor")
    .map((f) => ({ source: "app-store", unit: null, title: `${f.severity} store issue: ${f.guideline}`, date: rec.date }));
  return { opportunities: Math.max(rec.findings.length, rec.stores.length), defects };
}

async function scanCmd(ctx) {
  const nowIso = nowOf(ctx).toISOString();
  const rec = scanProject(ctx.repo, { nowIso });
  const project = readJson(join(ctx.repo, ".syno/config.json"))?.project?.name ?? "This project";
  const report = appStoreReport(rec, { project });
  const plan = new WritePlan(ctx.repo).write(REPORT_PATH, jsonText(rec));
  const out = planReport(plan, "app-store", report);
  const applied = plan.apply({ confirm: ctx.confirm });
  if (applied.applied) await notifyPulse(ctx.repo, "appstore.result", appStorePulse(rec));
  if (ctx.flags.compact === true) return { code: rec.verdict === "BLOCKED" ? 1 : 0, text: `${rec.verdict} c=${rec.summary.critical} m=${rec.summary.major} n=${rec.summary.minor}`, data: { verdict: rec.verdict, summary: rec.summary } };
  const lines = [
    `${rec.verdict}: ${report.verdict.text}`,
    `Frameworks: ${rec.frameworks.join(", ") || "none"} · Stores: ${rec.stores.join(", ") || "none"}`,
    ...rec.findings.map((f) => `  [${f.severity.toUpperCase()}] ${f.guideline} (${f.file}): ${f.message}`),
    DISCLAIMER,
    describePlan(plan, applied.applied),
  ];
  return { code: rec.verdict === "BLOCKED" ? 1 : 0, text: lines.join("\n"), data: { ...rec, applied: applied.applied, paths: out.paths } };
}

function statusCmd(ctx) {
  const rec = readJson(join(ctx.repo, REPORT_PATH));
  if (!rec) return { code: 0, text: "No App Store Compliance scan recorded yet. Run /syno:app-store scan.", data: { checked: false, stale: false, applicable: hasStoreTargets(ctx.repo) } };
  const stale = isStale(ctx.repo, rec, nowOf(ctx).getTime());
  const text = `${rec.verdict}: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor (checked ${rec.date}).${stale ? " Check out of date — re-run /syno:app-store scan." : ""}`;
  return { code: 0, text, data: { checked: true, stale, verdict: rec.verdict, summary: rec.summary, date: rec.date } };
}

function checklistCmd(ctx) {
  const pick = typeof ctx.flags.store === "string" ? [ctx.flags.store] : ["apple", "google", "desktop"];
  const sections = Object.fromEntries(pick.filter((k) => STORE_CHECKLISTS[k]).map((k) => [k, STORE_CHECKLISTS[k]]));
  if (!Object.keys(sections).length) throw usage("--store takes apple, google or desktop.");
  const lines = [];
  for (const [k, items] of Object.entries(sections)) {
    lines.push(`${k.toUpperCase()}:`);
    items.forEach((it) => lines.push(`  - ${it}`));
  }
  lines.push("REGULATORY:");
  REGULATORY_ITEMS.forEach((r) => lines.push(`  - [${r.place}] ${r.label}`));
  lines.push(DISCLAIMER);
  return { code: 0, text: lines.join("\n"), data: { checklists: sections, regulatory: REGULATORY_ITEMS, disclaimer: DISCLAIMER } };
}

function appealCmd(ctx) {
  const raw = typeof ctx.flags.text === "string"
    ? ctx.flags.text
    : typeof ctx.flags.file === "string"
      ? readText(ctx.flags.file)
      : null;
  if (!raw) throw usage('appeal needs --text "<rejection notice>" or --file <notice.txt>.');
  const d = diagnoseRejection(raw);
  const lines = d.matched
    ? [
        ...d.matches.flatMap((m) => [`[${m.store}] ${m.guideline}: ${m.cause}`, ...m.fixes.map((fx) => `  - ${fx}`)]),
        "", "Draft Reply (edit before submitting manually):", d.replyDraft, "", d.disclaimer,
      ]
    : ["No exact guideline pattern matched. Review the notice against official Apple/Google docs.", "", d.replyDraft, "", d.disclaimer];
  return { code: 0, text: lines.join("\n"), data: d };
}

export async function run(ctx) {
  const [sub = "status"] = ctx.args;
  if (sub === "scan") return scanCmd(ctx);
  if (sub === "status") return statusCmd(ctx);
  if (sub === "checklist") return checklistCmd(ctx);
  if (sub === "appeal") return appealCmd(ctx);
  throw usage("app-store takes: scan, status, checklist, appeal.");
}
