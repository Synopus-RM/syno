---
description: Syno Prompt — write, fix or adapt prompts for a named AI tool using durable family rules and Syno routes, and lint drafts with `syno prompt check`
argument-hint: "[check --text \"...\" | --file <p> [--agentic] | <tool and goal>]"
---

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Follow the **prompt** skill (`${CLAUDE_PLUGIN_ROOT}/skills/prompt/SKILL.md`) for: $ARGUMENTS

- **check**: run `syno prompt check --text "<draft>"` (or `--file <path>`, add `--agentic` for coding/browser agents) and fix every flagged finding.
- Otherwise draft or fix the prompt, confirm the target tool, include measurable success criteria + verification check, and avoid invented model slugs or secrets.
