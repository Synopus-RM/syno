// Template registry for Syno Plan CLI (PRD S-22). Pure Node stdlib.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REF_DIR = fileURLToPath(new URL("../../../skills/plan/references", import.meta.url));

export const PLAN_TYPES = {
  prd: { file: "prd-template.md", out: "PRD.md", label: "Software PRD" },
  brief: { file: "brief-template.md", out: "BRIEF.md", label: "Project Brief" },
  addendum: { file: "addendum-template.md", out: "PRD-ADDENDUM.md", label: "Feature Addendum / Change Order" },
  rfc: { file: "rfc-template.md", out: "RFC.md", label: "Technical RFC / ADR" },
  creative: { file: "creative-brief-template.md", out: "CREATIVE-BRIEF.md", label: "Creative / Web Brief" },
};

export function renderTemplate(type, { title = "Untitled Project", date = "YYYY-MM-DD", owner = "<Owner>" } = {}) {
  const spec = PLAN_TYPES[type];
  if (!spec) throw new Error(`Unknown plan type "${type}". Use: ${Object.keys(PLAN_TYPES).join(", ")}.`);
  const raw = readFileSync(`${REF_DIR}/${spec.file}`, "utf8");
  const fenced = /```\n([\s\S]*?)```/.exec(raw);
  const body = (fenced ? fenced[1] : raw)
    .replace(/<(?:Product \/ Feature Name|Project Name|Feature \/ Change Name|Decision Title|Site \/ Experience Name)>/g, title)
    .replace(/YYYY-MM-DD/g, date)
    .replace(/<Owner>|<Name>/g, owner);
  return `${body.trimEnd()}\n`;
}
