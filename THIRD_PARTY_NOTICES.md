# Third-party notices

Syno is MIT-licensed, copyright Synopus. One part of Syno is built from someone else's work and keeps that author's licence below.

## Syno Prompt (`skills/prompt/`)

Built from **prompt-master** by Nidhin Joseph Nelson, <https://github.com/nidhinjs/prompt-master>. Syno renames the skill and adds a measurable-goal check; the rest is that author's work.

```text
MIT License

Copyright (c) 2026 Nidhin Joseph Nelson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Python scripts

Syno Devices (`scripts/python/devices/`) and Syno Test (`scripts/python/test/`) run Python scripts that came from Synopus's own app-sync and easy-test-guide tools. They are Synopus's code under Syno's MIT licence; they are listed here only because the self-test allows them to start processes outside `scripts/lib/run.js`.

## Syno v0.4.0 Open-Source Acknowledgements & Licence Notes

Syno itself remains 100% **MIT**. The following upstream open-source projects inform workflows, curated lookup concepts, and optional integrations in `skills/ui-ux-design/`, `skills/motion-web/`, and `skills/3d/`. No upstream source repositories or paid assets are vendored inside Syno unless noted.

| Project | Licence | Copyright / Attribution | How Syno Uses It |
| --- | --- | --- | --- |
| `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | Copyright (c) 2024 Next Level Builder | Inspired the offline BM25 design-system lookup structure (`scripts/lib/design/lookup.js` + `skills/ui-ux-design/data/`). |
| `nutlope/hallmark` | MIT | Copyright (c) 2026 Hallmark contributors | Anti-AI-slop layout and theme-variety principles in `skills/ui-ux-design/references/pipeline.md`. |
| `lucasmarkes/hairline` | MIT | Copyright (c) 2026 Lucas Marques | Reference guidance for lightweight pointer-reactive isometric inline SVG figures. |
| `leonxlnx/taste-skill` | MIT | Copyright (c) 2026 Leonxlnx | Art-direction and anti-template critique principles in `skills/ui-ux-design/references/pipeline.md`. |
| `emilkowalski/skills` | MIT | Copyright (c) 2026 Emil Kowalski | Easing, spring, and micro-interaction craft defaults (`skills/ui-ux-design/references/micro-interactions.md`). |
| `ruucm/shadergradient` | MIT | Copyright (c) ruucm (MIT per `packages/shadergradient/package.json`) | Ambient WebGL gradient usage rules, DPR caps, and fallback guidance. |
| `pbakaus/impeccable` | Apache-2.0 | Paul Bakaus / Impeccable contributors | Full-lifecycle polish/audit/critique vocabulary adapted in `skills/ui-ux-design/references/pipeline.md`. Full Apache 2.0 terms: <https://www.apache.org/licenses/LICENSE-2.0>. |
| `heydamir/unslop` | CC BY 4.0 | heydamir / Unslop contributors | 9-pass design-refactor ordering (spacing, color, icons, copy, typography, layout, details, visuals, motion) adapted with attribution in `skills/ui-ux-design/references/pipeline.md`. Licence: <https://creativecommons.org/licenses/by/4.0/>. |
| `21st-dev/magic-mcp` | ISC | Copyright (c) 2026 21st.dev | Opt-in MCP configuration template only (`mcp/optional-mcp.json`). Not bundled in root `.mcp.json`. |
| `petergpt/cpp-3d-styles` | MIT | Copyright (c) 2026 petergpt and contributors | Workflow docs for Stage 2 style references, external `styles.py` / C++20+FFmpeg renders, and GLSL translation. Upstream third-party sample footage/audio excluded and never copied. |
| `facebookresearch/map-anything` | Apache-2.0 (code) / **CC-BY-NC-4.0 (weights)** | Meta AI / FAIR | Documented strictly as an optional local non-commercial prototype route (`>= 12 GB` VRAM). `CC-BY-NC-4.0` remains hard-blocked in `skills/3d/scripts/manifest.mjs` for commercial releases. |

### Excluded Non-MIT Content

- **`mjmirza/app-store-compliance`** uses `LicenseRef-OpenRoots-ORA-2.3` (not MIT). Syno's `skills/app-store-compliance/` and `scripts/lib/app-store/` are written **clean-room under MIT** from public official Apple, Google, Microsoft, Snap, and Flathub documentation, with an optional external pointer only.
- **Commercial/hosted catalogs** (`lottiefiles.com`, `icons8.com`, `namethatui.com`, `scrolltide.co`, `scrollshaders.com`, `styles.refero.design`, `horizonx.so`, `spline.design`, `rive.app`) are linked as external references or opt-in user tools; Syno scrapes or bundles zero paid assets.
