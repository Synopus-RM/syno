---
description: Syno UI & UX Design — offline design-system lookup, 3-direction art direction, unified anti-AI-slop & 9-pass Unslop polish, WCAG AA and Astryx layer checks across web, mobile and desktop
argument-hint: "[lookup \"<query>\" | check | status]"
---

Follow the **ui-ux-design** skill (`${CLAUDE_PLUGIN_ROOT}/skills/ui-ux-design/SKILL.md`) for: $ARGUMENTS

- **status** (or nothing): run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" design status`.
- **lookup**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" design lookup "<query>"` (add `--stack <s>` or `--kind styles|palettes|typography|stacks`).
- **check**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" design check`. Ask with AskUserQuestion before recording the report, and pass `--confirm` only on a yes.
