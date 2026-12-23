// Pure static UI/UX & anti-slop checker (PRD S-20). Zero process/network calls.
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { readJson, readText } from "../fsutil.js";
import {
  A11Y_PATTERNS,
  ASTRYX_RE,
  MOTION_HINT_RE,
  REDUCED_MOTION_RE,
  SLOP_PATTERNS,
  STYLE_FILE_RE,
  UI_FILE_RE,
  UNLAYERED_ELEM_RE,
  WCAG_BODY_RATIO,
} from "./rules.js";

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "out", ".syno", "coverage"]);
const norm = (root, abs) => relative(root, abs).replace(/\\/g, "/");

function luminance(hex) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const rgb = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(hexA, hexB) {
  const a = luminance(hexA);
  const b = luminance(hexB);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

function collectFiles(root, maxFiles = 250) {
  const out = [];
  const walk = (dir, depth) => {
    if (depth > 6 || out.length >= maxFiles) return;
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (SKIP.has(e.name)) continue;
      const abs = join(dir, e.name);
      if (e.isDirectory()) walk(abs, depth + 1);
      else if (UI_FILE_RE.test(e.name)) out.push(abs);
    }
  };
  walk(root, 0);
  return out.sort();
}

function detectStacks(root, combined) {
  const pkg = readJson(join(root, "package.json"), {}) ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const stacks = [];
  if (deps.next || deps.react) stacks.push("react");
  if (deps.tailwindcss || /@import\s+["']tailwindcss["']/.test(combined)) stacks.push("tailwind");
  if (deps["@astryxdesign/core"] || ASTRYX_RE.test(combined)) stacks.push("astryx");
  if (deps.vue) stacks.push("vue");
  if (deps.svelte) stacks.push("svelte");
  if (deps.astro) stacks.push("astro");
  if (deps["react-native"] || deps.expo) stacks.push("mobile");
  return stacks.length ? stacks : ["html-css"];
}

function checkContrastTokens(rel, text, findings) {
  const bg = /--(?:color-)?(?:bg|ground|background)\s*:\s*(#[0-9a-f]{3,6})\b/i.exec(text)?.[1];
  const fg = /--(?:color-)?(?:fg|ink|text)\s*:\s*(#[0-9a-f]{3,6})\b/i.exec(text)?.[1];
  if (!bg || !fg) return;
  const ratio = contrastRatio(bg, fg);
  if (ratio < WCAG_BODY_RATIO) {
    findings.push({
      id: "UX-CONTRAST-001",
      severity: "critical",
      pass: "color",
      file: rel,
      line: 1,
      message: `Declared token contrast (${fg} on ${bg}) is ${ratio.toFixed(2)}:1, below WCAG AA 4.5:1.`,
      fix: "Darken or lighten the text/background tokens until contrast is at least 4.5:1.",
    });
  }
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

function checkPatterns(rel, text, patterns, findings) {
  for (const p of patterns) {
    const m = p.regex.exec(text);
    if (!m) continue;
    findings.push({ id: p.id, severity: p.severity, pass: p.pass, file: rel, line: lineOf(text, m.index), message: p.message, fix: p.fix });
  }
}

export function checkDesign(root, { nowIso } = {}) {
  const files = collectFiles(root);
  const contents = files.map((abs) => ({ rel: norm(root, abs), text: readText(abs, "") ?? "" }));
  const combined = contents.map((c) => c.text).join("\n");
  const stacks = detectStacks(root, combined);
  const findings = [];
  const hasAstryx = stacks.includes("astryx");

  for (const { rel, text } of contents) {
    checkPatterns(rel, text, SLOP_PATTERNS, findings);
    checkPatterns(rel, text, A11Y_PATTERNS, findings);
    if (STYLE_FILE_RE.test(rel)) {
      checkContrastTokens(rel, text, findings);
      if (hasAstryx && !text.includes("@layer reset") && UNLAYERED_ELEM_RE.test(text)) {
        findings.push({
          id: "UX-ASTRYX-LAYER",
          severity: "critical",
          pass: "layout",
          file: rel,
          line: 1,
          message: "Unlayered element CSS detected alongside Astryx (silently overrides component layers).",
          fix: "Move html, body, a, heading and list rules inside @layer reset { ... }.",
        });
      }
    }
  }
  if (files.length && MOTION_HINT_RE.test(combined) && !REDUCED_MOTION_RE.test(combined)) {
    findings.push({
      id: "UX-MOTION-PREF",
      severity: "major",
      pass: "motion",
      file: "(project styles)",
      line: 1,
      message: "CSS/UI animations found with no prefers-reduced-motion fallback.",
      fix: "Add @media (prefers-reduced-motion: reduce) rules (or useReducedMotion in React).",
    });
  }

  const critical = findings.filter((f) => f.severity === "critical").length;
  const major = findings.filter((f) => f.severity === "major").length;
  const minor = findings.filter((f) => f.severity === "minor").length;
  const verdict = critical > 0 ? "red" : major > 0 || minor > 0 ? "amber" : "green";
  const checkedAt = nowIso ?? new Date().toISOString();
  return {
    schemaVersion: 1,
    checkedAt,
    date: checkedAt.slice(0, 10),
    verdict,
    stacks,
    filesScanned: files.length,
    findings,
    summary: { critical, major, minor, total: findings.length },
  };
}
