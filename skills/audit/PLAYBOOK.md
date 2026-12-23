# Syno Audit Playbook (Claude / Codex / Gemini / Antigravity)

1. **Map:** identify purpose, stack, routes/endpoints, auth flow, and full source-file coverage list. Never edit project code.
2. **Automated checks (read-only):** run type-check, lint (no `--fix`), tests, and build (if safe). When applicable, also run `syno design check`, `syno motion check`, and `syno app-store scan` — **without `--confirm`**.
3. **Trace & sweep:** trace core journeys for WFB/WFE/UX (WCAG AA 4.5:1, 44px targets, focus-visible, reduced-motion, Astryx layers) and sweep all files for LOG/SYN.
4. **Verify every citation:** re-open every `file:line` before writing findings JSON.
5. **Preview & record:** run `syno audit record --file <findings.json>`; ask the owner before passing `--confirm`. Report count table, top 10, and report path.
