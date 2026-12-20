// The shape of voice.config.ts, which Syno 3D's voice.mjs writes from 3d/voice.json.
export type Track = { audio: string; lips: string; captions: string; seconds: number | null };
export type VoiceLine = { id: string; section: string | null; tracks: Record<string, Track> };
export type VoiceConfig = {
  default: string;
  languages: { code: string; label: string }[];
  lines: VoiceLine[];
  sfx: { id: string; src: string; loop: boolean }[];
};
