# Motion Website Playbook (Claude / Codex / Gemini)

1. Confirm motion goals, target devices, and whether any Spline/Rive/HorizonX/ScrollShaders spend is approved.
2. Present 3 distinct motion directions and wait for the owner's pick. If the owner supplies a `styles.refero.design` `DESIGN.md`, map its palette/type/spacing tokens into the direction brief.
3. Create or reuse a storyboard (`motion/storyboard.json` or `3d/storyboard.json`, 3 to 8 sections, 1 to 2 NullMotion beats each). Validate with `node "<syno-root>/scripts/syno.js" motion storyboard-check`. Approve only after the owner's yes.
4. Build progressively: CSS Scroll-Driven Animations / View Transitions first, then Motion/Framer Motion or GSAP+ScrollTrigger (check current licence), optional Lenis, then WebGL/Rive/Spline only where justified. Self-host `.riv`/`.wasm`/`.splinecode` under `public/` and record paid/free tiers in `motion/assets.json`.
5. Enforce `prefers-reduced-motion: reduce`, DPR `<= 2`, `<= 2` active WebGL contexts, `IntersectionObserver` pausing, error boundaries, and static poster / `saveData` fallbacks.
6. Run `node "<syno-root>/scripts/syno.js" motion check`. Fix all critical items (reduced-motion, unpaid watermarked Rive/Spline, unapproved storyboard) and ask before recording with `--confirm`.
