// Token-efficiency helpers for Syno Console (PRD S-25): scoped context slicing,
// delta-only sync summaries, compact handoff validation & char/4 token estimation.
// Pure & self-contained (cloud-copy safe — no imports outside Node stdlib / siblings).
import { tryGitRead } from "./gitread.mjs";
import { parseId } from "./model.mjs";

export const DEFAULT_HANDOFF_MAX_BYTES = 2048;
export const RAW_LOG_LINE_LIMIT = 25;

export const estimateTokens = (text) => Math.ceil(String(text ?? "").length / 4);

/** Ancestor scope IDs for a node (e.g. A.M1.T2 -> ["project", "A", "A.M1", "A.M1.T2"]). */
export function scopeChain(nodeId) {
  const parsed = parseId(nodeId);
  if (!parsed || parsed.level === "console") return ["project", "console"];
  const parts = parsed.id.split(".");
  const chain = ["project"];
  for (let i = 0; i < parts.length; i++) chain.push(parts.slice(0, i + 1).join("."));
  return chain;
}

/** Extracts one matching F-xx or S-xx block from PRD text (or null). */
export function extractPrdSection(prdText, refId) {
  if (!prdText || !refId) return null;
  const escaped = String(refId).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|\\n)((?:#{2,4}\\s+(?:[\\d.]+\\s+)?|-\\s+\\*\\*)${escaped}\\b[\\s\\S]*?)(?=\\n(?:#{2,4}\\s+|-\\s+\\*\\*[FS]-\\d+)|$)`, "i");
  const m = re.exec(String(prdText));
  return m ? m[1].trim() : null;
}

/**
 * Slices rules, decisions, PRD section and lane into a minimal token pack for one node.
 * Returns { text, tokens, fullTokens, savedPct, counts }.
 */
export function sliceContext({ nodeId, rules = [], decisions = [], prdText = "", refId = null, lane = [] }) {
  const scopes = new Set(scopeChain(nodeId));
  const scopedDecisions = decisions.filter((d) => scopes.has(String(d.scope ?? "project")));
  const prdSlice = extractPrdSection(prdText, refId);
  const fullChars = JSON.stringify(rules).length + JSON.stringify(decisions).length + String(prdText ?? "").length;

  const lines = [
    `# Context Slice: ${nodeId}`,
    "",
    "## Standing Rules",
    ...rules.map((r) => `- ${r.id}: ${r.text}`),
    "",
    `## Scoped Decisions (${scopedDecisions.length}/${decisions.length})`,
    ...(scopedDecisions.length ? scopedDecisions.map((d) => `- ${d.id} [${d.scope}]: ${d.question} -> ${d.chosen}`) : ["- (none)"]),
    ...(prdSlice ? ["", `## PRD Excerpt (${refId})`, prdSlice] : []),
    "",
    `## Lane`,
    ...(lane.length ? lane.map((g) => `- ${g}`) : ["- (full repo — verify scope before editing)"]),
  ];
  const text = `${lines.join("\n")}\n`;
  const tokens = estimateTokens(text);
  const fullTokens = Math.max(estimateTokens("x".repeat(fullChars)), tokens);
  const savedPct = fullTokens > 0 ? Math.max(0, Math.round(((fullTokens - tokens) / fullTokens) * 100)) : 0;
  return {
    text,
    chars: text.length,
    tokens,
    fullTokens,
    savedPct,
    counts: { rules: rules.length, decisions: scopedDecisions.length, decisionsTotal: decisions.length, hasPrdSlice: Boolean(prdSlice) },
  };
}

/** Builds a delta-only [SYNO sync] payload since `sinceSha` (AC-TK.2). */
export function syncDelta(root, { nodeId, parentId = "console", parentBranch, sinceSha = null, decisions = [], rules = [], sinceIso = null }) {
  const diffStat = sinceSha
    ? (tryGitRead(["diff", "--stat", `${sinceSha}..HEAD`], { cwd: root }) ?? "(unable to diff since SHA)")
    : (tryGitRead(["log", "-n", "5", "--oneline"], { cwd: root }) ?? "(no history)");
  const scopes = new Set(scopeChain(nodeId));
  const isNew = (ts) => !sinceIso || String(ts ?? "") > sinceIso;
  const newDecisions = decisions.filter((d) => scopes.has(String(d.scope ?? "project")) && isNew(d.decidedAt));
  const newRules = rules.filter((r) => isNew(r.since));

  const lines = [
    `[SYNO sync] ${parentId} -> ${nodeId} · ${parentBranch ?? "parent"}`,
    `Since: ${sinceSha ?? "start"}`,
    `New decisions: ${newDecisions.length ? newDecisions.map((d) => d.id).join(", ") : "none"}`,
    `New rules: ${newRules.length ? newRules.map((r) => r.id).join(", ") : "none"}`,
    "Changes:",
    diffStat.split("\n").slice(0, 12).join("\n"),
  ];
  const text = lines.join("\n");
  return { text, chars: text.length, tokens: estimateTokens(text), newDecisions: newDecisions.map((d) => d.id), newRules: newRules.map((r) => r.id) };
}

/** Validates compact [SYNO handoff] size and forbids raw build/test log dumps (AC-TK.3). */
export function validateHandoffPayload(text, { maxBytes = DEFAULT_HANDOFF_MAX_BYTES } = {}) {
  const raw = String(text ?? "");
  const bytes = Buffer.byteLength(raw, "utf8");
  const issues = [];
  if (bytes > maxBytes) {
    issues.push(`Handoff is ${bytes} bytes (~${estimateTokens(raw)} tokens), over the ${maxBytes}-byte compact target. Summarize bullets and link file/log paths instead.`);
  }
  const logLines = raw.split(/\r?\n/).filter((l) => /^\s*(?:at\s+\S+\s*\(|npm (?:ERR!|warn)|Traceback |ERROR\b|\[\d{2}:\d{2}:\d{2}\])/.test(l)).length;
  if (logLines > RAW_LOG_LINE_LIMIT) {
    issues.push(`Handoff contains ${logLines} raw log/stack lines (limit ${RAW_LOG_LINE_LIMIT}). Send pass/fail + top 5 error lines + log file path only.`);
  }
  return { ok: issues.length === 0, bytes, tokens: estimateTokens(raw), maxBytes, issues };
}

/** Warns when a brief appears to inline full code files instead of paths + line ranges. */
export function checkBriefBloat(text, { maxTokens = 1200 } = {}) {
  const tokens = estimateTokens(text);
  const warnings = [];
  if (tokens > maxTokens) warnings.push(`Brief is ~${tokens} tokens (over ${maxTokens} target). Reference file paths + line ranges and use \`console slice\` instead of pasting full files.`);
  const fences = [...String(text ?? "").matchAll(/```[\s\S]*?```/g)];
  if (fences.some((m) => m[0].split("\n").length > 40)) {
    warnings.push("Brief includes a >40-line code block; pass file paths + line ranges instead to save tokens.");
  }
  return { tokens, warnings };
}
