// Pure PRD / Brief / Addendum / RFC linter for Syno Plan (PRD S-22).
// No filesystem, git or clock calls.

const REQUIRED_SECTIONS = {
  prd: ["At a glance", "Overview", "Scope", "Features", "Quality", "Security", "Compliance", "Assumptions"],
  brief: ["Objective", "Audience", "Deliverables", "Compliance", "Success Metrics", "Assumptions"],
  addendum: ["Summary of Change", "Delta", "Acceptance Criteria", "Security", "Assumptions"],
  rfc: ["Context", "Goals", "Options Considered", "Proposed Decision", "Security", "Rollback", "Assumptions"],
  creative: ["Purpose", "Track", "Art Direction", "Performance", "Assets", "Assumptions"],
};

export function detectDocType(text, filename = "") {
  const low = `${filename} ${text.slice(0, 600)}`.toLowerCase();
  if (low.includes("— addendum") || low.includes("addendum")) return "addendum";
  if (low.includes("rfc —") || low.includes("rfc-")) return "rfc";
  if (low.includes("creative brief") || low.includes("creative-brief")) return "creative";
  if (low.includes("project brief") || /^brief\.md$/i.test(filename)) return "brief";
  return "prd";
}

function parseMeta(text) {
  const ver = /\bVersion[: ]+\s*([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i.exec(text)?.[1] ?? null;
  const status = /\bStatus[: ]+\s*(Approved|Draft|In Review|Superseded)\b/i.exec(text)?.[1] ?? "Unknown";
  return { version: ver, approvalStatus: status };
}

function findDuplicateLines(lines) {
  const dups = [];
  let prev = "";
  for (let i = 0; i < lines.length; i++) {
    const cur = lines[i].trim();
    if (cur.length >= 16 && !/^[-|=: ]+$/.test(cur) && cur === prev) dups.push({ line: i + 1, text: cur });
    if (cur) prev = cur;
  }
  return dups;
}

function checkCtqEmpty(text, findings) {
  const sec = /##\s+Quality[\s\S]*?(?=\n##\s|$)/i.exec(text)?.[0];
  if (!sec) return;
  if (/\|\s*\|\s*\|/.test(sec) || /TBD/i.test(sec)) {
    findings.push({ id: "PL-CTQ-EMPTY", severity: "major", message: "Quality (CTQ) table contains blank or TBD measurement cells.", fix: "Fill in how every critical-to-quality requirement is measured and its numeric target." });
  }
}

export function lintPlan(text, { file = "PRD.md", type = null } = {}) {
  const docType = type ?? detectDocType(text, file);
  const meta = parseMeta(text);
  const lines = String(text ?? "").split(/\r?\n/);
  const headings = lines.filter((l) => /^#{2,3}\s+/.test(l)).map((l) => l.toLowerCase());
  const findings = [];

  for (const req of REQUIRED_SECTIONS[docType] ?? REQUIRED_SECTIONS.prd) {
    if (!headings.some((h) => h.includes(req.toLowerCase()))) {
      findings.push({ id: `PL-SEC-${req.replace(/\W+/g, "_").toUpperCase()}`, severity: "critical", message: `Missing required section: "${req}".`, fix: `Add a "## ${req}" section (or mark why it does not apply).` });
    }
  }
  for (const d of findDuplicateLines(lines)) {
    findings.push({ id: "PL-DUP-LINE", severity: "major", message: `Duplicate consecutive line at line ${d.line}: "${d.text.slice(0, 60)}".`, fix: "Remove the duplicated line." });
  }
  const tbdMatches = [...String(text ?? "").matchAll(/\b(?:TBD|TODO|FIXME)\b/g)];
  if (tbdMatches.length) {
    findings.push({
      id: "PL-TBD-001",
      severity: meta.approvalStatus.toLowerCase() === "approved" ? "critical" : "major",
      message: `${tbdMatches.length} unresolved TBD/TODO/FIXME placeholder(s) found.`,
      fix: "Resolve every placeholder or record an explicit assumption before approving.",
    });
  }
  if (docType === "prd") {
    checkCtqEmpty(text, findings);
    const hasAc = /\bAC-[A-Z0-9.-]+|\bAcceptance criteria\b|Given\b[\s\S]{0,120}When\b/i.test(text);
    if (!hasAc) findings.push({ id: "PL-AC-MISSING", severity: "major", message: "No acceptance criteria (AC-xx or Given/When/Then) detected in PRD.", fix: "Add testable acceptance criteria under each feature." });
  }

  const critical = findings.filter((f) => f.severity === "critical").length;
  const major = findings.filter((f) => f.severity === "major").length;
  const verdict = critical > 0 ? "red" : major > 0 ? "amber" : "green";
  return {
    file,
    docType,
    version: meta.version,
    approvalStatus: meta.approvalStatus,
    tbdCount: tbdMatches.length,
    verdict,
    findings,
    summary: { critical, major, total: findings.length },
  };
}
