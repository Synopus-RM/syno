# Syno Progress Playbook (Claude / Codex / Gemini / Antigravity)

1. Collect read-only git, checklist, TODO, and missing-env-key facts with `skills/progress/scripts/collect.mjs`.
2. If `.syno/tasks/breakdown.json` exists, mirror its items and counts directly so Progress and Tasks stay strictly aligned.
3. Classify every item honestly from git/code evidence (`merged`, `pushed`, `committed`, `uncommitted`, `not_started`).
4. Include current v0.4.0 readiness lines (`app-store`, `design`, `motion`, `3d`) when applicable and list manual owner-only actions first.
5. Preview with `node "<syno-root>/scripts/syno.js" progress render`; ask the owner before running with `--confirm`.
