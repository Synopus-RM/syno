// Sound effects made by voice.mjs (ElevenLabs). Silent until the visitor turns
// sound on (pressing play on the narration does), and never on reduced data.
import { voice } from "@/voice.config";

let enabled = false;
const players = new Map<string, HTMLAudioElement>();

export function setSound(on: boolean) {
  enabled = on;
  if (!on) players.forEach((p) => p.pause());
}

export function playSfx(id: string, volume = 0.6) {
  if (!enabled || typeof window === "undefined") return;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return;
  const fx = voice.sfx.find((s) => s.id === id);
  if (!fx) return;
  let p = players.get(id);
  if (!p) {
    p = new Audio(fx.src);
    p.loop = fx.loop;
    players.set(id, p);
  }
  p.volume = volume;
  p.currentTime = 0;
  p.play().catch(() => {});
}
