# Syno 3D Assets Playbook (Claude / Codex / Gemini / Antigravity)

1. Check GPU memory first (`route.mjs --vram <MB> --save`) and plan free/local routes before paid APIs. Note Map Anything (`>= 12 GB` VRAM) weights are `CC-BY-NC-4.0` (non-commercial only, blocked on commercial releases).
2. Ask the owner for Gate 2 approval before any paid spend (Tripo, Higgsfield, ElevenLabs, Sarvam) and record with `manifest.mjs spend ... --approved`.
3. Fetch Poly Haven CC0 assets, clean/rig in Blender MCP or UniRig, key clips with `clips.py`, optimise with `gltf-transform`, and record derived files with `--from <source id>`.
4. Run `manifest.mjs check` and walk the owner through Gate 3 asset review and conditional licence acceptance before moving to Stage 6.
