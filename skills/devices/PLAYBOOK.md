# Syno Devices Playbook (Claude / Codex / Gemini / Antigravity)

1. Check toolchain (`python3`, native SDKs) and inspect `app-sync.json` via `syno devices status`.
2. Decide tracking mode (`live`, `bundled`, `bundled-ota`) from the PRD and route work to `devices-desktop`, `devices-mobile`, or `devices-release`.
3. Run builds through `gov run`, keep versions synced across web/desktop/mobile, and verify parity with `parity_check.py`.
4. Confirm with the owner before writing `app-sync.json`, saving reports (`--confirm`), or tagging releases.
