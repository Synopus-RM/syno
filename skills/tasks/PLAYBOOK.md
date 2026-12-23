# Syno Tasks Playbook (Claude / Codex / Gemini / Antigravity)

1. Collect git, checklist, and env facts with `node "<syno-root>/skills/tasks/scripts/collect.mjs"`.
2. If an approved PRD exists, run `syno plan handoff`, then `syno tasks import-plan` (preview -> ask owner -> `--confirm`) so existing IDs are never renumbered.
3. Ensure every task has `>= 1` measurable acceptance criterion; attach v0.4.0 gate criteria (`app-store`, `design`, `motion`, `3d`) on matching mobile/UI/motion/3D tasks.
4. Transition statuses via `syno tasks set <id> <status>` (`--confirm` on yes); honor the done gate.
5. Validate with `render.mjs --check` and `syno tasks check`; render the board/report only after owner confirmation.
