// Reads the JSON chunk of a binary glTF (.glb) or a .gltf file, with Node's
// standard library only, so the gates can tell whether a model is compressed
// for the web (Draco or Meshopt geometry, KTX2 or WebP textures).
import { readFileSync } from "node:fs";

const MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"

/** Returns the parsed glTF JSON of a .glb or .gltf file, or throws with a plain reason. */
export function readGltfJson(path) {
  const buf = readFileSync(path);
  if (path.toLowerCase().endsWith(".gltf")) return JSON.parse(buf.toString("utf8"));
  if (buf.length < 20 || buf.readUInt32LE(0) !== MAGIC) throw new Error(`${path} is not a binary glTF file`);
  const length = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== JSON_CHUNK) throw new Error(`${path} has no JSON chunk first`);
  return JSON.parse(buf.subarray(20, 20 + length).toString("utf8"));
}

const GEOMETRY = ["KHR_draco_mesh_compression", "EXT_meshopt_compression"];
const TEXTURE_EXT = ["KHR_texture_basisu", "EXT_texture_webp"];

/** Summarises how web-ready one model is. */
export function inspectModel(path) {
  const json = readGltfJson(path);
  const used = new Set(json.extensionsUsed ?? []);
  const images = json.images ?? [];
  const mimes = images.map((i) => i.mimeType ?? (i.uri ? i.uri.split(".").pop().toLowerCase() : "unknown"));
  const lightTextures = mimes.every((m) => /ktx2|webp/.test(m)) || TEXTURE_EXT.some((e) => used.has(e));
  const triangles = (json.meshes ?? []).reduce((sum, mesh) => sum + (mesh.primitives ?? []).reduce((s, p) => {
    // Triangles = index count / 3 (or vertex count / 3 for unindexed meshes).
    const acc = json.accessors?.[p.indices ?? p.attributes?.POSITION];
    return s + (acc ? Math.floor(acc.count / 3) : 0);
  }, 0), 0);
  return {
    compressedGeometry: GEOMETRY.some((e) => used.has(e)),
    lightTextures: images.length === 0 || lightTextures,
    textures: images.length,
    triangles,
    animations: (json.animations ?? []).length,
    skins: (json.skins ?? []).length,
    extensions: [...used],
  };
}
