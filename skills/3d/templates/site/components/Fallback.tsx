import { scene } from "@/scene.config";

export function Fallback() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="poster" src={scene.poster.src} alt={scene.poster.alt} decoding="async" fetchPriority="high" />;
}
