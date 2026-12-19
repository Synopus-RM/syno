"""Syno 3D: key simple character clips (idle, talk, wave, point) in Blender.

For a character rigged by UniRig, Tripo or Rigify. The clips are subtle,
loopable and web-light: a guide or mascot standing, talking, waving and
pointing. They are keyed as separate actions on NLA tracks, so the glTF export
(export_web.py) writes each one as its own animation for Three.js.

Runs inside Blender (Blender MCP's execute_blender_code, or headless):
  exec(open(".../clips.py").read(), {"ARGS": {"suggest_only": True}})        # print a bone map
  exec(open(".../clips.py").read(), {"ARGS": {"map": {...}, "clips": ["idle", "talk", "wave", "point"]}})
  blender -b rigged.blend -P clips.py -- --map map.json --save

Bone names differ between riggers (UniRig names bones by index), so the script
first suggests a map from the skeleton's shape: root, spine chain, neck, head,
jaw, and each arm's upper arm, forearm and hand. Check the map (show the owner
the bone names on the model if unsure), fix it, then key the clips.

Poses are written as target directions in armature space (Z up, the character
facing -Y, its left side +X), so they work whatever the rest pose (T or A) and
bone roll are.
"""
import json
import math
import sys

import bpy  # noqa: provided by Blender
from mathutils import Quaternion, Vector

CLIPS = ("idle", "talk", "wave", "point")
FPS = 30


def get_args():
    given = dict(globals().get("ARGS") or {})
    if "--" in sys.argv:
        it = iter(sys.argv[sys.argv.index("--") + 1:])
        for flag in it:
            key = flag.lstrip("-").replace("-", "_")
            if key in ("save", "suggest_only"):
                given[key] = True
            else:
                given[key] = next(it, None)
    if isinstance(given.get("map"), str):
        with open(given["map"], encoding="utf8") as f:
            given["map"] = json.load(f)
    if isinstance(given.get("clips"), str):
        given["clips"] = [c.strip() for c in given["clips"].split(",")]
    return given


def find_armature(name=None):
    if name:
        return bpy.data.objects[name]
    arms = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    sel = [o for o in arms if o.select_get()]
    if len(sel) == 1:
        return sel[0]
    if len(arms) == 1:
        return arms[0]
    raise SystemExit(f"clips: found {len(arms)} armatures; select one or pass ARGS['armature']")


def suggest_map(arm):
    """Guesses the bone roles from the rest skeleton's shape."""
    bones = arm.data.bones
    zs = [b.head_local.z for b in bones] + [b.tail_local.z for b in bones]
    low, high = min(zs), max(zs)
    h = max(high - low, 1e-6)
    centre = [b for b in bones if abs(b.head_local.x) < 0.08 * h]
    head = max(centre, key=lambda b: b.tail_local.z) if centre else max(bones, key=lambda b: b.tail_local.z)
    chain = []
    b = head.parent
    while b is not None:
        chain.insert(0, b)
        b = b.parent
    root = chain[0] if chain else head
    neck = chain[-1] if len(chain) >= 3 and abs(chain[-1].head_local.x) < 0.08 * h else None
    spine = [c for c in chain[1:] if c is not neck] or chain
    jaw = next((c for c in head.children if c.tail_local.z < c.head_local.z or c.tail_local.y < c.head_local.y - 0.01 * h), None)

    def arm_chain(sign):
        starts = [c for s in spine for c in s.children if c not in spine and c is not neck and sign * c.tail_local.x > 0.04 * h and c.head_local.z > low + 0.5 * h]
        if not starts:
            return {}
        start = max(starts, key=lambda c: sign * c.tail_local.x)
        seq = [start]
        while seq[-1].children:
            seq.append(max(seq[-1].children, key=lambda c: sign * c.tail_local.x))
        # A clavicle (shoulder) bone starts at the spine's centreline, or is short;
        # the upper arm starts out at the shoulder. Skip the clavicle when an arm follows it.
        starts_central = abs(seq[0].head_local.x) < 0.05 * h
        if (starts_central or seq[0].length < 0.07 * h) and len(seq) >= 3:
            seq = seq[1:]
        out = {"upper": seq[0].name}
        if len(seq) > 1:
            out["fore"] = seq[1].name
        if len(seq) > 2:
            out["hand"] = seq[2].name
        return out

    return {
        "root": root.name, "spine": [s.name for s in spine], "neck": neck.name if neck else None,
        "head": head.name, "jaw": jaw.name if jaw else None,
        "arm_l": arm_chain(+1), "arm_r": arm_chain(-1),
    }


