# Syno 3D playbook

How to build a 3D website from brief to launch. Any coding agent can follow it (Claude Code, Codex, Gemini CLI or another). Claude Code users get the same steps through `/syno:3d`. The scripts need only Node.js 18+; the Blender script runs inside Blender.

`$S3D` below means the folder that holds this workflow's `scripts/`. In a Syno install that is `${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts`; otherwise it is wherever the Syno repository's `skills/3d/scripts` folder was copied.

## Ground rules

1. **The owner decides.** Stop at each of the four gates below and wait for a clear yes. Never assume one.
2. **Free and local first.** Use open tools (Blender, Poly Haven, Three.js, Hunyuan3D, UniRig) before paid APIs. Before any paid call (Tripo, Higgsfield, ElevenLabs, Sarvam), show the estimated cost, wait for a yes, and record it with `manifest.mjs spend ... --approved`. Make voice and video once, at build time, so visitors cost nothing; never make an unchanged line twice.
3. **Every asset gets a record.** Each model, HDRI, texture, image, video and audio file goes into `3d/assets.json` with its source, licence, load timing and size. An unrecorded file blocks release.
4. **Licences block.** Non-commercial or unknown licences block release. Conditional licences, such as Tencent Hunyuan 3D's territory limits, block until the owner records acceptance.
5. **Keys never reach the browser.** Keys for making assets stay in the environment of the machine that makes them. The only key the running site may need (the live avatar's) lives in `site/.env.local` (gitignored) or the host's settings, read only in a `site/app/api/*` route guarded by `sameOrigin` and `rateLimit`. A key never goes in a `NEXT_PUBLIC_` variable or in client code.
6. **Mobile first.** Assets loaded at first paint must stay at or under 5 MB. Models need Draco or Meshopt geometry and KTX2 or WebP textures. The site must hold 60 fps on a mid-range Android phone, and low-end devices get a 2D poster.
7. **Every site looks like itself.** The starter is unstyled on purpose. Each project gets its own art direction, and no layout, palette or motion language is reused from another project.
8. **The credit is locked.** Every site shows "Designed & Developed by Akmo Solutions Private Limited", with the company name linked to https://akmosolutions.com. Style it to fit the art direction, but never change the words or the link.
9. **Heavy jobs one at a time.** Run `npm install`, builds, Blender exports and GPU generation one at a time. In Syno, run each through `gov run --label "<what>" -- '<command>'`.

## Stage 0: Set up

```bash
node "$S3D/scaffold.mjs" <project root> --name "<Site name>" --lang en --description "<one line>" --dry-run
node "$S3D/scaffold.mjs" <project root> --name "<Site name>" --lang en --description "<one line>"
```

This creates `3d/brief.md`, `3d/assets.json`, `3d/PLAYBOOK.md`, `3d/source/`, `3d/renders/`, the `site/` starter, an `AGENTS.md` section and `.gitignore` lines. Existing files are kept.

## Stage 1: Brief  →  **Gate 1: brief sign-off**

Fill in `3d/brief.md` with the owner: site kind, audience and devices, the hero, models, characters, camera, references, media, languages, spend cap, host. Set the cap with `manifest.mjs init` flags or by editing `budget.spendCap` in `3d/assets.json`. Ask the owner to sign off. Nothing is generated before they do.

## Stage 2: Art direction

Write **three distinct directions** (see `references/art-direction.md`): a name, one-line idea, palette, type pairing, lighting and HDRI mood, materials, camera and motion language, layout, sound mood. Optionally propose 3 matching **CPP 3D Styles** recipes (`references/cpp-3d-styles.md`). Each must be clearly different from the other two and from any earlier project. Show them side by side. The owner picks one (or a blend). Save it as `3d/direction.json`.

## Stage 2b: Motion storyboard

Plan each section's one move (3 to 8 sections) in `3d/storyboard.json`, preview it in NullMotion, and get the owner's approval. See `references/storyboard.md`.

```bash
node "$S3D/storyboard.mjs" init <root>        # then rewrite the sections from the brief
node "$S3D/storyboard.mjs" check <root>
node "$S3D/storyboard.mjs" export <root> --nullmotion <NullMotion folder>
node "$S3D/storyboard.mjs" approve <root> --note "<owner's words>"   # only after their yes
```

## Stage 3: Asset plan  →  **Gate 2: paid spend** (only if anything costs money)

Check the GPU first, then pick routes from its memory (`references/generation.md`):

```bash
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits    # on the GPU machine
node "$S3D/route.mjs" <root> --vram <MB> --gpu "<name>" --save
```

List every asset with its route:

| Need | Route, in order of preference |
|---|---|
| Lighting / environment | Poly Haven HDRI (CC0) |
| Surfaces | Poly Haven textures (CC0) |
| Generic props | Poly Haven models (CC0), then Blender |
| Hero product / bespoke object | Owner's CAD or photos, then Hunyuan3D (local GPU), then Tripo (paid fallback) |
| Characters | Hunyuan3D or Tripo, then a rig (UniRig, Blender Rigify or Tripo), then Blender clips (`clips.py`) |
| Reference images | Owner's photos, then a Blender render, then Higgsfield |
| Hero video loop | A Blender render of the real model or a local CPP 3D Styles C++20 render (MIT), then Higgsfield |
| Promo reel clips | Screen recordings of the built site, Blender renders, or local CPP 3D Styles renders, then Higgsfield |
| Metric photo reconstruction (non-commercial prototypes only) | Map Anything (`>= 12 GB` VRAM, weights `CC-BY-NC-4.0` blocked on commercial releases); commercial sites use CAD, photogrammetry or Blender |
| Narration | Sarvam (Indian languages), ElevenLabs (English and global) |
| Sound effects | Sounds the owner already licenses, then ElevenLabs |
| Live talking avatar | An ElevenLabs agent, only if the brief asks for a conversation |

Hunyuan3D's licence doesn't allow its output to be used or displayed in the EU, the UK or South Korea. If the site must serve visitors there, use Tripo or Blender for those models.

Estimate any paid use and ask the owner. Record each yes with `node "$S3D/manifest.mjs" spend <root> --tool <tool> --what "<what>" --estimate <n> --approved`.

## Stage 4: Make the assets

**Poly Haven** (no key needed):

```bash
node "$S3D/polyhaven.mjs" search hdris --q studio
node "$S3D/polyhaven.mjs" get <root> <id> --res 1k            # HDRIs: 1k for the web, 2k at most
node "$S3D/polyhaven.mjs" get <root> <id> --res 1k --format gltf   # models
```

**Blender** (through Blender MCP, or headless): compose, light and tidy the scene, then export each web model:

```bash
blender -b 3d/source/hero.blend -P "$S3D/blender/export_web.py" -- --out site/public/3d/models/hero.glb --max-tris 60000
```

Through Blender MCP, run the same file with `execute_blender_code` (see `references/blender-mcp.md`).

**Hunyuan3D** (free, the owner's GPU; `references/generation.md`):

```bash
python api_server.py --host 127.0.0.1 --port 8081 --model_path tencent/Hunyuan3D-2mini   # on the GPU machine, in the Hunyuan3D-2 repo
node "$S3D/hunyuan.mjs" generate <root> --id hero --image 3d/source/refs/hero.png --seed 1234
```

**Tripo** (paid fallback, only with an approved spend entry):

```bash
python "$S3D/tripo_job.py" image <root> --spend <n> --id hero-tripo --image 3d/source/refs/hero.png
```

**Characters** (`references/rigging.md`): rig with UniRig (`generate_skeleton.sh`, `generate_skin.sh`, `merge.sh`), Blender Rigify, or Tripo. Then key idle, talk, wave and point with `blender/clips.py`: suggest the bone map, check it, then key.

Record every cleaned, rigged or animated version with `manifest.mjs add ... --from <source id>`, so it keeps the source's licence.

**Optimise every model**, whatever its source:

```bash
cd site && npx gltf-transform optimize public/3d/models/hero.glb public/3d/models/hero.glb --compress draco --texture-compress webp --texture-size 2048
```

Use `--texture-compress ktx2` when KTX-Software (`toktx`) is installed; it's lighter on GPU memory.

**Record** each file that isn't from Poly Haven:

```bash
node "$S3D/manifest.mjs" add <root> --id hero --kind model --path site/public/3d/models/hero.glb --source blender --licence owner --load initial
```

**Voice** (`references/voice.md`): write `3d/voice.json` with the owner, estimate, ask, then make it once.

```bash
node "$S3D/voice.mjs" init <root> --langs "en:elevenlabs:<voice id>,ta-IN:sarvam:kavitha"
node "$S3D/voice.mjs" check <root>
node "$S3D/voice.mjs" estimate <root> --price "sarvam=<per 1k chars>,elevenlabs=<per 1k chars>"
node "$S3D/voice.mjs" make <root> --spend <n,m>            # SARVAM_API_KEY and ELEVENLABS_API_KEY in the environment
sh 3d/voice-encode.sh                                       # Sarvam's WAV to MP3 (ffmpeg)
node "$S3D/voice.mjs" config <root>                         # site/voice.config.ts, and every file recorded
```

**Higgsfield** (`references/media.md`, paid, only with an approved spend entry):

```bash
python "$S3D/higgsfield.py" image <root> --spend <n> --id hero-ref --app <app id from Higgsfield Cloud> --prompt "..."
python "$S3D/higgsfield.py" video <root> --spend <n> --id hero-loop --app <app id> --image <still> --image-key <input name> --prompt "..." --use site
```

**Poster:** render a still of the hero view to `site/public/3d/poster.webp` (1600 px wide, under 200 KB) and record it.

## Stage 5: Asset review  →  **Gate 3: asset review**

Show the owner each asset: a render or screenshot, its triangle count, file size and licence. Approve with `manifest.mjs approve <root> <id...>`. Reject with `manifest.mjs reject <root> <id> --reason "..."` and remake it. Record conditional licences only on the owner's words, with `manifest.mjs accept-licence <root> <id> --note "..."`.

## Stage 6: Build the site

1. Generate the Astryx theme with `node "$S3D/astryx-theme.mjs" <root>`, then replace `site/app/globals.css` entirely with the chosen direction's design. Put element rules inside `@layer reset { }` (see `references/astryx.md`). Both `SYNO-3D-UNSTYLED` markers must be gone. Every 2D control comes from Astryx, and never from a stock Astryx theme.
2. Point `site/scene.config.ts` at the approved assets.
3. Build the sections, copy, camera moves and interactions from the brief and the approved storyboard. Keep the 3D scene behind `SceneGate`, so low-end devices get the poster.
4. If the brief has voice, add `node "$S3D/extras.mjs" <root> voice` (narration, captions, language switch, lip-sync) and, for a conversation, `live` (the guarded ElevenLabs agent route). Mark sections with `data-voice-section`. See `references/voice.md`.
5. Restyle the credit footer to fit the direction without changing its words or link.
6. `cd site && npm install && npm run build` (through `gov run` in Syno).

## Stage 7: Quality check  →  **Gate 4: pre-deploy QC**

```bash
node "$S3D/gates.mjs" <root> --record
```

Every FAIL must be fixed or explicitly overridden by the owner with a reason. In Syno, `/syno:sigma` shows the 3D items in the release gate. Then check on a real mid-range Android phone (or a throttled browser) that the scene holds 60 fps and is usable within 3 seconds on a 4G connection. Check keyboard access and reduced motion too. Show the owner the results and wait for the go-ahead.

## Stage 7b: Promo reel (if the brief has one)

Cut it from the approved storyboard and check it in NullMotion (`references/media.md`):

```bash
node "$S3D/reel.mjs" init <root> --aspect 9:16 --lang en
node "$S3D/reel.mjs" check <root>
node "$S3D/reel.mjs" plan <root> && sh 3d/reel.sh
node "$S3D/storyboard.mjs" export <root> --nullmotion <NullMotion folder> --film 3d/media/reel.mp4
```

Show the owner the reel over the storyboard, section by section, and record it after their yes. Publishing it is a separate yes.

## Stage 8: Deploy

Use the host the brief named (see `references/deploy.md`): Vercel, Cloudflare Pages (with big files on R2), Hostinger, or a static export. Every deploy, push or DNS change gets its own yes.

## Stage 9: Record

Write one changelog entry for the release (in Syno, `/syno:change`), and keep `3d/assets.json` and `3d/direction.json` with the project.
