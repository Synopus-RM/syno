#!/usr/bin/env node
// Syno 3D voice: narration, lip-sync, captions and sound effects, made ONCE at
// build time and served as static files, so visitors never cost anything.
// Sarvam AI speaks the Indian languages; ElevenLabs speaks English and other
// global languages, and makes the sound effects. Both are paid: nothing is
// made without an owner-approved spend entry in 3d/assets.json, and a line
// whose words, voice and model haven't changed is never made (or paid for) twice.
//
//   node voice.mjs init <root> --langs "en:elevenlabs:<voice id>,hi-IN:sarvam:shubh"
//   node voice.mjs check <root>
//   node voice.mjs estimate <root> [--price "sarvam=<per 1k chars>,elevenlabs=<per 1k chars>"]
//   node voice.mjs quota                       # ElevenLabs characters left this month
//   node voice.mjs make <root> --spend <n[,n]> [--only <line id>] [--lang <code>]
//   node voice.mjs sfx <root> --spend <n> [--only <sfx id>]
//   node voice.mjs config <root>               # writes site/voice.config.ts and records the files
//
// Keys come from the environment only: ELEVENLABS_API_KEY and SARVAM_API_KEY.
// Node standard library only.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MANIFEST, load as loadManifest, save as saveManifest } from "./manifest.mjs";

export const VOICE = "3d/voice.json";
export const ENCODE = "3d/voice-encode.sh";
export const FPS = 30;
export const ELEVENLABS = "https://api.elevenlabs.io";
export const SARVAM = "https://api.sarvam.ai";

// Sarvam text-to-speech languages (sarvamai SDK 0.1.51), with each language's own name.
export const SARVAM_LANGS = {
  "bn-IN": "বাংলা", "en-IN": "English (India)", "gu-IN": "ગુજરાતી", "hi-IN": "हिन्दी", "kn-IN": "ಕನ್ನಡ", "ml-IN": "മലയാളം",
  "mr-IN": "मराठी", "od-IN": "ଓଡ଼ିଆ", "pa-IN": "ਪੰਜਾਬੀ", "ta-IN": "தமிழ்", "te-IN": "తెలుగు",
};
// Own-language names for common ElevenLabs languages; anything else shows its code until the script names it.
export const GLOBAL_LABELS = { en: "English", ar: "العربية", de: "Deutsch", es: "Español", fr: "Français", it: "Italiano", ja: "日本語", ko: "한국어", ms: "Bahasa Melayu", nl: "Nederlands", pt: "Português", ru: "Русский", si: "සිංහල", zh: "中文" };
export const LIMITS = { sarvam: 2500, elevenlabs: 5000 };
const PROVIDERS = ["sarvam", "elevenlabs"];

const today = () => new Date().toISOString().slice(0, 10);
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

export function loadVoice(root) {
  const p = join(root, VOICE);
  if (!existsSync(p)) throw new Error(`No ${VOICE}. Run: node voice.mjs init ${root} --langs ...`);
  return readJson(p);
}
export const saveVoice = (root, v) => {
  mkdirSync(dirname(join(root, VOICE)), { recursive: true });
  writeFileSync(join(root, VOICE), JSON.stringify(v, null, 2) + "\n");
};

/** "en:elevenlabs:<voice>,hi-IN:sarvam:shubh" → language entries. */
export function parseLangs(spec = "") {
  return spec.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    const [code, provider, voice] = s.split(":");
    const lang = { code, label: SARVAM_LANGS[code] ?? GLOBAL_LABELS[code.split("-")[0]] ?? code, provider, voice: voice ?? null };
    lang.model = provider === "sarvam" ? "bulbul:v3" : "eleven_multilingual_v2";
    if (provider === "elevenlabs") lang.plan = "paid";
    return lang;
  });
}

