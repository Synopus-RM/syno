// Syno 3D (Phase 1): asset manifest and licences, GLB inspection, the site
// gates (credit, art direction, keys, compression), scaffolding, Poly Haven
// file picking, and the Sigma release-gate hook. No network, GPU or Blender.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { check, emptyManifest, licenceVerdict, save, load } from "../skills/3d/scripts/manifest.mjs";
import { inspectModel } from "../skills/3d/scripts/glb.mjs";
import { FOOTER_TEXT, RECORD, hasCredit, runGates } from "../skills/3d/scripts/gates.mjs";
import { apply, plan } from "../skills/3d/scripts/scaffold.mjs";
import { pickFiles } from "../skills/3d/scripts/polyhaven.mjs";
import { threeDItems } from "../scripts/lib/sigma/gate.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "syno-3d-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

/** A minimal valid GLB whose JSON chunk is `json`. */
function glb(json) {
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + text.length, 8);
  header.writeUInt32LE(text.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  return Buffer.concat([header, text]);
}

const asset = (over = {}) => ({ id: "a", kind: "hdri", path: "site/public/3d/a.hdr", source: "polyhaven", licence: { id: "CC0-1.0", attribution: null, accepted: null }, load: "lazy", status: "approved", ...over });

test("3D licences: CC0 passes, non-commercial and unknown block, conditional needs the owner, attribution must be recorded", () => {
  assert.equal(licenceVerdict(asset()).verdict, "ok");
  assert.equal(licenceVerdict(asset({ licence: { id: "CC-BY-NC-4.0" } })).verdict, "blocked");
  assert.equal(licenceVerdict(asset({ licence: { id: "made-up" } })).verdict, "blocked");
  assert.equal(licenceVerdict(asset({ licence: { id: "elevenlabs-free" } })).verdict, "blocked");
  assert.equal(licenceVerdict(asset({ licence: { id: "tencent-hunyuan-community" } })).verdict, "needs-acceptance");
  assert.equal(licenceVerdict(asset({ licence: { id: "tencent-hunyuan-community", accepted: { on: "2026-12-18", note: "India only" } } })).verdict, "ok");
  assert.equal(licenceVerdict(asset({ licence: { id: "CC-BY-4.0", attribution: null } })).verdict, "blocked");
  assert.equal(licenceVerdict(asset({ licence: { id: "CC-BY-4.0", attribution: "Model by X, CC BY 4.0" } })).verdict, "ok");
});

test("3D manifest check: unapproved assets, missing files, the 5 MB first-load budget and unapproved spend all fail", () => {
  const root = tmp();
  put(root, "site/public/3d/a.hdr", Buffer.alloc(10));
  put(root, "site/public/3d/big.glb", Buffer.alloc(6 * 1024 * 1024));
  const m = emptyManifest("T");
  m.assets.push(asset(), asset({ id: "b", status: "draft" }), asset({ id: "c", path: "nope.glb" }), asset({ id: "big", kind: "model", path: "site/public/3d/big.glb", load: "initial" }));
  m.spend.push({ tool: "tripo", what: "hero", estimate: 300, approvedOn: null });
  save(root, m);
  const ids = check(root).problems.map((p) => p.id);
  assert.ok(ids.includes("review:b"));
  assert.ok(ids.includes("asset:c:missing"));
  assert.ok(ids.includes("budget:first-load"));
  assert.ok(ids.includes("spend:1"));
  assert.ok(!ids.some((i) => i.endsWith(":a") || i.startsWith("asset:a")));
});

test("3D GLB inspection reads compression, texture formats, triangles and skins", () => {
  const root = tmp();
  const file = join(root, "m.glb");
  writeFileSync(file, glb({ asset: { version: "2.0" }, extensionsUsed: ["KHR_draco_mesh_compression"], images: [{ mimeType: "image/webp" }], accessors: [{ count: 300 }], meshes: [{ primitives: [{ indices: 0, attributes: {} }] }], skins: [{}] }));
  const info = inspectModel(file);
  assert.equal(info.compressedGeometry, true);
  assert.equal(info.lightTextures, true);
  assert.equal(info.triangles, 100);
  assert.equal(info.skins, 1);
  writeFileSync(file, glb({ asset: { version: "2.0" }, images: [{ mimeType: "image/png" }] }));
  assert.equal(inspectModel(file).compressedGeometry, false);
  assert.equal(inspectModel(file).lightTextures, false);
});

test("3D credit: the visible, linked words count; a comment or a changed link does not", () => {
  const footer = readFileSync(join(ROOT, "skills/3d/templates/site/components/Footer.tsx"), "utf8");
  assert.ok(hasCredit(footer), "the starter footer passes");
  assert.ok(!hasCredit(footer.replace("akmosolutions.com", "example.com")));
  assert.ok(!hasCredit(`// ${FOOTER_TEXT} https://akmosolutions.com\nexport const X = 1;`));
  assert.ok(!hasCredit(footer.replace("Private Limited", "Pvt Ltd")));
});

function scaffolded() {
  const root = tmp();
  apply(plan(root, { name: "Brass Atelier", lang: "ta", description: "A watch showroom" }));
  return root;
}

