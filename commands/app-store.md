---
description: Syno App Store Compliance — scan iOS, Android, Capacitor, Expo, React Native, Flutter and desktop store configs for rejection blockers, privacy manifest gaps, and stale checks; prepare rejection-appeal drafts
argument-hint: "[scan | status | checklist | appeal]"
---

Follow the **app-store-compliance** skill (`${CLAUDE_PLUGIN_ROOT}/skills/app-store-compliance/SKILL.md`) for: $ARGUMENTS

- **status** (or nothing): run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" app-store status`.
- **scan**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" app-store scan`. Ask with AskUserQuestion before recording the report, and pass `--confirm` only on a yes.
- **checklist**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" app-store checklist` (add `--store apple|google|desktop` if asked).
- **appeal**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" app-store appeal --text "<notice>"` (or `--file <path>`), fix items in code, and return a draft reply for the owner to submit manually.
