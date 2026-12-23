# Syno Governor Playbook (Claude / Codex / Gemini / Antigravity)

1. Run `gov advise` before launching parallel workers, test suites, builds, installs, Docker, Blender, or GPU jobs.
2. Wrap every heavy command with `gov run --label "<what>" -- '<command>'` so work queues cleanly within the owner's device budget.
3. Keep concurrency inside the reported ceiling; never bypass the queue or override owner priorities.
4. Break oversized coding jobs into bounded chunks with explicit verification gates between them.
