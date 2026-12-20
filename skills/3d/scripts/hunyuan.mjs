#!/usr/bin/env node
// Hunyuan3D, run on the owner's own GPU: sends an image (or text) to the local
// Hunyuan3D api_server, waits for the model, saves it under 3d/source/generated/
// and records it in 3d/assets.json as a draft under the Tencent Hunyuan 3D
// Community Licence (which the owner must accept before release).
//
// Start the server on the GPU machine first (from the Hunyuan3D-2 repo), e.g. for 8 GB:
//   python api_server.py --host 127.0.0.1 --port 8081 --model_path tencent/Hunyuan3D-2mini
//
//   node hunyuan.mjs status [--server http://127.0.0.1:8081]
//   node hunyuan.mjs generate <root> --id hero --image ref.png [--seed 1234] [--steps 5]
//        [--octree 256] [--guidance 5] [--texture] [--faces 40000] [--server ...] [--timeout 900]
//
// Only loopback and private-network servers are allowed: the image never leaves
// the owner's own machines. Node 18+ standard library (fetch).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { load, save } from "./manifest.mjs";

export const DEFAULT_SERVER = "http://127.0.0.1:8081";

/** True for loopback and private (RFC 1918, link-local, unique-local) hosts only. */
export function isPrivateHost(url) {
  let host;
  try {
    host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  } catch {
    return false;
  }
  if (host === "localhost" || host === "::1" || /^127\./.test(host)) return true;
  if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return true;
  const m = /^172\.(\d+)\./.exec(host);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true;
  return /^f[cd][0-9a-f]{2}:/i.test(host);
}

/** The JSON body api_server.py's /send expects. */
export function requestBody({ imageBase64, text, seed = 1234, steps = 5, octree = 256, guidance = 5, texture = false, faces = 40000 }) {
  if (!imageBase64 && !text) throw new Error("generate needs --image (preferred) or --text");
  return {
    ...(imageBase64 ? { image: imageBase64 } : { text }),
    seed: Number(seed),
    num_inference_steps: Number(steps),
    octree_resolution: Number(octree),
    guidance_scale: Number(guidance),
    texture: Boolean(texture),
    face_count: Number(faces),
    type: "glb",
  };
}

async function call(server, path, init) {
  if (!isPrivateHost(server)) throw new Error(`Refusing ${server}: Hunyuan3D must run on the owner's own machine or private network.`);
  const res = await fetch(new URL(path, server), init);
  if (!res.ok) throw new Error(`Hunyuan3D server answered ${res.status} for ${path}`);
  return res.json();
}

export async function generate(root, opts) {
  const server = opts.server ?? DEFAULT_SERVER;
  if (!opts.id) throw new Error("generate needs --id");
  const imageBase64 = opts.image ? readFileSync(resolve(root, opts.image)).toString("base64") : null;
  const body = requestBody({ ...opts, imageBase64 });
  const { uid } = await call(server, "/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const deadline = Date.now() + Number(opts.timeout ?? 900) * 1000;
  // api_server.py reports "processing" until the file exists, and also forever if the
  // job failed (its errors stay in the server log), so the wait has a deadline.
  for (;;) {
    const s = await call(server, `/status/${uid}`);
    if (s.status === "completed") {
      const out = join(root, "3d", "source", "generated", `${opts.id}-seed${body.seed}.glb`);
      mkdirSync(join(root, "3d", "source", "generated"), { recursive: true });
      writeFileSync(out, Buffer.from(s.model_base64, "base64"));
      record(root, opts.id, relative(root, out), { ...body, image: opts.image ?? null });
      return out;
    }
    if (Date.now() > deadline) throw new Error(`No model after ${opts.timeout ?? 900}s. Check the Hunyuan3D server log (job ${uid}); out-of-memory errors appear there.`);
    await new Promise((r) => setTimeout(r, 3000));
  }
}

function record(root, id, path, params) {
  if (!existsSync(join(root, "3d", "assets.json"))) return;
  const m = load(root);
  const entry = {
    id, kind: "model", path, source: "hunyuan3d", sourceUrl: null,
    licence: { id: "tencent-hunyuan-community", attribution: null, accepted: null },
    load: "lazy", status: "draft", addedOn: new Date().toISOString().slice(0, 10),
    note: `Raw generation (seed ${params.seed}, ${params.num_inference_steps} steps, octree ${params.octree_resolution}${params.texture ? ", textured" : ", untextured"}). Clean up and optimise before review.`,
    generation: { reference: params.image, seed: params.seed },
  };
  const i = m.assets.findIndex((a) => a.id === id);
  if (i >= 0) m.assets[i] = entry;
  else m.assets.push(entry);
  save(root, m);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opts = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) pos.push(argv[i]);
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith("--")) opts[argv[i].slice(2)] = true;
    else opts[argv[i].slice(2)] = argv[++i];
  }
  const run = async () => {
    if (pos[0] === "status") {
      const server = opts.server ?? DEFAULT_SERVER;
      if (!isPrivateHost(server)) throw new Error(`Refusing ${server}: not the owner's machine.`);
      const res = await fetch(new URL("/status/ping", server)).catch(() => null);
      return console.log(res?.ok ? `Hunyuan3D server is up at ${server}.` : `No Hunyuan3D server at ${server}. Start api_server.py on the GPU machine.`);
    }
    if (pos[0] === "generate") {
      const out = await generate(resolve(pos[1] ?? "."), opts);
      return console.log(`Saved ${out}. Recorded as a draft under the Tencent Hunyuan 3D Community Licence.`);
    }
    console.log("Usage: hunyuan.mjs status | generate <root> --id <id> --image <file> [--texture]");
  };
  run().catch((e) => {
    console.error(e.message);
    process.exitCode = 2;
  });
}
