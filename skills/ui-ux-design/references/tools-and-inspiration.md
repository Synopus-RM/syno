# Companion Tools, Optional MCP & Inspiration Catalogs

All external references are read-only catalogs or opt-in user tools. Zero paid assets or private keys are bundled into Syno.

## Optional `21st-dev/magic-mcp` (ISC)

Provides AI-assisted React/Tailwind component search & generation. Syno ships no root `.mcp.json` and no bundled remote MCP servers; an opt-in template lives in `mcp/optional-mcp.json`.

- **API key:** generate at `https://21st.dev/mcp` and store only in your shell/env as `TWENTY_FIRST_API_KEY` (never commit keys).
- **CLI setup (user opt-in):**
  ```bash
  npx @21st-dev/cli@latest init --client claude
  ```
- **Manual JSON template:** see `${CLAUDE_PLUGIN_ROOT}/mcp/optional-mcp.json` (`@21st-dev/magic@latest`, `env.API_KEY`).

## External `abi/screenshot-to-code` (MIT)

Optional external companion app (not bundled into Syno because it requires Python/FastAPI/LLM vision keys). When converting a design mockup or screenshot:
1. Extract layout skeleton, spacing rhythm, type scale, palette tokens, and interaction states first (never blindly copy pixel-hardcoded absolute positions).
2. Rebuild with semantic HTML, accessible components, responsive grids, and project tokens.
3. Run `syno design check` afterward to catch contrast, placeholder, and overflow issues.

## Vocabulary & Inspiration Indexes

- **Name That UI** (`https://namethatui.com/`): look up exact UI/UX component names (scrim, sheet, toast, disclosure, segmented control) so briefs and prompts stay unambiguous.
- **Adam Hayes — 20 Tools to Make Insanely Cool Websites** (`https://adamhayes.xyz/blog/20-tools-to-make-insanely-cool-websites/`): curated tooling index *(canonical clean URL — never include query tokens)*.
- **20 Animated Hero Sections** (`https://dull-mammal-751.notion.site/20-Animated-Hero-Sections-4368c182994f81008201f11e9e5c250f`): hero layout and pacing references (implement with `ui-ux-design` + `motion-web` rules, respecting reduced-motion and mobile budgets).
- **Refero Styles (`styles.refero.design`)**: `DESIGN.md` style-spec reference for importing structured color/type/component briefs (cross-referenced in `motion-web`).
