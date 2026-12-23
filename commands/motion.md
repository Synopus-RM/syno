---
description: Syno Motion Web — progressive-enhancement scroll, shader, Rive and Spline motion websites with NullMotion storyboard reuse, reduced-motion, mobile budgets, and watermark blocking
argument-hint: "[check | status | storyboard-check]"
---

Follow the **motion-web** skill (`${CLAUDE_PLUGIN_ROOT}/skills/motion-web/SKILL.md`) for: $ARGUMENTS

- **status** (or nothing): run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" motion status`.
- **check**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" motion check`. Ask with AskUserQuestion before recording the report, and pass `--confirm` only on a yes.
- **storyboard-check**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" motion storyboard-check` (add `--file <path>` if stored elsewhere).
