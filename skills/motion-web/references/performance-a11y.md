# Motion Performance, Accessibility & Gate Rules

| Budget / Gate | Rule | Level in `syno motion check` |
|---|---|---|
| Reduced motion | `prefers-reduced-motion: reduce` / `useReducedMotion` required when any motion is present | **Critical** (blocks release) |
| Rive / Spline watermarks | `tier: "free"` or `watermarkFree: false` in `motion/assets.json` blocks production | **Critical** (blocks release) |
| Missing Rive / Spline licence | Every Rive/Spline entry in `motion/assets.json` requires a `licence` field | **Critical** (blocks release) |
| Storyboard approval | Existing `motion/storyboard.json` or `3d/storyboard.json` must be valid & approved | **Critical** (blocks release) |
| Compositor-only animations | Avoid animating `top`, `left`, `width`, `height`, `margin`, `padding` | Major |
| Pause off-screen loops | `IntersectionObserver` / `visibilitychange` / `useInView` / `frameloop="demand"` required | Major |
| WebGL/Spline error fallback | ErrorBoundary / `SceneBoundary` / `webglcontextlost` handler required | Major |
| Pixel ratio cap | `dpr <= 2` (`Math.min(window.devicePixelRatio, 2)`) | Major |
| WebGL context count | `<= 2` active simultaneous WebGL canvases per page | Major |
| Self-hosting | Prefer self-hosted `.riv`, `.wasm`, `.splinecode` over remote CDNs | Major |
| Save-Data / poster fallback | Show static poster image when `saveData` is on or WebGL fails | Minor |
| Mobile target | Hold 60 fps on mid-range Android; JS motion budget target `<= 60 KB` gzipped | Manual QC (Gate 4) |

Every critical item blocks `syno sigma gate --release` when `motion/assets.json`, `motion/storyboard.json`, or a recorded `.syno/reports/motion/check.json` exists. Only the owner may override, with a written reason (`/syno:sigma`).
