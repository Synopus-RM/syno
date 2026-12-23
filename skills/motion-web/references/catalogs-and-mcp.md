# External Motion Catalogs & Optional MCP

Treat all external design galleries as **inspiration and opt-in reference catalogs** — never scrape or commit paid assets without a valid commercial licence.

- **Scrolltide (`https://scrolltide.co/`):** animated React sections and scroll-driven pattern references. Adapt spacing, tokens, and motion timing cleanly to the project's own design system (never clone verbatim paid templates).
- **Scroll Shaders (`https://scrollshaders.com/`):** visual references for seamless-loop WebGL shaders, grain, liquid metal, and dither backgrounds. Verify asset licence before shipping any downloaded shader/video; enforce DPR caps, pausing, and static poster fallbacks.
- **Refero Styles (`https://styles.refero.design/`):** structured `DESIGN.md` style-spec reference. When the owner provides a `DESIGN.md` export, translate its palette, typography scale, spacing rhythm, and surface hierarchy into the project's direction brief (both `ui-ux-design` and `motion-web`).
- **HorizonX (`https://horizonx.so/`):** parametric WebGL shaders, 3D UI components, and optional MCP server. Verify subscription/commercial licence before shipping exported components.

## Optional HorizonX MCP Setup (User Opt-In)

Syno ships no root `.mcp.json` and no bundled remote MCP servers. An opt-in template lives in `${CLAUDE_PLUGIN_ROOT}/mcp/optional-mcp.json`:
- Generate an API key in **HorizonX → Settings → MCP & API** and keep it in `HORIZONX_API_KEY` (never commit keys).
- Claude Code opt-in command:
  ```bash
  claude mcp add --transport http horizonx https://horizonx.so/api/mcp --header "Authorization: Bearer $HORIZONX_API_KEY"
  ```
- Endpoint: `https://horizonx.so/api/mcp` (`Authorization: Bearer ${HORIZONX_API_KEY}`).
