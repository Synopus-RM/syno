// Syno 3D Phase 3: voice (Sarvam, ElevenLabs) with lip-sync and captions,
// Higgsfield media, the promo reel cut to the storyboard, the site extras
// (narration, language switch, live avatar), and the new gates.
// No paid API is called: the providers are replaced by fakes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as V from "../skills/3d/scripts/voice.mjs";
import { checkReel, reelScript, starterReel } from "../skills/3d/scripts/reel.mjs";
import { apply as applyExtra, plan as planExtra } from "../skills/3d/scripts/extras.mjs";
import { emptyManifest, load, save } from "../skills/3d/scripts/manifest.mjs";
import { runGates } from "../skills/3d/scripts/gates.mjs";
import { apply as applyScaffold, plan as planScaffold } from "../skills/3d/scripts/scaffold.mjs";

const scaffold = (root, opts) => applyScaffold(planScaffold(root, opts));

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const S3D = join(ROOT, "skills/3d/scripts");
const TPL = join(ROOT, "skills/3d/templates");
const tmp = () => mkdtempSync(join(tmpdir(), "syno-3d3-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};
const read = (root, rel) => readFileSync(join(root, rel), "utf8");

/** A 16-bit mono WAV: loud and silent halves alternate every quarter second. */
function wav(seconds = 2, rate = 24000, placeholderSize = false) {
  const n = seconds * rate;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(placeholderSize ? 0xffffffff : n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 9) * 14000 * (Math.floor(i / (rate / 4)) % 2)), 44 + i * 2);
  return b;
}

/** Fake Sarvam and ElevenLabs: records each request and answers like the real APIs. */
function fakeProviders() {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, headers: init.headers ?? {}, body });
    if (url.includes("api.sarvam.ai")) return { ok: true, json: async () => ({ request_id: "r1", audios: [wav(2, 24000, true).toString("base64")] }) };
    if (url.includes("/sound-generation")) return { ok: true, arrayBuffer: async () => Buffer.from("ID3sfx") };
    const chars = [...body.text];
    return {
      ok: true,
      json: async () => ({
        audio_base64: Buffer.from("ID3speech").toString("base64"),
        alignment: { characters: chars, character_start_times_seconds: chars.map((_, i) => i * 0.06), character_end_times_seconds: chars.map((_, i) => i * 0.06 + 0.06) },
      }),
    };
  };
  return { calls, fetch };
}

/** A project with a manifest, approved Sarvam and ElevenLabs spends, and a two-line, two-language script. */
function voiceProject() {
  const root = tmp();
  const m = emptyManifest("Lamp");
  m.spend.push({ tool: "sarvam", what: "narration", estimate: 50, approvedOn: "2026-12-19" }, { tool: "elevenlabs", what: "narration", estimate: 80, approvedOn: "2026-12-19" }, { tool: "elevenlabs", what: "unapproved", estimate: 9, approvedOn: null });
  save(root, m);
  put(root, "3d/storyboard.json", JSON.stringify({ title: "Lamp", approvedOn: "2026-12-19", sections: [{ name: "Hook", seconds: 3 }, { name: "Glow", seconds: 2 }, { name: "End card", seconds: 2 }] }));
  const v = V.starterVoice(root, V.parseLangs("en:elevenlabs:VOICE_EN,ta-IN:sarvam:kavitha"));
  v.lines[0].text = { en: "Meet the lamp. It glows!", "ta-IN": "விளக்கை சந்திக்கவும். இது ஒளிர்கிறது!" };
  v.lines[1].text = { en: "Warm light, all night.", "ta-IN": "இரவு முழுவதும் இதமான ஒளி." };
  v.lines[2].text = { en: "Order today.", "ta-IN": "இன்றே ஆர்டர் செய்யுங்கள்." };
  V.saveVoice(root, v);
  return root;
}