class Poser:
    """Turns armature-space wishes into pose-bone quaternions."""

    def __init__(self, arm):
        self.arm = arm
        self.applied = {}

    def rest_q(self, name):
        return self.arm.data.bones[name].matrix_local.to_quaternion()

    def world_rot(self, name):
        """The armature-space rotation already applied to a bone by its posed parents."""
        bone = self.arm.data.bones[name]
        q = Quaternion()
        p = bone.parent
        while p is not None:
            q = self.applied.get(p.name, Quaternion()) @ q
            p = p.parent
        return q

    def set_delta(self, name, delta):
        """Rotate a bone by `delta` (armature space) relative to where its parents put it."""
        if not name:
            return
        b = self.rest_q(name)
        local = b.inverted() @ delta @ b
        pb = self.arm.pose.bones[name]
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = local
        self.applied[name] = self.world_rot(name) @ delta

    def aim(self, name, direction):
        """Point a bone along `direction` (armature space)."""
        if not name:
            return
        bone = self.arm.data.bones[name]
        current = self.world_rot(name) @ (bone.tail_local - bone.head_local).normalized()
        self.set_delta(name, current.rotation_difference(Vector(direction).normalized()))

    def turn(self, name, axis, degrees):
        self.set_delta(name, Quaternion(Vector(axis), math.radians(degrees)))

    def key(self, names, frame):
        for n in names:
            if n:
                self.arm.pose.bones[n].keyframe_insert("rotation_quaternion", frame=frame)

    def reset(self):
        self.applied = {}
        for pb in self.arm.pose.bones:
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = Quaternion()


def arms_down(p, m, sway=0.0):
    for side, sign in (("arm_l", 1), ("arm_r", -1)):
        a = m.get(side) or {}
        p.aim(a.get("upper"), (sign * 0.18, 0.02 + sway, -1))
        p.aim(a.get("fore"), (sign * 0.12, -0.12, -1))


def pose(clip, p, m, t):
    """The pose of `clip` at phase t (0..1)."""
    s = math.sin(2 * math.pi * t)
    c = math.cos(2 * math.pi * t)
    spine = m.get("spine") or []
    p.reset()
    for i, name in enumerate(spine):  # breathing
        p.turn(name, (1, 0, 0), 1.2 * s / max(len(spine), 1) * (i + 1))
    if clip == "idle":
        p.turn(m.get("head"), (0, 0, 1), 2.5 * c)
        arms_down(p, m, sway=0.02 * s)
    elif clip == "talk":
        beat = math.sin(2 * math.pi * 3 * t) * 0.6 + math.sin(2 * math.pi * 5 * t) * 0.4
        p.turn(m.get("head"), (1, 0, 0), 3.5 * beat)
        p.turn(m.get("jaw"), (1, 0, 0), 6 * max(beat, 0))
        arms_down(p, m)
        r = m.get("arm_r") or {}
        p.aim(r.get("fore"), (-0.25, -0.75, -0.55 + 0.1 * s))  # a light open-hand gesture
    elif clip == "wave":
        arms_down(p, m)
        r = m.get("arm_r") or {}
        p.aim(r.get("upper"), (-0.55, -0.08, 0.8))
        p.aim(r.get("fore"), (-0.35 + 0.35 * s, -0.12, 0.95))
        p.turn(m.get("head"), (0, 0, 1), -6)
    elif clip == "point":
        arms_down(p, m)
        r = m.get("arm_r") or {}
        p.aim(r.get("upper"), (-0.35, -0.9, 0.12))
        p.aim(r.get("fore"), (-0.2, -1, 0.15 + 0.03 * s))
        p.turn(m.get("head"), (0, 0, 1), -10)


def key_clip(arm, m, clip, seconds, steps=12):
    names = [n for n in (m.get("spine") or []) + [m.get("neck"), m.get("head"), m.get("jaw")] if n]
    for side in ("arm_l", "arm_r"):
        names += [v for v in (m.get(side) or {}).values() if v]
    arm.animation_data_create()
    action = bpy.data.actions.new(f"{clip}")
    action.use_fake_user = True
    arm.animation_data.action = action
    p = Poser(arm)
    frames = int(seconds * FPS)
    for k in range(steps + 1):
        t = k / steps
        pose(clip, p, m, t)
        p.key(names, 1 + round(t * frames))
    track = arm.animation_data.nla_tracks.new()
    track.name = clip
    track.strips.new(clip, 1, action)
    arm.animation_data.action = None
    p.reset()
    return action


def main():
    args = get_args()
    arm = find_armature(args.get("armature"))
    suggested = suggest_map(arm)
    if args.get("suggest_only") or not args.get("map"):
        print("clips: suggested bone map (check it, then pass it as 'map'):")
        print(json.dumps(suggested, indent=2))
        return
    m = {**suggested, **args["map"]}
    lengths = {"idle": 4.0, "talk": 3.0, "wave": 2.5, "point": 2.0}
    made = [key_clip(arm, m, c, lengths[c]).name for c in args.get("clips") or CLIPS if c in lengths]
    bpy.context.scene.render.fps = FPS
    print(f"clips: keyed {', '.join(made)} on {arm.name}")
    if args.get("save"):
        bpy.ops.wm.save_mainfile()


main()
