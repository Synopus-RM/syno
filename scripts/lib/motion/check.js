// Pure static Motion Website checker (PRD S-21). Reuses Syno 3D storyboard validator.
// Zero process or network calls.
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { readJson, readText } from "../fsutil.js";
import { check as checkStoryboard } from "../../../skills/3d/scripts/storyboard.mjs";
import {
  CDN_EMBED_RE,
  ENGINE_DETECTORS,
  ERROR_BOUNDARY_RE,
  FREE_WATERMARK_ENGINES,
  LAYOUT_THRASH_RE,
  MAX_DPR,
  MAX_WEBGL_CONTEXTS,
  MOTION_FILE_RE,
  PAUSE_GUARD_RE,
  REDUCED_MOTION_RE,
  SAVEDATA_POSTER_RE,
  UNCAPPED_DPR_RE,
} from "./rules.js";

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "out", ".syno", "coverage"]);
const norm = (root, abs) => relative(root, abs).replace(/\\/g, "/");
const lineOf = (text, index) => text.slice(0, index).split("\n").length;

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
      else if (MOTION_FILE_RE.test(e.name)) out.push(abs);
    }
  };
  walk(root, 0);
  return out.sort();
}

function checkManifest(root, findings) {
  const path = join(root, "motion/assets.json");
  if (!existsSync(path)) return false;
  const manifest = readJson(path, { assets: [] }) ?? { assets: [] };
  for (const a of manifest.assets ?? []) {
    const engine = String(a.engine ?? "").toLowerCase();
    const isFreeWatermarked = FREE_WATERMARK_ENGINES.has(engine) && (a.tier === "free" || a.watermarkFree === false);
    if (isFreeWatermarked) {
      findings.push({
        id: `MW-WM-${a.id}`,
        severity: "critical",
        file: "motion/assets.json",
        line: 1,
        message: `${engine} asset "${a.id}" uses a free/watermarked export tier.`,
        fix: `Upgrade to a paid watermark-free ${engine} plan, replace with self-authored SVG/Three.js, or record an owner override.`,
      });
    }
    if (a.hosted === "cdn" && FREE_WATERMARK_ENGINES.has(engine)) {
      findings.push({
        id: `MW-CDN-${a.id}`,
        severity: "major",
        file: "motion/assets.json",
        line: 1,
        message: `${engine} asset "${a.id}" is CDN-hosted rather than self-hosted.`,
        fix: "Self-host .riv / .wasm / .splinecode assets inside public/ with recorded licence terms.",
      });
    }
    if (FREE_WATERMARK_ENGINES.has(engine) && !a.licence) {
      findings.push({
        id: `MW-LIC-${a.id}`,
        severity: "critical",
        file: "motion/assets.json",
        line: 1,
        message: `${engine} asset "${a.id}" has no recorded licence.`,
        fix: "Record the exact plan/licence (e.g., rive-paid, spline-hobby) in motion/assets.json.",
      });
    }
  }
  return true;
}

export function findStoryboard(root) {
  for (const rel of ["motion/storyboard.json", "3d/storyboard.json"]) {
    if (existsSync(join(root, rel))) return rel;
  }
  return null;
}

