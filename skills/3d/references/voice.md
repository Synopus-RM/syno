# Voice: narration, lip-sync, captions, sound and the live avatar

Voice is made **once, at build time**, and served as static files. A visitor who listens costs nothing, and only lines whose words, voice or model changed are ever made again. The live talking avatar is the one exception: it runs only when the brief asks for it, is switched off by default, and can only be reached through a guarded server route.

## Who speaks which language

| Languages | Provider | Model | Voices |
|---|---|---|---|
| Bengali, English (India), Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu (`bn-IN`, `en-IN`, `gu-IN`, `hi-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`) | Sarvam AI | `bulbul:v3` (37 speakers, such as `shubh`, `kavitha`, `anand`, `priya`) or `bulbul:v4-flash` (200+ personas named like `simran_en_customer`) | Speakers belong to one model; a mismatch is refused |
| English and other global languages | ElevenLabs | `eleven_multilingual_v2` (default), `eleven_v3`, `eleven_flash_v2_5` | A voice id from the owner's ElevenLabs voice library |
| Sound effects (0.5 to 30 s, optionally looping) | ElevenLabs | Sound effects | |

These were checked against the official SDKs: `sarvamai` 0.1.51 and `elevenlabs` 2.85 (2026-12). Write Indian-language lines in their own script, not in Latin letters. Sarvam reads code-mixed English and Indian text well.

## The script: `3d/voice.json`

```bash
node "$S3D/voice.mjs" init <root> --langs "en:elevenlabs:<voice id>,ta-IN:sarvam:kavitha,hi-IN:sarvam:shubh"
```

This writes one line per storyboard section, with an empty text for each language. Write the words with the owner; the art direction's sound mood sets the voice. Optional settings per language: `model`, `settings` (ElevenLabs `voice_settings`; for Sarvam, `pace`, `pitch`, `loudness` or `temperature`), `seed` (ElevenLabs), and `plan` (`paid` or `free` for ElevenLabs). The ElevenLabs free plan doesn't allow commercial use, so `check` refuses it.

```bash
node "$S3D/voice.mjs" check <root>
node "$S3D/voice.mjs" estimate <root> --price "sarvam=<per 1k chars>,elevenlabs=<per 1k chars>"
node "$S3D/voice.mjs" quota                     # ElevenLabs characters left this month
```

**Gate 2 (paid spend).** Show the owner the estimate. Take each price from the owner's current plan, never from memory. Record one spend entry per provider with `manifest.mjs spend ... --approved`, and pass their numbers to `make`.

## Making the files

```bash
node "$S3D/voice.mjs" make <root> --spend 3,4          # every pending line, in every language
node "$S3D/voice.mjs" sfx <root> --spend 4             # the sound effects
sh 3d/voice-encode.sh                                  # Sarvam's WAV to 64 kbps MP3 (ffmpeg), through gov run
node "$S3D/voice.mjs" config <root>                    # writes site/voice.config.ts and records every file
```

Each line gets three files in `site/public/voice/<language>/`:

| File | What it is |
|---|---|
| `<id>.mp3` | The audio |
| `<id>.lips.json` | How open the mouth is, one digit 0–9 per frame at 30 fps. ElevenLabs lines are timed from its per-character timings (vowels open, m/b/p close), and Sarvam lines from the loudness of the audio |
| `<id>.vtt` | Captions. ElevenLabs captions are timed word by word; Sarvam captions are spread over the audio by sentence |

The keys come from the environment only (`ELEVENLABS_API_KEY`, `SARVAM_API_KEY`) on the machine that makes the files. A site that only plays narration never needs them.

`config` writes each file's URL with `?v=<fingerprint>`, so a remade line gets a new URL and long caching stays safe. It records every audio file in `3d/assets.json` under the provider's licence (`sarvam-api` needs the owner's acceptance; `elevenlabs-paid` is allowed). The files then go to the asset review like any other asset.

## On the site: `extras.mjs voice`

```bash
node "$S3D/extras.mjs" <root> voice --dry-run
node "$S3D/extras.mjs" <root> voice
```

This adds:

- `components/Narration.tsx`: the play button, the language switch and the captions.
  - It never plays until the visitor presses play.
  - When page sections carry `data-voice-section="<section name>"`, the line follows the section in view. Otherwise the lines play in order.
  - Captions sit in a polite live region, tagged with their language.
- `components/LanguageSwitch.tsx`: Astryx's SegmentedControl, with each language shown in its own script. Over four languages, use Astryx's Selector instead.
- `lib/lipsync.ts`, `lib/sound.ts` (`playSfx(id)`, silent until the visitor turns sound on, and off on Save-Data), and `lib/voice-types.ts`.

Place `<Narration />` in the layout and style it from the direction (`Narration.module.css` holds layout only).

**The mouth.** The core starter's `components/Mouth.tsx` moves the hero's mouth from `lib/mouth.ts`, whatever is speaking. It uses a mouth-open morph target (`jawOpen`, `mouthOpen` or `viseme_aa`, or the name in `scene.config.ts` → `hero.mouth.morph`), or else the jaw bone (`hero.mouth.jaw`, rotated on `axis` by up to `maxAngle` radians). `clips.py` maps the jaw as `jaw` in its bone map; use the same bone name here. `<Mouth />` runs after `<Hero />`, so the voice moves the mouth while an idle or gesture clip moves the body. Don't key the jaw in the talk clip used under narration.

## The live talking avatar: `extras.mjs live`

Use it only when the brief asks for a conversation; pre-made narration covers a guided tour.

1. The owner creates an agent in their ElevenLabs account, with its instructions, knowledge, voice, languages (Hindi, Tamil and many more are supported) and a spending limit. Set the agent to require authorisation.
2. `node "$S3D/extras.mjs" <root> live`, then install through `gov run`.
3. Set `LIVE_AVATAR=on`, `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` in the host's server-side environment (`.env.local` for local runs).
4. Place `<LiveAvatar name="<character>" />` near the avatar.

How it is kept safe and cheap:

- `app/api/agent/route.ts` hands the browser a short-lived signed URL. The key stays on the server.
- The route answers only POSTs from the site's own origin, allows 3 a minute per visitor, and is off unless `LIVE_AVATAR=on`.
- The ElevenLabs SDK (about 670 KB) downloads only when the visitor presses "Talk", and the microphone is asked for only then.
- The mouth follows the agent's output volume.
- A privacy notice for voice processing is needed. `/syno:compliance` checks it.

Sarvam isn't used for live conversation here. Its streaming APIs could carry one, but that also needs a language model in between, so that is left for a later phase.

## Checks (`gates.mjs`)

| Check | Fails or warns when |
|---|---|
| `voice:missing` | A line has words but no made file |
| `voice:stale` | The words changed after the file was made |
| `voice:config` | `voice.config.ts` doesn't list every made file at its current fingerprint |
| `voice:captions` | A narration file has no `.vtt` beside it |
| `voice:wav` (warn) | WAV files were shipped instead of MP3 |
| `media:unrecorded` | An audio file isn't in `3d/assets.json` |
| `security:paid-route:*` | A server route calls a paid voice or media API without `sameOrigin` and `rateLimit` |