/** A starter 3d/voice.json: one narration line per storyboard section. */
export function starterVoice(root, langs) {
  const sbPath = join(root, "3d", "storyboard.json");
  const sections = existsSync(sbPath) ? readJson(sbPath).sections ?? [] : [];
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    version: 1,
    default: langs[0]?.code ?? "en",
    languages: langs,
    lines: sections.map((s) => ({ id: slug(s.name), section: s.name, text: Object.fromEntries(langs.map((l) => [l.code, ""])) })),
    sfx: [],
    made: {},
  };
}

/** Problems with a voice script, as plain sentences. Empty when it is ready to make. */
export function checkVoice(v) {
  const out = [];
  const langs = v.languages ?? [];
  if (!langs.length) out.push("List at least one language.");
  for (const l of langs) {
    if (!PROVIDERS.includes(l.provider)) out.push(`${l.code}: the provider must be sarvam or elevenlabs, not "${l.provider}".`);
    if (l.provider === "sarvam" && !SARVAM_LANGS[l.code]) out.push(`${l.code}: Sarvam speaks ${Object.keys(SARVAM_LANGS).join(", ")}. Use ElevenLabs for this language.`);
    if (!l.voice) out.push(`${l.code}: choose a voice (an ElevenLabs voice id, or a Sarvam speaker such as shubh).`);
    if (l.provider === "elevenlabs" && l.plan === "free") out.push(`${l.code}: the ElevenLabs free plan doesn't allow commercial use. A business site needs a paid plan.`);
  }
  if (v.default && !langs.some((l) => l.code === v.default)) out.push(`The default language ${v.default} isn't in the list.`);
  const ids = new Set();
  for (const line of v.lines ?? []) {
    if (!line.id || ids.has(line.id)) out.push(`Each line needs its own id (${line.id ?? "missing"}).`);
    ids.add(line.id);
    for (const l of langs) {
      const t = line.text?.[l.code] ?? "";
      if (!t.trim()) out.push(`Line ${line.id} has no ${l.code} text.`);
      else if (t.length > (LIMITS[l.provider] ?? 2500)) out.push(`Line ${line.id} (${l.code}) is ${t.length} characters; ${l.provider} takes at most ${LIMITS[l.provider]}. Split it.`);
    }
  }
  for (const s of v.sfx ?? []) {
    if (!s.id || !s.prompt) out.push("Each sound effect needs an id and a prompt.");
    if (s.seconds != null && (s.seconds < 0.5 || s.seconds > 30)) out.push(`Sound effect ${s.id}: ElevenLabs makes 0.5 to 30 seconds.`);
  }
  return out;
}

/** The fingerprint of what would be sent; unchanged lines are never made again. */
export const lineHash = (lang, text) => createHash("sha1").update(JSON.stringify([lang.provider, lang.voice, lang.model, lang.settings ?? null, text])).digest("hex").slice(0, 16);
const key = (lineId, code) => `${lineId}@${code}`;
/** A made file still counts once Sarvam's WAV has been encoded to MP3 and removed. */
const onDisk = (root, made) => existsSync(join(root, made.source)) || existsSync(join(root, made.source.replace(/\.wav$/, ".mp3")));

/** What still needs making: [{line, lang, text}] where the file is missing or the words changed. */
export function pending(root, v) {
  const out = [];
  for (const line of v.lines ?? [])
    for (const lang of v.languages ?? []) {
      const text = line.text?.[lang.code] ?? "";
      if (!text.trim()) continue;
      const made = v.made?.[key(line.id, lang.code)];
      const fresh = made && made.hash === lineHash(lang, text) && onDisk(root, made);
      if (!fresh) out.push({ line, lang, text });
    }
  return out;
}

/** Characters to be sent per provider, and the cost if prices per 1,000 characters are given. */
export function estimate(root, v, prices = {}) {
  const chars = { sarvam: 0, elevenlabs: 0 };
  const todo = pending(root, v);
  for (const t of todo) chars[t.lang.provider] += t.text.length;
  const sfx = (v.sfx ?? []).filter((s) => !v.made?.[`sfx:${s.id}`]);
  const cost = Object.fromEntries(Object.entries(chars).filter(([p]) => prices[p] != null).map(([p, n]) => [p, Math.round((n / 1000) * prices[p] * 100) / 100]));
  return { lines: todo.length, chars, sfx: sfx.length, sfxSeconds: sfx.reduce((s, x) => s + (x.seconds ?? 5), 0), cost };
}

