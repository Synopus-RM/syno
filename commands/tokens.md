---
description: Syno Tokens — audit plugin context token consumption (descriptions, SKILL.md, PLAYBOOK.md, role card) and estimate any brief or handoff file
argument-hint: "[audit | estimate --file <p> | --text \"...\"] [--compact] [--json]"
---

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" tokens $ARGUMENTS` (read-only, deterministic `char/4` estimate).

Use `tokens estimate` before spawning heavy child briefs and prefer `syno console slice` over pasting full documents.
