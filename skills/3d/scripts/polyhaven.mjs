#!/usr/bin/env node
// Poly Haven (polyhaven.com): free CC0 HDRIs, PBR textures and models, through
// its public API (api.polyhaven.com). Downloads into the site's public/3d
// folder and records each asset in 3d/assets.json with its CC0 licence, so the
// licence gate knows where it came from. Node 18+ standard library (fetch).
//
//   node polyhaven.mjs search <hdris|textures|models> [--q studio] [--cat indoor] [--limit 20]
//   node polyhaven.mjs get <root> <asset id> [--res 1k|2k|4k] [--format hdr|exr|jpg|png|gltf]
//        [--out site/public/3d/<type>] [--load lazy|initial] [--maps diff,nor_gl,rough,arm]
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MANIFEST, load, save } from "./manifest.mjs";

const API = "https://api.polyhaven.com";
// Poly Haven asks API users to send a unique User-Agent. Keep it generic.
const HEADERS = { "User-Agent": "syno-3d-workflow" };
const TYPE_KIND = { hdris: "hdri", textures: "texture", models: "model" };

async function getJson(path) {
  const res = await fetch(`${API}${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`Poly Haven answered ${res.status} for ${path}`);
  return res.json();
}

async function download(url, file) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

export async function search(type, { q, cat, limit = 20 } = {}) {
  if (!TYPE_KIND[type]) throw new Error("type must be hdris, textures or models");
  const all = await getJson(`/assets?t=${type}${cat ? `&c=${encodeURIComponent(cat)}` : ""}`);
  const needle = q?.toLowerCase();
  return Object.entries(all)
    .filter(([id, a]) => !needle || id.includes(needle) || a.name?.toLowerCase().includes(needle) || (a.tags ?? []).some((t) => t.includes(needle)))
    .sort((a, b) => (b[1].download_count ?? 0) - (a[1].download_count ?? 0))
    .slice(0, Number(limit))
    .map(([id, a]) => ({ id, name: a.name, categories: a.categories, tags: a.tags?.slice(0, 6) }));
}

/** Picks the file URLs to fetch for one asset. Returns [{url, rel}] (rel is relative to the asset folder). */
export function pickFiles(type, files, { res = "1k", format, maps } = {}) {
  if (type === "hdris") {
    const fmt = format ?? "hdr";
    const f = files.hdri?.[res]?.[fmt];
    if (!f) throw new Error(`No ${res} ${fmt} file. Available: ${Object.keys(files.hdri ?? {}).join(", ")}`);
    return [{ url: f.url, rel: f.url.split("/").pop() }];
  }
  if (format === "gltf" || type === "models") {
    const g = files.gltf?.[res]?.gltf;
    if (!g) throw new Error(`No ${res} glTF for this asset.`);
    return [{ url: g.url, rel: g.url.split("/").pop() }, ...Object.entries(g.include ?? {}).map(([rel, f]) => ({ url: f.url, rel }))];
  }
  const fmt = format ?? "jpg";
  const wanted = maps ? maps.split(",") : ["Diffuse", "nor_gl", "Rough", "arm"];
  const out = [];
  for (const [map, byRes] of Object.entries(files)) {
    if (!wanted.some((w) => w.toLowerCase() === map.toLowerCase())) continue;
    const f = byRes?.[res]?.[fmt];
    if (f) out.push({ url: f.url, rel: f.url.split("/").pop() });
  }
  if (!out.length) throw new Error(`No ${res} ${fmt} maps matched ${wanted.join(", ")}.`);
  return out;
}

export async function get(root, id, { res = "1k", format, out, load: when = "lazy", maps } = {}) {
  const info = await getJson(`/info/${encodeURIComponent(id)}`);
  const type = ["hdris", "textures", "models"][info.type];
  const files = await getJson(`/files/${encodeURIComponent(id)}`);
  const dir = resolve(root, out ?? join("site", "public", "3d", type, id));
  const picked = pickFiles(type, files, { res, format, maps });
  for (const f of picked) await download(f.url, join(dir, f.rel));
  const main = relative(root, join(dir, picked[0].rel));
  const m = load(root);
  const entry = {
    id: `polyhaven-${id}`, kind: TYPE_KIND[type], path: main, source: "polyhaven", sourceUrl: `https://polyhaven.com/a/${id}`,
    licence: { id: "CC0-1.0", attribution: null, accepted: null }, load: when, files: picked.map((f) => relative(root, join(dir, f.rel))),
    status: "draft", addedOn: new Date().toISOString().slice(0, 10), note: `${info.name}, ${res}`,
  };
  const i = m.assets.findIndex((a) => a.id === entry.id);
  if (i >= 0) m.assets[i] = entry;
  else m.assets.push(entry);
  save(root, m);
  return { type, files: entry.files, manifest: MANIFEST };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const pos = argv.filter((a, i) => !a.startsWith("--") && !(argv[i - 1] ?? "").startsWith("--"));
  const opt = (k) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const run = async () => {
    if (pos[0] === "search") return console.table(await search(pos[1], { q: opt("q"), cat: opt("cat"), limit: opt("limit") ?? 20 }));
    if (pos[0] === "get") {
      const r = await get(resolve(pos[1] ?? "."), pos[2], { res: opt("res"), format: opt("format"), out: opt("out"), load: opt("load"), maps: opt("maps") });
      return console.log(`Downloaded ${r.files.length} file(s): ${r.files.join(", ")}. Recorded in ${r.manifest} as CC0, pending the asset review.`);
    }
    console.log("Usage: polyhaven.mjs search <hdris|textures|models> [--q ..] | get <root> <id> [--res 1k]");
  };
  run().catch((e) => {
    console.error(e.message);
    process.exitCode = 2;
  });
}
