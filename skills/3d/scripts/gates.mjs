#!/usr/bin/env node
// Syno 3D gates: the checks a 3D website must pass before it ships. Each
// failing item has an id, so Syno Sigma can show it and the owner can override
// exactly that item with a reason. Node standard library only.
//
//   node gates.mjs <project root> [--site site] [--json] [--record]
//
// --record writes the result to .syno/reports/3d/gates.json, which Syno Sigma's
// release gate reads. Exit code 1 when any check fails.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectModel } from "./glb.mjs";
import { MANIFEST, check as checkManifest, load, mb } from "./manifest.mjs";

export const RECORD = ".syno/reports/3d/gates.json";
export const FOOTER_TEXT = "Designed & Developed by Akmo Solutions Private Limited";
export const UNSTYLED_MARK = "SYNO-3D-UNSTYLED";
const SOURCE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".css", ".html", ".astro", ".vue", ".svelte"]);
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "out", ".vercel", ".turbo"]);

function walk(dir, keep = () => true) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : walk(join(dir, e.name), keep);
    const p = join(dir, e.name);
    return keep(p) ? [p] : [];
  });
}

const read = (p) => readFileSync(p, "utf8");

/** Source with comments removed, so a credit hidden in a comment does not count. */
export const stripComments = (s) => s.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/<!--[\s\S]*?-->/g, " ");

