---
name: 3d-assets
description: Syno 3D assets. Plans, makes and records a 3D website's models, rigs, clips, HDRIs, posters, Higgsfield media and Sarvam or ElevenLabs narration (Poly Haven, Hunyuan3D, Tripo, UniRig, Blender MCP), with licence and spend checks and the owner's asset review. Use for stages 3 to 5 of the 3D workflow, or to add or replace one asset or voice line.
---

# Syno 3D assets

## Syno rules for this skill

- **The owner decides.** Gate 2 (any paid spend) and Gate 3 (asset review) are asked with AskUserQuestion. Nothing is bought or approved on the owner's behalf.
- **Heavy work goes through Syno Governor.** Run Blender exports and renders, optimise runs on big files, and ffmpeg encodes with `gov run --label "3d: <what>" -- '<command>'` and `run_in_background: true`.
- **DMAIC step: Improve.**

Scripts are in `${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/`, written `$S3D`. References are in `${CLAUDE_PLUGIN_ROOT}/skills/3d/references/`.

## Stage 3: the asset plan

From `3d/brief.md` and `3d/direction.json`, list every asset in a table: id, kind, route, triangles or resolution, first-load or lazy, cost. Pick each route in this order (see `references/tools.md`):

1. The owner already has it (CAD, model, photos, logo).
2. Poly Haven (CC0): HDRIs, textures, generic props.
3. Made or adapted in Blender through Blender MCP.
4. Generated: Hunyuan3D on the owner's GPU, then Tripo (paid) as the fallback. See `references/generation.md`.
5. Characters: generate, then rig (UniRig, Blender Rigify or Tripo), then key clips in Blender. See `references/rigging.md`.
6. Images and video: owner's photos and Blender renders first, then Higgsfield (paid). See `references/media.md`.
7. Voice: Sarvam for Indian languages, ElevenLabs for others and for sound effects, made once at build time. See `references/voice.md`.

**First, the device check.** Ask the owner to run `nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits` on the GPU machine, or run it there yourself if the session is attached to that computer. Then run `node "$S3D/route.mjs" <root> --vram <MB> --gpu "<name>" --save` and show the routes. Every generation, texture and rig choice follows `3d/device.json`.

Keep first-load assets inside 5 MB: usually the hero model, one 1k HDRI and the poster. Everything else is lazy.

For voice, write `3d/voice.json` with the owner first (`voice.mjs init`, then the words of every line in every language), and get the estimate from `voice.mjs estimate --price ...`, using prices from the owner's current plans.

**Gate 2.** If anything costs money, show each paid item with its estimate and the running total against the spend cap. Ask "Approve this spend?" with the options "Approve all", "Approve some" and "Find free routes". Record each approved item with `node "$S3D/manifest.mjs" spend <root> --tool .. --what ".." --estimate .. --approved`, and record nothing that wasn't approved.

## Stage 4: make each asset

**Poly Haven.** `node "$S3D/polyhaven.mjs" search hdris --q <mood>` (or textures, models). Pick ones that fit the direction, then `node "$S3D/polyhaven.mjs" get <root> <id> --res 1k` (`--format gltf` for models). They are recorded as CC0 automatically.

**Blender MCP.** Follow `references/blender-mcp.md`. Check the add-on is connected (`get_scene_info`); if Blender MCP isn't set up, show the owner the setup steps and wait. Clean up and scale models, light the hero view, render the poster, then export with `scripts/blender/export_web.py` through `execute_blender_code`, or headless through `gov run`.

**Hunyuan3D.** Start `api_server.py` on the GPU machine with the route's model (through `gov run`), then `node "$S3D/hunyuan.mjs" generate <root> --id <id> --image <reference> --seed <n>`. Try two or three seeds. Clean up the best in Blender and record the cleaned file with `--from <raw id>`. The output carries the Tencent Hunyuan 3D Community Licence. Raise its territory limit (no EU, UK or South Korea) with the owner at the plan, not at release.

**Map Anything (optional, non-commercial only).** `route.mjs` surfaces `map-anything` under `reconstruct` only when GPU VRAM `>= 12 GB`. Its weights (`facebook/map-anything`) are **`CC-BY-NC-4.0` (blocked in `manifest.mjs` for commercial sites)** — use only for internal research/prototypes or rebuild cleanly in Blender/CAD (`references/generation.md`).

**Tripo (paid).** Only with an approved spend entry: `python "$S3D/tripo_job.py" image|text|texture|rig|animate <root> --spend <n> --id <id> ...`. The script refuses without approval, and records the credits used. The key stays in `TRIPO_API_KEY`, never in a file or the chat.

**Rig and clips.** Follow `references/rigging.md`. UniRig's three steps run through `gov run`, one at a time, with nothing else on the GPU. Then `clips.py`: suggest the bone map, check it, and key idle, talk, wave and point. Export with `export_web.py`. If it says Draco wasn't applied, the optimise step compresses it.

**Optimise every model**, whatever its source, as in `references/performance.md`:
`npx gltf-transform optimize <in> <out> --compress draco --texture-compress webp --texture-size 2048` (use `ktx2` when `toktx` is installed). Check it with `npx gltf-transform inspect`.

**Record every file** that didn't come through `polyhaven.mjs`:
`node "$S3D/manifest.mjs" add <root> --id <id> --kind <kind> --path <path> --source <tool> --licence <id> [--attribution ".."] --load initial|lazy`. Licence ids are listed in `references/licences.md`. If a licence is unknown, stop and ask; never guess one.

**Higgsfield (paid).** Only with an approved spend entry: `python "$S3D/higgsfield.py" image|video <root> --spend <n> --id <id> --app <exact app id from Higgsfield Cloud> ...`. Use `--use reference` for images that feed Hunyuan3D or Tripo, `site` for a hero loop, and `reel` for reel clips. After a timeout, run `resume`; never submit again. Keys go in `HF_KEY` (or `HF_API_KEY` and `HF_API_SECRET`) in the environment.

**Voice (paid).** `node "$S3D/voice.mjs" make <root> --spend <n,m>`, then `sh 3d/voice-encode.sh` through `gov run`, then `voice.mjs config <root>`. Make sound effects with `voice.mjs sfx`. Only new or changed lines are made. Listen to a sample of each language with the owner before making the rest.

**Poster.** Render the hero view to `3d/renders/`, convert it to `site/public/3d/poster.webp` (1600 px wide, under 200 KB), and record it as `--kind image --load initial`.

## Stage 5: asset review → Gate 3

Run `node "$S3D/manifest.mjs" check <root>` and show a table with one row per asset: preview (a render path or screenshot), triangles, size, licence, first-load or lazy. Then ask the owner, in batches of up to four assets, to approve or reject each one. Then:

- Approve: `manifest.mjs approve <root> <id...>`
- Reject: `manifest.mjs reject <root> <id> --reason "<their words>"`, then remake the asset.
- Voice and media: give each language's lines and each video a link or a played sample, not just a file name.
- Conditional licence (for example Hunyuan3D's, Sarvam's or Higgsfield's): ask the owner whether its conditions hold. Only on a yes, run `manifest.mjs accept-licence <root> <id> --note "<their words>"`.

The stage is done when `manifest.mjs check` passes. Then hand back to **3d**.
