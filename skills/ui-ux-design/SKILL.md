---
name: ui-ux-design
description: Syno UI & UX Design. Unified anti-AI-slop pipeline combining local design-system lookup, 3-direction art direction, Hallmark/Taste/Impeccable rules, 9-pass Unslop polish, Emil Kowalski micro-interactions, Hairline SVG, ShaderGradient, asset licensing (LottieFiles/Icons8), and static WCAG AA/Astryx checks across web, mobile and desktop.
---

# Syno UI & UX Design

**DMAIC steps: Define (brief and 3 directions), Improve (build and 9-pass polish), and Control (anti-slop + WCAG AA check).** Replaces generic AI defaults with intentional, accessible, human-grade UI.

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Cross-agent instructions live in `PLAYBOOK.md`.

## Scope boundary

- **Micro-interactions** (easing curves, springs, 150–300 ms button/hover/drawer/toast physics, Emil Kowalski rules) live **here** (`references/micro-interactions.md`).
- **Scroll choreography, WebGL/GLSL shaders, Rive, Spline, and motion storyboards** hand off to **`motion-web`** (`/syno:motion`).
- **3D scenes and R3F sites** hand off to **`3d`** (`/syno:3d`). The locked Akmo Solutions footer stays strictly in Syno 3D sites unless requested.

## Supported stacks

React/Next.js + Tailwind CSS, Syno 3D Astryx 2D layer (`@layer reset` cascade rules), Vanilla HTML/CSS/JS, Vue/Svelte/Astro, and Mobile/Desktop UI (React Native, Expo, Flutter, SwiftUI, Jetpack Compose, Tauri).

## Pipeline

1. **Brief & 3 directions.** Offer 3 genuinely distinct art directions (palette, type, density, motion feel). Never reuse a previous project's direction. Ask the owner to pick with AskUserQuestion.
2. **Offline lookup.** Run `syno design lookup "<mood domain>" --stack <stack>` to pull curated style, palette, typography, and stack guidance from local MIT-attributed tables (zero network).
3. **Build intentionally.** Follow `references/pipeline.md` (Hallmark + Taste + Impeccable guardrails) and `references/micro-interactions.md`. For optional isometric SVG art, ShaderGradient, LottieFiles, Icons8, `screenshot-to-code`, or `21st-dev/magic-mcp`, see `references/visuals-and-assets.md` and `references/tools-and-inspiration.md`.
4. **9-pass Unslop & audit.** Walk through spacing, color, icons, copy, typography, layout, details, visuals, and motion (`references/pipeline.md`).
5. **Check & record.** Run `syno design check`. Show the green/amber/red verdict and ask with AskUserQuestion before recording with `syno design check --confirm`.
