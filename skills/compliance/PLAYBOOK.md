# Syno Compliance Playbook (Claude / Codex / Gemini / Antigravity)

1. Screen the idea or PRD with `syno compliance screen` (always include India + all served regions).
2. Confirm jurisdictions with the owner (`syno compliance places --set ... --confirm`).
3. Verify each applicable law against current official sources (`verified: "web"`, otherwise `"memory"` -> Unclear). Pair with `/syno:app-store scan` for store rules and global regs (EU AI Act, DSA, COPPA, age ratings).
4. Preview `syno compliance record --scope <idea|prd|release> --file <json>`, ask the owner, and record with `--confirm` only on yes. Include the non-legal-advice disclaimer.
