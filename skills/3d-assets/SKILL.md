---
name: 3d-assets
description: Syno 3D assets. Plans, makes, optimises and records a 3D website's models, HDRIs, textures and posters (Poly Haven, Blender MCP, gltf-transform), with licence and budget checks and the owner's asset review. Use for stages 3 to 5 of the 3D workflow, or to add, fix or replace one 3D asset.
---

# Syno 3D assets

## Syno rules for this skill

- **The owner decides.** Gate 2 (any paid spend) and Gate 3 (asset review) are asked with AskUserQuestion. Nothing is bought or approved on the owner's behalf.
- **Heavy work goes through Syno Governor.** Run Blender exports and renders, and optimise runs on big files, with `gov run --label "3d: <what>" -- '<command>'` and `run_in_background: true`.
- **DMAIC step: Improve.**

Scripts are in `${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/`, written `$S3D`. References are in `${CLAUDE_PLUGIN_ROOT}/skills/3d/references/`.

## Stage 3: the asset plan

From `3d/brief.md` and `3d/direction.json`, list every asset in a table: id, kind, route, triangles or resolution, first-load or lazy, cost. Pick each route in this order (see `references/tools.md`):

1. The owner already has it (CAD, model, photos, logo).
2. Poly Haven (CC0): HDRIs, textures, generic props.
3. Made or adapted in Blender through Blender MCP.
4. Phase 2 generators (Hunyuan3D, then Tripo). These aren't wired in yet: mark the asset "owner to supply or hand-model" and say so.

Keep first-load assets inside 5 MB: usually the hero model, one 1k HDRI and the poster. Everything else is lazy.

**Gate 2.** If anything costs money, show each paid item with its estimate and the running total against the spend cap. Ask "Approve this spend?" with the options "Approve all", "Approve some" and "Find free routes". Record each approved item with `node "$S3D/manifest.mjs" spend <root> --tool .. --what ".." --estimate .. --approved`, and record nothing that wasn't approved.

## Stage 4: make each asset

**Poly Haven.** `node "$S3D/polyhaven.mjs" search hdris --q <mood>` (or textures, models). Pick ones that fit the direction, then `node "$S3D/polyhaven.mjs" get <root> <id> --res 1k` (`--format gltf` for models). They are recorded as CC0 automatically.

**Blender MCP.** Follow `references/blender-mcp.md`. Check the add-on is connected (`get_scene_info`); if Blender MCP isn't set up, show the owner the setup steps and wait. Clean up and scale models, light the hero view, render the poster, then export with `scripts/blender/export_web.py` through `execute_blender_code`, or headless through `gov run`.

**Optimise every model**, whatever its source, as in `references/performance.md`:
`npx gltf-transform optimize <in> <out> --compress draco --texture-compress webp --texture-size 2048` (use `ktx2` when `toktx` is installed). Check it with `npx gltf-transform inspect`.

**Record every file** that didn't come through `polyhaven.mjs`:
`node "$S3D/manifest.mjs" add <root> --id <id> --kind <kind> --path <path> --source <tool> --licence <id> [--attribution ".."] --load initial|lazy`. Licence ids are listed in `references/licences.md`. If a licence is unknown, stop and ask; never guess one.

**Poster.** Render the hero view to `3d/renders/`, convert it to `site/public/3d/poster.webp` (1600 px wide, under 200 KB), and record it as `--kind image --load initial`.

## Stage 5: asset review → Gate 3

Run `node "$S3D/manifest.mjs" check <root>` and show a table with one row per asset: preview (a render path or screenshot), triangles, size, licence, first-load or lazy. Then ask the owner, in batches of up to four assets, to approve or reject each one. Then:

- Approve: `manifest.mjs approve <root> <id...>`
- Reject: `manifest.mjs reject <root> <id> --reason "<their words>"`, then remake the asset.
- Conditional licence (for example Hunyuan3D's): ask the owner whether its conditions hold. Only on a yes, run `manifest.mjs accept-licence <root> <id> --note "<their words>"`.

The stage is done when `manifest.mjs check` passes. Then hand back to **3d**.
