# Multi-Model Routing, Token Budgets & Cloud Governor Guide

## 1. Default Tier × Effort Matrix (`console.routing`)

Concrete provider/model IDs live ONLY in `.syno/config.json` (`console.routing.models`)—never hardcoded in Syno code.

| Node / Task Kind | Default Tier | Default Effort | Why |
|---|---|---|---|
| `console` (architecture, conflicts) | `frontier` | `high` | Highest stakes, synthesis across phases |
| `console-routing` (routine status) | `balanced` | `medium` | Fast coordination without wasting frontier tokens |
| `phase` | `balanced` | `high` | Milestone decomposition & trade-offs |
| `milestone` | `balanced` | `medium` | Task splitting, lane checks & child merges |
| `task-critical` (auth, payments, security, compliance, store, migrations, hard bugs) | `frontier` | `high` | Mistakes are expensive to rework |
| `task-standard` (feature, API, UI) | `balanced` | `medium` | Best quality-to-token ratio |
| `task-mechanical` (docs, renames, scaffolds, lint, chore) | `fast` | `low` | Avoids burning frontier budget on rote work |
| `verifier` (high/critical merge) | `balanced` (different family) | `high` | Independent check; fresh higher-effort fallback if single-provider |

Example `.syno/config.json` override:
```json
{
  "console": {
    "routing": {
      "models": {
        "frontier": [{ "provider": "anthropic", "model": "<your-frontier-id>", "family": "claude" }],
        "balanced": [
          { "provider": "openai", "model": "<your-balanced-id>", "family": "gpt" },
          { "provider": "google", "model": "<your-balanced-id>", "family": "gemini" }
        ],
        "fast": [{ "provider": "anthropic", "model": "<your-fast-id>", "family": "claude" }]
      }
    }
  }
}
```

## 2. Rework Escalation Ladder & Loop Circuit Breaker

1. Attempt 1 → assigned `tier / effort`.
2. `[SYNO rework] #1` → bump **effort** one step (`low → medium → high`).
3. `[SYNO rework] #2` → escalate **tier** one step (`fast → balanced → frontier`).
4. `[SYNO rework] #3` (or repeated identical error hash) → **halt & escalate** to parent/owner (`syno cloud check` flags `hold`).

## 3. Token-Efficiency & Prompt-Caching Rules

- **Static prefix first:** role card, standing rules, and constraints come FIRST; dynamic node ID, branch, lane, and brief come LAST.
- **Slice, never dump:** run `console slice <id>` instead of attaching full `PRD.md` or `docs/syno/decisions.md`.
- **Delta sync:** run `console sync-delta <id> --since <sha>` on `[SYNO sync]`.
- **Compact handoff:** keep `[SYNO handoff] <= 2 KB` (`~500` tokens). Never paste raw build/test logs—send pass/fail, top 5 error lines, and log file path.
- **Compaction checkpoint:** at ~70% context fill or `budget.maxTurns`, run `syno pause` or hand off to a fresh child session.
- **CLI-first (0 LLM tokens):** run `plan check`, `prompt check`, `design check`, `motion check`, `app-store scan`, `tasks check`, `sigma gate`, and `console verify` before LLM review.
- **Use `--compact`** on CLI calls inside automated agent loops to minimize output tokens.

## 4. Cloud Governor & Rate-Limit Pacing

- Soft warning (`warn`) at **75%** of node/tree budget; hard hold (`hold`) at **100%** or loop breaker.
- Tree-wide defaults: `maxActiveSessions: 8`, `maxFrontierSessions: 2`, `maxConcurrentPerProvider: 4`.
- On HTTP `429` / provider throttling: exponential backoff with jitter (`2s → 4s → 8s → 16s`, max 4 retries), then `hold` and notify parent.

## 5. Host Adapters (`claude | codex | antigravity | generic`)

Use `console spawn <id> --host <h>` to emit host-ready launch payloads, and `console guard --host <h>` to dry-run policy checks identically across runtimes.
