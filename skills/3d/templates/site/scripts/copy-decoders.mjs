// Copies the Draco and Basis (KTX2) decoders from the installed three package
// into public/3d, so compressed models decode without a third-party CDN.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const libs = join("node_modules", "three", "examples", "jsm", "libs");
for (const [from, to] of [[join(libs, "draco", "gltf"), join("public", "3d", "draco")], [join(libs, "basis"), join("public", "3d", "basis")]]) {
  if (!existsSync(from)) continue;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}