test("3D scaffold fills the starter, writes the AGENTS.md section once, and never overwrites", () => {
  const root = scaffolded();
  assert.match(readFileSync(join(root, "site/package.json"), "utf8"), /"name": "brass-atelier"/);
  assert.match(readFileSync(join(root, "site/app/layout.tsx"), "utf8"), /lang="ta"/);
  assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /3d\/PLAYBOOK\.md/);
  assert.ok(load(root).assets);
  const again = plan(root, { name: "Brass Atelier" });
  assert.ok(again.every((s) => s.action === "keep"), "a second run changes nothing");
  assert.match(readFileSync(join(root, ".gitignore"), "utf8"), /^\.env$/m);
});

test("3D gates fail an unstyled starter with no direction, and pass once the work is done", () => {
  const root = scaffolded();
  let ids = runGates(root).items.map((i) => i.id);
  assert.ok(ids.includes("design:unstyled"));
  assert.ok(ids.includes("design:direction"));
  assert.ok(!ids.includes("footer:credit"), "the starter credit passes");
  assert.ok(!ids.includes("security:env-ignored"));

  put(root, "site/app/globals.css", ":root { --ink: #efe8da; }\n");
  put(root, "site/theme/astryx-theme.ts", 'import { defineTheme } from "@astryxdesign/core/theme";\nexport const siteTheme = defineTheme({ name: "brass" });\n');
  put(root, "3d/storyboard.json", JSON.stringify({ title: "B", approvedOn: "2026-12-19", sections: [] }));
  put(root, "3d/direction.json", JSON.stringify({ chosen: "Brass Nocturne" }));
  put(root, "site/public/3d/models/hero.glb", glb({ asset: { version: "2.0" }, extensionsUsed: ["EXT_meshopt_compression"] }));
  put(root, "site/public/3d/poster.webp", Buffer.alloc(100));
  const m = load(root);
  m.assets.push(asset({ id: "hero", kind: "model", path: "site/public/3d/models/hero.glb", source: "blender", licence: { id: "owner" }, load: "initial" }));
  m.assets.push(asset({ id: "poster", kind: "image", path: "site/public/3d/poster.webp", source: "blender", licence: { id: "owner" }, load: "initial" }));
  save(root, m);
  const r = runGates(root);
  assert.equal(r.status, "pass", JSON.stringify(r.items));
});

test("3D gates catch a removed credit, a public key, an uncompressed first-load model and an unrecorded file", () => {
  const root = scaffolded();
  put(root, "site/components/Footer.tsx", "export function Footer() { return <footer>Made with care</footer>; }\n");
  put(root, "site/components/Voice.tsx", '"use client";\nconst k = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;\n');
  put(root, "site/public/3d/models/raw.glb", glb({ asset: { version: "2.0" } }));
  const ids = runGates(root).items.map((i) => i.id);
  assert.ok(ids.includes("footer:credit"));
  assert.ok(ids.includes("security:keys"));
  assert.ok(ids.includes("model:site/public/3d/models/raw.glb:unrecorded"));
  assert.ok(ids.some((i) => i.endsWith(":geometry")));
});

test("3D Poly Haven picks the right files for HDRIs, glTF models and texture maps", () => {
  const files = {
    hdri: { "1k": { hdr: { url: "https://dl/x_1k.hdr" } } },
    gltf: { "1k": { gltf: { url: "https://dl/x_1k.gltf", include: { "textures/x_diff_1k.jpg": { url: "https://dl/t.jpg" } } } } },
    Diffuse: { "1k": { jpg: { url: "https://dl/x_diff_1k.jpg" } } },
    nor_gl: { "1k": { jpg: { url: "https://dl/x_nor_gl_1k.jpg" } } },
  };
  assert.deepEqual(pickFiles("hdris", files).map((f) => f.rel), ["x_1k.hdr"]);
  assert.deepEqual(pickFiles("models", files).map((f) => f.rel), ["x_1k.gltf", "textures/x_diff_1k.jpg"]);
  assert.deepEqual(pickFiles("textures", files).map((f) => f.rel), ["x_diff_1k.jpg", "x_nor_gl_1k.jpg"]);
  assert.throws(() => pickFiles("hdris", files, { res: "8k" }), /No 8k hdr/);
});

test("3D Sigma: the release gate asks for a 3D check, lists its failures, and notices stale results", () => {
  const root = scaffolded();
  assert.deepEqual(threeDItems(root).map((i) => i.id), ["3d:not-run"]);
  const r = runGates(root);
  put(root, RECORD, JSON.stringify(r));
  const ids = threeDItems(root).map((i) => i.id);
  assert.ok(ids.includes("3d:design:unstyled"));
  assert.ok(!ids.includes("3d:stale"));
  const future = new Date(Date.now() + 60_000);
  utimesSync(join(root, "3d/assets.json"), future, future);
  assert.ok(threeDItems(root).some((i) => i.id === "3d:stale"));
});

test("3D skills and command name the gates, the Governor and the locked credit", () => {
  const skill = readFileSync(join(ROOT, "skills/3d/SKILL.md"), "utf8");
  for (const gate of ["brief sign-off", "paid spend", "asset review", "pre-deploy QC"]) assert.ok(skill.includes(gate), gate);
  assert.match(skill, /gov run/);
  assert.match(skill, /Designed & Developed by Akmo Solutions Private Limited/);
  assert.match(readFileSync(join(ROOT, "skills/3d/PLAYBOOK.md"), "utf8"), /Any coding agent/);
  assert.match(readFileSync(join(ROOT, "commands/3d.md"), "utf8"), /only after a yes/);
});
