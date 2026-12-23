# Art direction

Every Syno 3D site must look like itself: unique, rich and ultra-premium. The starter in `site/` is deliberately plain, and the release gate fails until it is replaced.

## Write three directions

For each direction give:

| Field | What to decide |
|---|---|
| Name and idea | Two or three words, and one sentence on the feeling |
| Palette | 4 to 6 colours with roles (ground, surface, ink, accent, glow). Check contrast: body text at least 4.5:1 |
| Type | A display face and a text face (licensed for the web, self-hosted), with the scale |
| Light | The HDRI mood (studio, golden hour, overcast, night city), key-light angle, shadow softness, exposure |
| Materials | How surfaces read: brushed metal, ceramic, velvet, glass, raw concrete |
| Camera and motion | Lens (FOV), how the camera moves (orbit, dolly on scroll, cut), easing, speed, what reduced motion does |
| Layout | Where the copy sits against the scene; grid; how sections enter |
| Sound mood | (when the brief has audio) |
| Why it fits | One line tying it to the brief's audience and goal |

The three directions must differ on at least palette, light and motion. Don't reuse any project's direction. Read earlier `3d/direction.json` files if you can see them, and steer away from them.

## Show them

Show the three side by side, each with a palette strip, a type sample and a one-paragraph description. Optionally include up to three matching **CPP 3D Styles** recipes (`references/cpp-3d-styles.md`) to illustrate lighting, colour grade, and camera mood. If the owner wants to see them as pictures, add one Higgsfield mood image each (`higgsfield.py image --use reference`), after a spend yes. The owner picks one, or a blend.

## Record the choice

Save `3d/direction.json`:

```json
{
  "chosen": "Brass Nocturne",
  "on": "2026-12-18",
  "palette": { "ground": "#0e0d0b", "surface": "#1b1915", "ink": "#efe8da", "muted": "#9b9384", "accent": "#c9a45c" },
  "type": { "display": "…", "text": "…", "scale": [14, 16, 20, 28, 44, 72] },
  "light": { "hdri": "polyhaven-…", "exposure": 0.9, "mood": "low warm key, deep shadows" },
  "motion": { "camera": "slow dolly on scroll", "easing": "cubic-bezier(.2,.7,.1,1)", "reducedMotion": "cross-fade stills" },
  "layout": "copy bottom-left over the scene; sections slide up",
  "rejected": ["Glacier Studio", "Terracotta Noon"]
}
```

Then rewrite `site/app/globals.css` from it, set the fonts in `site/app/layout.tsx`, and tune the scene's light and camera to match.
