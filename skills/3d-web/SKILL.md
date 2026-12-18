---
name: 3d-web
description: Syno 3D web. Builds the 3D website itself on React Three Fiber and Next.js from the approved assets and art direction, mobile-first with a 2D fallback, server-only API keys and the locked credit footer, then runs the 3D gates. Use for stage 6 of the 3D workflow, or to change a 3D site's scene, sections or styling.
---

# Syno 3D web

## Syno rules for this skill

- **The owner decides.** Show the built site (a screenshot or the dev URL) before calling stage 6 done.
- **Heavy work goes through Syno Governor.** `npm install` and `npm run build` run with `gov run --label "3d: <what>" -- '<command>'` and `run_in_background: true`.
- **DMAIC step: Improve.**

The site lives in `site/`, set up by `scaffold.mjs` from the starter in `${CLAUDE_PLUGIN_ROOT}/skills/3d/templates/site/`. Starter pieces:

| File | What it does | Change it? |
|---|---|---|
| `scene.config.ts` | What the scene loads: hero model, HDRI, poster, decoders | Yes: point it at approved assets |
| `app/globals.css` | A neutral starter marked `SYNO-3D-UNSTYLED` | **Replace entirely** with the art direction |
| `app/layout.tsx`, `app/page.tsx` | Text-first page, with the scene behind it | Yes: sections, copy, fonts |
| `components/SceneGate.tsx` | Loads 3D only on capable devices; others get the poster | Keep the logic; tune the thresholds only with a reason |
| `components/Experience.tsx` | Canvas, HDRI, hero, adaptive pixel ratio, progress | Yes: camera, motion, interactions |
| `components/Footer.tsx` | The locked credit | Restyle only; never change the words or link |
| `app/api/` | Server routes, where paid APIs are called | Add routes here (voice comes in Phase 3) |

## Build it

1. **Apply the direction.** Rewrite `app/globals.css` from `3d/direction.json`: palette as CSS variables, type scale, spacing, the way sections enter, and focus styles. Self-host the fonts with `next/font/local` or `next/font/google`. Remove the `SYNO-3D-UNSTYLED` marker only when the new design is really in place.
2. **Wire the assets.** Set `scene.config.ts` from `3d/assets.json`. Use only approved entries. First-load assets go in the config; lazy ones load later with `useGLTF.preload` or on scroll.
3. **Make the scene.** Set the camera, light and motion to match the direction. Use drei's `ScrollControls` for scroll-driven stories, `PresentationControls` or `OrbitControls` (limited angles) for products, `Instances` for repeated props, and `useAnimations` for clips in the GLB. Keep `frameloop="demand"` unless something animates all the time, and call `invalidate()` on change.
4. **Make it accessible.** The page's text, headings and actions work without the scene. Everything works from the keyboard, focus is visible, contrast is at least 4.5:1, and reduced motion swaps camera moves for cross-fades. The canvas is `aria-hidden` and described in text nearby.
5. **Keep keys on the server.** Paid APIs are called only from `app/api/*/route.ts`, reading `process.env.X`. Put names in `.env.example` and values only in `.env.local`.
6. **Build.** `gov run --label "3d: install" -- 'cd site && npm install'`, then `gov run --label "3d: build" -- 'cd site && npm run build'`. Fix every type or build error. The `postinstall` step copies the Draco and Basis decoders into `public/3d/`.
7. **Check.** `node "${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/gates.mjs" <root>`. Fix every FAIL. Explain each WARN or fix it.
8. **Show.** Take a mobile-sized and a desktop-sized screenshot (Playwright is available), and show them with the dev URL. Then hand back to **3d** for Gate 4.

## Never

- Ship the starter look, or reuse another project's layout, palette or motion.
- Put a key in a `NEXT_PUBLIC_` variable or a client component.
- Load an unrecorded or unapproved file.
- Change the credit's words or link.
