// Pure PRD -> Syno Tasks breakdown starter parser (PRD S-22).
// Extracts F-xx / S-xx features and AC-xx / checklist items deterministically.

const FEATURE_RE = /^(?:#{2,4}\s+(?:[\d.]+\s+)?|\-\s+\*\*)(F-\d+|S-\d+)\s*[:—-]?\s*(.+?)\*{0,2}$/;
const AC_RE = /^\s*[-*]\s+(?:\[[ xX]\]\s+)?(?:\*\*)?(AC-[A-Za-z0-9.-]+)(?:\*\*)?[:\s—-]+(.+)$/;
const CHECK_RE = /^\s*[-*]\s+\[\s\]\s+(.+)$/;

export function parsePrdToBreakdown(text, { project = "Project", date = "2026-01-01" } = {}) {
  const lines = String(text ?? "").split(/\r?\n/);
  const features = [];
  let current = null;

  for (const raw of lines) {
    const fm = FEATURE_RE.exec(raw.trim());
    if (fm) {
      current = { id: fm[1], title: fm[2].replace(/\*\([^)]*\)\*|\s+—\s+.*/, "").trim(), acceptance: [] };
      features.push(current);
      continue;
    }
    if (!current) continue;
    const am = AC_RE.exec(raw);
    if (am) {
      current.acceptance.push({ text: `${am[1]}: ${am[2].trim()}`, done: false });
      continue;
    }
    const cm = CHECK_RE.exec(raw);
    if (cm && current.acceptance.length < 12) {
      current.acceptance.push({ text: cm[1].trim(), done: false });
    }
  }

  const tasks = features.map((f, i) => ({
    id: `P1.${i + 1}`,
    title: `Deliver ${f.id} ${f.title}`.trim(),
    status: "todo",
    estimate: 8,
    priority: "medium",
    dependsOn: [],
    acceptance: f.acceptance.length ? f.acceptance : [{ text: `${f.id} requirements implemented and verified`, done: false }],
    prdRef: f.id,
  }));

  return {
    version: 1,
    project: { name: project, generatedOn: date, source: "PRD.md" },
    settings: { estimateUnit: "h" },
    tree: [{ id: "P1", title: "Phase 1 — PRD Features", children: tasks }],
    manual: [],
    decisions: [],
  };
}