const withKeys = async (fn) => {
  const saved = { s: process.env.SARVAM_API_KEY, e: process.env.ELEVENLABS_API_KEY };
  process.env.SARVAM_API_KEY = "test-sarvam";
  process.env.ELEVENLABS_API_KEY = "test-eleven";
  try {
    return await fn();
  } finally {
    if (saved.s === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = saved.s;
    if (saved.e === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = saved.e;
  }
};

test("3D voice script: languages in their own script, Sarvam only for its languages, no free ElevenLabs on a business site", () => {
  const langs = V.parseLangs("en:elevenlabs:abc,hi-IN:sarvam:shubh,ta-IN:sarvam:kavitha");
  assert.deepEqual(langs.map((l) => l.label), ["English", "हिन्दी", "தமிழ்"]);
  assert.equal(langs[1].model, "bulbul:v3");
  const v = { languages: [{ code: "fr", provider: "sarvam", voice: "x" }, { code: "en", provider: "elevenlabs", voice: "y", plan: "free" }, { code: "hi-IN", provider: "sarvam", voice: null }], default: "de", lines: [{ id: "a", text: { fr: "x".repeat(2600), en: "", "hi-IN": "नमस्ते" } }], sfx: [{ id: "boom", prompt: "boom", seconds: 45 }] };
  const p = V.checkVoice(v).join("\n");
  assert.match(p, /fr: Sarvam speaks/);
  assert.match(p, /free plan doesn't allow commercial use/);
  assert.match(p, /hi-IN: choose a voice/);
  assert.match(p, /default language de/);
  assert.match(p, /has no en text/);
  assert.match(p, /2600 characters/);
  assert.match(p, /0\.5 to 30 seconds/);
});

test("3D voice estimate counts only what still needs making, and prices it per 1,000 characters", () => {
  const root = voiceProject();
  const e = V.estimate(root, V.loadVoice(root), { sarvam: 2, elevenlabs: 10 });
  assert.equal(e.lines, 6);
  const v = V.loadVoice(root);
  const ta = v.lines.reduce((s, l) => s + l.text["ta-IN"].length, 0);
  assert.equal(e.chars.sarvam, ta);
  assert.equal(e.cost.sarvam, Math.round((ta / 1000) * 2 * 100) / 100);
});

test("3D lip-sync from audio: silence stays closed, speech opens the mouth; streamed WAV sizes are tolerated", () => {
  const w = V.parseWav(wav(1, 24000, true));
  assert.equal(w.sampleRate, 24000);
  assert.equal(w.samples.length, 24000);
  const lips = V.lipsFromSamples(w.samples, w.sampleRate);
  assert.equal(lips.length, 30);
  assert.match(lips, /^[0-9]+$/);
  assert.equal(lips.slice(0, 6), "000000"); // first quarter second is silent
  assert.ok(Math.max(...lips.slice(8, 15).split("").map(Number)) >= 7);
  assert.throws(() => V.parseWav(Buffer.from("not a wav file at all, honestly")), /Not a WAV/);
});

test("3D lip-sync and captions from ElevenLabs timings: vowels open, lips close on m/b/p, captions split at sentences", () => {
  assert.equal(V.openness("a"), 1);
  assert.equal(V.openness("m"), 0.1);
  assert.equal(V.openness(" "), 0);
  assert.ok(V.openness("ா") > 0.5); // a Tamil vowel sign
  const text = "Hi. Mama!";
  const chars = [...text];
  const al = { characters: chars, character_start_times_seconds: chars.map((_, i) => i * 0.1), character_end_times_seconds: chars.map((_, i) => i * 0.1 + 0.1) };
  const lips = V.lipsFromAlignment(al);
  assert.equal(lips.length, 27);
  const cues = V.cuesFromAlignment(al);
  assert.deepEqual(cues.map((c) => c.text), ["Hi.", "Mama!"]);
  assert.equal(cues[1].start, 0.4);
  const vtt = V.toVtt(cues);
  assert.match(vtt, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:00\.300\nHi\.\n/);
  const spread = V.cuesFromText("ஒன்று. இரண்டு இரண்டு.", 3);
  assert.equal(spread.length, 2);
  assert.equal(spread[1].end, 3);
});

test("3D voice make: needs approved spends, sends the right requests, never makes an unchanged line twice", async () => {
  const root = voiceProject();
  const fake = fakeProviders();
  await withKeys(async () => {
    await assert.rejects(V.makeLines(root, { spend: "3", fetch: fake.fetch, log: () => {} }), /no owner approval/);
    await assert.rejects(V.makeLines(root, { spend: "2", fetch: fake.fetch, log: () => {} }), /No approved spend entry for sarvam/);
    const made = await V.makeLines(root, { spend: "1,2", fetch: fake.fetch, log: () => {} });
    assert.equal(made.length, 6);
    assert.equal(fake.calls.length, 6);
    const sarvam = fake.calls.find((c) => c.url.includes("sarvam"));
    assert.equal(sarvam.url, "https://api.sarvam.ai/text-to-speech");
    assert.equal(sarvam.headers["api-subscription-key"], "test-sarvam");
    assert.deepEqual([sarvam.body.language_code, sarvam.body.speaker, sarvam.body.model], ["ta-IN", "kavitha", "bulbul:v3"]);
    const eleven = fake.calls.find((c) => c.url.includes("elevenlabs"));
    assert.match(eleven.url, /^https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\/VOICE_EN\/with-timestamps\?output_format=mp3_44100_128$/);
    assert.equal(eleven.headers["xi-api-key"], "test-eleven");
    assert.equal(eleven.body.model_id, "eleven_multilingual_v2");

    for (const f of ["site/public/voice/en/hook.mp3", "site/public/voice/en/hook.vtt", "site/public/voice/en/hook.lips.json", "site/public/voice/ta-IN/hook.wav", "site/public/voice/ta-IN/hook.vtt"]) assert.ok(existsSync(join(root, f)), f);
    assert.match(read(root, "3d/voice-encode.sh"), /ffmpeg -y -loglevel error -i "site\/public\/voice\/ta-IN\/hook\.wav" -ac 1 -b:a 64k "site\/public\/voice\/ta-IN\/hook\.mp3"/);
    const spend = load(root).spend;
    assert.equal(spend[0].unit, "characters");
    assert.ok(spend[0].units > 0 && spend[1].units > 0);

    // Again: nothing to make, nothing sent.
    await V.makeLines(root, { spend: "1,2", fetch: fake.fetch, log: () => {} });
    assert.equal(fake.calls.length, 6);
    // Encoding the WAV to MP3 doesn't make the line "missing".
    renameSync(join(root, "site/public/voice/ta-IN/hook.wav"), join(root, "site/public/voice/ta-IN/hook.mp3"));
    assert.equal(V.pending(root, V.loadVoice(root)).length, 0);
    // Changing one line's words makes only that line again.
    const v = V.loadVoice(root);
    v.lines[2].text.en = "Order yours today.";
    V.saveVoice(root, v);
    await V.makeLines(root, { spend: "1,2", fetch: fake.fetch, log: () => {} });
    assert.equal(fake.calls.length, 7);
    assert.equal(fake.calls[6].body.text, "Order yours today.");
  });
});

test("3D voice config lists every track for the player and records each file under its provider's licence", async () => {
  const root = voiceProject();
  const fake = fakeProviders();
  await withKeys(async () => {
    await V.makeLines(root, { spend: "1,2", fetch: fake.fetch, log: () => {} });
    const v = V.loadVoice(root);
    v.sfx = [{ id: "chime", prompt: "a soft brass chime", seconds: 1.5 }];
    V.saveVoice(root, v);
    await V.makeSfx(root, { spend: "2", fetch: fake.fetch, log: () => {} });
    const sfxCall = fake.calls.at(-1);
    assert.match(sfxCall.url, /\/v1\/sound-generation\?output_format=mp3_44100_128$/);
    assert.deepEqual([sfxCall.body.text, sfxCall.body.duration_seconds], ["a soft brass chime", 1.5]);
  });
  const r = V.writeConfig(root);
  assert.deepEqual(r, { file: "site/voice.config.ts", lines: 3, sfx: 1 });
  const cfg = read(root, "site/voice.config.ts");
  assert.match(cfg, /import type \{ VoiceConfig \} from "@\/lib\/voice-types";/);
  assert.match(cfg, /"audio": "\/voice\/ta-IN\/hook\.wav\?v=[0-9a-f]{8}"/);
  assert.match(cfg, /"captions": "\/voice\/en\/end-card\.vtt\?v=[0-9a-f]{8}"/);
  assert.match(cfg, /"label": "தமிழ்"/);
  const assets = load(root).assets;
  assert.equal(assets.find((a) => a.id === "voice-hook-ta-IN").licence.id, "sarvam-api");
  assert.equal(assets.find((a) => a.id === "voice-hook-en").licence.id, "elevenlabs-paid");
  assert.equal(assets.find((a) => a.id === "sfx-chime").path, "site/public/voice/sfx/chime.mp3");
  assert.ok(assets.every((a) => a.load === "lazy" && a.status === "draft"));
});

test("3D promo reel: cut to the approved storyboard, in order, at each section's length, with narration placed", () => {
  const root = voiceProject();
  const reel = starterReel(JSON.parse(read(root, "3d/storyboard.json")), { aspect: "9:16", lang: "en" });
  assert.deepEqual(reel.sections.map((s) => [s.name, s.seconds]), [["Hook", 3], ["Glow", 2], ["End card", 2]]);
  let p = checkReel(root, reel).join("\n");
  assert.match(p, /"Hook" has no clip yet/);
  const m = load(root);
  ["a", "b", "c"].forEach((c, i) => {
    put(root, `3d/media/reel/${c}.mp4`, "video");
    reel.sections[i].clip = `3d/media/reel/${c}.mp4`;
    if (c !== "c") m.assets.push({ id: `clip-${c}`, kind: "video", path: `3d/media/reel/${c}.mp4`, source: "higgsfield", licence: { id: "higgsfield-paid" } });
  });
  save(root, m);
  reel.sections[1].seconds = 2.5;
  p = checkReel(root, reel).join("\n");
  assert.match(p, /"Glow" is 2\.5 s in the reel and 2 s in the storyboard/);
  assert.match(p, /c\.mp4 isn't recorded/);
  reel.sections[1].seconds = 2;
  reel.sections.reverse();
  assert.match(checkReel(root, reel).join("\n"), /Reel section 1 is "End card", but the storyboard's is "Hook"/);
  reel.sections.reverse();

  // The narration for a section starts where the section starts.
  const v = V.loadVoice(root);
  v.made = { "glow@en": { source: "site/public/voice/en/glow.mp3" } };
  V.saveVoice(root, v);
  const sh = reelScript(root, reel);
  assert.match(sh, /-ss 0 -t 3 -i "3d\/media\/reel\/a\.mp4" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920/);
  assert.match(sh, /file '01\.mp4'\\nfile '02\.mp4'\\nfile '03\.mp4'/);
  assert.match(sh, /adelay=3000:all=1/);
  assert.match(sh, /-t 7 "3d\/media\/reel\.mp4"/);
  const sb = JSON.parse(read(root, "3d/storyboard.json"));
  sb.approvedOn = null;
  put(root, "3d/storyboard.json", JSON.stringify(sb));
  assert.match(checkReel(root, reel).join("\n"), /isn't approved yet/);
});

test("3D extras: voice and live are added without overwriting, with the live avatar's package and env names", () => {
  const root = tmp();
  scaffold(root, { name: "Lamp" });
  put(root, "site/components/Narration.tsx", "// the owner's own narration\n");
  const steps = planExtra(root, "voice");
  assert.equal(steps.find((s) => s.path.endsWith("Narration.tsx")).action, "keep");
  applyExtra(root, "voice");
  assert.equal(read(root, "site/components/Narration.tsx"), "// the owner's own narration\n");
  assert.ok(existsSync(join(root, "site/lib/lipsync.ts")) && existsSync(join(root, "site/voice.config.ts")));
  applyExtra(root, "live");
  applyExtra(root, "live");
  const pkg = JSON.parse(read(root, "site/package.json"));
  assert.equal(pkg.dependencies["@elevenlabs/react"], "latest");
  const env = read(root, "site/.env.example");
  assert.equal(env.match(/^ELEVENLABS_AGENT_ID=/gm).length, 1);
  assert.match(env, /^LIVE_AVATAR=off$/m);
  assert.doesNotMatch(env, /TRIPO_API_KEY|HF_KEY|HIGGSFIELD/);
  assert.throws(() => planExtra(root, "hologram"), /Unknown extra/);
});

test("3D extras: the agent route is guarded and off by default; the SDK loads only when a visitor starts talking", () => {
  const route = readFileSync(join(TPL, "extras/live/app/api/agent/route.ts"), "utf8");
  assert.match(route, /LIVE_AVATAR !== "on"/);
  assert.match(route, /sameOrigin\(req\)/);
  assert.match(route, /rateLimit\(req, 3\)/);
  assert.match(route, /export async function POST/);
  assert.doesNotMatch(route, /NEXT_PUBLIC_/);
  const avatar = readFileSync(join(TPL, "extras/live/components/LiveAvatar.tsx"), "utf8");
  assert.match(avatar, /dynamic\(\(\) => import\("\.\/LiveSession"\)/);
  assert.doesNotMatch(avatar, /@elevenlabs\/react/);
  const narration = readFileSync(join(TPL, "extras/voice/components/Narration.tsx"), "utf8");
  assert.match(narration, /aria-live="polite"/);
  assert.match(narration, /preload="none"/);
  const switcher = readFileSync(join(TPL, "extras/voice/components/LanguageSwitch.tsx"), "utf8");
  assert.match(switcher, /@astryxdesign\/core\/SegmentedControl/);
  // The core starter drives the mouth from any voice, after the hero's clips.
  const exp = readFileSync(join(TPL, "site/components/Experience.tsx"), "utf8");
  assert.match(exp, /<Hero \/>\n\s*<Mouth \/>/);
  assert.match(readFileSync(join(TPL, "site/scene.config.ts"), "utf8"), /mouth: \{ morph: null/);
});

test("3D gates: voice made, current, captioned, recorded and wired; paid routes guarded; reel matches; no loud autoplay", async () => {
  const root = voiceProject();
  scaffold(root, { name: "Lamp" });
  let ids = runGates(root).items.map((i) => i.id);
  assert.ok(ids.includes("voice:missing"));

  const fake = fakeProviders();
  await withKeys(() => V.makeLines(root, { spend: "1,2", fetch: fake.fetch, log: () => {} }));
  ids = runGates(root).items.map((i) => i.id);
  assert.ok(!ids.includes("voice:missing"));
  assert.ok(ids.includes("voice:config"));
  assert.ok(ids.includes("media:unrecorded"));
  assert.ok(ids.includes("voice:wav"));
  V.writeConfig(root);
  ids = runGates(root).items.map((i) => i.id);
  assert.ok(!ids.includes("voice:config") && !ids.includes("media:unrecorded"));

  // A line made again after the config was written: the site would play the old take.
  const remade = V.loadVoice(root);
  remade.made["hook@en"].hash = "ffffffffffffffff";
  V.saveVoice(root, remade);
  assert.ok(runGates(root).items.some((i) => i.id === "voice:config"));

  const v = V.loadVoice(root);
  v.lines[0].text.en = "Changed words.";
  V.saveVoice(root, v);
  put(root, "site/public/voice/en/extra.mp3", "x");
  put(root, "site/app/api/speak/route.ts", 'export async function POST() { return fetch("https://api.sarvam.ai/text-to-speech"); }\n');
  put(root, "site/app/hero-video.tsx", '<video src="/media/loop.mp4" autoPlay loop />');
  put(root, "3d/reel.json", JSON.stringify({ aspect: "9:16", sections: [] }));
  const items = runGates(root).items;
  ids = items.map((i) => i.id);
  for (const id of ["voice:stale", "voice:captions", "media:unrecorded", "security:paid-route:app/api/speak/route.ts", "media:video-autoplay", "media:video-poster", "reel:storyboard"]) assert.ok(ids.includes(id), id);
  assert.match(items.find((i) => i.id === "voice:stale").text, /hook \(en\)/);
  assert.match(items.find((i) => i.id === "voice:captions").text, /extra\.mp3/);

  put(root, "site/app/api/speak/route.ts", 'import { rateLimit, sameOrigin } from "@/lib/guard";\nexport async function POST(req) { if (!sameOrigin(req) || !rateLimit(req, 3)) return; return fetch("https://api.sarvam.ai/text-to-speech"); }\n');
  assert.ok(!runGates(root).items.some((i) => i.id.startsWith("security:paid-route")));
});

const python = ["python3", "python"].find((p) => spawnSync(p, ["--version"]).status === 0);

test("3D Higgsfield: refuses without an approved spend, saves the request before waiting, resumes without paying twice", { skip: !python && "Python is not installed" }, () => {
  const root = tmp();
  const fake = tmp();
  const png = join(fake, "out.png");
  writeFileSync(png, Buffer.from("89504e470d0a1a0a", "hex"));
  writeFileSync(
    join(fake, "higgsfield_client.py"),
    `import os, json
from pathlib import Path
class Status: pass
class InProgress(Status): pass
class Completed(Status): pass
class Failed(Status): pass
class NSFW(Status): pass
class Cancelled(Status): pass
LOG = Path(os.environ["FAKE_HF_LOG"])
class Controller:
    def __init__(self, rid): self.request_id = rid
    def status(self): return InProgress() if os.environ.get("FAKE_HF_MODE") == "slow" else Completed()
    def get(self): return {"images": [{"url": "file://" + os.environ["FAKE_HF_IMG"]}]}
class SyncClient:
    def submit(self, app, arguments):
        with LOG.open("a") as f: f.write(json.dumps({"app": app, "args": arguments}) + "\\n")
        return Controller("req-42")
    def get_request_controller(self, rid): return Controller(rid)
    def upload_file(self, p): return "https://upload.example/" + Path(p).name
`,
  );
  const m = emptyManifest("Lamp");
  m.spend.push({ tool: "higgsfield", what: "refs", estimate: 5, approvedOn: null }, { tool: "higgsfield", what: "refs", estimate: 5, approvedOn: "2026-12-19" });
  save(root, m);
  const env = { ...process.env, PYTHONPATH: fake, FAKE_HF_LOG: join(fake, "log"), FAKE_HF_IMG: png, HF_KEY: "k:s" };
  const run = (args, extra = {}) => spawnSync(python, [join(S3D, "higgsfield.py"), ...args], { env: { ...env, ...extra }, encoding: "utf8" });
  const base = ["image", root, "--id", "hero-ref", "--app", "bytedance/seedream/v4/text-to-image", "--prompt", "brass lamp"];

  let r = run([...base, "--spend", "1"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no owner approval/);
  r = run([...base, "--spend", "2", "--timeout", "0"], { FAKE_HF_MODE: "slow" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /paid for and saved: run `higgsfield\.py resume/);
  assert.equal(load(root).spend[1].requests[0].requestId, "req-42");
  r = run(["resume", root, "--id", "hero-ref"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(fake, "log"), "utf8").trim().split("\n").length, 1); // one paid submit, not two
  const asset = load(root).assets.find((a) => a.id === "hero-ref");
  assert.deepEqual([asset.kind, asset.use, asset.path, asset.licence.id, asset.status], ["image", "reference", "3d/source/refs/hero-ref/01.png", "higgsfield-paid", "draft"]);
  r = run(["video", root, "--spend", "2", "--id", "hero-loop", "--app", "x/image-to-video", "--image", "3d/source/refs/hero-ref/01.png", "--prompt", "slow orbit"]);
  assert.match(r.stderr, /--image-key/);
  r = run(["video", root, "--spend", "2", "--id", "hero-loop", "--app", "x/image-to-video", "--image", "3d/source/refs/hero-ref/01.png", "--image-key", "image_url", "--prompt", "slow orbit"]);
  assert.equal(r.status, 0, r.stderr);
  const sent = JSON.parse(readFileSync(join(fake, "log"), "utf8").trim().split("\n")[1]);
  assert.deepEqual(sent.args, { prompt: "slow orbit", image_url: "https://upload.example/01.png" });
  assert.equal(load(root).assets.find((a) => a.id === "hero-loop").path, "site/public/media/hero-loop/01.png");
});
