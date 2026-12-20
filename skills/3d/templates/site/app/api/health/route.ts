// Server routes are the only place the running site may call a paid API, so
// keys stay on the server. The live avatar extra adds app/api/agent/route.ts.
export function GET() {
  return Response.json({ ok: true });
}
