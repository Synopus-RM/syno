#!/usr/bin/env node
// Syno 3D extras: optional pieces added to a site only when its brief needs
// them, so a site without voice ships none of this code.
//
//   voice  Narration player, captions, language switch, lip-sync, sound effects
//          (static files made by voice.mjs; no keys at run time)
//   live   The live talking avatar: an ElevenLabs agent reached through a
//          guarded server route (same-site only, rate-limited, off by default)
//
//   node extras.mjs <root> voice|live [--site site] [--dry-run]
//
// Never overwrites a file. Adds the npm packages and the .env.example names the
// extra needs. Node standard library only.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXTRAS = resolve(HERE, "..", "templates", "extras");

export const EXTRA = {
  voice: { deps: {}, env: [] },
  live: {
    deps: { "@elevenlabs/react": "latest" },
    env: [
      "# Live talking avatar (extras: live). Server-only.",
      "LIVE_AVATAR=off",
      "ELEVENLABS_API_KEY=",
      "ELEVENLABS_AGENT_ID=",
    ],
  },
};

function files(dir) {
  return readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]));
}

/** The planned writes for one extra: [{path, action}]. */
export function plan(root, name, { site = "site" } = {}) {
  if (!EXTRA[name]) throw new Error(`Unknown extra "${name}". Choose: ${Object.keys(EXTRA).join(", ")}`);
  const siteDir = join(root, site);
  if (!existsSync(join(siteDir, "package.json"))) throw new Error(`No site at ${site}/. Run scaffold.mjs first.`);
  const from = join(EXTRAS, name);
  const out = files(from).map((f) => {
    const to = join(siteDir, relative(from, f));
    return { path: to, from: f, action: existsSync(to) ? "keep" : "create" };
  });
  const pkg = JSON.parse(readFileSync(join(siteDir, "package.json"), "utf8"));
  const deps = Object.entries(EXTRA[name].deps).filter(([d]) => !pkg.dependencies?.[d]);
  if (deps.length) out.push({ path: join(siteDir, "package.json"), action: "add dependencies", deps: Object.fromEntries(deps) });
  const envFile = join(siteDir, ".env.example");
  const envText = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  const env = EXTRA[name].env.filter((l) => l.startsWith("#") ? !envText.includes(l) : !envText.split("\n").some((x) => x.split("=")[0] === l.split("=")[0]));
  if (env.some((l) => !l.startsWith("#"))) out.push({ path: envFile, action: "append", lines: env });
  return out;
}

export function apply(root, name, opts = {}) {
  const steps = plan(root, name, opts);
  for (const s of steps) {
    if (s.action === "create") {
      mkdirSync(dirname(s.path), { recursive: true });
      writeFileSync(s.path, readFileSync(s.from));
    } else if (s.action === "add dependencies") {
      const pkg = JSON.parse(readFileSync(s.path, "utf8"));
      pkg.dependencies = Object.fromEntries(Object.entries({ ...pkg.dependencies, ...s.deps }).sort(([a], [b]) => a.localeCompare(b)));
      writeFileSync(s.path, JSON.stringify(pkg, null, 2) + "\n");
    } else if (s.action === "append") {
      const text = existsSync(s.path) ? readFileSync(s.path, "utf8") : "";
      appendFileSync(s.path, `${text && !text.endsWith("\n") ? "\n" : ""}\n${s.lines.join("\n")}\n`);
    }
  }
  return steps;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const [rootArg, name] = argv.filter((a) => !a.startsWith("--"));
  const siteAt = argv.indexOf("--site");
  const opts = { site: siteAt >= 0 ? argv[siteAt + 1] : "site" };
  try {
    const root = resolve(rootArg ?? ".");
    const steps = argv.includes("--dry-run") ? plan(root, name, opts) : apply(root, name, opts);
    for (const s of steps) console.log(`${s.action.padEnd(16)} ${relative(root, s.path)}${s.deps ? " " + Object.keys(s.deps).join(", ") : ""}`);
    if (!argv.includes("--dry-run") && steps.some((s) => s.action === "add dependencies")) console.log("Then install: cd site && npm install (through gov run).");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
