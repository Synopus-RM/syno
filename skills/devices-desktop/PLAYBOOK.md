# Syno Devices Desktop Playbook (Claude / Codex / Gemini / Antigravity)

1. Verify `app-sync.json` exists (run `/syno:devices` first if missing) and inspect Tauri 2 config and target OS toolchains.
2. Sync web assets/versions, update capabilities/icons/auto-updater config per `references/tauri.md`, and verify Mac/Windows/Linux store requirements via `/syno:app-store scan`.
3. Build installers through `gov run`, one heavy build at a time; never print signing keys or notarisation passwords.
4. Ask the owner before pushing tags, publishing draft releases, or updating auto-update manifests.
