# Motion storyboard (NullMotion)

Before the site is built, the owner approves how each section moves. NullMotion (github.com/blixvip/NullMotion, MIT) shows a film with a plain black-and-white draft of each section underneath, frame-synced, and exports the breakdown as one MP4. Syno uses it two ways:

1. **Plan (before building):** the drafts play under a silent placeholder. Each section's one move is clear before any 3D work.
2. **Check (after building):** the drafts play under a screen recording of the built site, to see that every section kept its planned move. The same check runs on the promo reel, which `reel.mjs` cuts from this storyboard (see `media.md`).

## Write it

`node "$S3D/storyboard.mjs" init <root>` writes four starter sections to `3d/storyboard.json`. Rewrite them from the brief and the art direction, with 3 to 8 sections. Each section has:

- `name`: Hook, Reveal, Detail, Configure, Story, End card…
- `seconds`: how long the move lasts at a normal scroll
- `scene`: one line on what the 3D scene does (the camera dollies in, the product turns a quarter, the parts separate)
- `beats`: one or two NullMotion beats (`[kind, text, options]`) for the 2D layer. The kinds are text, logo, input, chat, window, phone, cards, list, chart, notify, icons, hub, cloud, collage, logos, shape, burst, grid, split and face. See NullMotion's `docs/drafts.md` for each kind's options.

`node "$S3D/storyboard.mjs" check <root>` must pass.

## Preview it

NullMotion needs Node 22+, plus FFmpeg for the placeholder film. Clone it once on the owner's machine.

```bash
node "$S3D/storyboard.mjs" export <root> --nullmotion <NullMotion folder> [--film recording.mp4]
```

This adds the storyboard to NullMotion's local library (which git ignores) and prints the FFmpeg commands for the placeholder film and section posters. Then run `npm start` in the NullMotion folder, open http://127.0.0.1:4343 and pick the storyboard. **Download → Whole preview** (Chrome or Edge) exports the breakdown as an MP4 to share.

## Approve it

Show the owner the preview, or the exported MP4. On their yes:

```bash
node "$S3D/storyboard.mjs" approve <root> --note "<their words>"
```

The release gate fails while a storyboard exists without approval, and warns when there is none.
