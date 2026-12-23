---
name: 3d
description: Syno 3D. Builds 3D websites from brief to launch (Three.js, Blender MCP, Poly Haven, Hunyuan3D, Tripo, UniRig, Map Anything [NC], CPP 3D Styles, Higgsfield, Astryx, NullMotion, Sarvam/ElevenLabs voice) through four owner gates. Use for 3D sites, product viewers, or talking avatars.
---

# Syno 3D

## Syno rules for this skill

- **The owner decides.** Four gates stop the work and ask with AskUserQuestion: brief sign-off, any paid spend, asset review, and pre-deploy QC. Every deploy, push or DNS change gets its own yes.
- **Heavy work goes through Syno Governor.** `npm install`, `next build`, Blender exports and renders, GPU generation, and ffmpeg encodes and reel cuts run with `gov run --label "3d: <what>" -- '<command>'` and `run_in_background: true`, one heavy job at a time.
- **Report in plain words.** Each stage ends with one line on what is done and what is next.
- **DMAIC steps: Define (brief, direction), Improve (assets, site) and Control (gates).**

This skill runs the stages. **3d-assets** makes and records the assets, and **3d-web** builds the site. The stage-by-stage steps are in `PLAYBOOK.md` beside this file, written so any coding agent (Claude, Codex, Gemini) can follow them too. Follow it exactly. Scripts are in `${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/`, written `$S3D` below.

## Where a project stands

Read the project before doing anything:

| Found | Stage |
|---|---|
| No `3d/` folder | 0: set up |
| `3d/brief.md` not signed off | 1: brief |
| No `3d/direction.json` | 2: art direction |
| No approved `3d/storyboard.json` | 2b: motion storyboard |
| No `3d/device.json` | 3: asset plan, starting with the device check (**3d-assets**) |
| Assets planned but not all made | 3–4: assets (hand over to **3d-assets**) |
| Brief has voice or video, but no `3d/voice.json` or media made | 3–4: voice and media (**3d-assets**) |
| Assets in `3d/assets.json` not approved | 5: asset review |
| `site/app/globals.css` still has `SYNO-3D-UNSTYLED` | 6: site (hand over to **3d-web**) |
| Otherwise | 7: quality check, then 8: deploy |

Say which stage the project is at, then carry on from there.

## Stage 0: set up

Ask for the site name, language and one-line description if the conversation hasn't given them. Run `node "$S3D/scaffold.mjs" <root> --name "..." --lang .. --description "..." --dry-run`, show the list, ask "Set up the 3D project here?", and run it without `--dry-run` only on a yes.

## Stage 1: brief → Gate 1

Fill in `3d/brief.md` by asking in batches with AskUserQuestion: site kind, audience and devices, hero, models, characters, camera, media, languages, spend cap, host. Batch the questions; don't ask one at a time. Show the finished brief and ask "Sign off this brief?" Nothing is generated or bought before a yes. Record the sign-off line in the brief.

## Stage 2: art direction

Follow `references/art-direction.md`: three distinct directions, shown side by side. Ask the owner to pick one, with the three as options. Save `3d/direction.json`. Never reuse an earlier project's direction.

## Stage 2b: motion storyboard

Follow `references/storyboard.md`: write `3d/storyboard.json` (3 to 8 sections, each with its one move), export it to NullMotion, and show the owner the preview. Ask "Approve this motion plan?" and only on a yes run `storyboard.mjs approve` with their words. If NullMotion can't run on the owner's machine (it needs Node 22+ and FFmpeg), show the storyboard as a table instead and say so.

## Stages 3–5: assets → Gates 2 and 3

Hand over to **3d-assets**. It plans every asset (free route first), asks before any paid spend (Gate 2), makes and records each asset, and runs the asset review (Gate 3).

## Stage 6: the site

Hand over to **3d-web**.

## Stage 7: quality check → Gate 4

1. `node "$S3D/gates.mjs" <root> --record`. Show the result as a short table (check, result, what to do).
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" sigma gate --release`. The release gate includes the 3D items, so a failing 3D gate blocks a Chronicle release. If the owner wants to ship past an item, use Sigma's override with their reason. Never override on your own.
3. Ask the owner to check 60 fps and the 2D fallback on a real mid-range Android phone. If none is to hand, do a throttled browser run and say it is not a real-device check.
4. Ask "Go ahead to deploy?" with the results in the question.

## Stage 8: deploy

Follow `references/deploy.md` for the host in the brief. Each deploy is its own yes.

## Stage 9: record

Offer one changelog entry (Syno Chronicle's capture rules), for example "Launched the 3D site for <name>". Progress and Pulse pick it up from there.

## Running pieces in parallel

When the asset plan has many independent assets (several props, several voices), offer to make them in parallel with `/syno:parallel` or `/syno:console`. Keep heavy GPU jobs to the Governor's limit; parallel agents queue for the GPU rather than run at once.

## Tools

`references/tools.md` lists all thirteen tools, what each is for and its cost, as checked against each repository and SDK. In short:

- Three.js, Blender MCP and Poly Haven
- Hunyuan3D (local, chosen by GPU memory through `route.mjs`), with Tripo as the paid fallback
- UniRig for rigging, and Blender `clips.py` for character clips
- NullMotion for the motion storyboard, and the check that the promo reel kept to it
- Astryx for the 2D layer
- Higgsfield for reference images, hero video and reel clips (`references/media.md`)
- Sarvam (Indian languages) and ElevenLabs (global languages, sound effects, the live avatar) for voice (`references/voice.md`)
- Map Anything (optional local non-commercial reconstruction, `>= 12 GB` VRAM, weights `CC-BY-NC-4.0` blocked in commercial releases) and CPP 3D Styles (MIT 630 C++20 style recipes for Stage 2 direction, local loops/reels and GLSL translation, `references/cpp-3d-styles.md`)

Voice and video are made once, at build time, and served as static files. Only the live talking avatar calls a paid API while the site runs, and only when the brief asks for a conversation.

**Hunyuan3D's licence territory.** Its output may not be used or displayed in the EU, the UK or South Korea. A public website reaches those places, so ask the owner, at the asset plan, whether the site must serve visitors there. If it must, generate with Tripo or Blender instead. Never accept that licence for the owner.

## Standing rules

1. **Free and local first.** Paid tools only after a costed yes, recorded with `manifest.mjs spend ... --approved`.
2. **Every asset recorded, every licence checked.** See `references/licences.md`. Never accept a conditional licence for the owner.
3. **Keys never reach the browser.** Keys for making assets stay in the environment of the machine that makes them. Keys the running site needs (only the live avatar's) go in `.env.local` (gitignored) or the host's settings, and are read in `app/api/*` routes behind `sameOrigin` and `rateLimit`. Never `NEXT_PUBLIC_` keys.
4. **Mobile first.** See `references/performance.md`. Assets loaded at first paint stay at or under 5 MB, and the site holds 60 fps on mid-range Android with a 2D fallback.
5. **Unique, ultra-premium look on every site.** The starter never ships as it is.
6. **Locked credit footer:** "Designed & Developed by Akmo Solutions Private Limited", linked to https://akmosolutions.com. The gate fails without it.
