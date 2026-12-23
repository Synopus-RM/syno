// Syno Tokens CLI (PRD S-25). Pure Node stdlib; zero network/process calls.
//   syno tokens audit [--compact] [--json]
//   syno tokens estimate (--file <p> | --text "...") [--compact] [--json]
import { resolve } from "node:path";
import { readText, usage } from "../fsutil.js";
import { auditPluginTokens, estimateText } from "./audit.js";

export async function run(ctx) {
  const [sub = "audit"] = ctx.args;
  if (sub === "audit") {
    const r = auditPluginTokens(ctx.pluginRoot);
    if (ctx.flags.compact === true) {
      return { code: 0, text: `tokens skills=${r.skillCount} desc=${r.totals.descTokens}tok roleCard=${r.totals.roleCardTokens}tok`, data: r.totals };
    }
    const lines = [
      `Plugin context audit (${r.skillCount} skills):`,
      `  Descriptions total: ${r.totals.descChars} chars (~${r.totals.descTokens} tokens)`,
      `  SKILL.md bodies:    ${r.totals.skillChars} chars (~${r.totals.skillTokens} tokens, loaded on demand)`,
      `  PLAYBOOK.md files:  ${r.totals.playbookChars} chars (~${r.totals.playbookTokens} tokens, loaded on demand)`,
      `  Role card template: ${r.totals.roleCardChars} chars (~${r.totals.roleCardTokens} tokens)`,
    ];
    return { code: 0, text: lines.join("\n"), data: r };
  }
  if (sub === "estimate") {
    const raw = typeof ctx.flags.text === "string"
      ? ctx.flags.text
      : typeof ctx.flags.file === "string"
        ? readText(resolve(ctx.repo, ctx.flags.file))
        : null;
    if (raw === null) throw usage('estimate needs --text "..." or --file <path>.');
    const r = estimateText(raw, typeof ctx.flags.file === "string" ? ctx.flags.file : "text");
    const text = ctx.flags.compact === true ? `${r.label}: ${r.tokens}tok (${r.chars}ch)` : `${r.label}: ${r.chars} chars, ${r.lines} line(s), ~${r.tokens} tokens.`;
    return { code: 0, text, data: r };
  }
  throw usage("tokens takes: audit, estimate.");
}
