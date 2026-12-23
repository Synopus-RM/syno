# The tools, and when each is used

Free and local tools come first. Paid tools are used only after the owner approves the estimated cost. Each tool's role below was checked against its own repository (2026-12).

| Tool | What it does here | Cost and licence | Runs on | Phase |
|---|---|---|---|---|
| Three.js (React Three Fiber, drei) | The website's 3D engine | Free, MIT | Browser | 1 |
| Poly Haven | CC0 HDRIs, textures and models | Free, CC0 | API, no key | 1 |
| Blender MCP | Lets the agent drive Blender: clean up, light, rig (Rigify), key clips, render, export | Free | Owner's machine | 1–2 |
| Hunyuan3D (2 / 2mini / 2.1) | Image to 3D model; the default generator | Free; Tencent Hunyuan 3D Community Licence (not EU/UK/South Korea; 1M MAU cap) | Owner's NVIDIA GPU (`hunyuan.mjs`) | 2 |
| Tripo | Image or text to model, texture, rig, preset clips; the paid fallback | Paid credits; official SDK `tripo3d` (MIT) | API (`tripo_job.py`) | 2 |
| UniRig | Auto-rigs a model: skeleton and skin weights | Free, MIT | Owner's GPU, 8 GB minimum | 2 |
| NullMotion | Motion storyboard: plain drafts of each section's move under a film, frame-synced, exportable as MP4 | Free, MIT, Node 22+ | Owner's machine (`storyboard.mjs`) | 2 |
| Astryx (Meta) | The 2D layer: accessible React components, themed per project | Free, MIT | In the site (`astryx-theme.mjs`) | 2 |
| Higgsfield | Reference images for generation, hero video loops, promo reel clips | Paid credits; official SDK `higgsfield-client` (Apache-2.0) | API, at build time (`higgsfield.py`) | 3 |
| ElevenLabs | English and global narration with word timings, sound effects, the live talking avatar (an ElevenLabs agent) | Paid (the free plan is non-commercial) | API: at build time (`voice.mjs`); live only through a guarded server route | 3 |
| Sarvam AI | Narration in 11 Indian languages (Tamil, Hindi, Telugu, Bengali and more) | Paid per character | API, at build time (`voice.mjs`) | 3 |
| Map Anything (Meta) | Optional metric 3D reconstruction from photos/video (prototypes/research only) | Code Apache-2.0; **weights `CC-BY-NC-4.0` (non-commercial only)** | Owner's GPU, ~12–16 GB+ VRAM (`route.mjs` gated) | v0.4 |
| CPP 3D Styles | 630 C++20 3D visual style recipes for Stage 2 direction, optional local video loops/reels, and GLSL translation | Free, MIT (third-party sample footage/audio excluded) | External checkout + `styles.py` / C++20 + FFmpeg | v0.4 |

Voice and media are made once, at build time, and served as static files, so visitors cost nothing (`voice.md`, `media.md`). Only the live talking avatar calls a paid API while the site runs, and only when the brief asks for it.

NullMotion and Astryx aren't 3D-asset tools. NullMotion is a motion-graphics breakdown tool and Astryx is a design system, and Syno uses each for what it really does. Character clips are keyed in Blender (`clips.py`), with Tripo's preset clips as the paid step up.

## Which route runs where

`route.mjs` picks from the GPU's memory (see `generation.md`). On the owner's 8 GB machine:

| Job | Route |
|---|---|
| Shape | Hunyuan3D 2mini turbo, local |
| Texture | Blender (Poly Haven PBR materials or a projected reference); Tripo texture as the paid fallback |
| Rig | UniRig, local (at its 8 GB minimum: nothing else on the GPU) |
| Clips | Blender `clips.py` |

## Choosing a generator

1. The owner has CAD, photogrammetry or an existing model: use it, with a Blender clean-up.
2. Otherwise, Hunyuan3D on the owner's GPU, queued through Syno Governor.
3. If the GPU can't run it, or the result fails the asset review twice, offer Tripo with a cost estimate.
