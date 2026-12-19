# The 2D layer: Astryx

Astryx (github.com/meta/astryx, MIT) is Meta's open-source React design system: more than 150 accessible components, themed through CSS custom properties, with a CLI built for agents. Every Syno 3D site uses it for the 2D controls around the scene: nav, buttons, panels, configurator controls, dialogs, forms and the language switcher. The 3D scene itself stays Three.js.

## In the starter

- `app/astryx.css` imports Astryx's reset and component layers, in the required order.
- `theme/astryx-theme.ts` holds the project's theme (`defineTheme`). The starter's placeholder carries the `SYNO-3D-UNSTYLED` marker.
- `app/providers.tsx` wraps the site in `<Theme>` and `<LinkProvider>` (Next.js links).
- `app/page.tsx` shows one Astryx `Button` as an example.

## The project's own theme

After the art direction is chosen:

```bash
node "$S3D/astryx-theme.mjs" <root>
```

This writes `site/theme/astryx-theme.ts` from `3d/direction.json`. It maps the palette to Astryx's colour tokens (body, surface, card, text, accent, on-accent, focus), the type pairing and scale to typography, and the radius and motion timings. It warns when body text contrast is under 4.5:1. To go further (component-level overrides, icon sets), edit `3d/direction.json` and re-run, or follow `npm run astryx -- docs theme` in the site.

**Never ship a stock theme.** Astryx's seven ready-made themes (neutral, butter, chocolate, matcha, stone, gothic, y2k) are for reference only. The gates fail on any `@astryxdesign/theme-*` import.

## The cascade rule (read before restyling)

Astryx ships its styles in CSS layers (`reset`, `astryx-base`, `astryx-theme`). **Plain, unlayered CSS beats every layer**, so a broad rule in `globals.css`, such as `a { color: inherit }`, silently overrides Astryx's buttons and links. A test build caught exactly this: cream text on a brass button. So:

- Put element-level rules (`html`, `body`, `a`, headings, lists) inside `@layer reset { ... }`, Astryx's lowest layer. Don't declare a new layer-order statement: the bundler may move it, which puts a new layer above Astryx.
- Class rules for the site's own pieces (`.overlay`, `.credit`, section layouts) can stay unlayered.
- To change how an Astryx component looks, change the theme (tokens or `components` in `defineTheme`), not global CSS.

## Building with it

Astryx's CLI is written for agents: `npm run astryx -- component --list`, `npm run astryx -- docs <topic>`. Read a component's docs before using it, rather than guessing props. Keep Astryx components in the text layer, which is server-rendered and accessible. The canvas stays `aria-hidden`.
