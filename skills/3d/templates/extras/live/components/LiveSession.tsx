"use client";
// The live conversation: the visitor speaks, the site's ElevenLabs agent
// answers in its configured voice and languages, and the avatar's mouth follows
// the agent's voice. The agent's instructions, knowledge, languages and
// spending limits are set in the owner's ElevenLabs account; the key stays on
// the server (app/api/agent).
import { Button } from "@astryxdesign/core/Button";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { useEffect, useRef, useState } from "react";
import { setMouth } from "@/lib/mouth";

type Props = { name: string; onClose: () => void };

function Talk({ name, onClose }: Props) {
  const conv = useConversation();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (conv.status !== "connected") return;
    let frame = 0;
    const tick = () => {
      setMouth(Math.min(1, conv.getOutputVolume() * 2.5));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      setMouth(0);
    };
  }, [conv.status, conv]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        const res = await fetch("/api/agent", { method: "POST" });
        if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "The conversation couldn't start.");
        const { signedUrl } = (await res.json()) as { signedUrl: string };
        conv.startSession({ signedUrl, connectionType: "websocket" });
      } catch (e) {
        // Our own errors carry a message for the visitor; the browser's don't.
        const name = e instanceof Error ? e.name : "";
        setError(
          name === "NotAllowedError" ? "The microphone is needed to talk. Allow it and try again."
          : name === "NotFoundError" ? "No microphone was found on this device."
          : name === "Error" ? (e as Error).message
          : "The conversation couldn't start.",
        );
      }
    })();
  }, [conv]);

  const end = () => {
    conv.endSession();
    onClose();
  };
  return (
    <div className="live-avatar">
      <Button label="End the conversation" variant="primary" onClick={end} />
      <p className="live-avatar-note" aria-live="polite">
        {error ?? (conv.status === "connected" ? (conv.isSpeaking ? `${name} is speaking` : "Listening") : "Connecting…")}
      </p>
    </div>
  );
}

export function LiveSession(props: Props) {
  return (
    <ConversationProvider>
      <Talk {...props} />
    </ConversationProvider>
  );
}