// ---------- audio analysis (pure JS) ----------

/** Reads a PCM WAV (16-bit integer or 32-bit float). Returns { sampleRate, channels, samples: Float32Array (mono) }. */
export function parseWav(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("Not a WAV file.");
  let off = 12, fmt = null, data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    let size = buf.readUInt32LE(off + 4);
    if (off + 8 + size > buf.length) size = buf.length - off - 8; // streamed WAVs may carry a placeholder size
    if (id === "fmt ") fmt = { format: buf.readUInt16LE(off + 8), channels: buf.readUInt16LE(off + 10), sampleRate: buf.readUInt32LE(off + 12), bits: buf.readUInt16LE(off + 22) };
    if (id === "data") data = buf.subarray(off + 8, off + 8 + size);
    off += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("The WAV has no fmt or data chunk.");
  const float = fmt.format === 3, step = fmt.bits / 8;
  if (!(fmt.format === 1 && fmt.bits === 16) && !(float && fmt.bits === 32)) throw new Error(`Unsupported WAV encoding (format ${fmt.format}, ${fmt.bits}-bit).`);
  const frames = Math.floor(data.length / (step * fmt.channels));
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let c = 0; c < fmt.channels; c++) {
      const at = (i * fmt.channels + c) * step;
      s += float ? data.readFloatLE(at) : data.readInt16LE(at) / 32768;
    }
    samples[i] = s / fmt.channels;
  }
  return { sampleRate: fmt.sampleRate, channels: fmt.channels, samples };
}

/** Smooths a 0..1 series (fast open, slower close) and packs it as digits 0-9. */
function pack(values) {
  let last = 0;
  return values.map((v) => {
    last = v > last ? last + (v - last) * 0.7 : last + (v - last) * 0.35;
    return Math.max(0, Math.min(9, Math.round(last * 9)));
  }).join("");
}

/** Mouth-open track from audio loudness: one digit 0-9 per frame. */
export function lipsFromSamples(samples, sampleRate, fps = FPS) {
  const per = Math.max(1, Math.round(sampleRate / fps));
  const rms = [];
  for (let i = 0; i < samples.length; i += per) {
    let s = 0;
    const end = Math.min(samples.length, i + per);
    for (let j = i; j < end; j++) s += samples[j] * samples[j];
    rms.push(Math.sqrt(s / (end - i)));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.95)] || 1;
  const gate = top * 0.12;
  return pack(rms.map((r) => (r < gate ? 0 : Math.min(1, (r - gate) / (top - gate)) ** 0.8)));
}

const OPEN_VOWELS = new Set([..."aeiouAEIOUáéíóúàèìòùäëïöü"]);
const CLOSED = new Set([..."mbpMBPfvFV"]);
/** How open the mouth is for one character of a timed transcript. */
export function openness(ch) {
  if (/[\s\p{P}\p{S}]/u.test(ch)) return 0;
  if (OPEN_VOWELS.has(ch)) return 1;
  if (CLOSED.has(ch)) return 0.1;
  if (/[a-z]/i.test(ch)) return 0.45;
  if (/\p{M}/u.test(ch)) return 0.85; // vowel signs in Indic and other scripts
  return 0.7;
}

/** Mouth-open track from ElevenLabs' per-character timings. */
export function lipsFromAlignment(al, fps = FPS) {
  const chars = al?.characters ?? [];
  const ends = al?.character_end_times_seconds ?? [];
  const starts = al?.character_start_times_seconds ?? [];
  const total = ends.length ? ends[ends.length - 1] : 0;
  const frames = Math.ceil(total * fps);
  const values = new Array(frames).fill(0);
  chars.forEach((c, i) => {
    const o = openness(c);
    for (let f = Math.floor(starts[i] * fps); f < Math.min(frames, Math.ceil(ends[i] * fps)); f++) values[f] = Math.max(values[f], o);
  });
  return pack(values);
}

