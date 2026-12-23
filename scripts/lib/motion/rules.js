// Motion Website performance, accessibility and watermark budgets (PRD S-21).

export const MAX_DPR = 2;
export const MAX_WEBGL_CONTEXTS = 2;
export const MOTION_JS_BUDGET_KB = 60;
export const MOTION_FILE_RE = /\.(?:css|scss|html|js|jsx|ts|tsx|mjs|vue|svelte|astro)$/i;

export const ENGINE_DETECTORS = [
  ["css-scroll", /animation-timeline\s*:\s*scroll|animation-timeline\s*:\s*view|startViewTransition|@view-transition/],
  ["framer-motion", /from\s+["'](?:framer-motion|motion\/react)["']/],
  ["gsap", /from\s+["']gsap|ScrollTrigger/],
  ["lenis", /from\s+["'](?:lenis|@studio-freight\/lenis)["']/],
  ["shader-gradient", /from\s+["']@?shadergradient|ShaderGradient/],
  ["webgl", /<Canvas\b|getContext\(\s*["']webgl2?["']\)|from\s+["']three["']/],
  ["rive", /@rive-app\/|useRive\b|\.riv\b/],
  ["spline", /@splinetool\/|spline-viewer|\.splinecode\b/],
];

export const LAYOUT_THRASH_RE = /(?:transition(?:-property)?\s*:[^;\n]*\b(?:top|left|right|bottom|width|height|margin|padding)\b|@keyframes[\s\S]{0,240}\b(?:top|left|width|height|margin|padding)\s*:)/i;
export const REDUCED_MOTION_RE = /prefers-reduced-motion|useReducedMotion|reducedMotion/;
export const PAUSE_GUARD_RE = /IntersectionObserver|visibilitychange|useInView|frameloop\s*=\s*["']demand["']/;
export const ERROR_BOUNDARY_RE = /ErrorBoundary|SceneBoundary|componentDidCatch|getDerivedStateFromError|webglcontextlost/;
export const SAVEDATA_POSTER_RE = /saveData|poster\s*=|fallback/i;
export const UNCAPPED_DPR_RE = /setPixelRatio\(\s*window\.devicePixelRatio\s*\)|dpr\s*=\s*\{?\s*(?:[3-9]|\[\s*1\s*,\s*[3-9])/;
export const CDN_EMBED_RE = /https?:\/\/[^\s"'`)>]+\.(?:riv|splinecode)\b/i;

export const FREE_WATERMARK_ENGINES = new Set(["rive", "spline"]);
