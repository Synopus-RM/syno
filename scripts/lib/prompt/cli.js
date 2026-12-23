// Syno Prompt CLI (PRD S-23). Zero Pulse events; read-only linting.
//   syno prompt check (--text "..." | --file <p>) [--agentic] [--json]
import { readText, usage } from "../fsutil.js";
import { checkPrompt } from "./check.js";

export async function run(ctx) {
  const [sub = "check"] = ctx.args;
  if (sub !== "check") throw usage("prompt takes: check.");
  const raw = typeof ctx.flags.text === "string"
    ? ctx.flags.text
    : typeof ctx.flags.file === "string"
      ? readText(ctx.flags.file)
      : null;
  if (raw === null) throw usage('prompt check needs --text "<draft>" or --file <draft.txt>.');
  const res = checkPrompt(raw, { agentic: ctx.flags.agentic === true });
  if (ctx.flags.compact === true) return { code: res.verdict === "red" ? 1 : 0, text: `${res.verdict.toUpperCase()} c=${res.summary.critical} m=${res.summary.major} n=${res.summary.minor} tok=${res.estimatedTokens ?? 0}`, data: res };
  const lines = [
    `${res.verdict.toUpperCase()}: ${res.summary.critical} critical, ${res.summary.major} major, ${res.summary.minor} minor.`,
    ...res.findings.map((f) => `  [${f.severity.toUpperCase()}] ${f.id}: ${f.message}${f.fix ? ` -> ${f.fix}` : ""}`),
  ];
  return { code: res.verdict === "red" ? 1 : 0, text: lines.join("\n"), data: res };
}
