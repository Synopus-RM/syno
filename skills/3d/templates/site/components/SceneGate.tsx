"use client";
// Decides, on the visitor's device, whether to load the 3D scene or the 2D
// poster: no WebGL, very low memory or cores, Save-Data, or reduced motion all
// get the poster. The 3D code is split out, so poster visitors never download it.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Fallback } from "./Fallback";
import { SceneBoundary } from "./SceneBoundary";

const Experience = dynamic(() => import("./Experience"), { ssr: false, loading: () => <Fallback /> });

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };

function capable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    if (!(canvas.getContext("webgl2") || canvas.getContext("webgl"))) return false;
  } catch {
    return false;
  }
  const nav = navigator as Nav;
  if (nav.connection?.saveData || /(^|-)2g$/.test(nav.connection?.effectiveType ?? "")) return false;
  if ((nav.deviceMemory ?? 4) < 2 || (nav.hardwareConcurrency ?? 4) < 4) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return true;
}

export function SceneGate() {
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  useEffect(() => setMode(capable() ? "3d" : "2d"), []);
  if (mode === "3d")
    return (
      <SceneBoundary fallback={<Fallback />}>
        <Experience />
      </SceneBoundary>
    );
  return <Fallback />;
}
