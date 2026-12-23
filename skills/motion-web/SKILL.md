---
name: motion-web
description: Syno Motion Web. Progressive-enhancement web motion skill covering CSS Scroll-Driven Animations, View Transitions, Motion/Framer Motion, GSAP+ScrollTrigger, Lenis, WebGL/GLSL, ShaderGradient, Rive (WASM) and Spline, with NullMotion storyboard reuse, 4 owner gates, reduced-motion, mobile budgets, and watermark checks.
---

# Syno Motion Web

**DMAIC steps: Define (brief, 3 motion directions, storyboard), Improve (build), and Control (motion, perf & watermark check).** Start from zero-JS CSS motion and progressively enhance only where motion clarifies meaning or atmosphere.

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Cross-agent steps live in `PLAYBOOK.md`.

## Split with sibling skills

- **Micro-interactions** (button/hover/toast/drawer timing & easing, Emil Kowalski defaults) live in **`ui-ux-design`** (`/syno:design`).
- **LottieFiles & Icons8** asset licensing lives in `skills/ui-ux-design/references/visuals-and-assets.md`.
- **Full 3D product/brand sites** (GLB, Blender, Hunyuan3D, Tripo, voice, locked Akmo credit) live in **`3d`** (`/syno:3d`).

## Four owner gates (AskUserQuestion)

1. **Motion brief & 3 directions:** offer 3 distinct motion moods (e.g., restrained editorial, crisp mechanical, fluid cinematic). Wait for the owner's pick.
2. **Paid spend:** before purchasing Spline Hobby/Pro, Rive paid, HorizonX, ScrollShaders, or GSAP licences/assets, show cost and wait for a yes.
3. **Storyboard approval:** reuse `3d/storyboard.json` or `motion/storyboard.json` (3 to 8 sections) via `skills/3d/scripts/storyboard.mjs` and NullMotion. If Node 22+ / FFmpeg are unavailable, review as a markdown table and record approval only on a yes.
4. **Pre-deploy motion QC:** run `syno motion check`, confirm 60 fps on a mid-range mobile device (or note throttled emulation is not real-device testing), and ask before recording with `--confirm`.

## References

- `references/engines.md` — CSS Scroll-Driven Animations / View Transitions, Motion/Framer Motion, GSAP+ScrollTrigger, Lenis.
- `references/shaders-and-embeds.md` — WebGL/GLSL, ShaderGradient, Rive WASM, Spline `.splinecode` (watermark & self-hosting rules).
- `references/catalogs-and-mcp.md` — `scrolltide.co`, `scrollshaders.com`, `horizonx.so`, `styles.refero.design` (`DESIGN.md` import), optional HorizonX MCP (`mcp/optional-mcp.json`).
- `references/performance-a11y.md` — `prefers-reduced-motion`, DPR `<= 2`, active WebGL budget, `saveData`/poster fallbacks, watermark blocking.
