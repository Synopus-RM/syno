// Offline BM25-style design-system lookup over skills/ui-ux-design/data/*.json (PRD S-20).
// Pure Node stdlib; zero network calls. Adapted in concept from ui-ux-pro-max-skill (MIT).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DATA_DIR = fileURLToPath(new URL("../../../skills/ui-ux-design/data", import.meta.url));
export const KINDS = ["styles", "palettes", "typography", "stacks"];

const tokenize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1);

function loadDocs(kinds, dataDir = DATA_DIR) {
  const docs = [];
  for (const kind of kinds) {
    const items = JSON.parse(readFileSync(join(dataDir, `${kind}.json`), "utf8"));
    for (const item of items) {
      const text = Object.values(item).flat().join(" ");
      const tokens = tokenize(text);
      docs.push({ kind, item, tokens, len: tokens.length });
    }
  }
  return docs;
}

function bm25Scores(docs, qTokens) {
  const n = docs.length || 1;
  const avgLen = docs.reduce((s, d) => s + d.len, 0) / n || 1;
  const df = new Map();
  for (const qt of qTokens) {
    df.set(qt, docs.filter((d) => d.tokens.includes(qt)).length);
  }
  const k1 = 1.2;
  const b = 0.75;
  return docs.map((d) => {
    let score = 0;
    for (const qt of qTokens) {
      const tf = d.tokens.filter((t) => t === qt).length;
      if (!tf) continue;
      const docFreq = df.get(qt) ?? 0;
      const idf = Math.log(1 + (n - docFreq + 0.5) / (docFreq + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.len) / avgLen)));
    }
    return { kind: d.kind, item: d.item, score: Number(score.toFixed(4)) };
  });
}

export function lookup(query, { kind = "all", stack = null, limit = 5, dataDir = DATA_DIR } = {}) {
  const kinds = kind === "all" ? KINDS : KINDS.includes(kind) ? [kind] : [];
  if (!kinds.length) throw new Error(`Unknown kind "${kind}". Use: all, ${KINDS.join(", ")}.`);
  const docs = loadDocs(kinds, dataDir);
  const fullQuery = stack ? `${query} ${stack}` : query;
  const qTokens = [...new Set(tokenize(fullQuery))];
  if (!qTokens.length) return [];
  const ranked = bm25Scores(docs, qTokens)
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  return ranked.slice(0, Math.max(1, Number(limit) || 5));
}