/** The words a visitor would read: JSX spacing, entities and tags flattened. */
export const visibleText = (s) =>
  stripComments(s).replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\{\s*["'`]\s*["'`]\s*\}/g, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

/** True when one file shows the credit and links the company name to akmosolutions.com. */
export const hasCredit = (s) => visibleText(s).includes(FOOTER_TEXT) && /href=\{?["'`]https?:\/\/(www\.)?akmosolutions\.com\/?["'`]/.test(stripComments(s));

/** Runs every gate. Returns { status, items: [{id, level, text}], facts }. */
export function runGates(root, { site = "site" } = {}) {
  const siteDir = resolve(root, site);
  const items = [];
  const facts = {};
  const add = (id, level, text) => items.push({ id, level, text });

  // 1. The asset manifest: approval, licences, first-load budget, paid spend.
  if (!existsSync(join(root, MANIFEST))) add("manifest:missing", "fail", `There is no ${MANIFEST}. Every asset needs a record.`);
  else {
    const r = checkManifest(root);
    facts.firstLoad = mb(r.firstLoadBytes);
    facts.spend = r.spendTotal;
    items.push(...r.problems);
  }

  if (!existsSync(siteDir)) {
    add("site:missing", "fail", `There is no site folder at ${site}/.`);
    return finish(items, facts);
  }
  const sources = walk(siteDir, (p) => SOURCE_EXT.has(extname(p)) && !p.includes(`${join("public", "3d")}`));
  const text = sources.map((p) => ({ p, s: read(p) }));

  // 2. The locked credit footer.
  const footer = text.find(({ s }) => hasCredit(s));
  if (!footer) add("footer:credit", "fail", `The site must show "${FOOTER_TEXT}" linked to https://akmosolutions.com. It is missing or unlinked.`);

  // 3. Art direction applied: the starter's unstyled marker must be gone.
  const unstyled = text.filter(({ s }) => s.includes(UNSTYLED_MARK)).map(({ p }) => relative(root, p));
  if (unstyled.length) add("design:unstyled", "fail", `The starter look is still in place (${unstyled.join(", ")}). Apply the chosen art direction; starters never ship as they are.`);
  if (!existsSync(join(root, "3d", "direction.json"))) add("design:direction", "fail", "No art direction was chosen and recorded in 3d/direction.json.");
  const stock = text.filter(({ s }) => /["']@astryxdesign\/theme-[a-z0-9-]+/.test(stripComments(s))).map(({ p }) => relative(root, p));
  if (stock.length) add("design:stock-theme", "fail", `A stock Astryx theme is imported (${stock.join(", ")}). Generate the project's own theme with astryx-theme.mjs.`);

  // 3b. The motion storyboard (previewed in NullMotion) is approved before the build ships.
  const storyboard = join(root, "3d", "storyboard.json");
  if (!existsSync(storyboard)) add("motion:storyboard", "warn", "No motion storyboard (3d/storyboard.json). Plan each section's move and have the owner approve it.");
  else {
    let sb = null;
    try {
      sb = JSON.parse(read(storyboard));
    } catch {}
    if (!sb?.approvedOn) add("motion:storyboard", "fail", "The motion storyboard hasn't been approved by the owner (storyboard.mjs approve).");
  }

  // 4. Secrets stay on the server.
  const leaky = [];
  for (const { p, s } of text) {
    const rel = relative(siteDir, p);
    const serverOnly = /(^|[\\/])api[\\/]|route\.(t|j)s$|\.server\./.test(rel);
    for (const m of s.matchAll(/NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN)[A-Z0-9_]*/g)) leaky.push(`${rel}: ${m[0]}`);
    if (!serverOnly && /process\.env\.(?!NEXT_PUBLIC_|NODE_ENV)[A-Z]/.test(s) && /["']use client["']/.test(s)) leaky.push(`${rel}: reads a server env var in a client component`);
    for (const m of s.matchAll(/\b(sk_[A-Za-z0-9]{20,}|tsk_[A-Za-z0-9_-]{20,})\b/g)) leaky.push(`${rel}: a literal key (${m[0].slice(0, 6)}…)`);
  }
  if (leaky.length) add("security:keys", "fail", `API keys could reach the browser: ${leaky.join("; ")}. Call paid services through a server route.`);
  const gitignore = [join(siteDir, ".gitignore"), join(root, ".gitignore")].filter(existsSync).map(read).join("\n");
  if (!/^\.env(\*|\.local|\b)/m.test(gitignore)) add("security:env-ignored", "fail", "The .env files are not in .gitignore, so keys could be committed.");

  // 5. Models are web-ready: compressed geometry, light textures.
  const models = walk(join(siteDir, "public"), (p) => /\.(glb|gltf)$/i.test(p));
  const manifest = existsSync(join(root, MANIFEST)) ? load(root) : { assets: [] };
  const loadOf = (p) => manifest.assets.find((a) => resolve(root, a.path) === p)?.load ?? "lazy";
  facts.models = models.length;
  for (const p of models) {
    const rel = relative(root, p);
    let info;
    try {
      info = inspectModel(p);
    } catch (e) {
      add(`model:${rel}:unreadable`, "fail", `${rel} could not be read: ${e.message}`);
      continue;
    }
    const initial = loadOf(p) === "initial";
    if (!info.compressedGeometry) add(`model:${rel}:geometry`, initial ? "fail" : "warn", `${rel} has no Draco or Meshopt compression. Run the optimise step.`);
    if (!info.lightTextures) add(`model:${rel}:textures`, "warn", `${rel} has PNG or JPEG textures. Convert them to KTX2 (or WebP when KTX tools are missing).`);
    const stray = !manifest.assets.some((a) => resolve(root, a.path) === p);
    if (stray) add(`model:${rel}:unrecorded`, "fail", `${rel} is not in ${MANIFEST}, so its licence is unknown.`);
  }

  // 6. A 2D fallback for low-end phones and no-WebGL browsers.
  const poster = walk(join(siteDir, "public", "3d"), (p) => /poster\.(avif|webp|jpe?g|png)$/i.test(p));
  if (!poster.length) add("fallback:poster", "warn", "No public/3d/poster image for low-end phones and browsers without WebGL.");

  // 7. Built output size, when a build exists (an upper bound on first-load JavaScript).
  const built = join(siteDir, ".next", "static");
  if (existsSync(built)) {
    const js = walk(built, (p) => /\.(js|css)$/.test(p)).reduce((s, p) => s + statSync(p).size, 0);
    facts.staticJsCss = mb(js);
    if (js > 3 * 1024 * 1024) add("budget:js", "warn", `Static JavaScript and CSS total ${mb(js)}. Split the 3D scene out with dynamic import.`);
  }
  return finish(items, facts);
}

function finish(items, facts) {
  const failing = items.filter((i) => i.level === "fail");
  return { status: failing.length ? "fail" : "pass", checkedOn: new Date().toISOString(), facts, items };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const root = resolve(argv.find((a) => !a.startsWith("--")) ?? ".");
  const siteFlag = argv.indexOf("--site");
  const r = runGates(root, { site: siteFlag >= 0 ? argv[siteFlag + 1] : "site" });
  if (argv.includes("--record")) {
    const out = join(root, RECORD);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(r, null, 2) + "\n");
  }
  if (argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`3D gates: ${r.status === "pass" ? "PASS" : "FAIL"}  ${Object.entries(r.facts).map(([k, v]) => `${k} ${v}`).join(" · ")}`);
    for (const i of r.items) console.log(`${i.level.toUpperCase().padEnd(5)} ${i.text} [${i.id}]`);
  }
  process.exitCode = r.status === "pass" ? 0 : 1;
}
