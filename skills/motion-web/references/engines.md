# Motion Engines (Progressive Enhancement Order)

1. **Native CSS Scroll-Driven Animations & View Transitions (baseline first):** zero JS cost, compositor-threaded (`animation-timeline: scroll()` / `view()`, `@view-transition`). Wrap enhanced motion in `@supports (animation-timeline: view())` and disable spatial transforms under `@media (prefers-reduced-motion: reduce)`.
2. **Motion / Framer Motion (`motion/react`):** ideal for React springs, shared-element `layoutId`, `AnimatePresence`, and `useScroll` + `useTransform` on `transform`/`opacity`. Wrap app root in `<MotionConfig reducedMotion="user">`.
3. **GSAP + ScrollTrigger:** best for complex multi-step pinned timelines or SVG morphing. **Licence note:** verify GSAP's current commercial/Webflow licence terms before shipping on client/SaaS projects. Always kill/revert timelines cleanly via `gsap.context()` / `useGSAP()` and honor `gsap.matchMedia("(prefers-reduced-motion: reduce)")`.
4. **Lenis Smooth Scroll (optional):** use only for editorial/showcase sites where inertia enhances narrative pacing — never force on dashboards, docs, or dense forms. Always bypass Lenis when `prefers-reduced-motion: reduce` is set or on coarse touch pointers where native scrolling feels better.

For UI micro-interactions (toasts, drawers, hover/press easing), follow `skills/ui-ux-design/references/micro-interactions.md`. Keep JS motion budget targeting `<= 60 KB` gzipped before optional WASM/3D runtimes.
