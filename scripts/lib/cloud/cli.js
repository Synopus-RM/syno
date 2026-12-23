// Syno Cloud Governor CLI (PRD S-26). Pure Node stdlib; zero external calls.
//   syno cloud status | check [--compact] [--json]
import { loadConfig } from "../../../skills/console/scripts/store.mjs";
import { listRecords } from "../../../skills/console/scripts/store.mjs";
import { usage } from "../fsutil.js";
import { evaluateCloud } from "./evaluate.js";

export async function run(ctx) {
  const [sub = "status"] = ctx.args;
  if (!["status", "check"].includes(sub)) throw usage("cloud takes: status, check.");
  const cfg = loadConfig(ctx.repo);
  const nodes = listRecords(ctx.repo, "nodes").records;
  const r = evaluateCloud(nodes, cfg);
  const code = r.verdict === "hold" ? 1 : 0;
  if (ctx.flags.compact === true) {
    const line = `${r.verdict.toUpperCase()} nodes=${r.nodesChecked} active=${r.activeSessions} frontier=${r.frontierActive} tokens=${r.totals.tokens}${r.totals.estimated ? "~" : ""} cost=$${r.totals.costUsd} alerts=${r.alerts.length}`;
    return { code, text: line, data: { verdict: r.verdict, active: r.activeSessions, tokens: r.totals.tokens, costUsd: r.totals.costUsd, alerts: r.alerts.length } };
  }
  const lines = [
    `${r.verdict.toUpperCase()}: ${r.nodesChecked} node(s), ${r.activeSessions} active (${r.frontierActive} frontier), ${r.totals.tokens} tokens${r.totals.estimated ? " (incl. estimates)" : ""}, $${r.totals.costUsd}.`,
    ...r.alerts.map((a) => `  [${a.level.toUpperCase()}] ${a.nodeId}: ${a.reason}`),
  ];
  return { code, text: lines.join("\n"), data: r };
}
