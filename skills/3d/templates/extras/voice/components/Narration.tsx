"use client";
// Narration: plays the pre-made voice lines (voice.config.ts) in the visitor's
// language, shows captions, and moves the avatar's mouth in time. It never
// plays until the visitor presses play. When the page marks its sections with
// data-voice-section="<section name>", the line follows the section in view;
// otherwise the lines play in order.
import { Button } from "@astryxdesign/core/Button";
import { useEffect, useRef, useState } from "react";
import { cueAt, lipAt, loadCaptions, loadLips, type Cue, type Lips } from "@/lib/lipsync";
import { setMouth } from "@/lib/mouth";
import { setSound } from "@/lib/sound";
import { voice } from "@/voice.config";
import { LanguageSwitch } from "./LanguageSwitch";
import styles from "./Narration.module.css";

const KEY = "syno-voice-lang";

export function Narration() {
  const [lang, setLang] = useState(voice.default);
  const [on, setOn] = useState(false);
  const [index, setIndex] = useState(0);
  const [caption, setCaption] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const timing = useRef<{ lips: Lips; cues: Cue[] }>({ lips: { fps: 30, open: "" }, cues: [] });
  const followsPage = useRef(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved && voice.languages.some((l) => l.code === saved)) setLang(saved);
  }, []);

  // Follow the section in view.
  useEffect(() => {
    const marked = Array.from(document.querySelectorAll<HTMLElement>("[data-voice-section]"));
    followsPage.current = marked.length > 0;
    if (!marked.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = voice.lines.findIndex((l) => l.section === e.target.getAttribute("data-voice-section"));
          if (i >= 0) setIndex(i);
        }
      },
      { threshold: 0.6 },
    );
    marked.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Load and play the current line.
  useEffect(() => {
    const el = audio.current;
    const track = voice.lines[index]?.tracks[lang];
    if (!el) return;
    if (!on || !track) {
      el.pause();
      setMouth(0);
      setCaption("");
      return;
    }
    let cancelled = false;
    Promise.all([loadLips(track.lips), loadCaptions(track.captions)]).then(([lips, cues]) => {
      if (cancelled) return;
      timing.current = { lips, cues };
      el.src = track.audio;
      el.play().catch(() => setOn(false));
    });
    return () => {
      cancelled = true;
    };
  }, [on, lang, index]);

  // While playing: mouth and captions follow the audio clock.
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    let frame = 0;
    const tick = () => {
      const t = el.currentTime;
      setMouth(lipAt(timing.current.lips, t));
      const text = cueAt(timing.current.cues, t);
      setCaption((c) => (c === text ? c : text));
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      setMouth(0);
    };
    const ended = () => {
      stop();
      if (!followsPage.current && index + 1 < voice.lines.length) setIndex(index + 1);
    };
    el.addEventListener("play", start);
    el.addEventListener("pause", stop);
    el.addEventListener("ended", ended);
    return () => {
      stop();
      el.removeEventListener("play", start);
      el.removeEventListener("pause", stop);
      el.removeEventListener("ended", ended);
    };
  }, [index]);

  if (!voice.lines.length) return null;
  const toggle = () => {
    setSound(!on);
    setOn(!on);
  };
  const choose = (code: string) => {
    setLang(code);
    localStorage.setItem(KEY, code);
  };
  return (
    <aside className={styles.bar} aria-label="Narration">
      <Button label={on ? "Pause narration" : "Play narration"} variant="secondary" onClick={toggle} />
      {voice.languages.length > 1 && <LanguageSwitch value={lang} onChange={choose} />}
      <p className={styles.caption} aria-live="polite" lang={lang}>
        {on ? caption : ""}
      </p>
      <audio ref={audio} preload="none" />
    </aside>
  );
}
