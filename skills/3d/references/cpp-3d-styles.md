# CPP 3D Styles (`petergpt/cpp-3d-styles`, MIT)

630 standardized C++20 visual style recipes (lighting, mood, camera motion, colour grade) with a 2 MiB SQLite index and `styles.py` helper (`find`, `show`, `code`, `extract`). Code, viewer, skill files, recipes, and original renders are **MIT**; third-party reference footage/audio noted in upstream docs are **excluded** and must never be copied into Syno or client sites.

## 1. Stage 2 Art-Direction Reference

Clone `https://github.com/petergpt/cpp-3d-styles` outside the client repo (optional), then query it during Stage 2 to suggest 3 matching visual style recipes alongside Syno's 3 distinct directions:

```bash
python3 styles.py find "wet street reflections night"
python3 styles.py show 503
python3 styles.py code 503
python3 styles.py extract 503 ./tmp-style-503
```

Never reuse one recipe verbatim across different client projects; adapt palette, camera cadence, and mood to the project's brief and record the chosen look in `3d/direction.json`.

## 2. Optional Local Hero Loop / Reel Render Route

When the brief needs a bespoke stylized hero video loop or promo-reel segment without paid Higgsfield credits:
1. Extract the chosen recipe into a scratch folder outside `site/` (never vendor excluded third-party clips/audio).
2. Adapt timing, aspect ratio, palette, and motion to match `3d/direction.json` and the approved `3d/storyboard.json`.
3. Compile and render through **Syno Governor**, one heavy job at a time:
   ```bash
   gov run --label "3d: cpp-style render" -- '<build and ffmpeg encode command>'
   ```
4. Encode for the web (`-an`, H.264 CRF 26–30, 720p mobile, `+faststart`, under 8 MB, static poster) per `media.md`.
5. Record the rendered file with `manifest.mjs add <root> --id <id> --kind video --source cpp-3d-styles --licence MIT --attribution "Adapted from petergpt/cpp-3d-styles (MIT)" --load lazy`.

## 3. Translating Recipes to Three.js / R3F / GLSL

| C++20 Recipe Element | Three.js / R3F / GLSL Equivalent |
|---|---|
| Key / rim / fill lighting & fog | `directionalLight`, `Environment` HDRI, `fogExp2` / depth fade in `ShaderMaterial` |
| Colour grade & vignette | ACES Filmic tone mapping + lightweight custom post/fragment grading (skip heavy passes on mid-range mobile) |
| Camera path & easing | `useFrame` damped spline/lerp or scroll-driven camera offset synced to `3d/storyboard.json` |
| Procedural surface math (noise, fresnel, puddles) | Fragment GLSL uniforms (`uTime`, `uResolution`, `uScroll`), DPR capped at `<= 2`, pause off-screen |
