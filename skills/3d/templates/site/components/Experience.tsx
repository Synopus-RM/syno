"use client";
// The 3D scene. Loaded only on capable devices (see SceneGate). Keeps 60 fps on
// mid-range phones by lowering the pixel ratio when frames drop, and renders
// only when something changes.
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, Environment, PerformanceMonitor, Preload, useGLTF, useProgress } from "@react-three/drei";
import { Suspense, useState } from "react";
import { scene } from "@/scene.config";
import { Mouth } from "./Mouth";

useGLTF.setDecoderPath(scene.decoders.draco);

function Hero() {
  const { scene: model } = useGLTF(scene.hero.model, scene.decoders.draco);
  return <primitive object={model} scale={scene.hero.scale} position={scene.hero.position} />;
}

function Progress() {
  const { progress, active } = useProgress();
  if (!active) return null;
  return <div className="loader" style={{ transform: `scaleX(${progress / 100})` }} role="progressbar" aria-valuenow={Math.round(progress)} />;
}

export default function Experience() {
  const [dpr, setDpr] = useState(1.5);
  return (
    <>
      <Canvas dpr={dpr} camera={{ position: [0, 1.2, 4], fov: 40 }} gl={{ antialias: true, powerPreference: "high-performance" }} frameloop="demand">
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))} />
        <AdaptiveDpr pixelated />
        <Suspense fallback={null}>
          <Environment files={scene.environment.hdri} environmentIntensity={scene.environment.intensity} background={scene.environment.background} />
          <Hero />
          <Mouth />
          <Preload all />
        </Suspense>
      </Canvas>
      <Progress />
    </>
  );
}