// ---------- captions (WebVTT) ----------

const stamp = (t) => {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
};
export const toVtt = (cues) => "WEBVTT\n\n" + cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join("\n");

/** Caption cues from character timings: words grouped up to ~42 characters or a sentence end. */
export function cuesFromAlignment(al, max = 42) {
  const chars = al?.characters ?? [];
  const words = [];
  let w = null;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      if (w) words.push(w);
      w = null;
      return;
    }
    if (!w) w = { text: "", start: al.character_start_times_seconds[i], end: 0 };
    w.text += c;
    w.end = al.character_end_times_seconds[i];
  });
  if (w) words.push(w);
  const cues = [];
  let cue = null;
  for (const word of words) {
    if (cue && (cue.text.length + 1 + word.text.length > max)) {
      cues.push(cue);
      cue = null;
    }
    cue = cue ? { ...cue, text: `${cue.text} ${word.text}`, end: word.end } : { ...word };
    if (/[.!?।॥]$/.test(word.text)) {
      cues.push(cue);
      cue = null;
    }
  }
  if (cue) cues.push(cue);
  return cues;
}

/** Caption cues without timings: sentences spread over the audio by their length. */
export function cuesFromText(text, seconds) {
  const parts = text.match(/[^.!?।॥]+[.!?।॥]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const total = parts.reduce((s, p) => s + p.length, 0) || 1;
  let t = 0;
  return parts.map((p, i) => {
    const start = t;
    t = i === parts.length - 1 ? seconds : t + (p.length / total) * seconds;
    return { start, end: t, text: p };
  });
}

// ---------- the providers ----------

function needKey(name) {
  const k = process.env[name];
  if (!k) throw new Error(`${name} is not set. Put it in the environment, never in the chat or a committed file.`);
  return k;
}

async function call(fetchImpl, url, init, what) {
  const res = await fetchImpl(url, init);
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${what} failed: HTTP ${res.status} ${body.slice(0, 300)}`);
  }
  return res;
}

/** ElevenLabs speech with character timings. Returns { audio: Buffer, ext, lips, cues, seconds }. */
export async function elevenlabsSpeak(lang, text, { fetch: f = fetch } = {}) {
  const q = new URLSearchParams({ output_format: lang.format ?? "mp3_44100_128" });
  const body = { text, model_id: lang.model ?? "eleven_multilingual_v2" };
  if (!/multilingual_v2/.test(body.model_id)) body.language_code = lang.code.split("-")[0];
  if (lang.settings) body.voice_settings = lang.settings;
  if (lang.seed != null) body.seed = lang.seed;
  const res = await call(f, `${ELEVENLABS}/v1/text-to-speech/${encodeURIComponent(lang.voice)}/with-timestamps?${q}`, {
    method: "POST", headers: { "xi-api-key": needKey("ELEVENLABS_API_KEY"), "content-type": "application/json" }, body: JSON.stringify(body),
  }, "ElevenLabs speech");
  const json = await res.json();
  const al = json.alignment ?? json.normalized_alignment;
  const ends = al?.character_end_times_seconds ?? [];
  return { audio: Buffer.from(json.audio_base64, "base64"), ext: "mp3", lips: lipsFromAlignment(al), cues: cuesFromAlignment(al), seconds: ends.length ? ends[ends.length - 1] : null };
}

/** Sarvam speech as WAV, analysed here for lip-sync. Returns { audio, ext, lips, cues, seconds }. */
export async function sarvamSpeak(lang, text, { fetch: f = fetch } = {}) {
  const body = { text, language_code: lang.code, speaker: lang.voice, model: lang.model ?? "bulbul:v3", speech_sample_rate: 24000, ...(lang.settings ?? {}) };
  const res = await call(f, `${SARVAM}/text-to-speech`, {
    method: "POST", headers: { "api-subscription-key": needKey("SARVAM_API_KEY"), "content-type": "application/json" }, body: JSON.stringify(body),
  }, "Sarvam speech");
  const json = await res.json();
  const audio = Buffer.concat((json.audios ?? []).map((a) => Buffer.from(a, "base64")));
  const wav = parseWav(audio);
  const seconds = wav.samples.length / wav.sampleRate;
  return { audio, ext: "wav", lips: lipsFromSamples(wav.samples, wav.sampleRate), cues: cuesFromText(text, seconds), seconds };
}

/** ElevenLabs sound effect (MP3). */
export async function elevenlabsSfx(s, { fetch: f = fetch } = {}) {
  const body = { text: s.prompt, loop: Boolean(s.loop), prompt_influence: s.influence ?? 0.3 };
  if (s.seconds != null) body.duration_seconds = s.seconds;
  const res = await call(f, `${ELEVENLABS}/v1/sound-generation?output_format=mp3_44100_128`, {
    method: "POST", headers: { "xi-api-key": needKey("ELEVENLABS_API_KEY"), "content-type": "application/json" }, body: JSON.stringify(body),
  }, "ElevenLabs sound effect");
  return Buffer.from(await res.arrayBuffer());
}

/** Characters used this month on ElevenLabs. */
export async function elevenlabsQuota({ fetch: f = fetch } = {}) {
  const res = await call(f, `${ELEVENLABS}/v1/user/subscription`, { headers: { "xi-api-key": needKey("ELEVENLABS_API_KEY") } }, "ElevenLabs subscription");
  const s = await res.json();
  return { tier: s.tier, used: s.character_count, limit: s.character_limit, left: s.character_limit - s.character_count };
}

// ---------- making files ----------

/** The approved spend entries named by --spend, keyed by tool. Stops on anything unapproved. */
export function approvedSpend(root, numbers) {
  const m = loadManifest(root);
  const out = {};
  for (const n of String(numbers ?? "").split(",").map(Number).filter(Boolean)) {
    const e = m.spend?.[n - 1];
    if (!e) throw new Error(`There is no spend entry ${n}.`);
    if (!e.approvedOn) throw new Error(`Spend entry ${n} (${e.tool}) has no owner approval. Ask the owner first.`);
    out[String(e.tool).toLowerCase()] = n;
  }
  if (!Object.keys(out).length) throw new Error("Give --spend N (or N,M): the approved spend entries for Sarvam and ElevenLabs.");
  return out;
}

function addUnits(root, n, units) {
  const m = loadManifest(root);
  const e = m.spend[n - 1];
  e.units = (e.units ?? 0) + units;
  e.unit = "characters";
  saveManifest(root, m);
}

const site = (v) => v.site ?? "site";
const publicPath = (v, code, id, ext) => join(site(v), "public", "voice", code, `${id}.${ext}`);

/** Makes every pending line (or one), writing audio, .lips.json and .vtt. Returns the list made. */
export async function makeLines(root, { spend, only, lang: onlyLang, fetch: f = fetch, log = console.log } = {}) {
  const v = loadVoice(root);
  const problems = checkVoice(v);
  if (problems.length) throw new Error(`Fix the voice script first:\n- ${problems.join("\n- ")}`);
  const todo = pending(root, v).filter((t) => (!only || t.line.id === only) && (!onlyLang || t.lang.code === onlyLang));
  if (!todo.length) {
    log("Nothing to make: every line is made and unchanged.");
    return [];
  }
  const entries = approvedSpend(root, spend);
  for (const p of new Set(todo.map((t) => t.lang.provider))) if (!entries[p]) throw new Error(`No approved spend entry for ${p} was given. Ask the owner, record it, and pass its number with --spend.`);
  const made = [];
  const encode = [];
  for (const { line, lang, text } of todo) {
    const r = lang.provider === "sarvam" ? await sarvamSpeak(lang, text, { fetch: f }) : await elevenlabsSpeak(lang, text, { fetch: f });
    const audioPath = publicPath(v, lang.code, line.id, r.ext);
    const base = publicPath(v, lang.code, line.id, "");
    mkdirSync(join(root, dirname(audioPath)), { recursive: true });
    writeFileSync(join(root, audioPath), r.audio);
    writeFileSync(join(root, `${base}lips.json`), JSON.stringify({ fps: FPS, open: r.lips }) + "\n");
    writeFileSync(join(root, `${base}vtt`), toVtt(r.cues));
    if (r.ext === "wav") encode.push(`ffmpeg -y -loglevel error -i "${audioPath}" -ac 1 -b:a 64k "${base}mp3" && rm "${audioPath}"`);
    v.made ??= {};
    v.made[key(line.id, lang.code)] = { hash: lineHash(lang, text), provider: lang.provider, source: audioPath, seconds: r.seconds ? Math.round(r.seconds * 100) / 100 : null, chars: text.length, on: today() };
    saveVoice(root, v);
    addUnits(root, entries[lang.provider], text.length);
    made.push({ id: line.id, lang: lang.code, file: audioPath, seconds: r.seconds });
    log(`made ${line.id} (${lang.code}) ${r.seconds ? r.seconds.toFixed(1) + " s" : ""}`);
  }
  if (encode.length) {
    writeFileSync(join(root, ENCODE), `#!/bin/sh\n# Encode Sarvam's WAV narration to MP3 for the web (run from the project root).\nset -e\n${encode.join("\n")}\n`);
    log(`Sarvam audio is WAV. Encode it for the web with: sh ${ENCODE}  (needs ffmpeg; run it through gov run)`);
  }
  return made;
}

