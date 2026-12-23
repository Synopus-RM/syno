// Pure merger appending syno plan handoff items into breakdown.json without renumbering IDs.

function collectIds(nodes, out = new Set()) {
  for (const n of nodes ?? []) {
    if (n.id) out.add(n.id);
    if (n.prdRef) out.add(n.prdRef);
    collectIds(n.children, out);
  }
  return out;
}

function nextIndexForPhase(phase) {
  const prefix = `${phase.id}.`;
  let max = 0;
  for (const c of phase.children ?? []) {
    const tail = String(c.id ?? "").startsWith(prefix) ? Number(String(c.id).slice(prefix.length)) : NaN;
    if (Number.isFinite(tail) && tail > max) max = tail;
  }
  return max + 1;
}

export function mergePlanIntoBreakdown(existing, handoff, { phaseId = null } = {}) {
  const tree = structuredClone(existing?.tree ?? []);
  const incomingTasks = (handoff?.tree ?? []).flatMap((p) => p.children ?? []);
  if (!incomingTasks.length) return { breakdown: { ...existing, tree }, added: [], skipped: [] };

  let phase = phaseId ? tree.find((p) => p.id === phaseId) : tree[0];
  if (!phase) {
    phase = { id: phaseId ?? "P1", title: "Phase 1 — PRD Features", children: [] };
    tree.push(phase);
  }
  phase.children ??= [];

  const seen = collectIds(tree);
  let idx = nextIndexForPhase(phase);
  const added = [];
  const skipped = [];

  for (const t of incomingTasks) {
    if (t.prdRef && seen.has(t.prdRef)) {
      skipped.push(t.prdRef);
      continue;
    }
    const id = `${phase.id}.${idx++}`;
    const entry = { ...t, id, status: "todo" };
    phase.children.push(entry);
    seen.add(id);
    if (entry.prdRef) seen.add(entry.prdRef);
    added.push(entry);
  }

  return { breakdown: { ...existing, tree }, added, skipped };
}
