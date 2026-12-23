# Syno Chronicle Playbook (Claude / Codex / Gemini / Antigravity)

1. Initialize or check records with `syno init` / `syno status` (preview before `--confirm`).
2. Offer **at most one entry per finished task** with **Record, Edit and Skip**; on Skip, write nothing.
3. Before cutting a release, verify `syno sigma gate --release` passes (or has owner-written overrides).
4. Record ideas, changes, releases, and publish events through `syno` CLI so `CHANGELOG.md` and `docs/syno/` stay deterministic.
