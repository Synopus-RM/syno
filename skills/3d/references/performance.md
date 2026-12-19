# Performance: the mobile-first budget

The audience is largely on mid-range Android phones over 4G. These targets are the quality measures (CTQs) Syno Sigma's release gate holds the site to.

| CTQ | Target | How it is checked |
|---|---|---|
| First-load assets | ≤ 5 MB (`load: "initial"` in `3d/assets.json`) | `gates.mjs` (fail) |
| Model geometry | Draco or Meshopt compressed | `gates.mjs` (fail for first-load models, warn for lazy ones) |
| Model textures | KTX2 or WebP, ≤ 2048 px | `gates.mjs` (warn) |
| Every file recorded and approved | 100% | `gates.mjs` (fail) |
| Static JS + CSS | ≤ 3 MB, 3D code split out | `gates.mjs` after a build (warn) |
| Frame rate | 60 fps on a mid-range Android phone | Manual or throttled browser check at Gate 4 |
| Usable | ≤ 3 s on 4G (poster and text first) | Lighthouse mobile run at Gate 4 |
| Low-end fallback | A poster image, no 3D download | `SceneGate` and `gates.mjs` (warn if no poster) |
| Narration | MP3 (64 kbps mono for speech), lazy, never autoplayed; captions for every line | `gates.mjs` (fail without captions, warn on WAV) |
| Hero video | ≤ 8 MB, muted, `playsInline`, with a poster | `gates.mjs` (warn on size or no poster, fail on autoplay with sound) |
| Live avatar SDK | Downloaded only when the visitor presses "Talk" | `LiveAvatar` loads `LiveSession` dynamically |

## Triangle budgets (starting points)

| Asset | Triangles |
|---|---|
| Hero product | 30k–80k |
| Character (rigged) | 15k–40k |
| Props | 500–5k each |
| Whole scene on screen | ≤ 300k |

## The optimise step

Run it after export, for every model whatever its source:

```bash
npx gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp --texture-size 2048
```

- Use `--texture-compress ktx2` when KTX-Software (`toktx`) is installed. KTX2 stays compressed on the GPU, which matters on phones.
- Use `--compress meshopt` for animated or skinned models when Draco causes problems; the starter loads both.
- Check the result: `npx gltf-transform inspect out.glb`.

## In the scene

- Keep HDRIs at 1k for lighting (2k only when visible as the background). Prefer a blurred background colour to a visible HDRI on phones.
- Use `frameloop="demand"` unless something animates all the time.
- Let `PerformanceMonitor` drop the pixel ratio when frames fall.
- Bake lighting and ambient occlusion into textures in Blender for static scenes, so real-time shadows can stay off.
- Instance repeated props (`<Instances>` in drei).
- Lazy-load anything below the first view (`load: "lazy"`), and preload it while the visitor reads.
