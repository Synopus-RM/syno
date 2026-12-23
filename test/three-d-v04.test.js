// Syno 3D v0.4 addendum (PRD S-18.13): Map Anything VRAM/licence guard & CPP 3D Styles docs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { routes } from "../skills/3d/scripts/route.mjs";
import { SOURCES, check, emptyManifest, save } from "../skills/3d/scripts/manifest.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "syno-3dv04-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

test("AC-3D.18 Map Anything reconstruction route is GPU-gated >= 12 GB and non-commercial", () => {
  assert.equal(routes(8192).reconstruct.tool, "blender");
  assert.equal(routes(8192).reconstruct.commercial, true);
  assert.equal(routes(12 * 1024).reconstruct.tool, "map-anything");
  assert.equal(routes(12 * 1024).reconstruct.commercial, false);
  assert.equal(routes(16 * 1024).reconstruct.licence, "CC-BY-NC-4.0");
  // Existing routes untouched.
  assert.equal(routes(8192).shape.model, "tencent/Hunyuan3D-2mini");
  assert.equal(routes(8192).rig.tool, "unirig");
});

test("AC-3D.19 SOURCES includes map-anything and cpp-3d-styles while CC-BY-NC-4.0 stays blocked", () => {
  assert.ok(SOURCES.includes("map-anything"));
  assert.ok(SOURCES.includes("cpp-3d-styles"));
  const root = tmp();
  const m = emptyManifest("NC Test");
  put(root, "scan.glb", "bytes");
  m.assets.push({
    id: "scan",
    kind: "model",
    path: "scan.glb",
    source: "map-anything",
    licence: { id: "CC-BY-NC-4.0", attribution: "Meta Map Anything", accepted: { on: "2026-12-24", note: "Attempted override" } },
    load: "lazy",
    status: "approved",
  });
  save(root, m);
  const res = check(root, m);
  assert.ok(res.problems.some((p) => p.id === "licence:scan" && p.level === "fail"), "CC-BY-NC-4.0 must remain blocked even if accepted flag is set");
});

test("AC-3D.20 & AC-3D.21 CPP 3D Styles reference and PLAYBOOK updates exist", () => {
  const refPath = join(ROOT, "skills/3d/references/cpp-3d-styles.md");
  assert.ok(existsSync(refPath));
  const ref = readFileSync(refPath, "utf8");
  assert.match(ref, /styles\.py find/);
  assert.match(ref, /gov run/);
  assert.match(ref, /Three\.js/);
  assert.match(readFileSync(join(ROOT, "skills/3d/references/licences.md"), "utf8"), /CC-BY-NC-4\.0/);
  assert.match(readFileSync(join(ROOT, "skills/3d/references/generation.md"), "utf8"), /Map Anything/);
});
