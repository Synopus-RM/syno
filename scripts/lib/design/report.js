// Pure report & Pulse payload formatters for Syno UI & UX Design (PRD S-20).

export function designReport(rec, { project = "This project" } = {}) {
  const text = rec.verdict === "red"
    ? `${rec.summary.critical} critical UI/UX or WCAG issue(s) need fixing.`
    : rec.verdict === "amber"
      ? `${rec.summary.total} polish or accessibility warning(s) found.`
      : "No automated UI/UX or WCAG blockers found.";
  return {
    title: "UI & UX Design Audit",
    project,
    date: rec.date,
    eyebrow: "Syno UI & UX Design",
    verdict: { level: rec.verdict, text },
    summary: [
      `Stacks: ${rec.stacks.join(", ")}.`,
      `Files scanned: ${rec.filesScanned}.`,
      `Findings: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor.`,
    ],
    actions: rec.findings.slice(0, 10).map((f) => ({ text: `[${f.pass}] ${f.fix}`, who: f.severity === "critical" ? "Blocker" : "Polish" })),
    sections: [{
      heading: "9-Pass Findings",
      table: {
        columns: [{ label: "Severity" }, { label: "Pass" }, { label: "File" }, { label: "Issue" }],
        rows: rec.findings.map((f) => [f.severity.toUpperCase(), f.pass, `${f.file}:${f.line}`, f.message]),
      },
    }],
    glossary: [
      { term: "WCAG AA", meaning: "Web accessibility floor: 4.5:1 body text contrast, keyboard access, alt text and clear focus." },
      { term: "Unslop", meaning: "Removing generic AI defaults (purple glows, placeholder copy, card walls) in favour of intentional art direction." },
    ],
  };
}

export function designPulse(rec) {
  return {
    verdict: rec.verdict,
    stacks: rec.stacks,
    filesScanned: rec.filesScanned,
    critical: rec.summary.critical,
    major: rec.summary.major,
    minor: rec.summary.minor,
    total: rec.summary.total,
  };
}
