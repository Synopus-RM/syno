import { Button } from "@astryxdesign/core/Button";
import { SceneGate } from "@/components/SceneGate";
import { scene } from "@/scene.config";

// The page is server-rendered text first (readable by search engines and
// screen readers); the 3D scene loads after it, only on capable devices.
export default function Home() {
  return (
    <main>
      <div className="stage" aria-hidden="true">
        <SceneGate />
      </div>
      <section className="overlay">
        <h1>{scene.title}</h1>
        <Button label="Explore" variant="primary" href="#explore" />
      </section>
    </main>
  );
}
