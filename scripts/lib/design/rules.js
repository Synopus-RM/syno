// Static anti-slop, WCAG AA, Astryx-layer and responsive UI/UX rules (PRD S-20).

export const WCAG_BODY_RATIO = 4.5;
export const WCAG_LARGE_RATIO = 3.0;
export const MIN_TOUCH_PX = 44;

export const UI_FILE_RE = /\.(?:css|scss|html|jsx|tsx|vue|svelte|astro)$/i;
export const STYLE_FILE_RE = /\.(?:css|scss)$/i;

export const SLOP_PATTERNS = [
  {
    id: "UX-PLACEHOLDER-001",
    severity: "critical",
    pass: "copy",
    regex: /\blorem ipsum\b|\bdolor sit amet\b/i,
    message: "Placeholder lorem ipsum copy detected.",
    fix: "Replace with authentic, concise product copy before shipping.",
  },
  {
    id: "UX-SLOP-PURPLE",
    severity: "minor",
    pass: "color",
    regex: /linear-gradient\([^)]*(?:#(?:6366f1|8b5cf6|7c3aed|a855f7)|indigo|purple|violet)[^)]*(?:#(?:6366f1|8b5cf6|7c3aed|a855f7)|indigo|purple|violet|pink|fuchsia)/i,
    message: "Generic purple/indigo gradient detected (common AI-slop default).",
    fix: "Use a deliberate palette derived from the project's chosen art direction.",
  },
  {
    id: "UX-SLOP-GLOW",
    severity: "minor",
    pass: "details",
    regex: /box-shadow\s*:[^;]*0\s+0\s+(?:[3-9]\d|\d{3})px[^;]*(?:rgba?\([^)]*1[5-9]\d|#[a-f0-9]{6})/i,
    message: "Heavy wide neon/glow box-shadow detected.",
    fix: "Replace glowing borders/shadows with crisp 1px contrast edges or restrained elevation.",
  },
  {
    id: "UX-OVERFLOW-001",
    severity: "major",
    pass: "layout",
    regex: /\bwidth\s*:\s*(?:9\d\d|1\d{3})px\b/,
    message: "Large fixed pixel width may cause horizontal scroll on mobile viewports.",
    fix: "Use max-width with 100%, clamp(), or responsive grid/flex sizing.",
  },
];

export const A11Y_PATTERNS = [
  {
    id: "UX-A11Y-IMG-ALT",
    severity: "critical",
    pass: "details",
    regex: /<img\b(?![^>]*\balt\s*=)[^>]*>/i,
    message: "<img> element is missing an alt attribute.",
    fix: "Add descriptive alt text (or alt=\"\" only for purely decorative images).",
  },
  {
    id: "UX-A11Y-DIV-CLICK",
    severity: "major",
    pass: "layout",
    regex: /<(?:div|span)\b(?=[^>]*\bonClick\s*=)(?![^>]*\b(?:role=|tabIndex=))[^>]*>/i,
    message: "Clickable <div> or <span> lacks keyboard role/tabIndex.",
    fix: "Use a native <button> or <a>, or add role, tabIndex and keyboard handlers.",
  },
  {
    id: "UX-A11Y-OUTLINE",
    severity: "major",
    pass: "details",
    regex: /outline\s*:\s*(?:none|0)\b(?![^}]*focus-visible)/i,
    message: "Focus outline removed without a visible :focus-visible replacement.",
    fix: "Keep focus rings or provide a clear high-contrast :focus-visible indicator.",
  },
];

export const MOTION_HINT_RE = /@keyframes\b|\banimation\s*:|\btransition\s*:|framer-motion|from\s+["']motion\/react["']/;
export const REDUCED_MOTION_RE = /prefers-reduced-motion|useReducedMotion|reducedMotion/;
export const ASTRYX_RE = /@astryxdesign\//;
export const UNLAYERED_ELEM_RE = /^(?:html|body|a|h1|h2|h3|p|ul|ol|button)\s*\{/m;
