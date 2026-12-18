#!/usr/bin/env node
// Sets up a Syno 3D project: the 3d/ working folder (brief, asset manifest,
// playbook), the React Three Fiber + Next.js starter in site/, an AGENTS.md
// section so any coding agent (Claude, Codex, Gemini) follows the same
// playbook, and .gitignore lines. Never overwrites: existing files are kept.
//
//   node scaffold.mjs <project root> --name "Site name" [--lang en] [--description "..."] [--site site] [--dry-run]
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { emptyManifest, MANIFEST } from "./manifest.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = resolve(HERE, "..");
const TEMPLATE = join(SKILL, "templates", "site");
const AGENTS_MARK = "<!-- syno-3d -->";
const IGNORE = ["# Syno 3D", "3d/source/**/*.blend1", "3d/cache/", ".env", ".env*.local"];

const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "site-3d";

function files(dir) {
  return readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]));
}

/** Returns the list of planned writes: [{path, action: "create" | "keep" | "append"}]. */
export function plan(root, { name, lang = "en", description = "", site = "site" }) {
  const vars = { "{{NAME}}": name, "{{SLUG}}": slugOf(name), "{{LANG}}": lang, "{{DESCRIPTION}}": description || name };
  const fill = (s) => Object.entries(vars).reduce((t, [k, v]) => t.split(k).join(v), s);
  const out = [];
  for (const f of files(TEMPLATE)) {
    const to = join(root, site, relative(TEMPLATE, f));
    out.push({ path: to, action: existsSync(to) ? "keep" : "create", content: /\.(ts|tsx|json|mjs|css|md|example)$|\.gitignore$/.test(f) ? fill(readFileSync(f, "utf8")) : null, from: f });
  }
  const brief = join(root, "3d", "brief.md");
  out.push({ path: brief, action: existsSync(brief) ? "keep" : "create", content: fill(readFileSync(join(SKILL, "templates", "brief.md"), "utf8")) });
  const playbook = join(root, "3d", "PLAYBOOK.md");
  out.push({ path: playbook, action: existsSync(playbook) ? "keep" : "create", content: readFileSync(join(SKILL, "PLAYBOOK.md"), "utf8") });
  const manifest = join(root, MANIFEST);
  out.push({ path: manifest, action: existsSync(manifest) ? "keep" : "create", content: JSON.stringify(emptyManifest(name), null, 2) + "\n" });
  for (const d of ["source", "renders"]) out.push({ path: join(root, "3d", d, ".gitkeep"), action: existsSync(join(root, "3d", d)) ? "keep" : "create", content: "" });
  const agents = join(root, "AGENTS.md");
  const agentsText = existsSync(agents) ? readFileSync(agents, "utf8") : "";
  if (!agentsText.includes(AGENTS_MARK)) {
    out.push({
      path: agents,
      action: existsSync(agents) ? "append" : "create",
      content: `${agentsText ? "\n" : "# Agent instructions\n\n"}${AGENTS_MARK}\n## 3D website workflow\n\nThis project builds a 3D website with the Syno 3D workflow. Any coding agent (Claude, Codex, Gemini or another) must follow \`3d/PLAYBOOK.md\` stage by stage, stop at each owner gate, record every asset in \`${MANIFEST}\`, and pass the gates before release.\n`,
    });
  }
  const gi = join(root, ".gitignore");
  const giText = existsSync(gi) ? readFileSync(gi, "utf8") : "";
  const missing = IGNORE.filter((l) => !giText.split("\n").includes(l));
  if (missing.length > 1) out.push({ path: gi, action: existsSync(gi) ? "append" : "create", content: `${giText && !giText.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n` });
  return out;
}

export function apply(steps) {
  for (const s of steps) {
    if (s.action === "keep") continue;
    mkdirSync(dirname(s.path), { recursive: true });
    if (s.action === "append") appendFileSync(s.path, s.content);
    else if (s.content === null) cpSync(s.from, s.path);
    else writeFileSync(s.path, s.content);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (k) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const root = resolve(argv[0] && !argv[0].startsWith("--") ? argv[0] : ".");
  const name = opt("name");
  if (!name) {
    console.error('scaffold needs --name "Site name"');
    process.exit(2);
  }
  const steps = plan(root, { name, lang: opt("lang"), description: opt("description"), site: opt("site") ?? "site" });
  for (const s of steps) console.log(`${s.action.padEnd(6)} ${relative(root, s.path)}`);
  if (argv.includes("--dry-run")) console.log("Dry run: nothing written.");
  else {
    apply(steps);
    console.log(`Done. Next: fill in 3d/brief.md, then choose an art direction.`);
  }
}
