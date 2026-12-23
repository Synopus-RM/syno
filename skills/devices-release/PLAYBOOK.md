# Syno Devices Release Playbook (Claude / Codex / Gemini / Antigravity)

1. Run `sync_versions.py`, `sync_web.py --cap-sync`, and `parity_check.py` (no FAILs).
2. Run `syno app-store scan` and resolve Critical store blockers before tagging any Play Store, App Store, or desktop store release.
3. Verify GitHub Actions workflow versions and give the owner the secrets checklist (never ask for secret values in chat).
4. Ask explicit owner confirmation before committing, pushing tags, or triggering store uploads; final store publication stays owner-only.
