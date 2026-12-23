# Syno Plan Playbook (Claude / Codex / Gemini / Antigravity)

1. Orient first: read existing `PRD.md`, `README.md`, and repo layout. Run `syno compliance idea` and `syno security design` before Batch 1.
2. Pick track (`prd`, `addendum`, `brief`, `rfc`, `creative`) and depth (`quick`, `standard`, `exhaustive`).
3. Ask concrete multiple-choice questions in batches; put `(Recommended)` first. Recap decisions after each batch and record defaults under `## Assumptions`.
4. Draft using the matching file in `references/`. Save to the repo file (and a host artifact if supported). Never overwrite an existing `PRD.md` — use an addendum or dated changelog entry.
5. Run `node "<syno-root>/scripts/syno.js" plan check` and `/syno:compliance prd`. Fix critical findings and unresolved TBDs.
6. Halt until the owner replies **Approved**, then run `plan handoff` (preview -> `--confirm`) and pass to `syno tasks import-plan`.