/** Makes the sound effects not yet made. */
export async function makeSfx(root, { spend, only, fetch: f = fetch, log = console.log } = {}) {
  const v = loadVoice(root);
  const todo = (v.sfx ?? []).filter((s) => (!only || s.id === only) && !(v.made?.[`sfx:${s.id}`] && onDisk(root, v.made[`sfx:${s.id}`])));
  if (!todo.length) return [];
  const entries = approvedSpend(root, spend);
  if (!entries.elevenlabs) throw new Error("Sound effects need an approved ElevenLabs spend entry.");
  const out = [];
  for (const s of todo) {
    const file = join(site(v), "public", "voice", "sfx", `${s.id}.mp3`);
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), await elevenlabsSfx(s, { fetch: f }));
    v.made ??= {};
    v.made[`sfx:${s.id}`] = { provider: "elevenlabs", source: file, on: today() };
    saveVoice(root, v);
    out.push(file);
    log(`made sound effect ${s.id}`);
  }
  return out;
}

/** The served file for a made line: the MP3 once encoded, else what was made. */
function served(root, made) {
  const mp3 = made.source.replace(/\.wav$/, ".mp3");
  return existsSync(join(root, mp3)) ? mp3 : made.source;
}
const url = (v, p) => "/" + relative(join(site(v), "public"), p).split("\\").join("/");

