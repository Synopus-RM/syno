# Syno Security Playbook (Claude / Codex / Gemini / Antigravity)

1. **Design:** write role-based abuse cases (`syno security design --file <cases.json>`) during planning and include them in `PRD.md`.
2. **Review & scan:** run read-only OWASP review + `syno security scan` (catches missing auth checks & leaked keys/query tokens) + `syno security deps` (through `gov run` after owner yes). Pair with `syno prompt check` before pasting prompts.
3. **Attack tests (localhost only):** target only `localhost`/`127.0.0.1`/`*.test` seed accounts via `syno security attack`; never probe live external targets.
4. Preview every record write before `--confirm`. Open Critical/High findings or failing abuse cases block done and release gates.
