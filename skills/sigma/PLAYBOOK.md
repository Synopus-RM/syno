# Syno Sigma Playbook (Claude / Codex / Gemini / Antigravity)

1. Measure quality with `syno sigma measure` (preview -> ask owner -> `--confirm` to save report).
2. Check gates before marking tasks done (`syno sigma gate --task <id>`) or releasing (`syno sigma gate --release` — includes Tests, Audit, Security, Compliance, plus applicable 3D, App Store, Design, and Motion checks).
3. Never round numbers up or hide failures. Never override a gate on your own.
4. On override, ask which item IDs and capture the owner's own written reason (`>= 10` chars), preview, then pass `--confirm`.