/** Writes site/voice.config.ts for the narration player, and records every audio file in the manifest. */
export function writeConfig(root) {
  const v = loadVoice(root);
  const lines = (v.lines ?? []).map((line) => {
    const tracks = {};
    for (const l of v.languages) {
      const made = v.made?.[key(line.id, l.code)];
      if (!made) continue;
      const audio = served(root, made);
      const base = made.source.replace(/\.(wav|mp3)$/, ".");
      const ver = `?v=${made.hash.slice(0, 8)}`; // a remade line gets a new URL, so long caching is safe
      tracks[l.code] = { audio: url(v, audio) + ver, lips: url(v, `${base}lips.json`) + ver, captions: url(v, `${base}vtt`) + ver, seconds: made.seconds };
    }
    return { id: line.id, section: line.section ?? null, tracks };
  });
  const sfx = (v.sfx ?? []).filter((s) => v.made?.[`sfx:${s.id}`]).map((s) => ({ id: s.id, src: `${url(v, v.made[`sfx:${s.id}`].source)}?v=${v.made[`sfx:${s.id}`].on}`, loop: Boolean(s.loop) }));
  const config = { default: v.default, languages: v.languages.map((l) => ({ code: l.code, label: l.label ?? l.code })), lines, sfx };
  const out = join(root, site(v), "voice.config.ts");
  writeFileSync(out, `// Written by Syno 3D voice.mjs config from 3d/voice.json. Don't edit by hand: change\n// the script and run it again.\nimport type { VoiceConfig } from "@/lib/voice-types";\n\nexport const voice: VoiceConfig = ${JSON.stringify(config, null, 2)};\n`);

  // Record each served audio file, with the licence of the provider and plan that made it.
  if (existsSync(join(root, MANIFEST))) {
    const m = loadManifest(root);
    const record = (id, path, provider, langCode) => {
      const lang = v.languages.find((l) => l.code === langCode);
      const licenceId = provider === "sarvam" ? "sarvam-api" : lang?.plan === "free" ? "elevenlabs-free" : "elevenlabs-paid";
      const prior = m.assets.find((a) => a.id === id);
      const entry = {
        id, kind: "audio", path, source: provider, sourceUrl: null,
        licence: prior?.licence?.id === licenceId ? prior.licence : { id: licenceId, attribution: null, accepted: null },
        load: "lazy", status: prior?.path === path ? prior.status : "draft", addedOn: prior?.addedOn ?? today(),
        bytes: existsSync(join(root, path)) ? statSync(join(root, path)).size : null,
      };
      if (prior?.approvedOn && prior.path === path) entry.approvedOn = prior.approvedOn;
      m.assets = m.assets.filter((a) => a.id !== id).concat(entry);
    };
    for (const line of v.lines ?? [])
      for (const l of v.languages) {
        const made = v.made?.[key(line.id, l.code)];
        if (made) record(`voice-${line.id}-${l.code}`, served(root, made), made.provider, l.code);
      }
    for (const s of v.sfx ?? []) if (v.made?.[`sfx:${s.id}`]) record(`sfx-${s.id}`, v.made[`sfx:${s.id}`].source, "elevenlabs", null);
    saveManifest(root, m);
  }
  return { file: relative(root, out), lines: lines.length, sfx: sfx.length };
}

