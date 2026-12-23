#!/usr/bin/env node
// Syno 3D routes: picks, from the GPU's memory, how each 3D job is done on
// this owner's machine: shape generation, texturing and rigging. Free and
// local first; paid Tripo only as a fallback the owner approves. Pure logic,
// Node standard library only. The VRAM figure comes from the owner's machine:
//
//   nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits
//   node route.mjs <root> --vram 8192 [--gpu "RTX 4060"] [--save]
//
// Figures come from each project's own README (checked 2026-12):
//   Hunyuan3D-2.1: 10 GB shape, 21 GB texture, 29 GB both.
//   Hunyuan3D-2 / 2mini: 6 GB shape, 16 GB shape and texture (--low_vram_mode).
//   UniRig: at least 8 GB for generation.
//   Map Anything: ~12-16 GB+ VRAM (weights are CC-BY-NC-4.0, non-commercial only).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const DEVICE = "3d/device.json";
const GB = 1024;

/** Returns the route for each job for a GPU with `vramMB` of memory (0 = no NVIDIA GPU). */
export function routes(vramMB) {
  const v = Number(vramMB) || 0;
  const shape =
    v >= 29 * GB ? { tool: "hunyuan3d", model: "tencent/Hunyuan3D-2.1", note: "Hunyuan3D 2.1 shape with PBR texture, all local" }
    : v >= 16 * GB ? { tool: "hunyuan3d", model: "tencent/Hunyuan3D-2", subfolder: "hunyuan3d-dit-v2-0-turbo", flags: ["--low_vram_mode", "--enable_flashvdm"], note: "Hunyuan3D 2 turbo shape, local" }
    : v >= 6 * GB ? { tool: "hunyuan3d", model: "tencent/Hunyuan3D-2mini", subfolder: "hunyuan3d-dit-v2-mini-turbo", flags: ["--low_vram_mode", "--enable_flashvdm"], note: "Hunyuan3D 2mini turbo (0.6B) shape, local" }
    : { tool: "tripo", note: "No GPU that can run Hunyuan3D: Tripo image-to-model, after a costed yes" };
  const texture =
    v >= 29 * GB ? { tool: "hunyuan3d", note: "Hunyuan3D 2.1 PBR texture, local" }
    : v >= 16 * GB ? { tool: "hunyuan3d", flags: ["--enable_tex"], note: "Hunyuan3D 2 texture with --low_vram_mode, local" }
    : { tool: "blender", fallback: "tripo", note: "Blender: Poly Haven PBR materials or a projected reference image; Tripo texture_model as the paid fallback" };
  const rig =
    v >= 8 * GB ? { tool: "unirig", fallback: "blender", note: "UniRig skeleton + skin, local (8 GB is its minimum: close other GPU apps)" }
    : { tool: "blender", fallback: "tripo", note: "Blender Rigify with automatic weights, free; Tripo rig as the paid fallback" };
  const clips = { tool: "blender", note: "Idle, talk, wave and point clips keyed in Blender (scripts/blender/clips.py)" };
  const reconstruct =
    v >= 12 * GB
      ? { tool: "map-anything", commercial: false, licence: "CC-BY-NC-4.0", note: "Optional non-commercial local reconstruction only (weights CC-BY-NC-4.0; ~12-16 GB+ VRAM). Commercial sites must use photogrammetry, CAD or Blender." }
      : { tool: "blender", commercial: true, note: "GPU below Map Anything's ~12 GB+ range: use client CAD, photogrammetry or Blender modeling." };
  return { vramMB: v, shape, texture, rig, clips, reconstruct };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (k) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const root = resolve(argv[0] && !argv[0].startsWith("--") ? argv[0] : ".");
  let vram = opt("vram");
  let gpu = opt("gpu") ?? null;
  if (vram === undefined) {
    try {
      ({ vramMB: vram, gpu } = JSON.parse(readFileSync(join(root, DEVICE), "utf8")));
    } catch {
      console.error("Give --vram <MB> (from nvidia-smi), or 0 for no NVIDIA GPU.");
      process.exit(2);
    }
  }
  const r = { gpu, ...routes(vram), checkedOn: new Date().toISOString().slice(0, 10) };
  for (const job of ["shape", "texture", "rig", "clips", "reconstruct"]) console.log(`${job.padEnd(12)} ${r[job].note}`);
  if (argv.includes("--save")) {
    mkdirSync(dirname(join(root, DEVICE)), { recursive: true });
    writeFileSync(join(root, DEVICE), JSON.stringify(r, null, 2) + "\n");
    console.log(`Saved to ${DEVICE}.`);
  }
}
