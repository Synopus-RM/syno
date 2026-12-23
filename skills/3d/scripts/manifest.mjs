#!/usr/bin/env node
// Syno 3D asset manifest: 3d/assets.json in the project. Every model, HDRI,
// texture, image, video and audio file the site uses gets one entry with where
// it came from, its licence, whether it loads at first paint, its size, and
// whether the owner approved it. Paid generations are recorded under `spend`
// with the owner's approval date. Node standard library only.
//
//   node manifest.mjs init <root> [--name "Site"] [--cap 5000 --currency INR]
//   node manifest.mjs add <root> --id <id> --kind <kind> --path <file> --source <tool>
//        --licence <id> [--url <source url>] [--load initial|lazy] [--attribution "..."]
//        [--from <parent id>]   (a cleaned, rigged or animated version keeps the parent's licence)
//   node manifest.mjs approve <root> <id...> | reject <root> <id> --reason "..."
//   node manifest.mjs accept-licence <root> <id> --note "owner accepts ..."
//   node manifest.mjs spend <root> --tool <tool> --what "..." --estimate <n> [--currency INR] --approved
//   node manifest.mjs check <root> [--json]
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const MANIFEST = "3d/assets.json";
export const FIRST_LOAD_BYTES = 5 * 1024 * 1024;
export const KINDS = ["model", "hdri", "texture", "image", "video", "audio", "animation", "font"];
export const SOURCES = ["polyhaven", "blender", "hunyuan3d", "tripo", "unirig", "nullmotion", "astryx", "higgsfield", "elevenlabs", "sarvam", "map-anything", "cpp-3d-styles", "owner", "other"];

/**
 * What each licence allows on a commercial website.
 * commercial: true = allowed; false = blocked; "conditional" = allowed only
 * after the owner records that the conditions are met (accept-licence).
 */
export const LICENCES = {
  "CC0-1.0": { commercial: true, attribution: false, label: "CC0 (public domain)" },
  "CC-BY-4.0": { commercial: true, attribution: true, label: "CC BY 4.0" },
  "CC-BY-SA-4.0": { commercial: true, attribution: true, label: "CC BY-SA 4.0" },
  "CC-BY-NC-4.0": { commercial: false, attribution: true, label: "CC BY-NC 4.0 (non-commercial)" },
  "owner": { commercial: true, attribution: false, label: "Owned by the client or Akmo Solutions" },
  "tencent-hunyuan-community": {
    commercial: "conditional",
    attribution: false,
    label: "Tencent Hunyuan 3D Community Licence",
    conditions: "Not licensed in the EU, UK or South Korea; a separate licence is needed above the monthly-active-user limit the licence states. Re-read the licence in the Hunyuan3D repo before accepting.",
  },
  "tripo-paid": { commercial: true, attribution: false, label: "Tripo paid plan (private, commercial use)" },
  "tripo-free": { commercial: true, attribution: true, label: "Tripo free plan (public, CC BY 4.0)" },
  "higgsfield-paid": { commercial: "conditional", attribution: false, label: "Higgsfield paid plan", conditions: "Confirm the current plan's commercial-use terms." },
  "elevenlabs-paid": { commercial: true, attribution: false, label: "ElevenLabs paid plan" },
  "elevenlabs-free": { commercial: false, attribution: true, label: "ElevenLabs free plan (non-commercial)" },
  "sarvam-api": { commercial: "conditional", attribution: false, label: "Sarvam AI API terms", conditions: "Confirm the API plan allows commercial use of generated audio." },
  "MIT": { commercial: true, attribution: true, label: "MIT" },
  "Apache-2.0": { commercial: true, attribution: true, label: "Apache 2.0" },
};

const today = () => new Date().toISOString().slice(0, 10);

export function emptyManifest(name = "3D site") {
  return { version: 1, project: name, budget: { firstLoadBytes: FIRST_LOAD_BYTES, spendCap: null, currency: "INR" }, assets: [], spend: [] };
}

export function load(root) {
  const file = join(root, MANIFEST);
  if (!existsSync(file)) throw new Error(`No ${MANIFEST} here. Run: node manifest.mjs init ${root}`);
  return JSON.parse(readFileSync(file, "utf8"));
}

