# Visuals, Vectors & Licensed Assets

## Hairline (`lucasmarkes/hairline`, MIT)

Zero-dependency, pointer-reactive isometric inline SVG figures (app windows, terminals, card stacks, terrain). Ideal for lightweight hero/feature accents without WebGL overhead.
- Keep inline SVGs clean, semantic (`aria-hidden="true"` when decorative), and crisp on dark/light themes via CSS custom properties.
- Disable pointer tilt/parallax under `prefers-reduced-motion: reduce`.

## ShaderGradient (`ruucm/shadergradient`, MIT)

Ambient WebGL gradient backgrounds for hero sections or editorial headers (also cross-referenced in `motion-web`).
- Cap pixel ratio (`dpr <= 2`), pause when scrolled off-screen (`IntersectionObserver`), keep at most 1–2 active WebGL contexts per page, and ship a static CSS gradient poster fallback for reduced-motion, `saveData`, or WebGL context loss.
- Do not slap loud rainbow shader gradients behind dense text tables or forms.

## LottieFiles (`lottiefiles.com`) & Icons8 (`icons8.com`)

External asset libraries — verify exact licence before shipping:
- **Free tiers often require attribution** (e.g., Icons8 free PNG/SVG links, Lottie Simple License attribution rules). Record attribution in the project's credits/notices file, or confirm a paid commercial plan is active.
- **Prefer self-hosted `.lottie` / `.json` / `.svg` files** inside the project repository (never hotlink fragile third-party preview URLs).
- Keep Lottie payloads lean (target < 100 KB gzipped), avoid overlapping heavy raster sprites, and pause off-screen loops.
- When bundling assets alongside a Syno 3D project, log every file in `3d/assets.json` with its exact licence.
