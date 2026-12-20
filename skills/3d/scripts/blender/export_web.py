"""Syno 3D: prepare a Blender scene (or chosen objects) for the web and export GLB.

Runs inside Blender, two ways:
  * Blender MCP:  execute_blender_code with
        exec(open("<plugin>/skills/3d/scripts/blender/export_web.py").read(),
             {"ARGS": {"out": "/abs/site/public/3d/models/hero.glb", "max_tris": 60000}})
  * Headless:     blender -b scene.blend -P export_web.py -- --out hero.glb --max-tris 60000

What it does, in order:
  1. Picks the selected mesh objects (or every visible mesh when none is selected).
  2. Applies scale and rotation, so the model is the right size in Three.js.
  3. Decimates meshes until the total is under max_tris (keeps silhouettes; skips rigged meshes).
  4. Removes unused data, so no stray materials or images inflate the file.
  5. Exports GLB with Draco geometry compression, Y-up, with animations and skins.

Texture conversion to KTX2/WebP is not done here: run the optimise step afterwards
(see references/performance.md), which works for models from every source.
Standard library and bpy only.
"""
import json
import struct
import sys

import bpy  # noqa: provided by Blender


def parse_args():
    defaults = {"out": None, "max_tris": 80000, "draco": 6, "selected_only": None, "animations": True}
    given = globals().get("ARGS") or {}
    if "--" in sys.argv:
        argv = sys.argv[sys.argv.index("--") + 1:]
        it = iter(argv)
        for flag in it:
            key = flag.lstrip("-").replace("-", "_")
            if key in ("no_animations",):
                given["animations"] = False
                continue
            given[key] = next(it, None)
    args = {**defaults, **given}
    if not args["out"]:
        raise SystemExit("export_web: --out <file.glb> is required")
    args["max_tris"] = int(args["max_tris"])
    args["draco"] = int(args["draco"])
    return args


def gltf_extensions(path):
    """The extensionsUsed list of a written GLB (to report whether Draco was applied)."""
    with open(path, "rb") as f:
        head = f.read(20)
        length = struct.unpack_from("<I", head, 12)[0]
        return json.loads(f.read(length)).get("extensionsUsed", [])


def tri_count(obj):
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    n = sum(len(p.vertices) - 2 for p in mesh.polygons)
    obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    return n


def is_rigged(obj):
    by_modifier = any(m.type == "ARMATURE" for m in obj.modifiers)
    return by_modifier or (obj.parent is not None and obj.parent.type == "ARMATURE")


def main():
    args = parse_args()
    selected = [o for o in bpy.context.selected_objects if o.type == "MESH"]
    meshes = selected or [o for o in bpy.context.view_layer.objects if o.type == "MESH" and o.visible_get()]
    if not meshes:
        raise SystemExit("export_web: no mesh objects to export")

    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    statics = [o for o in meshes if not is_rigged(o)]
    if statics:
        bpy.ops.object.select_all(action="DESELECT")
        for o in statics:
            o.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    before = sum(tri_count(o) for o in meshes)
    if before > args["max_tris"] and statics:
        rigged_tris = sum(tri_count(o) for o in meshes if is_rigged(o))
        budget = max(args["max_tris"] - rigged_tris, 1000)
        static_tris = sum(tri_count(o) for o in statics)
        ratio = max(min(budget / static_tris, 1.0), 0.05)
        for o in statics:
            mod = o.modifiers.new("SynoDecimate", "DECIMATE")
            mod.ratio = ratio
            mod.use_collapse_triangulate = True
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
    after = sum(tri_count(o) for o in meshes)

    if hasattr(bpy.ops.outliner, "orphans_purge"):
        bpy.ops.outliner.orphans_purge(do_recursive=True)

    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
        for child in getattr(o, "children_recursive", []):
            child.select_set(True)
        if o.parent and o.parent.type == "ARMATURE":
            o.parent.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=args["out"],
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_animations=bool(args["animations"]),
        export_skins=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=args["draco"],
    )
    print(f"export_web: {len(meshes)} mesh(es), triangles {before} -> {after}, wrote {args['out']}")
    if "KHR_draco_mesh_compression" not in gltf_extensions(args["out"]):
        # Some Blender builds (for example the pip `bpy` module) ship without the Draco library.
        print("export_web: Draco was NOT applied by this Blender build; the optimise step (gltf-transform) must compress it")


main()