export function save(root, m) {
  const file = join(root, MANIFEST);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(m, null, 2) + "\n");
}

/** Licence verdict for one asset: "ok", "needs-acceptance" or "blocked". */
export function licenceVerdict(asset) {
  const rule = LICENCES[asset.licence?.id];
  if (!rule) return { verdict: "blocked", why: `unknown licence "${asset.licence?.id ?? "none"}"` };
  if (rule.commercial === false) return { verdict: "blocked", why: `${rule.label} does not allow commercial use` };
  if (rule.commercial === "conditional" && !asset.licence.accepted) return { verdict: "needs-acceptance", why: `${rule.label}: ${rule.conditions}` };
  if (rule.attribution && !asset.licence.attribution) return { verdict: "blocked", why: `${rule.label} needs an attribution line, and none is recorded` };
  return { verdict: "ok", why: rule.label };
}

const sizeOf = (root, p) => {
  try {
    return statSync(resolve(root, p)).size;
  } catch {
    return null;
  }
};

/**
 * Checks the manifest. Returns { problems: [{id, level, text}], firstLoadBytes, spendTotal }.
 * level "fail" blocks a release; "warn" is shown but does not block.
 */
export function check(root, m = load(root)) {
  const problems = [];
  const seen = new Set();
  let firstLoad = 0;
  for (const a of m.assets) {
    if (seen.has(a.id)) problems.push({ id: `asset:${a.id}:duplicate`, level: "fail", text: `Asset id "${a.id}" is used twice.` });
    seen.add(a.id);
    const bytes = sizeOf(root, a.path);
    if (bytes === null) problems.push({ id: `asset:${a.id}:missing`, level: "fail", text: `Asset "${a.id}" points to ${a.path}, which does not exist.` });
    else if (a.load === "initial") firstLoad += bytes;
    const lic = licenceVerdict(a);
    if (lic.verdict === "blocked") problems.push({ id: `licence:${a.id}`, level: "fail", text: `Asset "${a.id}": ${lic.why}.` });
    if (lic.verdict === "needs-acceptance") problems.push({ id: `licence:${a.id}`, level: "fail", text: `Asset "${a.id}" needs the owner to accept its licence conditions. ${lic.why}` });
    if (a.status !== "approved") problems.push({ id: `review:${a.id}`, level: "fail", text: `Asset "${a.id}" has not been approved at the asset review (status: ${a.status ?? "draft"}).` });
  }
  const cap = m.budget?.firstLoadBytes ?? FIRST_LOAD_BYTES;
  if (firstLoad > cap) problems.push({ id: "budget:first-load", level: "fail", text: `Assets loaded at first paint weigh ${mb(firstLoad)}, over the ${mb(cap)} budget. Make some lazy, or compress them.` });
  let spendTotal = 0;
  for (const [i, s] of (m.spend ?? []).entries()) {
    spendTotal += Number(s.actual ?? s.estimate ?? 0);
    if (!s.approvedOn) problems.push({ id: `spend:${i + 1}`, level: "fail", text: `Paid use of ${s.tool} ("${s.what}") has no recorded owner approval.` });
  }
  if (m.budget?.spendCap != null && spendTotal > m.budget.spendCap) problems.push({ id: "budget:spend", level: "fail", text: `Spend ${spendTotal} ${m.budget.currency} is over the cap of ${m.budget.spendCap}.` });
  return { problems, firstLoadBytes: firstLoad, spendTotal };
}

export const mb = (b) => `${(b / 1024 / 1024).toFixed(2)} MB`;

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) out._.push(a);
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith("--")) out[a.slice(2)] = true;
    else out[a.slice(2)] = argv[++i];
  }
  return out;
}

