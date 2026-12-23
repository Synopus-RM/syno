# Syno Devices Mobile Playbook (Claude / Codex / Gemini / Antigravity)

1. Verify `app-sync.json` exists (run `/syno:devices` first if missing) and check Android/iOS SDKs and Capacitor versions.
2. Sync web build (`sync_web.py --cap-sync`), verify permissions, target SDK, and Privacy Manifest / Data Safety via `syno app-store scan`.
3. Run Gradle/Xcode builds through `gov run`; handle OTA bundle updates only when native layer hasn't changed.
4. Ask the owner before pushing tags, uploading store artifacts, or editing signing secrets.
