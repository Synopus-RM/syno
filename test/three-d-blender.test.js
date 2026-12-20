// Syno 3D's Blender scripts in real Blender. Needs a Python with the bpy module
// (pip install bpy): set SYNO_BPY_PYTHON to it. Skipped otherwise.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PY = process.env.SYNO_BPY_PYTHON;
const SCRIPT = fileURLToPath(new URL("./blender/clips_check.py", import.meta.url));

test("3D Blender: bone map, idle/talk/wave/point clips and the GLB export work in real Blender", { skip: !PY && "set SYNO_BPY_PYTHON to a Python with bpy" }, () => {
  const r = spawnSync(PY, ["-I", SCRIPT], { encoding: "utf8", timeout: 240000 });
  assert.match(r.stdout, /BLENDER-CHECK-OK/, r.stdout.slice(-1500) + r.stderr.slice(-1500));
});
