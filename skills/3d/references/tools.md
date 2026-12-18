# The tools, and when each is used

Free and local tools come first. Paid tools are used only after the owner approves the estimated cost.

| Tool | What it does here | Cost | Runs on | Phase |
|---|---|---|---|---|
| Three.js (with React Three Fiber, drei) | The website's 3D engine | Free (MIT) | Browser | 1 |
| Poly Haven | CC0 HDRIs, textures and models | Free | API, no key | 1 |
| Blender MCP | Lets the agent drive Blender: clean, light, pose, render, export | Free | Owner's machine | 1 |
| Hunyuan3D | Image or text to a textured 3D model; the default generator | Free (community licence) | Owner's NVIDIA GPU | 2 |
| Tripo | The same, as a hosted API; the fallback when the GPU is busy or quality fails | Paid | API | 2 |
| UniRig | Auto-rigs a generated character or creature | Free | Owner's GPU | 2 |
| NullMotion | Motion clips for rigged characters (wired in once its repo is read) | Per its licence | To confirm | 2 |
| Astryx | (Meta) Role confirmed when its repo is read | Per its licence | To confirm | 2 |
| Higgsfield | Reference images for generation, hero video loops, promo reel | Paid | API | 3 |
| ElevenLabs | English and global voices, sound effects | Paid (free tier is non-commercial) | API through a server route | 3 |
| Sarvam AI | Indian-language voices (Tamil, Hindi and more) | Paid | API through a server route | 3 |

## Choosing a generator (Phase 2)

1. The owner has CAD, photogrammetry or an existing model: use it, with a Blender clean-up.
2. Otherwise, Hunyuan3D on the owner's GPU, queued through Syno Governor.
3. If the GPU is busy or the result fails the asset review twice, offer Tripo with a cost estimate.
