#!/usr/bin/env node
// Syno 3D motion storyboard, previewed in NullMotion (github.com/blixvip/NullMotion,
// MIT, local, Node 22+). Each scroll section of the site (hook, reveal,
// product, end card...) gets a plain black-and-white draft of its one move
// before anything is built; the owner approves the motion plan here. Later
// the same storyboard sits under a screen recording of the built site (or the
// promo reel, which reel.mjs cuts from it), section by section, to check the build kept the plan.
//
//   node storyboard.mjs init <root>                         # a starter 3d/storyboard.json
//   node storyboard.mjs check <root>
//   node storyboard.mjs export <root> --nullmotion <NullMotion checkout> [--film recording.mp4]
//   node storyboard.mjs approve <root> --note "owner's words"
//
// Node standard library only. The film must be supplied: a placeholder is
// made with the ffmpeg command `export` prints.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const STORYBOARD = "3d/storyboard.json";
// NullMotion's beat kinds (docs/drafts.md, checked 2026-12).
export const KINDS = ["text", "logo", "input", "chat", "window", "phone", "cards", "list", "chart", "notify", "icons", "hub", "cloud", "collage", "logos", "shape", "burst", "grid", "split", "face"];

const readJson = (p, fallback) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
};

export function starter(name = "Site") {
  return {
    version: 1,
    title: name,
    approvedOn: null,
    sections: [
      { name: "Hook", seconds: 3, scene: "The hero emerges from darkness as the page loads", beats: [["text", name, { size: 80 }]] },
      { name: "Reveal", seconds: 4, scene: "Scroll: the camera orbits a quarter turn to the hero's best angle", beats: [["shape"], ["text", "The one line that sells it", { size: 48 }]] },
      { name: "Detail", seconds: 4, scene: "Scroll: close-ups of three details, each with a caption", beats: [["cards", "Three details"]] },
      { name: "End card", seconds: 3, scene: "The camera settles; the call to action appears", beats: [["logo", name, { sub: "Call to action" }]] },
    ],
  };
}

/** Problems with a storyboard, as plain sentences. Empty when it is ready to export. */
export function check(sb) {
  const out = [];
  const sections = sb?.sections ?? [];
  if (sections.length < 3 || sections.length > 8) out.push(`Use 3 to 8 sections (NullMotion's range); there are ${sections.length}.`);
  sections.forEach((s, i) => {
    const label = `Section ${i + 1} (${s.name ?? "unnamed"})`;
    if (!s.name) out.push(`${label} needs a name.`);
    if (!(s.seconds > 0)) out.push(`${label} needs a length in seconds.`);
    if (!s.scene) out.push(`${label} needs a one-line description of what the 3D scene does.`);
    if (!Array.isArray(s.beats) || s.beats.length < 1 || s.beats.length > 2) out.push(`${label} needs one or two beats.`);
    for (const b of s.beats ?? []) if (!Array.isArray(b) || !KINDS.includes(b[0])) out.push(`${label}: "${Array.isArray(b) ? b[0] : b}" is not a NullMotion beat kind (${KINDS.join(", ")}).`);
  });
  return out;
}

export const referenceId = (title) => createHash("sha1").update(`syno-3d:${title}`).digest("hex").slice(0, 12);

/** The NullMotion library entries for a storyboard: { id, catalog entry, sections, draft }. */
export function toNullMotion(sb, direction = {}) {
  const id = referenceId(sb.title);
  let t = 0;
  const segments = sb.sections.map((s, i) => {
    const seg = { start: Number(t.toFixed(3)), end: Number((t + s.seconds).toFixed(3)) };
    t += s.seconds;
    return { seg, part: { ref: id, in: seg.start, out: seg.end, part: i + 1, poster: `/references/${id}-${i}.jpg` } };
  });
  const p = direction.palette ?? {};
  return {
    id,
    duration: Number(t.toFixed(3)),
    catalog: { id, name: `${sb.title} · storyboard`, duration: Number(t.toFixed(3)), width: 1920, height: 1080, src: `/media/references/${id}.mp4`, poster: `/references/${id}-0.jpg`, segments: segments.map((s) => s.part) },
    sections: segments.map((s) => s.seg),
    draft: { palette: { bg: p.ground ?? "#000000", fg: p.ink ?? "#ffffff", accent: p.accent ?? "#ffffff" }, sections: sb.sections.map((s) => ({ name: s.name, beats: s.beats })) },
  };
}

