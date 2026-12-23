# UI & UX Design Playbook (Claude / Codex / Gemini)

1. Gather brief (audience, platform, primary action, brand tone).
2. Query offline design-system data: `node "<syno-root>/scripts/syno.js" design lookup "<query>" --stack <stack>`.
3. Present 3 distinct art directions (differing in palette, typography, and layout mood) and wait for the owner's pick.
4. Build using semantic HTML, responsive mobile-first layouts, 44px+ touch targets, and WCAG AA contrast (`>= 4.5:1` body, `>= 3:1` large text). Keep Astryx resets inside `@layer reset {}`.
5. Run the 9-pass Unslop polish (`references/pipeline.md`) and apply `references/micro-interactions.md`. Hand scroll/WebGL/Rive/Spline choreography to `skills/motion-web/PLAYBOOK.md`.
6. Run `node "<syno-root>/scripts/syno.js" design check`, fix every critical issue, and ask before saving with `--confirm`.
