# Syno Pulse Playbook (Claude / Codex / Gemini / Antigravity)

1. Check status with `syno pulse status` — Pulse stays off until the owner explicitly enables and joins on this machine.
2. Emit **titles and counts only** (never source code, diffs, secrets, or tokens); `pulse/redact.js` scrubs credentials automatically before queuing.
3. Ask the owner before enabling, joining, leaving, or migrating from Synopus Insider (`--confirm`).
4. Respect offline queuing; never block local work when the panel endpoint is unreachable.
