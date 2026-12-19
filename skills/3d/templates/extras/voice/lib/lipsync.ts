// Reads the files voice.mjs makes beside each narration line: <id>.lips.json
// (how open the mouth is, one digit 0-9 per frame) and <id>.vtt (captions).
export type Cue = { start: number; end: number; text: string };
export type Lips = { fps: number; open: string };

const cache = new Map<string, Promise<unknown>>();
function once<T>(url: string, load: () => Promise<T>): Promise<T> {
  if (!cache.has(url)) cache.set(url, load());
  return cache.get(url) as Promise<T>;
}

export const loadLips = (url: string) =>
  once<Lips>(url, () => fetch(url).then((r) => (r.ok ? r.json() : { fps: 30, open: "" })).catch(() => ({ fps: 30, open: "" })));

export const loadCaptions = (url: string) =>
  once<Cue[]>(url, () => fetch(url).then((r) => (r.ok ? r.text() : "")).then(parseVtt).catch(() => []));

const seconds = (t: string) => t.split(":").reduce((s, part) => s * 60 + Number(part), 0);

export function parseVtt(text: string): Cue[] {
  return text
    .replace(/\r/g, "")
    .split(/\n\n+/)
    .map((block) => {
      const lines = block.split("\n");
      const at = lines.findIndex((l) => l.includes("-->"));
      if (at < 0) return null;
      const [a, b] = lines[at].split("-->").map((s) => s.trim().split(" ")[0]);
      return { start: seconds(a), end: seconds(b), text: lines.slice(at + 1).join(" ").trim() };
    })
    .filter((c): c is Cue => Boolean(c && c.text));
}

/** How open the mouth is at time t (0 to 1). */
export function lipAt(lips: Lips, t: number) {
  const d = lips.open.charCodeAt(Math.floor(t * lips.fps)) - 48;
  return d >= 0 && d <= 9 ? d / 9 : 0;
}

export const cueAt = (cues: Cue[], t: number) => cues.find((c) => t >= c.start && t < c.end)?.text ?? "";
