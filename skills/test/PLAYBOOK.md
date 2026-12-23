# Syno Test Playbook (Claude / Codex / Gemini / Antigravity)

1. Gather what changed and match it to plain-language test journeys (pull relevant packs from `references/test-packs.md` for Mobile/App Store, Accessibility/WCAG AA, Motion, or 3D).
2. Build the interactive HTML guide (`scripts/build_guide.py` + `assets/test-guide.html`) following `references/guide-format.md`.
3. Preview the plan and ask the owner before saving; record Pass/Fail results back through Syno Test so Sigma tracks defects accurately.
4. Note clearly what was tested on a real device vs throttled browser emulation.
