// Pure report & rejection-appeal formatters for App Store Compliance (PRD S-19).
// No filesystem, git or clock reads (passes test/guards.test.js).
import { DISCLAIMER, REJECTION_PATTERNS, STORE_LABELS } from "./rules.js";

const LEVEL = { CLEAR: "green", WARN: "amber", BLOCKED: "red" };

export function appStoreReport(rec, { project = "This project" } = {}) {
  const level = LEVEL[rec.verdict] ?? "amber";
  const text = rec.verdict === "BLOCKED"
    ? `${rec.summary.critical} critical app-store blocker(s) found.`
    : rec.verdict === "WARN"
      ? `${rec.summary.total} warning(s) to review before submitting.`
      : "No automated app-store blockers found.";
  return {
    title: "App Store Compliance",
    project,
    date: rec.date,
    eyebrow: "Syno App Store Compliance",
    verdict: { level, text },
    summary: [
      `Verdict: ${rec.verdict}.`,
      `Frameworks: ${rec.frameworks.length ? rec.frameworks.join(", ") : "none detected"}.`,
      `Stores: ${rec.stores.length ? rec.stores.map((s) => STORE_LABELS[s] ?? s).join(", ") : "none detected"}.`,
      `Findings: ${rec.summary.critical} critical, ${rec.summary.major} major, ${rec.summary.minor} minor.`,
      DISCLAIMER,
    ],
    actions: rec.findings.slice(0, 10).map((f) => ({ text: `[${f.guideline}] ${f.fix}`, who: f.severity === "critical" ? "Blocker" : "Review" })),
    sections: [{
      heading: "Findings",
      table: {
        columns: [{ label: "Severity" }, { label: "Store" }, { label: "Guideline" }, { label: "File" }, { label: "Issue" }],
        rows: rec.findings.map((f) => [f.severity.toUpperCase(), f.store, f.guideline, f.file, f.message]),
      },
    }],
    glossary: [
      { term: "BLOCKED", meaning: "One or more critical store blockers must be fixed or explicitly overridden before release." },
      { term: "Privacy Manifest", meaning: "Apple PrivacyInfo.xcprivacy listing required-reason APIs and collected data." },
      { term: "Data Safety", meaning: "Google Play declaration disclosing all data collected or shared by app and SDKs." },
    ],
  };
}

export function appStorePulse(rec) {
  return {
    verdict: rec.verdict,
    frameworks: rec.frameworks,
    stores: rec.stores,
    critical: rec.summary.critical,
    major: rec.summary.major,
    minor: rec.summary.minor,
    total: rec.summary.total,
  };
}

export function diagnoseRejection(notice) {
  const text = String(notice ?? "").trim();
  const matches = REJECTION_PATTERNS.filter((p) => p.match.test(text));
  if (!matches.length) {
    return {
      matched: false,
      disclaimer: DISCLAIMER,
      matches: [],
      replyDraft: "Thank you for reviewing our submission. We are investigating the noted issue and will provide a concrete fix and reproduction notes in our updated build.",
    };
  }
  const replyDraft = [
    "Hello App Review Team,",
    "",
    "Thank you for your feedback. We have addressed the following item(s) in our updated submission:",
    ...matches.map((m, i) => `${i + 1}. ${m.guideline}: [Describe the exact code/UI/metadata fix applied and where the reviewer can verify it.]`),
    "",
    "Please let us know if you need any additional information or test credentials.",
  ].join("\n");
  return {
    matched: true,
    disclaimer: DISCLAIMER,
    matches: matches.map(({ store, guideline, cause, fixes }) => ({ store, guideline, cause, fixes })),
    replyDraft,
  };
}
