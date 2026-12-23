# Changelog

All notable changes to **Syno** are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.7.0] - 2026-12-24
### Removed
- **Syno Pulse (complete removal):** Removed `skills/pulse/`, `commands/pulse.md`, `mcp/pulse-server.js`, root `.mcp.json`, `scripts/lib/pulse/`, and all 6 `test/pulse-*.test.js` files. Stripped all `notifyPulse` event calls, `pulse` CLI/hook/status/migrate wiring, `pulse` manifest keywords, and Pulse references across commands, skills, and README.
- **Preserved offline utilities:** Extracted pure offline secret redactor to `scripts/lib/redact.js` and pure offline Bash test/build/commit command detector to `scripts/lib/sigma/detect.js` (zero network access). Renamed status summary helpers (`auditSummary`, `progressSummary`, `securitySummary`, `tasksSummary`, `sigmaSummary`, `complianceSummary`).

## [0.6.0] - 2026-12-24
### Added
- **Model/Effort Router & Auto-Escalation (`S-24`):** Abstract `frontier | balanced | fast` × `high | medium | low` routing matrix mapped via `.syno/config.json`, rework escalation ladder (effort → tier → halt at rework #3), cache-safe family-formatted briefs, and `syno console route`.
- **Token-Efficiency Architecture (`S-25`):** Scoped `syno console slice`, delta-only `syno console sync-delta`, compact `[SYNO handoff]` validation (`<= 2 KB`, no raw logs), static-prefix-first `role-card.md` (`<= 2,200` chars), `--compact` across CLIs, `syno tokens` (`audit | estimate`), cache/budget warnings in `syno prompt check`, and hard ceilings in `test/token-budget.test.js`.
- **Cloud Governor (`S-26`):** Pure-Node `syno cloud` (`status | check`) with 75% `warn` / 100% `hold`, rework & repeated error-hash loop circuit breakers, tree-wide `maxActiveSessions` / `maxFrontierSessions` / `maxConcurrentPerProvider` caps, and `char/4` estimates (local `scripts/governor/` untouched).
- **Cross-Model Verifier & 4 Host Adapters (`S-27`):** `adapters.mjs` (`claude`, `codex`, `antigravity`, `generic`), normalized `guard.mjs` + `syno console guard --host`, risk-tiered cross-model verification (with single-provider fresh higher-effort fallback), optional v0.6 fields in `console-node.schema.json` (`schemaVersion: 1`), and Sigma `modelEffectiveness` metrics.

## [0.5.0] - 2026-12-24
### Added
- **Syno Plan CLI (`S-22`):** 5 tracks (`prd`, `addendum`, `brief`, `rfc`, `creative`), 3 depths (`quick`, `standard`, `exhaustive`), fixed `prd-template.md`, App Store / UI-UX / Motion-3D / Licensing sections, Approval Gatekeeper, and `syno plan` (`scaffold | check | status | handoff`).
- **Syno Prompt v2.0 (`S-23`):** Slimmed `SKILL.md` (`44` lines), durable family-level routing (`references/tool-routing.md`), Syno routes (`references/syno-routes.md`), and `syno prompt check`.
- **Legacy upgrades & 26/26 parity:** `syno tasks import-plan`, Progress alignment, agent-neutral Parallel with Console escalation, Audit v0.4.0 read-only checks, reusable Test packs, cross-links in `devices-release`/`compliance`/`sigma`/`security`, `PLAYBOOK.md` across all **26/26** skills, and `<= 380` char description cap (`DESCRIPTION_BUDGET = 10500`).

## [0.4.0] - 2026-12-24
### Added
- **App Store Compliance (`S-19`):** Clean-room MIT static scanner, rejection playbook, privacy manifest/Data Safety audit, regulatory checklist, desktop store checks, and rejection-appeal helper (`/syno:app-store`).
- **UI & UX Design (`S-20`):** Unified anti-AI-slop pipeline, offline BM25 design-system lookup, 9-pass Unslop polish, Emil Kowalski micro-interactions, static WCAG AA / Astryx checks (`/syno:design`), and opt-in `mcp/optional-mcp.json`.
- **Motion Web (`S-21`):** Progressive motion guide across 7 engines, NullMotion storyboard reuse, reduced-motion/mobile budgets, and Rive/Spline watermark blocking (`/syno:motion`).
- **Syno 3D addendum (`S-18.13`):** GPU-gated (`>= 12 GB`) non-commercial Map Anything `reconstruct` route (`CC-BY-NC-4.0` blocked in `manifest.mjs`) and CPP 3D Styles MIT guide.

## [0.3.0] - 2026-12-19
### Added
- **Syno 3D (`S-18`, Phases 1–3):** Three.js, Blender MCP, Poly Haven, Hunyuan3D, Tripo, UniRig, NullMotion storyboard, Astryx 2D layer, Higgsfield media, Sarvam & ElevenLabs voice with lip-sync/captions, opt-in live avatar, promo reel, and four owner gates.

## [0.2.0] - 2026-11-21
### Added
- **Syno Console (`S-17`):** Multi-level cloud session trees, role cards, decision register, number blocks, checked merges, guard hooks, and cloud copy installer.

## [0.1.0] - 2026-10-30
### Added
- Initial unified Syno plugin: Chronicle, Pulse, Progress, Tasks, Audit, Devices, Test, Parallel, Plan, Prompt, Governor, Pause, Sigma, 5S, Compliance, and Security.