function exportTo(root, nullmotion, film) {
  const sb = readJson(join(root, STORYBOARD), null);
  if (!sb) throw new Error(`No ${STORYBOARD}. Run: storyboard.mjs init ${root}`);
  const problems = check(sb);
  if (problems.length) throw new Error(problems.join("\n"));
  if (!existsSync(join(nullmotion, "server.js"))) throw new Error(`${nullmotion} is not a NullMotion checkout (no server.js).`);
  const nm = toNullMotion(sb, readJson(join(root, "3d", "direction.json"), {}));
  const refs = join(nullmotion, "public", "references");
  mkdirSync(refs, { recursive: true });
  const catalog = readJson(join(refs, "catalog.json"), { references: [] });
  catalog.references = [nm.catalog, ...(catalog.references ?? []).filter((r) => r.id !== nm.id)];
  writeFileSync(join(refs, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");
  const sections = readJson(join(refs, "sections.json"), {});
  sections[nm.id] = nm.sections;
  writeFileSync(join(refs, "sections.json"), JSON.stringify(sections, null, 2) + "\n");
  const drafts = readJson(join(refs, "drafts.json"), { aliases: {}, drafts: {} });
  drafts.drafts = { ...(drafts.drafts ?? {}), [nm.id]: nm.draft };
  writeFileSync(join(refs, "drafts.json"), JSON.stringify(drafts, null, 2) + "\n");
  const media = join(nullmotion, ".local-media");
  mkdirSync(media, { recursive: true });
  const lines = [`Added "${nm.catalog.name}" (${nm.duration}s, ${sb.sections.length} sections) to NullMotion's local library as ${nm.id}.`];
  if (film) {
    copyFileSync(resolve(film), join(media, `${nm.id}.mp4`));
    lines.push(`Film: ${film}. Make the section posters with:`);
    sb.sections.forEach((s, i) => lines.push(`  ffmpeg -y -ss ${nm.sections[i].start + 0.1} -i "${join(media, nm.id + ".mp4")}" -frames:v 1 "${join(refs, `${nm.id}-${i}.jpg`)}"`));
  } else {
    lines.push("No film yet. Make a silent placeholder the length of the storyboard, and plain posters:");
    lines.push(`  ffmpeg -y -f lavfi -i color=c=black:s=1920x1080:d=${nm.duration}:r=30 -c:v libx264 -pix_fmt yuv420p "${join(media, nm.id + ".mp4")}"`);
    sb.sections.forEach((s, i) => lines.push(`  ffmpeg -y -f lavfi -i color=c=black:s=640x360 -frames:v 1 "${join(refs, `${nm.id}-${i}.jpg`)}"`));
  }
  lines.push(`Then: cd "${nullmotion}" && npm start, open http://127.0.0.1:4343 and pick the storyboard.`);
  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (k) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const [cmd, rootArg] = argv;
  const root = resolve(rootArg && !rootArg.startsWith("--") ? rootArg : ".");
  const file = join(root, STORYBOARD);
  try {
    if (cmd === "init") {
      if (existsSync(file)) console.log(`${STORYBOARD} already exists; left as it is.`);
      else {
        const brief = existsSync(join(root, "3d", "assets.json")) ? readJson(join(root, "3d", "assets.json"), {}).project : undefined;
        mkdirSync(join(root, "3d"), { recursive: true });
        writeFileSync(file, JSON.stringify(starter(brief), null, 2) + "\n");
        console.log(`Created ${STORYBOARD}: four starter sections to rewrite from the brief and the direction.`);
      }
    } else if (cmd === "check") {
      const problems = check(readJson(file, null));
      console.log(problems.length ? problems.map((p) => `FAIL  ${p}`).join("\n") : "PASS  The storyboard is ready to export.");
      process.exitCode = problems.length ? 1 : 0;
    } else if (cmd === "export") {
      if (!opt("nullmotion")) throw new Error("export needs --nullmotion <path to a NullMotion checkout>");
      console.log(exportTo(root, resolve(opt("nullmotion")), opt("film")));
    } else if (cmd === "approve") {
      if (!opt("note")) throw new Error('approve needs --note "<the owner\'s words>"');
      const sb = readJson(file, null);
      if (!sb) throw new Error(`No ${STORYBOARD}.`);
      sb.approvedOn = new Date().toISOString().slice(0, 10);
      sb.approvalNote = opt("note");
      writeFileSync(file, JSON.stringify(sb, null, 2) + "\n");
      console.log("Recorded the owner's approval of the motion storyboard.");
    } else console.log("Usage: storyboard.mjs init|check|export|approve <root> [flags]");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
