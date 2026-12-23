# Shaders, Rive & Spline

## Custom WebGL / GLSL & ShaderGradient (`ruucm/shadergradient`, MIT)

- Cap pixel ratio (`dpr={[1, 2]}` or `Math.min(window.devicePixelRatio, 2)`).
- Pause render loops off-screen (`IntersectionObserver`) and on hidden tabs (`visibilitychange`), or render on demand.
- Keep `<= 2` simultaneous WebGL contexts per page; lazy-mount below-the-fold shaders.
- Wrap every `<Canvas>` / `<ShaderGradient>` in an ErrorBoundary + `webglcontextlost` handler with a static CSS/image poster fallback.
- Skip shader animation when `prefers-reduced-motion: reduce` or `navigator.connection?.saveData` is true.

## Rive (`rive.app`)

- **Runtime:** open-source **MIT** JS/TS + WASM (`@rive-app/webgl2` or `@rive-app/canvas`), zero runtime fees.
- **Watermarks:** free-tier exports may include a Rive splash/watermark. Paid plans remove it. Log every shipped `.riv` file in `motion/assets.json` (`tier: "paid"` or `"free"`, `watermarkFree`, `licence`). **Production releases block free/watermarked entries unless overridden.**
- **Self-hosting:** copy `.riv` and `rive.wasm` into `public/` rather than hotlinking CDNs. Use state machines for interactive buttons/loaders and pause instances when off-screen.

## Spline (`spline.design`)

- **Runtime:** proprietary WebGL `.splinecode` viewer/runtime (`@splinetool/react-spline`).
- **Watermarks:** **free tier forces a Spline watermark** on web exports/embeds; Hobby (~USD $15/mo, verify current pricing) or higher removes it. Log each `.splinecode` in `motion/assets.json`. **Production releases block watermarked exports unless overridden.**
- **Performance:** lazy-load Spline below the fold, cap DPR `<= 2`, ship a static WebP poster on mobile/low-end/reduced-motion, and self-host `.splinecode` when possible. When full control, custom compression (Draco/KTX2), or zero proprietary runtime is needed, export GLB and render in Three.js via `/syno:3d`.
