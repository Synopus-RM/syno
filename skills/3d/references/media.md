# Media: Higgsfield images and video, and the promo reel

Higgsfield is paid. It is used for three things, each recorded in `3d/assets.json`:

| Use | What | Where it goes | Shipped? |
|---|---|---|---|
| `reference` | A reference image to feed Hunyuan3D or Tripo (image to 3D), or to show the owner a look | `3d/source/refs/<id>/` | No |
| `site` | A hero video loop, or a still, shown on the site | `site/public/media/<id>/` | Yes (lazy) |
| `reel` | A clip for the promo reel | `3d/media/reel/<id>/` | No (it's in the reel) |

Free routes come first: a Blender render is often the better hero loop, since it shows the real model, and the owner's photos are the best reference. Use Higgsfield when the brief needs a look Blender can't give cheaply (photographic scenes, people, weather, camera moves through a real-looking place).

## Running a job

Install the official SDK on the machine that runs the job (`pip install higgsfield-client`, Apache-2.0). Set `HF_KEY="<key>:<secret>"`, or `HF_API_KEY` and `HF_API_SECRET`, in that machine's environment. Never put them in the chat or a file the agent prints.

Higgsfield names each model an **app**, such as `bytedance/seedream/v4/text-to-image`. The apps, their inputs and their credit costs are listed in Higgsfield Cloud (cloud.higgsfield.ai) and change often. Copy the exact id and input names from there; never guess one.

```bash
python "$S3D/higgsfield.py" image <root> --spend <n> --id hero-ref --app <app id> --prompt "<prompt>" --args '{"aspect_ratio":"1:1","resolution":"2K"}'
python "$S3D/higgsfield.py" video <root> --spend <n> --id hero-loop --app <image-to-video app id> --image 3d/renders/hero.png --image-key <the app's image input> --prompt "<camera move>" --use site
python "$S3D/higgsfield.py" resume <root> --id hero-loop      # after a timeout: picks the job up, doesn't pay again
```

- **Gate 2.** Before any job, show the owner the app's credit cost from Higgsfield Cloud and record a spend entry with `manifest.mjs spend ... --approved`. The script refuses without one.
- The request id is saved in that spend entry before the script waits, so a timeout never leads to paying twice.
- Every output is recorded as a draft asset under the `higgsfield-paid` licence. The owner must accept it after confirming that the current plan allows commercial use.
- A model generated from a Higgsfield reference is recorded under its generator's licence (Hunyuan3D or Tripo), with the reference's id in its note. The owner accepts both licences: the reference's at review, the model's at its own.
- A job that ends as NSFW means the prompt or image was flagged. Change the prompt; don't resubmit unchanged.

## A hero video on the site

- Keep a loop under 8 MB (the gate warns above that): 6–10 seconds, 720p on phones, H.264 at CRF 26–30, no audio track. Make a 1080p version only for wide screens.
- Use `<video autoPlay muted loop playsInline preload="metadata" poster="...">`. The gates fail a video that autoplays with sound and warn on one with no poster.
- Show the poster, not the video, when the visitor has Save-Data on or prefers reduced motion. That's the same rule as `SceneGate`.

```bash
ffmpeg -i in.mp4 -an -vf "scale=-2:720,fps=30" -c:v libx264 -crf 28 -preset slow -movflags +faststart site/public/media/hero-loop/loop-720.mp4
```

## The promo reel: `reel.mjs`

The reel is cut from the **approved motion storyboard**: one clip per section, in the storyboard's order, at each section's length. The plan and the reel can't drift apart, and NullMotion then checks them side by side.

```bash
node "$S3D/reel.mjs" init <root> --aspect 9:16 --lang en     # 9:16 for Reels and Shorts, 16:9 for YouTube, 1:1 for feeds
# fill in each section's clip (and start, to trim from a later point) in 3d/reel.json; set "music" if any
node "$S3D/reel.mjs" check <root>
node "$S3D/reel.mjs" plan <root>                             # writes 3d/reel.sh
gov run --label "3d: promo reel" -- 'sh 3d/reel.sh'
node "$S3D/storyboard.mjs" export <root> --nullmotion <NullMotion folder> --film 3d/media/reel.mp4
```

Clips can come from:

- Higgsfield (`--use reel`)
- a screen recording of the built site (Playwright can record one)
- Blender renders
- Stylized **CPP 3D Styles** C++20 + FFmpeg local renders (MIT, `references/cpp-3d-styles.md`, run through `gov run`; never include excluded third-party upstream clips)

Each clip must be recorded in `3d/assets.json`. `reel.sh` does the following:

1. Crops and scales each clip to the aspect, trims it to its section and joins the clips.
2. Lays each section's narration from `3d/voice.json` (matched by section name, in `--lang`) at the start of its section.
3. Mixes in the music under the voice, faded out at the end.

**The NullMotion check.** Open NullMotion and pick the storyboard. The finished reel plays above the plain drafts of each section. Show the owner section by section: does each section's move match the approved plan? If the plan has to change, change the storyboard, get it approved again, then re-cut. Never re-cut the reel away from an approved plan.

Record the finished reel with `manifest.mjs add <root> --id promo-reel --kind video --path 3d/media/reel.mp4 --source other --licence <the strictest of its clips' licences> --load lazy`, and put it through the asset review. Publishing it to social accounts is a separate yes from the owner.
