#!/usr/bin/env node
// Syno 3D promo reel: one clip per storyboard section, cut to that section's
// length, in the storyboard's order, with the narration and optional music laid
// under it. The approved motion storyboard is the edit decision list, so the
// reel can't drift from the plan, and NullMotion shows the plain storyboard
// drafts under the finished reel, section by section, as the check.
//
//   node reel.mjs init <root> [--aspect 9:16|16:9|1:1] [--lang en]
//   node reel.mjs check <root>
//   node reel.mjs plan <root>       # writes 3d/reel.sh (ffmpeg); run it through gov run
//
// Clips come from Higgsfield (higgsfield.py --use reel), screen recordings of the
// built site, or Blender renders; each must be recorded in 3d/assets.json.
// Node standard library only; the cutting is done by ffmpeg.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MANIFEST } from "./manifest.mjs";
import { STORYBOARD } from "./storyboard.mjs";
import { VOICE } from "./voice.mjs";

export const REEL = "3d/reel.json";
export const SCRIPT = "3d/reel.sh";
export const SIZES = { "9:16": [1080, 1920], "16:9": [1920, 1080], "1:1": [1080, 1080] };

const readJson = (p, fallback = null) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
};

/** A starter reel from the approved storyboard: one empty clip slot per section. */
export function starterReel(sb, { aspect = "9:16", lang = null } = {}) {
  return {
    version: 1,
    aspect,
    fps: 30,
    out: "3d/media/reel.mp4",
    narration: lang,
    music: null,
    sections: (sb?.sections ?? []).map((s) => ({ name: s.name, seconds: s.seconds, clip: null, start: 0 })),
  };
}

/** Problems with a reel, as plain sentences. Empty when it is ready to cut. */
export function checkReel(root, reel) {
  const out = [];
  const sb = readJson(join(root, STORYBOARD));
  if (!sb) return [`There is no ${STORYBOARD}. The reel is cut to the approved storyboard.`];
  if (!sb.approvedOn) out.push("The storyboard isn't approved yet. The reel follows the approved plan only.");
  if (!SIZES[reel.aspect]) out.push(`The aspect must be one of ${Object.keys(SIZES).join(", ")}.`);
  const plan = sb.sections ?? [];
  const cut = reel.sections ?? [];
  if (cut.length !== plan.length) out.push(`The storyboard has ${plan.length} sections and the reel has ${cut.length}. Keep one clip per section.`);
  const manifest = readJson(join(root, MANIFEST), { assets: [] });
  plan.forEach((s, i) => {
    const c = cut[i];
    if (!c) return;
    if (c.name !== s.name) out.push(`Reel section ${i + 1} is "${c.name}", but the storyboard's is "${s.name}". Keep the storyboard's order.`);
    if (Math.abs(Number(c.seconds) - Number(s.seconds)) > 0.05) out.push(`"${s.name}" is ${c.seconds} s in the reel and ${s.seconds} s in the storyboard. Change the storyboard (and re-approve it) or match it.`);
    if (!c.clip) out.push(`"${s.name}" has no clip yet.`);
    else if (!existsSync(join(root, c.clip))) out.push(`"${s.name}": ${c.clip} doesn't exist.`);
    else if (!manifest.assets.some((a) => a.path === c.clip)) out.push(`"${s.name}": ${c.clip} isn't recorded in ${MANIFEST}, so its licence is unknown.`);
  });
  if (reel.music && !manifest.assets.some((a) => a.path === reel.music)) out.push(`The music ${reel.music} isn't recorded in ${MANIFEST}.`);
  return out;
}

const q = (p) => `"${p.replace(/"/g, '\\"')}"`;

/** The narration file for each reel section, from the voice script (matched by section name). */
export function narrationFor(root, reel) {
  if (!reel.narration) return [];
  const v = readJson(join(root, VOICE));
  if (!v) return [];
  let t = 0;
  const out = [];
  for (const s of reel.sections) {
    const line = (v.lines ?? []).find((l) => l.section === s.name);
    const made = line && v.made?.[`${line.id}@${reel.narration}`];
    if (made) {
      const mp3 = made.source.replace(/\.wav$/, ".mp3");
      out.push({ at: t, file: existsSync(join(root, mp3)) ? mp3 : made.source });
    }
    t += Number(s.seconds);
  }
  return out;
}

