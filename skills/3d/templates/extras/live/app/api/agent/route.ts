// Starts a live conversation with the site's ElevenLabs agent. The browser
// gets a short-lived signed URL; the API key never leaves the server.
// Off unless LIVE_AVATAR=on and the key and agent id are set.
import { NextResponse } from "next/server";
import { rateLimit, sameOrigin } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  const agent = process.env.ELEVENLABS_AGENT_ID;
  if (process.env.LIVE_AVATAR !== "on" || !key || !agent) return NextResponse.json({ error: "The live avatar is off." }, { status: 404 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  if (!rateLimit(req, 3)) return NextResponse.json({ error: "Too many conversations. Try again in a minute." }, { status: 429 });
  const res = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent)}`, {
    headers: { "xi-api-key": key },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return NextResponse.json({ error: "The voice service didn't answer. Try again later." }, { status: 502 });
  const { signed_url } = (await res.json()) as { signed_url: string };
  return NextResponse.json({ signedUrl: signed_url }, { headers: { "cache-control": "no-store" } });
}
