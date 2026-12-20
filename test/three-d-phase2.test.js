// Syno 3D Phase 2: device routes, the local Hunyuan3D client, licence
// inheritance, the Tripo spend guard, the Astryx theme generator, the
// NullMotion storyboard, and the new gates. No GPU, no paid API, no Blender.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../skills/3d/scripts/route.mjs";
import { generate, isPrivateHost, requestBody } from "../skills/3d/scripts/hunyuan.mjs";
import { emptyManifest, load, save } from "../skills/3d/scripts/manifest.mjs";
import { contrast, render, themeInput, warnings } from "../skills/3d/scripts/astryx-theme.mjs";
import { check as checkStoryboard, starter, toNullMotion } from "../skills/3d/scripts/storyboard.mjs";
import { runGates } from "../skills/3d/scripts/gates.mjs";
import { apply, plan } from "../skills/3d/scripts/scaffold.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const S3D = join(ROOT, "skills/3d/scripts");
const tmp = () => mkdtempSync(join(tmpdir(), "syno-3d2-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};
const BRASS = { chosen: "Brass Nocturne", palette: { ground: "#0e0d0b", surface: "#1b1915", ink: "#efe8da", muted: "#9b9384", accent: "#c9a45c" }, type: { display: "Fraunces", text: "Inter", scale: [16, 20, 25] }, radius: 2, motion: { fast: 160, medium: 420, slow: 900 } };

test("3D routes follow the GPU's memory: 8 GB runs 2mini and UniRig locally, textures in Blender", () => {
  const eight = routes(8192);
  assert.equal(eight.shape.model, "tencent/Hunyuan3D-2mini");
  assert.equal(eight.texture.tool, "blender");
  assert.equal(eight.texture.fallback, "tripo");
  assert.equal(eight.rig.tool, "unirig");
  assert.equal(routes(16 * 1024).texture.tool, "hunyuan3d");
  assert.equal(routes(32 * 1024).shape.model, "tencent/Hunyuan3D-2.1");
  const small = routes(4096);
  assert.equal(small.shape.tool, "tripo");
  assert.equal(small.rig.tool, "blender");
  assert.equal(routes(0).shape.tool, "tripo");
});

test("3D Hunyuan3D client: only the owner's own machines, and the body api_server.py expects", () => {
  for (const ok of ["http://127.0.0.1:8081", "http://localhost:8081", "http://192.168.1.20:8081", "http://10.0.0.5", "http://172.20.0.2", "http://[::1]:8081"]) assert.ok(isPrivateHost(ok), ok);
  for (const bad of ["https://example.com", "http://8.8.8.8", "http://172.32.0.1", "not a url"]) assert.ok(!isPrivateHost(bad), bad);
  const body = requestBody({ imageBase64: "AAAA", seed: 7, octree: 256 });
  assert.deepEqual(Object.keys(body).sort(), ["face_count", "guidance_scale", "image", "num_inference_steps", "octree_resolution", "seed", "texture", "type"]);
  assert.equal(body.seed, 7);
  assert.throws(() => requestBody({}), /needs --image/);
});

test("3D Hunyuan3D client saves the model and records it under the Hunyuan licence, pending acceptance", async () => {
  let polls = 0;
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/send") return res.end(JSON.stringify({ uid: "u1", got: JSON.parse(body).seed }));
      polls += 1;
      res.end(JSON.stringify(polls < 2 ? { status: "processing" } : { status: "completed", model_base64: Buffer.from("glTF-bytes").toString("base64") }));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const root = tmp();
  save(root, emptyManifest("T"));
  put(root, "ref.png", Buffer.from([1, 2, 3]));
  try {
    const out = await generate(root, { id: "hero", image: "ref.png", seed: 42, server: `http://127.0.0.1:${server.address().port}`, timeout: 30 });
    assert.equal(readFileSync(out, "utf8"), "glTF-bytes");
    const a = load(root).assets[0];
    assert.equal(a.source, "hunyuan3d");
    assert.equal(a.licence.id, "tencent-hunyuan-community");
    assert.equal(a.status, "draft");
    assert.match(a.path, /3d\/source\/generated\/hero-seed42\.glb$/);
  } finally {
    server.close();
  }
  await assert.rejects(generate(root, { id: "x", image: "ref.png", server: "https://example.com" }), /owner's own machine/);
});

test("3D licence inheritance: a rigged version keeps its source's licence and acceptance", () => {
  const root = tmp();
  const m = emptyManifest("T");
  m.assets.push({ id: "guide", kind: "model", path: "a.glb", source: "hunyuan3d", licence: { id: "tencent-hunyuan-community", attribution: null, accepted: { on: "2026-12-19", note: "India only" } }, load: "lazy", status: "approved" });
  save(root, m);
  put(root, "b.glb", "x");
  execFileSync("node", [join(S3D, "manifest.mjs"), "add", root, "--id", "guide-rigged", "--kind", "model", "--path", "b.glb", "--source", "unirig", "--from", "guide"]);
  const rigged = load(root).assets.find((a) => a.id === "guide-rigged");
  assert.equal(rigged.licence.id, "tencent-hunyuan-community");
  assert.equal(rigged.derivedFrom, "guide");
  assert.equal(rigged.licence.accepted.note, "India only");
  assert.equal(rigged.status, "draft", "a derived file is still reviewed");
});

test("3D Tripo: the job refuses to spend without an approved Tripo spend entry", () => {
  const root = tmp();
  const m = emptyManifest("T");
  m.spend.push({ tool: "tripo", what: "hero", estimate: 30, approvedOn: null }, { tool: "higgsfield", what: "x", estimate: 1, approvedOn: "2026-12-19" }, { tool: "tripo", what: "ok", estimate: 30, approvedOn: "2026-12-19" });
  save(root, m);
  const py = (n) => spawnSync("python3", ["-I", "-c", `import sys; sys.path.insert(0, ${JSON.stringify(S3D)}); import json, tripo_job as t; m = json.load(open(${JSON.stringify(join(root, "3d/assets.json"))})); print(t.approved_spend(m, ${n})["what"])`], { encoding: "utf8" });
  assert.match(py(1).stderr, /no owner approval/);
  assert.match(py(2).stderr, /not Tripo/);
  assert.match(py(9).stderr, /Give --spend N/);
  assert.equal(py(3).stdout.trim(), "ok");
});

test("3D Astryx theme: the direction's palette becomes Astryx tokens, with readable text on the accent", () => {
  const input = themeInput(BRASS);
  assert.equal(input.name, "brass-nocturne");
  assert.deepEqual(input.tokens["--color-accent"], ["#c9a45c", "#c9a45c"]);
  assert.deepEqual(input.tokens["--color-on-accent"], ["#000000", "#000000"], "black reads better than white on brass");
  assert.ok(contrast("#000000", "#c9a45c") > 4.5);
  assert.equal(input.typography.heading.family, "Fraunces");
  assert.deepEqual(input.radius, { base: 2, multiplier: 1 });
  assert.match(render(BRASS), /defineTheme\(/);
  assert.doesNotMatch(render(BRASS), /SYNO-3D-UNSTYLED/);
  assert.equal(warnings(BRASS).length, 0);
  assert.match(warnings({ palette: { ground: "#777777", ink: "#888888", accent: "#000000" } })[0], /4\.5:1/);
  assert.throws(() => themeInput({ palette: { ground: "brass" } }), /palette\.ground/);
});

test("3D storyboard: NullMotion's beat kinds and section range, and timings that add up", () => {
  assert.deepEqual(checkStoryboard(starter("Brass Atelier")), []);
  const bad = { sections: [{ name: "A", seconds: 2, scene: "x", beats: [["sparkle"]] }] };
  const problems = checkStoryboard(bad).join(" ");
  assert.match(problems, /3 to 8 sections/);
  assert.match(problems, /not a NullMotion beat kind/);
  const nm = toNullMotion(starter("Brass Atelier"), BRASS);
  assert.equal(nm.duration, 14);
  assert.deepEqual(nm.sections.map((s) => s.end), [3, 7, 11, 14]);
  assert.equal(nm.catalog.segments.length, 4);
  assert.equal(nm.draft.palette.accent, "#c9a45c");
  assert.match(nm.id, /^[0-9a-f]{12}$/);
});

test("3D storyboard export merges into a NullMotion library without dropping other references", () => {
  const root = tmp();
  const nmDir = tmp();
  put(nmDir, "server.js", "// NullMotion");
  put(nmDir, "public/references/catalog.json", JSON.stringify({ references: [{ id: "other", name: "Other" }] }));
  execFileSync("node", [join(S3D, "storyboard.mjs"), "init", root]);
  const out = execFileSync("node", [join(S3D, "storyboard.mjs"), "export", root, "--nullmotion", nmDir], { encoding: "utf8" });
  assert.match(out, /ffmpeg -y -f lavfi/);
  const catalog = JSON.parse(readFileSync(join(nmDir, "public/references/catalog.json"), "utf8"));
  assert.deepEqual(catalog.references.map((r) => r.id).slice(1), ["other"]);
  const id = catalog.references[0].id;
  assert.equal(JSON.parse(readFileSync(join(nmDir, "public/references/sections.json"), "utf8"))[id].length, 4);
  assert.ok(JSON.parse(readFileSync(join(nmDir, "public/references/drafts.json"), "utf8")).drafts[id]);
  execFileSync("node", [join(S3D, "storyboard.mjs"), "approve", root, "--note", "Looks right"]);
  assert.ok(JSON.parse(readFileSync(join(root, "3d/storyboard.json"), "utf8")).approvedOn);
});

test("3D gates: a stock Astryx theme fails, an unapproved storyboard fails, a missing one warns", () => {
  const root = tmp();
  apply(plan(root, { name: "Brass Atelier" }));
  let items = runGates(root).items;
  assert.equal(items.find((i) => i.id === "motion:storyboard")?.level, "warn");
  assert.ok(items.some((i) => i.id === "design:unstyled" && /astryx-theme\.ts/.test(i.text)), "the placeholder theme is still the starter");
  put(root, "3d/storyboard.json", JSON.stringify({ sections: [], approvedOn: null }));
  put(root, "site/app/astryx.css", '@import "@astryxdesign/theme-matcha/theme.css";\n');
  items = runGates(root).items;
  assert.equal(items.find((i) => i.id === "motion:storyboard")?.level, "fail");
  assert.ok(items.some((i) => i.id === "design:stock-theme"));
});

test("3D starter: the scene falls back to the poster on failure, and Astryx sits under the site's own rules", () => {
  const t = (f) => readFileSync(join(ROOT, "skills/3d/templates/site", f), "utf8");
  assert.match(t("components/SceneGate.tsx"), /<SceneBoundary fallback=\{<Fallback \/>\}>/);
  assert.match(t("components/SceneBoundary.tsx"), /getDerivedStateFromError/);
  assert.match(t("app/globals.css"), /@layer reset \{/);
  assert.doesNotMatch(t("app/astryx.css").replace(/\/\*[\s\S]*?\*\//g, ""), /theme-/);
  assert.match(t("app/layout.tsx"), /<Providers>/);
  assert.ok(existsSync(join(ROOT, "skills/3d/templates/site/theme/astryx-theme.ts")));
  assert.match(JSON.parse(t("package.json")).dependencies["@astryxdesign/core"], /./);
});