function checkCodeFiles(contents, findings) {
  let webglContexts = 0;
  for (const { rel, text } of contents) {
    const lt = LAYOUT_THRASH_RE.exec(text);
    if (lt) {
      findings.push({ id: "MW-PERF-LAYOUT", severity: "major", file: rel, line: lineOf(text, lt.index), message: "Animation/transition targets a layout-thrashing property (top/left/width/height/margin/padding).", fix: "Animate transform, opacity or clip-path instead." });
    }
    const dpr = UNCAPPED_DPR_RE.exec(text);
    if (dpr) {
      findings.push({ id: "MW-PERF-DPR", severity: "major", file: rel, line: lineOf(text, dpr.index), message: `Pixel ratio appears uncapped or above ${MAX_DPR}.`, fix: `Cap DPR with Math.min(window.devicePixelRatio, ${MAX_DPR}) or dpr={[1, ${MAX_DPR}]}.` });
    }
    const cdn = CDN_EMBED_RE.exec(text);
    if (cdn) {
      findings.push({ id: "MW-CDN-URL", severity: "major", file: rel, line: lineOf(text, cdn.index), message: "Remote CDN .riv or .splinecode URL detected.", fix: "Self-host motion assets under public/ to guarantee availability and control versions." });
    }
    webglContexts += (text.match(/<Canvas\b|<ShaderGradient\b|getContext\(\s*["']webgl2?["']\)/g) ?? []).length;
  }
  if (webglContexts > MAX_WEBGL_CONTEXTS) {
    findings.push({ id: "MW-PERF-WEBGL", severity: "major", file: "(project)", line: 1, message: `${webglContexts} WebGL contexts found (budget is <= ${MAX_WEBGL_CONTEXTS} simultaneous).`, fix: "Merge scenes or lazy-mount/unmount off-screen canvases with IntersectionObserver." });
  }
}

export function checkMotion(root, { nowIso } = {}) {
  const files = collectFiles(root);
  const contents = files.map((abs) => ({ rel: norm(root, abs), text: readText(abs, "") ?? "" }));
  const combined = contents.map((c) => c.text).join("\n");
  const enginesDetected = ENGINE_DETECTORS.filter(([, re]) => re.test(combined)).map(([name]) => name);
  const findings = [];

  checkCodeFiles(contents, findings);
  checkManifest(root, findings);

  const hasMotion = enginesDetected.length > 0 || /requestAnimationFrame\b|@keyframes\b/.test(combined);
  if (hasMotion && !REDUCED_MOTION_RE.test(combined)) {
    findings.push({ id: "MW-A11Y-REDUCED", severity: "critical", file: "(project)", line: 1, message: "Motion/animation code found with no prefers-reduced-motion fallback.", fix: "Respect prefers-reduced-motion: reduce on every scroll, CSS, JS, shader, Rive and Spline effect." });
  }
  const hasHeavyLoop = enginesDetected.some((e) => ["webgl", "shader-gradient", "rive", "spline"].includes(e)) || /requestAnimationFrame\b/.test(combined);
  if (hasHeavyLoop && !PAUSE_GUARD_RE.test(combined)) {
    findings.push({ id: "MW-PERF-PAUSE", severity: "major", file: "(project)", line: 1, message: "Continuous canvas/shader/rAF loop lacks IntersectionObserver or visibility pause.", fix: "Pause loops off-screen and on hidden tabs (or use frameloop=\"demand\")." });
  }
  if (enginesDetected.some((e) => ["webgl", "shader-gradient", "spline"].includes(e))) {
    if (!ERROR_BOUNDARY_RE.test(combined)) {
      findings.push({ id: "MW-FALLBACK-001", severity: "major", file: "(project)", line: 1, message: "WebGL/Spline scene lacks an ErrorBoundary or webglcontextlost handler.", fix: "Wrap scenes in an error boundary and fall back to a static poster image." });
    }
    if (!SAVEDATA_POSTER_RE.test(combined)) {
      findings.push({ id: "MW-FALLBACK-SAVEDATA", severity: "minor", file: "(project)", line: 1, message: "No saveData or static poster fallback hint detected for WebGL/Spline.", fix: "Show a static poster image when navigator.connection.saveData is true or WebGL is unavailable." });
    }
  }

  const sbRel = findStoryboard(root);
  let storyboard = { path: sbRel, approved: false };
  if (sbRel) {
    const sb = readJson(join(root, sbRel), null);
    const sbProblems = checkStoryboard(sb);
    storyboard = { path: sbRel, approved: Boolean(sb?.approvedOn), problems: sbProblems };
    if (!sb?.approvedOn) {
      findings.push({ id: "MW-SB-UNAPPROVED", severity: "critical", file: sbRel, line: 1, message: "Motion storyboard exists without owner approval.", fix: "Preview in NullMotion (or review as markdown table) and approve with storyboard.mjs approve." });
    }
    for (const p of sbProblems) {
      findings.push({ id: "MW-SB-INVALID", severity: "major", file: sbRel, line: 1, message: p, fix: "Fix the storyboard sections (3 to 8 sections, 1 to 2 valid NullMotion beats each)." });
    }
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
    enginesDetected,
    storyboard,
    filesScanned: files.length,
    findings,
    summary: { critical, major, minor, total: findings.length },
  };
}