// ---------- command line ----------

function flags(argv) {
  const f = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      f[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    } else f._.push(argv[i]);
  }
  return f;
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const f = flags(rest);
  const root = resolve(f._[0] ?? ".");
  switch (cmd) {
    case "init": {
      if (existsSync(join(root, VOICE)) && !f.force) throw new Error(`${VOICE} already exists. Edit it, or pass --force to start again.`);
      const langs = parseLangs(f.langs);
      if (!langs.length) throw new Error('Give --langs "en:elevenlabs:<voice id>,hi-IN:sarvam:shubh"');
      saveVoice(root, starterVoice(root, langs));
      console.log(`Wrote ${VOICE}. Write each line's words in every language, then run check.`);
      break;
    }
    case "check": {
      const p = checkVoice(loadVoice(root));
      console.log(p.length ? p.map((x) => `- ${x}`).join("\n") : "The voice script is ready.");
      process.exitCode = p.length ? 1 : 0;
      break;
    }
    case "estimate": {
      const prices = Object.fromEntries(String(f.price ?? "").split(",").filter(Boolean).map((s) => s.split("=")).map(([k, n]) => [k, Number(n)]));
      const e = estimate(root, loadVoice(root), prices);
      console.log(JSON.stringify(e, null, 2));
      if (!Object.keys(e.cost).length) console.log("Give --price with each provider's current price per 1,000 characters (from the owner's plan) to turn this into money.");
      break;
    }
    case "quota":
      console.log(JSON.stringify(await elevenlabsQuota(), null, 2));
      break;
    case "make":
      await makeLines(root, { spend: f.spend, only: f.only, lang: f.lang });
      break;
    case "sfx":
      await makeSfx(root, { spend: f.spend, only: f.only });
      break;
    case "config":
      console.log(JSON.stringify(writeConfig(root)));
      break;
    default:
      console.log("Usage: voice.mjs init|check|estimate|quota|make|sfx|config <root> [flags]");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
