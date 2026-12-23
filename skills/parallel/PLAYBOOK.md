# Syno Parallel Playbook (Claude / Codex / Gemini / Antigravity)

1. Check scope: for multi-phase cloud-session trees with checked merges, escalate to `/syno:console`; for single-session concurrent fan-out, stay here.
2. Rebuild the full remaining-work ledger (from `.syno/tasks/breakdown.json` when present) and run `gov advise` before launching parallel workers.
3. Produce Wave 0 shared foundation files first when deliverables share brand, data, or API decisions.
4. Spawn independent workers concurrently using the host's subagent mechanism (Claude `Agent`, Antigravity `invoke_subagent`, or equivalent; otherwise run sequentially and say so). Give each a self-contained brief with house rules (`references/house-rules.md`).
5. Verify every deliverable on return — including `app-store`, `design`, `motion`, or `3d` checks when applicable — and call `syno tasks set <id> done`. Deliver each verified item immediately.
6. Close out with a status ledger, numbered owner-only actions, and assumptions taken.
