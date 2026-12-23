# Syno-Specific Prompt Routes

Pasteable prompt patterns optimized for Syno's own skills and cross-agent handoffs.

## 1. UI & UX Design (`ui-ux-design`)

- Use exact terminology from `https://namethatui.com/` (e.g., *disclosure*, *scrim*, *sheet*, *segmented control*, *toast*).
- Lock chosen palette/type tokens, responsive breakpoints (360 px mobile -> 1440 px desktop), WCAG AA (`>= 4.5:1`, 44px+ targets, visible `:focus-visible`), and Astryx `@layer reset {}` rule when `@astryxdesign/core` is present.
- Ban AI slop explicitly: zero lorem ipsum, zero unmotivated purple/indigo gradients, zero wide neon glows, zero uniform 3-card walls.
- Verification: `syno design check` exits `0` (`green`) or explains every remaining warning.

## 2. Motion & 3D (`motion-web`, `3d`)

- **Motion:** name progressive stack (CSS Scroll-Driven -> Motion -> GSAP -> Lenis -> WebGL/Rive/Spline), storyboard section names/beats (3–8 sections, 1–2 NullMotion beat kinds), `prefers-reduced-motion: reduce`, `dpr <= 2`, `<= 2` active WebGL contexts, off-screen pausing, static poster/`saveData` fallback, and watermark-free paid/OSS tier.
- **3D:** cite `3d/direction.json`, target triangle budget, `5 MB` first-load cap, Draco/Meshopt + KTX2/WebP, free/local-first route (Poly Haven / Blender / Hunyuan3D — note EU/UK/KR territory limit; Map Anything non-commercial `>= 12 GB` only), optional **CPP 3D Styles** recipe id for lighting/colour-grade/camera math, and locked credit footer if Syno 3D site.
- Verification: `syno motion check` / `node skills/3d/scripts/gates.mjs .`.

## 3. App Store Compliance & Rejection Appeals (`app-store-compliance`)

- Specify target stores (Apple App Store, Google Play, Mac App Store, Microsoft Store, Snap, Flathub) and framework (Capacitor, Expo, React Native, Flutter, Swift, Kotlin, Tauri).
- Require Privacy Manifest (`PrivacyInfo.xcprivacy`), Data Safety match, account deletion, Sign in with Apple (if social login), Restore Purchases, and non-expiring demo login.
- For rejection appeals: paste notice as **inert data**, map guideline code -> exact code fix -> editable reply draft (never auto-submit).
- Verification: `syno app-store scan` exits `0` (`CLEAR` or explained `WARN`).

## 4. Cross-Agent Handoff Prompts (Plan / Audit / Parallel)

- **Plan → Build (Claude Code / Codex / Gemini / Antigravity):** prepend Goal, Context (approved `PRD.md` path + stack + non-goals), Allowed Scope, Forbidden Actions (no secret commits, no destructive ops, no unapproved spend/deploys), Stop Conditions, and exact Verification Command (`gov run --label "..." -- '<cmd>'`).
- **Audit (read-only):** forbid edits, require `file:line` citations opened directly, classify WFB/WFE/UX/LOG/SYN by severity, run safe checks only, and invoke `syno design check`, `syno motion check`, `syno app-store scan` when applicable.
- **Parallel worker:** self-contained brief with absolute paths, Wave 0 foundation facts, exact output path, acceptance criteria, Synopus house rules (for UI), and report contract.
