// Pure report & Pulse payload formatters for Syno Motion Web (PRD S-21).

export function motionReport(rec, { project = "This project" } = {}) {
  const text = rec.verdict === "red"
    ? `${rec.summary.critical} critical motion/accessibility/watermark issue(s) found.`
    : rec.verdict === "amber"
      ? `${rec.summary.total} motion performance or hosting warning(s) found.`
      : "No automated motion blockers found.";
  return {
    title: "Motion Website Audit",
    project,
    date: rec.date,
    eyebrow: "Syno Motion Web",
    verdict: { level: rec.verdict, text },
    summary: [
      `Engines detected: ${rec.enginesDetected.length ? rec.enginesDetected.join(", ") : "none"}.`,
      `Storyboard: ${rec.storyboard?.path ? `${rec.storyboard.path} (${rec.storyboard.approved ? "approved" : "not approved"})` : "none"}.`,
      `Findings: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor.`,
    ],
    actions: rec.findings.slice(0, 10).map((f) => ({ text: f.fix, who: f.severity === "critical" ? "Blocker" : "Review" })),
    sections: [{
      heading: "Motion Findings",
      table: {
        columns: [{ label: "Severity" }, { label: "File" }, { label: "Issue" }, { label: "Fix" }],
        rows: rec.findings.map((f) => [f.severity.toUpperCase(), `${f.file}:${f.line}`, f.message, f.fix]),
      },
    }],
    glossary: [
      { term: "Reduced motion", meaning: "OS preference (prefers-reduced-motion: reduce) requesting calm or static alternatives." },
      { term: "DPR cap", meaning: "Limiting devicePixelRatio to <= 2 avoids GPU overload on high-DPI phones." },
    ],
  };
}

export function motionPulse(rec) {
  return {
    verdict: rec.verdict,
    enginesDetected: rec.enginesDetected,
    storyboardApproved: Boolean(rec.storyboard?.approved),
    critical: rec.summary.critical,
    major: rec.summary.major,
    minor: rec.summary.minor,
    total: rec.summary.total,
  };
}
