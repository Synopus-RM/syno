# Making models: Hunyuan3D first, Tripo as the paid fallback

## 1. Pick the route for this machine

On the owner's GPU machine:

```bash
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits
node "$S3D/route.mjs" <root> --vram <MB> --gpu "<name>" --save      # writes 3d/device.json
```

| GPU memory | Shape | Texture | Rig |
|---|---|---|---|
| 29 GB or more | Hunyuan3D 2.1, local | Hunyuan3D 2.1 PBR, local | UniRig |
| 16–28 GB | Hunyuan3D 2 turbo, local | Hunyuan3D 2 (`--enable_tex`), local | UniRig |
| 8–15 GB | Hunyuan3D 2mini turbo, local | Blender (Poly Haven materials or a projected reference image); Tripo texture if that isn't good enough | UniRig (8 GB is its minimum) |
| 6–7 GB | Hunyuan3D 2mini turbo, local | Blender; Tripo fallback | Blender Rigify; Tripo fallback |
| under 6 GB or no NVIDIA GPU | Tripo | Tripo | Tripo or Blender |

These figures come from each project's README: Hunyuan3D-2 takes 6 GB for shape and 16 GB for shape and texture, Hunyuan3D-2.1 takes 10 GB for shape and 21 GB for texture, and UniRig needs at least 8 GB.

## 2. Prepare the reference image

Generation is only as good as its input. Use one clean image per object: the object alone, centred, evenly lit, three-quarter view, plain background, at least 1024 px. The owner's product photos are best. Otherwise make one in Blender, or with Higgsfield (`higgsfield.py image --use reference`, see `media.md`) after a spend yes. Hunyuan3D removes the background itself.

## 3. Hunyuan3D on the owner's GPU (free)

Set it up once, from github.com/Tencent-Hunyuan/Hunyuan3D-2 (Python 3.10+, CUDA PyTorch). Follow that README's install steps, including building the texture extensions if the route uses local texture. Then start the API server with the route's model:

```bash
# 8 GB route
python api_server.py --host 127.0.0.1 --port 8081 --model_path tencent/Hunyuan3D-2mini
```

Run it through the Governor so it doesn't fight other GPU jobs: `gov run --label "3d: hunyuan3d server" -- '<command>'`. Then:

```bash
node "$S3D/hunyuan.mjs" status
node "$S3D/hunyuan.mjs" generate <root> --id hero --image 3d/source/refs/hero.png --seed 1234 --octree 256 --steps 5
```

- Try two or three seeds and keep the best; each is saved as `3d/source/generated/<id>-seed<n>.glb`.
- `--texture` only on routes with local texture (16 GB and up).
- The script talks only to loopback or private-network servers.
- A job that runs out of memory stays "processing" on the server. The script gives up after `--timeout` seconds (default 900) and points to the server log.
- Output is recorded as `tencent-hunyuan-community`. **The licence excludes the EU, the UK and South Korea, and needs a separate licence from Tencent above 1 million monthly active users.** Before release, the owner confirms the site meets this, and you record it with `manifest.mjs accept-licence`.

## 4. Clean up in Blender (every generated model)

Through Blender MCP: import the GLB, scale it to real-world metres, set the origin to the base, merge by distance, recalculate normals, delete floating bits, and decimate to the triangle budget. For untextured routes, apply Poly Haven PBR materials or project the reference image. Then export with `export_web.py` and record the cleaned file with `manifest.mjs add ... --from <raw id>` so it keeps the licence.

## 5. Tripo (paid fallback)

Use it only when the route says so, or when a model fails the asset review twice. Get a costed yes first:

```bash
python "$S3D/tripo_job.py" balance                       # needs TRIPO_API_KEY in the environment
node "$S3D/manifest.mjs" spend <root> --tool tripo --what "hero image-to-model" --estimate <credits> --approved   # only after the owner's yes
python "$S3D/tripo_job.py" image <root> --spend <n> --id hero-tripo --image 3d/source/refs/hero.png --faces 40000
```

- It uses Tripo's official SDK (`pip install tripo3d`), so API changes are the SDK's concern.
- The script refuses to run without an approved Tripo spend entry, and records the credits actually used against it.
- Other jobs: `text` (prompt to model), `texture` (texture a Tripo model), `rig` and `animate` (preset clips such as `preset:idle`, `preset:walk`).
- Paid-plan output is `tripo-paid`. Free-plan output is public and CC BY 4.0: pass `--plan free`, and the attribution line is recorded.
- Never put the key in a file the agent prints, in the chat or in the site.

## 6. Map Anything (Optional, Local, Non-Commercial Only)

`facebookresearch/map-anything` performs feed-forward metric 3D reconstruction from multi-view images or video frames (`route.mjs` surfaces it under `reconstruct` only when VRAM `>= 12 GB`).
- **Licence gate:** Repository code is Apache-2.0, **pretrained weights (`facebook/map-anything`) are `CC-BY-NC-4.0` (non-commercial only)**. `manifest.mjs` strictly **blocks** `CC-BY-NC-4.0` on commercial releases.
- **When allowed:** internal research, non-commercial prototypes, or reference blockouts that are rebuilt cleanly in Blender/CAD.
- **Hardware:** typically needs **12–16 GB+ VRAM** (exceeds an 8 GB baseline GPU). Run one job at a time through `gov run`. For commercial client sites, use client CAD, commercial photogrammetry, or Blender modeling instead.
