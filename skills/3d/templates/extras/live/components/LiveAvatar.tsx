"use client";
// The live talking avatar's button. The ElevenLabs SDK (LiveSession) is
// downloaded only when the visitor presses it, so pages stay light for
// everyone who never talks to the avatar.
import { Button } from "@astryxdesign/core/Button";
import dynamic from "next/dynamic";
import { useState } from "react";

const LiveSession = dynamic(() => import("./LiveSession").then((m) => m.LiveSession), {
  ssr: false,
  loading: () => <p className="live-avatar-note">Connecting…</p>,
});

export function LiveAvatar({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  if (open) return <LiveSession name={name} onClose={() => setOpen(false)} />;
  return (
    <div className="live-avatar">
      <Button label={`Talk to ${name}`} variant="primary" onClick={() => setOpen(true)} />
      <p className="live-avatar-note">Uses your microphone. Your voice is processed by ElevenLabs.</p>
    </div>
  );
}
