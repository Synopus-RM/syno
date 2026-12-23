# Syno 3D Web Playbook (Claude / Codex / Gemini / Antigravity)

1. Generate `site/theme/astryx-theme.ts` with `astryx-theme.mjs`, keep element rules inside `@layer reset {}`, never import stock `@astryxdesign/theme-*`, and remove `SYNO-3D-UNSTYLED` only after full styling.
2. Wire approved assets in `scene.config.ts`, follow `3d/storyboard.json` (optionally adapting CPP 3D Styles lighting/camera math), and keep 3D behind `SceneGate` + `SceneBoundary`.
3. Keep all runtime keys server-only in `app/api/*` routes guarded by `sameOrigin` and `rateLimit`. Keep the locked Akmo Solutions credit footer verbatim.
4. Build through `gov run`, run `gates.mjs . --record`, show mobile + desktop screenshots, and hand back for Gate 4.
