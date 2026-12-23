---
description: Syno Cloud Governor — monitor tree-wide token/cost budgets, active & frontier concurrency, rework circuit breakers, and loop detection across cloud sessions
argument-hint: "[status | check] [--compact] [--json]"
---

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js" cloud $ARGUMENTS` (read-only).

- **GREEN:** all nodes and tree concurrency inside budget.
- **WARN:** one or more nodes >= 75% of token/cost/turn budget; checkpoint soon with `/syno:pause`.
- **HOLD:** 100% budget cap, rework circuit breaker, or repeated error-hash loop hit — stop spawning/reworking and ask the owner.
