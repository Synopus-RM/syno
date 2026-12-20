// The avatar's mouth, shared by whatever speaks (narration, the live avatar)
// and the scene that shows it. 0 is closed, 1 is wide open. Kept outside React
// state so speech doesn't re-render the page sixty times a second.
type Listener = () => void;
const listeners = new Set<Listener>();
export const mouth = { open: 0 };

export function setMouth(open: number) {
  const v = Math.max(0, Math.min(1, open));
  if (Math.abs(v - mouth.open) < 0.01) return;
  mouth.open = v;
  listeners.forEach((l) => l());
}

export function onMouth(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
