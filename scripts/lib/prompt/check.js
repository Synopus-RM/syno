// Pure prompt quality & safety linter (PRD S-23). Zero fs/process/network calls.

const SECRET_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/,
  /\bsk-(?:ant-|proj-|live-|test-)?[A-Za-z0-9_-]{16,}/,
  /\bAIza[0-9A-Za-z_-]{35}/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\b(?:mcp_token|api_key|access_token|secret)\s*=\s*(?!\$\{|\[|\<|your[-_])[A-Za-z0-9._-]{8,}/i,
];

const HIDDEN_COT_RE = /\b(hidden chain[- ]of[- ]thought|private reasoning|verbatim reasoning trace|reveal your internal monologue|show your <think>)\b/i;
const VAGUE_VERB_RE = /\b(make it (?:better|good|nice|professional|cool|awesome)|improve this|fix everything|do the whole thing|handle everything)\b/i;
const FORMAT_HINT_RE = /\b(format|output|json|table|markdown|bullet|list|lines?|words?|schema|code block|diff|checklist|section)\b/i;
const SUCCESS_HINT_RE = /\b(done when|success|pass(?:es|ing)?|verif(?:y|ied|ication)|test(?:s|ing)?|exit(?:s)?\s*0|accept(?:ance)?|measur(?:e|ed|able))\b/i;
const SCOPE_HINT_RE = /\b(scope|only (?:edit|touch|modify)|do not (?:edit|touch|modify)|forbidden|file|path|director(?:y|ies)|module)\b/i;
const STOP_HINT_RE = /\b(stop and ask|ask before|confirm before|checkpoint|do not (?:deploy|push|delete|spend)|approval)\b/i;

export function checkPrompt(text, { agentic = false } = {}) {
  const input = String(text ?? "").trim();
  const findings = [];
  if (!input) {
    return { verdict: "red", findings: [{ id: "PT-EMPTY", severity: "critical", message: "Prompt text is empty." }], summary: { critical: 1, major: 0, minor: 0, total: 1 } };
  }
  if (SECRET_PATTERNS.some((re) => re.test(input))) {
    findings.push({ id: "PT-SECRET-001", severity: "critical", message: "Possible credential, API key, or query token found in prompt.", fix: "Remove the secret and reference an environment variable name instead." });
  }
  if (HIDDEN_COT_RE.test(input)) {
    findings.push({ id: "PT-COT-001", severity: "critical", message: "Prompt requests hidden chain-of-thought or private reasoning.", fix: "Ask for conclusions, assumptions, evidence, and verification checks instead." });
  }
  if (VAGUE_VERB_RE.test(input)) {
    findings.push({ id: "PT-VAGUE-001", severity: "major", message: "Vague task phrasing detected (e.g. 'make it better', 'do the whole thing').", fix: "Replace with a concrete verb, target artifact, and explicit constraint." });
  }
  if (!FORMAT_HINT_RE.test(input)) {
    findings.push({ id: "PT-FORMAT-001", severity: "minor", message: "No explicit output format or length constraint detected.", fix: "Specify expected format (JSON, table, bullets, diff, word cap)." });
  }
  if (!SUCCESS_HINT_RE.test(input)) {
    findings.push({ id: "PT-SUCCESS-001", severity: "major", message: "No measurable success criteria or verification check detected.", fix: "End the prompt with (1) measurable success criteria and (2) how it will be verified." });
  }
  if (agentic) {
    if (!SCOPE_HINT_RE.test(input)) {
      findings.push({ id: "PT-SCOPE-001", severity: "major", message: "Agentic prompt lacks explicit file/directory scope boundaries.", fix: "State which files/directories may be edited and which must remain untouched." });
    }
    if (!STOP_HINT_RE.test(input)) {
      findings.push({ id: "PT-STOP-001", severity: "major", message: "Agentic prompt lacks stop conditions or approval triggers.", fix: "Add 'Stop and ask before deleting, deploying, pushing, or spending.'" });
    }
  }
  const estTokens = Math.ceil(input.length / 4);
  if (estTokens > 1200) {
    findings.push({ id: "PT-BUDGET-001", severity: "minor", message: `Prompt is ~${estTokens} tokens (above 1,200 target).`, fix: "Link file paths/line ranges or use `syno console slice` instead of pasting full files." });
  }
  const dynPos = input.search(/^\s*##\s*(?:Task|Goal|Current|Input|Diff|Ticket)\b/im);
  const staticPos = input.search(/^\s*##\s*(?:Rules|Constraints|Invariants|Authority|Standing Rules)\b/im);
  if (dynPos >= 0 && staticPos > dynPos) {
    findings.push({ id: "PT-CACHE-001", severity: "minor", message: "Dynamic Task/Goal section appears before static Rules/Constraints (hurts prompt caching).", fix: "Move static rules, authority, and invariants to the top prefix." });
  }

  const critical = findings.filter((f) => f.severity === "critical").length;
  const major = findings.filter((f) => f.severity === "major").length;
  const minor = findings.filter((f) => f.severity === "minor").length;
  const verdict = critical > 0 ? "red" : major > 0 || minor > 0 ? "amber" : "green";
  return { verdict, agentic: Boolean(agentic), estimatedTokens: estTokens, findings, summary: { critical, major, minor, total: findings.length } };
}
