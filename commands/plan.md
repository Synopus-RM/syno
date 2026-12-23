---
description: Syno Plan — brainstorm at quick/standard/exhaustive depth, scaffold, lint and check PRDs/briefs/RFCs/addenda, and hand off approved features to Tasks
argument-hint: "[scaffold --type prd|brief|addendum|rfc|creative | check | status | handoff | <idea>]"
---

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Follow the **plan** skill (`${CLAUDE_PLUGIN_ROOT}/skills/plan/SKILL.md`) for: $ARGUMENTS

- **status**: run `syno plan status` and relay doc type, approval state, TBDs and compliance staleness.
- **check**: run `syno plan check` and explain any critical/major finding.
- **scaffold**: run `syno plan scaffold --type <type>` without `--confirm`, ask with AskUserQuestion before writing, and pass `--confirm` only on yes.
- **handoff**: run `syno plan handoff` without `--confirm`, review parsed `F-xx` / `AC-xx` tasks, ask with AskUserQuestion, and pass `--confirm` only on yes.
- Otherwise run the full brainstorming workflow: compliance/security idea checks before Batch 1, `/syno:compliance prd` + `syno plan check` after drafting, and halt for owner **Approved** before coding.
