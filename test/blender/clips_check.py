"""Runs the Syno 3D Blender scripts in real Blender (the bpy module) on a UniRig-style
skeleton: bone-map suggestion, the four clips, and the GLB export. Run by
test/three-d-blender.test.js when SYNO_BPY_PYTHON names a Python with bpy."""
import bpy, json, sys, os
from mathutils import Vector
import tempfile
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "3d", "scripts", "blender") + os.sep
OUT = tempfile.mkdtemp() + os.sep
bpy.ops.wm.read_factory_settings(use_empty=True)
# A T-pose humanoid skeleton with UniRig-style index names (bone_0...), random-ish rolls.
arm_data = bpy.data.armatures.new("Rig"); arm = bpy.data.objects.new("Rig", arm_data)
bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
E = arm_data.edit_bones
def bone(name, h, t, parent=None, roll=0.0):
    b = E.new(name); b.head = Vector(h); b.tail = Vector(t); b.roll = roll
    if parent: b.parent = E[parent]; b.use_connect = False
    return b
bone("bone_0", (0,0,0.95), (0,0,1.05))
bone("bone_1", (0,0,1.05), (0,0,1.25), "bone_0", 0.3)
bone("bone_2", (0,0,1.25), (0,0,1.45), "bone_1", -0.2)
bone("bone_3", (0,0,1.45), (0,0,1.55), "bone_2")
bone("bone_4", (0,0,1.55), (0,0,1.78), "bone_3", 0.5)
bone("bone_5", (0,-0.02,1.62), (0,-0.08,1.58), "bone_4")  # jaw
for sign, base in ((1, 6), (-1, 10)):
    bone(f"bone_{base}", (sign*0.03,0,1.42), (sign*0.16,0,1.42), "bone_2")          # clavicle
    bone(f"bone_{base+1}", (sign*0.16,0,1.42), (sign*0.44,0,1.42), f"bone_{base}", 0.7*sign)
    bone(f"bone_{base+2}", (sign*0.44,0,1.42), (sign*0.70,0,1.42), f"bone_{base+1}", -0.4)
    bone(f"bone_{base+3}", (sign*0.70,0,1.42), (sign*0.80,0,1.42), f"bone_{base+2}")
for sign, base in ((1, 14), (-1, 16)):
    bone(f"bone_{base}", (sign*0.1,0,0.95), (sign*0.1,0,0.5), "bone_0")
    bone(f"bone_{base+1}", (sign*0.1,0,0.5), (sign*0.1,0,0.05), f"bone_{base}")
bpy.ops.object.mode_set(mode="OBJECT")
# A simple body mesh skinned with automatic weights.
bpy.ops.mesh.primitive_cylinder_add(radius=0.15, depth=1.8, location=(0,0,0.9), vertices=16)
body = bpy.context.active_object
bpy.ops.mesh.primitive_cube_add(size=0.1, location=(0.6,0,1.42)); c1 = bpy.context.active_object
bpy.ops.mesh.primitive_cube_add(size=0.1, location=(-0.6,0,1.42)); c2 = bpy.context.active_object
bpy.ops.object.select_all(action="DESELECT")
for o in (body, c1, c2): o.select_set(True)
bpy.context.view_layer.objects.active = body; bpy.ops.object.join()
body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_AUTO")

# 1) suggest
ns = {"ARGS": {"suggest_only": True}}
exec(open(S+"clips.py").read(), ns)
sug = ns["suggest_map"](arm)
assert sug["arm_r"]["upper"] == "bone_11" and sug["arm_l"]["upper"] == "bone_7" and sug["jaw"] == "bone_5" and sug["head"] == "bone_4", sug
# 2) key all clips with the suggested map
exec(open(S+"clips.py").read(), {"ARGS": {"map": sug}})
assert sorted(a.name for a in bpy.data.actions) == ["idle", "point", "talk", "wave"]
# check wave raises the right hand above the shoulder at mid-clip
act = bpy.data.actions["wave"]; arm.animation_data.action = act
bpy.context.scene.frame_set(40)
hand = arm.pose.bones[sug["arm_r"]["hand"]] if "hand" in sug["arm_r"] else arm.pose.bones[sug["arm_r"]["fore"]]
w = arm.matrix_world @ hand.head
assert w.z > 1.6 and w.x < 0, f"wave: right hand should be up on the right, got {tuple(w)}"
act = bpy.data.actions["point"]; arm.animation_data.action = act; bpy.context.scene.frame_set(20)
w = arm.matrix_world @ hand.head
assert w.y < -0.2 and 1.3 < w.z < 1.6, f"point: right hand should reach forward at shoulder height, got {tuple(w)}"
act = bpy.data.actions["idle"]; arm.animation_data.action = act; bpy.context.scene.frame_set(30)
lh = arm.pose.bones[sug["arm_l"]["fore"]]
assert (arm.matrix_world @ lh.head).z < 1.35, "idle: arms should hang down"
arm.animation_data.action = None
# 3) export through export_web.py
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True)
exec(open(S+"export_web.py").read(), {"ARGS": {"out": OUT+"guide.glb", "max_tris": 200}})

import struct
with open(OUT + "guide.glb", "rb") as f:
    h = f.read(20); j = json.loads(f.read(struct.unpack_from("<I", h, 12)[0]))
assert sorted(a["name"] for a in j["animations"]) == ["idle", "point", "talk", "wave"] and len(j["skins"]) == 1
print("BLENDER-CHECK-OK")
