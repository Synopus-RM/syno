# Unified Anti-Slop Design Pipeline

Synthesizes concepts from **Hallmark** (MIT), **Taste Skill** (MIT), **Impeccable** (Apache 2.0), **Unslop** (CC BY 4.0, 9-pass order), and **UI/UX Pro Max** (MIT). Full licence notices are in `THIRD_PARTY_NOTICES.md`.

## Non-negotiable guardrails

- **No generic AI defaults:** avoid unmotivated purple/indigo gradients, neon box-shadow glows, floating random blobs, rainbow icon circles, or repeating uniform 3-card rows across every section.
- **No placeholder content:** zero `lorem ipsum`, fake testimonials, or dead buttons.
- **One clear focal point per viewport:** establish hierarchy through scale, weight, whitespace, and 1px structure — not excessive borders or nested boxes.
- **Accessibility floor (WCAG AA):** body contrast >= 4.5:1, large text/UI >= 3:1, semantic landmarks, `alt` text on images, native `<button>`/`<a>`, visible `:focus-visible` ring, 44x44 px+ touch targets, and `prefers-reduced-motion: reduce`.
- **Responsive mastery:** mobile-first layouts with zero horizontal scroll (`clamp()`, `max-width: 100%`, container queries).
- **Astryx rule:** when `@astryxdesign/core` is present, wrap element rules (`html`, `body`, `a`, headings, lists) in `@layer reset { ... }` and never import stock `@astryxdesign/theme-*`.

## 9-Pass Unslop & Polish Order

Run in exact order when creating or refactoring a screen:

1. **Spacing:** establish a consistent 4/8px rhythm, widen cramped padding, remove redundant outer wrappers.
2. **Color:** trim to 1 ground, 1–2 surfaces, ink/muted, and 1 deliberate accent; verify >= 4.5:1 contrast.
3. **Icons:** pick one consistent icon library & stroke weight; strip decorative emoji UI chrome.
4. **Copy:** cut filler headlines; make buttons verb-first and error/empty states genuinely helpful.
5. **Typography:** tighten display tracking, cap body line length at ~65–72ch, enable `tabular-nums` for data tables.
6. **Layout:** vary section cadence, fix alignment grids, eliminate horizontal overflow on 360px viewports.
7. **Details:** crisp 1px dividers, aligned radii (inner = outer - padding), real hover/active/loading/error/focus states.
8. **Visuals:** replace stock filler with sharp product assets, Hairline isometric SVGs, or cohesive illustration.
9. **Motion:** apply Emil Kowalski micro-interaction defaults (`micro-interactions.md`), honour `prefers-reduced-motion`; hand off heavy choreography to `motion-web`.