function main(argv) {
  const f = flags(argv);
  const [cmd, rootArg, ...rest] = f._;
  const root = resolve(rootArg ?? ".");
  switch (cmd) {
    case "init": {
      if (existsSync(join(root, MANIFEST))) return console.log(`${MANIFEST} already exists; left as it is.`);
      const m = emptyManifest(f.name);
      if (f.cap) m.budget.spendCap = Number(f.cap);
      if (f.currency) m.budget.currency = f.currency;
      save(root, m);
      return console.log(`Created ${MANIFEST}.`);
    }
    case "add": {
      const m = load(root);
      // --from <id>: a derived file (cleaned, rigged, animated, optimised) keeps its source's licence.
      const parent = f.from ? m.assets.find((a) => a.id === f.from) : null;
      if (f.from && !parent) throw new Error(`No asset "${f.from}" to derive from`);
      if (parent && !f.licence) {
        f.licence = parent.licence.id;
        f.attribution ??= parent.licence.attribution;
      }
      for (const k of ["id", "kind", "path", "source", "licence"]) if (!f[k]) throw new Error(`add needs --${k}`);
      if (!KINDS.includes(f.kind)) throw new Error(`--kind must be one of ${KINDS.join(", ")}`);
      if (!SOURCES.includes(f.source)) throw new Error(`--source must be one of ${SOURCES.join(", ")}`);
      const entry = {
        id: f.id, kind: f.kind, path: f.path, source: f.source, sourceUrl: f.url ?? null,
        licence: { id: f.licence, attribution: f.attribution ?? null, accepted: null },
        load: f.load === "initial" ? "initial" : "lazy", bytes: sizeOf(root, f.path), status: "draft", addedOn: today(),
        ...(parent ? { derivedFrom: parent.id } : {}),
      };
      // A parent's licence conditions still apply; the owner's acceptance carries over only from the same licence.
      if (parent && parent.licence.id === entry.licence.id && parent.licence.accepted) entry.licence.accepted = parent.licence.accepted;
      const i = m.assets.findIndex((a) => a.id === f.id);
      if (i >= 0) m.assets[i] = { ...m.assets[i], ...entry, status: "draft" };
      else m.assets.push(entry);
      save(root, m);
      return console.log(`${i >= 0 ? "Updated" : "Added"} "${f.id}" (${licenceVerdict(entry).why}). It needs approval at the asset review.`);
    }
    case "approve": {
      const m = load(root);
      const wanted = rest;
      if (!wanted.length) throw new Error("approve needs at least one asset id");
      for (const id of wanted) {
        const a = m.assets.find((x) => x.id === id);
        if (!a) throw new Error(`No asset "${id}"`);
        a.status = "approved";
        a.approvedOn = today();
      }
      save(root, m);
      return console.log(`Approved: ${wanted.join(", ")}.`);
    }
    case "reject": {
      const m = load(root);
      const a = m.assets.find((x) => x.id === rest[0]);
      if (!a) throw new Error(`No asset "${rest[0]}"`);
      a.status = "rejected";
      a.rejectedReason = f.reason ?? null;
      save(root, m);
      return console.log(`Rejected "${a.id}".`);
    }
    case "accept-licence": {
      const m = load(root);
      const a = m.assets.find((x) => x.id === rest[0]);
      if (!a) throw new Error(`No asset "${rest[0]}"`);
      if (!f.note) throw new Error("accept-licence needs --note with the owner's words");
      a.licence.accepted = { on: today(), note: f.note };
      save(root, m);
      return console.log(`Recorded the owner's acceptance of the licence for "${a.id}".`);
    }
    case "spend": {
      const m = load(root);
      if (!f.tool || !f.what || f.estimate === undefined) throw new Error("spend needs --tool, --what and --estimate");
      m.spend.push({ tool: f.tool, what: f.what, estimate: Number(f.estimate), currency: f.currency ?? m.budget.currency, approvedOn: f.approved ? today() : null, actual: f.actual ? Number(f.actual) : null });
      save(root, m);
      return console.log(f.approved ? "Spend recorded with today's approval." : "Spend recorded WITHOUT approval: it will block the release until approved.");
    }
    case "check": {
      const r = check(root);
      if (f.json) return console.log(JSON.stringify(r, null, 2));
      console.log(`First-load assets: ${mb(r.firstLoadBytes)} · paid spend: ${r.spendTotal}`);
      for (const p of r.problems) console.log(`${p.level.toUpperCase()}  ${p.text} [${p.id}]`);
      if (!r.problems.length) console.log("PASS  Every asset is approved, licensed for commercial use and within budget.");
      process.exitCode = r.problems.some((p) => p.level === "fail") ? 1 : 0;
      return;
    }
    default:
      console.log("Usage: manifest.mjs init|add|approve|reject|accept-licence|spend|check <root> [flags]");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