/** The ffmpeg script that cuts, joins and mixes the reel. */
export function reelScript(root, reel) {
  const [w, h] = SIZES[reel.aspect];
  const fps = reel.fps ?? 30;
  const tmp = "3d/cache/reel";
  const lines = ["#!/bin/sh", "# Cut by Syno 3D reel.mjs from 3d/reel.json and the approved storyboard. Run from the project root.", "set -e", `mkdir -p ${tmp} "$(dirname ${q(reel.out)})"`];
  reel.sections.forEach((s, i) => {
    const n = String(i + 1).padStart(2, "0");
    lines.push(`ffmpeg -y -loglevel error -ss ${s.start ?? 0} -t ${s.seconds} -i ${q(s.clip)} -vf "scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=${fps},format=yuv420p" -an -c:v libx264 -crf 20 -preset medium ${tmp}/${n}.mp4`);
  });
  lines.push(`printf "${reel.sections.map((_, i) => `file '${String(i + 1).padStart(2, "0")}.mp4'`).join("\\n")}\\n" > ${tmp}/list.txt`);
  lines.push(`ffmpeg -y -loglevel error -f concat -safe 0 -i ${tmp}/list.txt -c copy ${tmp}/video.mp4`);
  const total = reel.sections.reduce((s, x) => s + Number(x.seconds), 0);
  const voice = narrationFor(root, reel);
  const inputs = [...voice.map((v) => v.file), ...(reel.music ? [reel.music] : [])];
  if (!inputs.length) lines.push(`cp ${tmp}/video.mp4 ${q(reel.out)}`);
  else {
    const chains = voice.map((v, i) => `[${i + 1}:a]adelay=${Math.round(v.at * 1000)}:all=1,volume=1.0[v${i}]`);
    const labels = voice.map((_, i) => `[v${i}]`);
    if (reel.music) {
      chains.push(`[${voice.length + 1}:a]volume=${voice.length ? 0.3 : 0.8},afade=t=out:st=${Math.max(0, total - 1.5)}:d=1.5[m]`);
      labels.push("[m]");
    }
    const mix = `${chains.join(";")};${labels.join("")}amix=inputs=${labels.length}:normalize=0,atrim=0:${total}[a]`;
    lines.push(`ffmpeg -y -loglevel error -i ${tmp}/video.mp4 ${inputs.map((p) => `-i ${q(p)}`).join(" ")} -filter_complex "${mix}" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t ${total} ${q(reel.out)}`);
  }
  lines.push(`echo "Reel: ${reel.out} (${total} s, ${reel.aspect})"`);
  return lines.join("\n") + "\n";
}

function main(argv) {
  const [cmd, rootArg, ...rest] = argv;
  const opt = (k) => {
    const i = rest.indexOf(`--${k}`);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  const root = resolve(rootArg ?? ".");
  const file = join(root, REEL);
  if (cmd === "init") {
    if (existsSync(file)) return console.log(`${REEL} already exists; left as it is.`);
    const sb = readJson(join(root, STORYBOARD));
    if (!sb) throw new Error(`No ${STORYBOARD}. Plan and approve the storyboard first.`);
    mkdirSync(join(root, "3d"), { recursive: true });
    writeFileSync(file, JSON.stringify(starterReel(sb, { aspect: opt("aspect") ?? "9:16", lang: opt("lang") ?? null }), null, 2) + "\n");
    return console.log(`Created ${REEL}: one clip slot per storyboard section. Fill in each clip's path.`);
  }
  const reel = readJson(file);
  if (!reel) throw new Error(`No ${REEL}. Run: reel.mjs init ${root}`);
  const problems = checkReel(root, reel);
  if (cmd === "check") {
    console.log(problems.length ? problems.map((p) => `FAIL  ${p}`).join("\n") : "PASS  The reel matches the approved storyboard.");
    process.exitCode = problems.length ? 1 : 0;
    return;
  }
  if (cmd === "plan") {
    if (problems.length) throw new Error(`Fix these first:\n- ${problems.join("\n- ")}`);
    writeFileSync(join(root, SCRIPT), reelScript(root, reel));
    console.log(`Wrote ${SCRIPT}. Run it through gov run, then check it against the storyboard in NullMotion:\n  node storyboard.mjs export ${root} --nullmotion <NullMotion folder> --film ${reel.out}`);
    return;
  }
  console.log("Usage: reel.mjs init|check|plan <root> [flags]");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
