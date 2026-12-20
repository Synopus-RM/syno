"use client";
// Moves the hero's mouth to the voice: a mouth-open morph target if the model
// has one, otherwise the jaw bone. Rendered after <Hero />, so it runs after
// any animation clip and the voice wins on the mouth while the clip moves the
// body. Does nothing on a model with neither.
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import type { Bone, Mesh } from "three";
import { mouth, onMouth } from "@/lib/mouth";
import { scene } from "@/scene.config";

const MORPHS = ["jawOpen", "mouthOpen", "viseme_aa", "MouthOpen", "A"];

export function Mouth() {
  const { scene: model } = useGLTF(scene.hero.model, scene.decoders.draco);
  const invalidate = useThree((s) => s.invalidate);
  const cfg = scene.hero.mouth;
  const parts = useMemo(() => {
    const names = cfg.morph ? [cfg.morph] : MORPHS;
    const morphs: { mesh: Mesh; index: number }[] = [];
    let jaw: Bone | null = null;
    model.traverse((o) => {
      const mesh = o as Mesh;
      const dict = mesh.morphTargetDictionary;
      if (dict && mesh.morphTargetInfluences) {
        const name = names.find((n) => n in dict);
        if (name) morphs.push({ mesh, index: dict[name] });
      }
      if (!jaw && (o as Bone).isBone && new RegExp(cfg.jaw, "i").test(o.name)) jaw = o as Bone;
    });
    const bone = jaw as Bone | null;
    return { morphs, jaw: bone ? { bone, rest: bone.rotation[cfg.axis] } : null };
  }, [model, cfg.morph, cfg.jaw, cfg.axis]);

  useEffect(() => onMouth(() => invalidate()), [invalidate]);
  useFrame(() => {
    const o = mouth.open;
    for (const m of parts.morphs) m.mesh.morphTargetInfluences![m.index] = o;
    if (!parts.morphs.length && parts.jaw) parts.jaw.bone.rotation[cfg.axis] = parts.jaw.rest + o * cfg.maxAngle;
  });
  return null;
}
