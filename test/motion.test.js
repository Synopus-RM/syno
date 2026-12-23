// Syno Motion Web (PRD S-21): engine checks, budgets, watermarks, storyboard reuse, Sigma gate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkMotion } from "../scripts/lib/motion/check.js";
import { REPORT_PATH, gateItems } from "../scripts/lib/motion/cli.js";
import { starter } from "../skills/3d/scripts/storyboard.mjs";

const tmp = () => mkdtempSync(join(tmpdir(), "syno-motion-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

test("AC-MW.3 flags reduced-motion, layout thrash, uncapped DPR, WebGL count, pause guard, fallback, CDN and free watermarks", () => {
  const root = tmp();
  put(root, "src/anim.css", ".box { transition: width 300ms ease; }");
  put(root, "src/Hero.tsx", [
    'import { Canvas } from "@react-three/fiber";',
    'import { ShaderGradient } from "shadergradient";',
    'import { useRive } from "@rive-app/react-canvas";',
    'const r = "https://cdn.example.com/demo.riv";',
    'const renderer = { setPixelRatio: (x: number) => x }; renderer.setPixelRatio(window.devicePixelRatio);',
    'export const Hero = () => <><Canvas /><Canvas /><ShaderGradient /></>;',
  ].join("\n"));
  put(root, "motion/assets.json", JSON.stringify({
    version: 1,
    assets: [
      { id: "hero-spline", engine: "spline", tier: "free", hosted: "cdn", watermarkFree: false },
      { id: "badge-rive", engine: "rive", tier: "paid", hosted: "self", watermarkFree: true, licence: "rive-paid" },
    ],
  }));
  put(root, "motion/storyboard.json", JSON.stringify(starter("Motion Site")));

  const r = checkMotion(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "red");
  const ids = new Set(r.findings.map((f) => f.id));
  for (const expected of ["MW-PERF-LAYOUT", "MW-PERF-DPR", "MW-CDN-URL", "MW-PERF-WEBGL", "MW-A11Y-REDUCED", "MW-PERF-PAUSE", "MW-FALLBACK-001", "MW-FALLBACK-SAVEDATA", "MW-WM-hero-spline", "MW-CDN-hero-spline", "MW-LIC-hero-spline", "MW-SB-UNAPPROVED"]) {
    assert.ok(ids.has(expected), `missing ${expected}`);
  }
});

test("AC-MW.2 & AC-MW.3 clean self-hosted motion site with approved storyboard passes green", () => {
  const root = tmp();
  const sb = { ...starter("Calm Motion"), approvedOn: "2026-12-24" };
  put(root, "motion/storyboard.json", JSON.stringify(sb));
  put(root, "motion/assets.json", JSON.stringify({
    version: 1,
    assets: [{ id: "icon-rive", engine: "rive", tier: "paid", hosted: "self", watermarkFree: true, licence: "rive-paid" }],
  }));
  put(root, "src/Hero.tsx", [
    'import { useReducedMotion } from "motion/react";',
    'import { Canvas } from "@react-three/fiber";',
    'export function Hero() {',
    '  const reduced = useReducedMotion();',
    '  const fallback = <img src="/poster.webp" alt="Hero poster" />;',
    '  if (reduced) return fallback;',
    '  return <ErrorBoundary fallback={fallback}><Canvas dpr={[1, 2]} frameloop="demand" /></ErrorBoundary>;',
    '}',
  ].join("\n"));
  const r = checkMotion(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "green");
  assert.equal(r.storyboard.approved, true);
  assert.equal(r.summary.total, 0);
});

test("AC-MW.4 gateItems returns not-run or critical blockers on release only", () => {
  const root = tmp();
  assert.equal(gateItems(root, "release")[0].id, "motion:not-run");
  assert.deepEqual(gateItems(root, "done"), []);
  put(root, REPORT_PATH, JSON.stringify({
    findings: [
      { id: "MW-WM-hero", severity: "critical", message: "Free watermarked Spline export." },
      { id: "MW-FALLBACK-SAVEDATA", severity: "minor", message: "Add poster." },
    ],
  }));
  const items = gateItems(root, "release");
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "motion:MW-WM-hero");
});
