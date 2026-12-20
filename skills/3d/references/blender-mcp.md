# Blender through Blender MCP

Blender MCP (github.com/ahujasid/blender-mcp) lets an agent drive a running Blender: read the scene, run Python, and pull Poly Haven assets straight into it. It's the workshop where models are tidied, lit, posed and exported for the web.

## Set it up (once per machine)

1. Install Blender (a current LTS) and `uv`.
2. Install the Blender MCP add-on (`addon.py` from the repository): Edit > Preferences > Add-ons > Install. Enable it, open the sidebar (N) > BlenderMCP, and click **Connect to MCP server**. Tick **Use assets from Poly Haven** if wanted.
3. Add the server to the project's `.mcp.json` (Claude Code) or the agent's MCP settings:

```json
{ "mcpServers": { "blender": { "command": "uvx", "args": ["blender-mcp"] } } }
```

Only one MCP client should be connected to Blender at a time. Blender MCP runs code in Blender with your user's rights. Save the `.blend` first, and read any code before running it.

## What to use it for

| Job | How |
|---|---|
| Inspect the scene | `get_scene_info`, `get_object_info` |
| Bring in Poly Haven HDRIs, textures, models | The add-on's Poly Haven tools, or `polyhaven.mjs` for files the site loads directly |
| Clean up a generated model | `execute_blender_code`: merge by distance, recalculate normals, remove loose parts, set the origin to the base, scale to real-world metres |
| Light and frame the poster | Set the camera to the site's hero view, render 1600 px wide to `3d/renders/`, then convert to WebP for `site/public/3d/poster.webp` |
| Export for the web | Run `scripts/blender/export_web.py` (below) |

## Export with the Syno script

```python
exec(open("<plugin>/skills/3d/scripts/blender/export_web.py").read(),
     {"ARGS": {"out": "/abs/path/site/public/3d/models/hero.glb", "max_tris": 60000}})
```

Pass it as the `code` of `execute_blender_code`. Select the objects to export first, or it exports every visible mesh. It applies rotation and scale, decimates static meshes to the triangle budget (rigged meshes are left alone), purges unused data, and writes a Draco-compressed GLB. Then run the optimise step in `references/performance.md` for the textures, and record the file in `3d/assets.json`.

## Heavy work

Long renders and headless exports go through Syno Governor: `gov run --label "blender: export hero" -- 'blender -b ... -P ...'`.
