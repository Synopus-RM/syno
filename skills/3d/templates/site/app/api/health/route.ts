// Server routes are where paid APIs (TTS, generation) are called, so keys stay
// on the server. Phase 3 adds app/api/voice/route.ts here.
export function GET() {
  return Response.json({ ok: true });
}
