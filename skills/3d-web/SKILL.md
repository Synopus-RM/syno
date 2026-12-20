---
name: 3d-web
description: Syno 3D web. Builds the 3D website on React Three Fiber and Next.js, with an Astryx UI layer themed from the art direction, from the approved assets and storyboard: mobile-first, 2D fallback, narration with lip-sync and a language switch, an optional live avatar, server-only keys, locked credit footer, then the 3D gates. Use for stage 6 of the 3D workflow, or to change a 3D site's scene or styling.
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
| `app/globals.css` | A neutral starter marked `SYNO-3D-UNSTYLED` | **Replace entirely** with the art direction. Element rules go inside `@layer reset { }` |
| `app/astryx.css`, `app/providers.tsx` | Astryx's layers, and the `<Theme>` and link providers | Keep |
| `theme/astryx-theme.ts` | The Astryx theme; the starter's is a marked placeholder | **Generate** with `astryx-theme.mjs` |
| `app/layout.tsx`, `app/page.tsx` | Text-first page, with the scene behind it | Yes: sections, copy, fonts |
| `components/SceneGate.tsx`, `SceneBoundary.tsx` | Loads 3D only on capable devices; a scene that fails to load falls back to the poster instead of breaking the page | Keep the logic; tune the thresholds only with a reason |
| `components/Experience.tsx` | Canvas, HDRI, hero, adaptive pixel ratio, progress | Yes: camera, motion, interactions |
| `components/Mouth.tsx`, `lib/mouth.ts` | Moves the hero's mouth (morph target or jaw bone, set in `scene.config.ts` → `hero.mouth`) to whatever is speaking | Keep; set the bone or morph name |
| `components/Footer.tsx` | The locked credit | Restyle only; never change the words or link |
| `app/api/` | Server routes, the only place a paid API may be called while the site runs | Add one only behind `sameOrigin` and `rateLimit` (the gate checks) |

Optional extras, added only when the brief needs them (`node "${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/extras.mjs" <root> voice|live`, never overwriting):

| Extra | Adds |
|---|---|
| `voice` | `Narration` (play, captions, language switch from Astryx), `lib/lipsync.ts`, `lib/sound.ts` (`playSfx`), and a placeholder `voice.config.ts` until `voice.mjs config` writes the real one |
| `live` | `LiveAvatar` (a button; the ElevenLabs SDK loads only when pressed), `app/api/agent/route.ts` (signed URL, same-site only, rate-limited, off unless `LIVE_AVATAR=on`), `lib/guard.ts` |

## Build it

1. **Apply the direction.** Run `node "${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/astryx-theme.mjs" <root>` to generate the Astryx theme, and fix any contrast warning it gives. Then rewrite `app/globals.css` from `3d/direction.json`: palette as CSS variables, type scale, spacing, how sections enter, and focus styles. Follow the cascade rule in `references/astryx.md`: element rules inside `@layer reset { }`, and no broad unlayered rules. Self-host the fonts with `next/font/local` or `next/font/google`. Remove the `SYNO-3D-UNSTYLED` markers only when the new design is really in place.
   **2D controls use Astryx.** Nav, buttons, panels, configurator controls, dialogs, forms and the language switcher come from Astryx. Read a component's docs first (`npm run astryx -- docs <topic>`, `npm run astryx -- component --list`), and never import a stock `@astryxdesign/theme-*`.
2. **Wire the assets.** Set `scene.config.ts` from `3d/assets.json`. Use only approved entries. First-load assets go in the config; lazy ones load later with `useGLTF.preload` or on scroll.
3. **Make the scene.** Follow the approved storyboard (`3d/storyboard.json`): each section's one move, in order and at its length. Set the camera, light and motion to match the direction. Play character clips from the GLB with drei's `useAnimations` (idle by default, talk while narrating). Use drei's `ScrollControls` for scroll-driven stories, `PresentationControls` or `OrbitControls` (limited angles) for products, and `Instances` for repeated props. Keep `frameloop="demand"` unless something animates all the time, and call `invalidate()` on change.
4. **Add voice, if the brief has it** (`references/voice.md`). Run `extras.mjs <root> voice`, put `<Narration />` in the layout, and mark each section with `data-voice-section="<storyboard section name>"`, so the narration follows the scroll. Set `scene.config.ts` → `hero.mouth` to the character's jaw bone or mouth morph. For a conversation, run `extras.mjs <root> live` and place `<LiveAvatar name=".." />`. Style the narration bar and captions from the direction. Captions must stay readable over the scene.
5. **Make it accessible.** The page's text, headings and actions work without the scene. Everything works from the keyboard, focus is visible, contrast is at least 4.5:1, and reduced motion swaps camera moves for cross-fades. The canvas is `aria-hidden` and described in text nearby.
6. **Keep keys on the server.** Paid APIs are called only from `app/api/*/route.ts`, reading `process.env.X`. Put names in `.env.example` and values only in `.env.local`.
7. **Build.** `gov run --label "3d: install" -- 'cd site && npm install'`, then `gov run --label "3d: build" -- 'cd site && npm run build'`. Fix every type or build error. The `postinstall` step copies the Draco and Basis decoders into `public/3d/`.
8. **Check.** `node "${CLAUDE_PLUGIN_ROOT}/skills/3d/scripts/gates.mjs" <root>`. Fix every FAIL. Explain each WARN or fix it.
9. **Show.** Take a mobile-sized and a desktop-sized screenshot (Playwright is available), and show them with the dev URL. Then hand back to **3d** for Gate 4.

## Never

- Ship the starter look, or reuse another project's layout, palette or motion.
- Put a key in a `NEXT_PUBLIC_` variable or a client component.
- Load an unrecorded or unapproved file.
- Change the credit's words or link.
