---
name: plan
description: Syno Plan. Batched brainstorming and scoping for PRDs, addenda, non-software briefs, RFCs and creative/3D/motion briefs at quick, standard or exhaustive depth. Checks compliance, security and v0.4.0 gates first, lints docs, hands off to Tasks, and halts for Approval before coding.
---

# Syno Plan

**DMAIC step: Define.** Turns rough ideas into build-ready, approved specifications — checking law, misuse, store readiness, design, motion, 3D, and licensing before anyone writes code.

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Cross-agent steps live in `PLAYBOOK.md`.

## 1. Pre-flight checks (before Batch 1)

- Run `/syno:compliance idea` (India always: DPDP, GST, RBI, SMS DLT; plus global when applicable: GDPR, EU AI Act, DSA, COPPA, age ratings) and `/syno:security design`.
- If mobile/desktop store distribution applies, flag **App Store Compliance** (`/syno:app-store`).
- If web UI/visual/3D applies, flag **UI & UX Design** (`/syno:design`), **Motion Web** (`/syno:motion`), and **Syno 3D** (`/syno:3d`).
- Existing repo? Read `PRD.md`, `README.md`, code layout, and open branches first; summarize in 2–3 lines before asking.

## 2. Track & depth

- **Tracks (`references/`):**
  - `prd` — Full software PRD (`prd-template.md`)
  - `addendum` — Feature Addendum / Change Order (`addendum-template.md`, never overwrites `PRD.md`)
  - `brief` — Non-software Project Brief (`brief-template.md`)
  - `rfc` — Technical RFC / ADR (`rfc-template.md`)
  - `creative` — Creative / Web Brief (`creative-brief-template.md`, bridges into `ui-ux-design`, `motion-web`, `3d`)
- **Depth:** `quick` (1–2 batches) · `standard` (3–5 batches, default) · `exhaustive` (6+ batches: edge cases, licences, spend caps, failure modes).

## 3. Batched questioning

Use the host's structured choice widget (`AskUserQuestion` in Claude Code, equivalent choice prompt elsewhere). Put `(Recommended)` first with concrete, mutually exclusive options. Recap 3–6 bullets after each batch. Log skipped / "you decide" items under **Assumptions** (`(assumed)`).

Recommended order (skip irrelevant areas):
1. Problem, goals, users, roles
2. Core features, MVP vs later, out of scope
3. User flows, data model, edge/error states
4. Integrations, stack, hosting, auth & security
5. Compliance (India + global), localisation (user-picked languages), pricing, licences/spend caps
6. UI/UX direction, Motion/3D & App Store readiness, metrics, timeline

## 4. Draft, lint & Approval Gatekeeper

1. Scaffold if starting fresh: `syno plan scaffold --type <prd|addendum|brief|rfc|creative> --title "..."` (`--confirm` only on yes).
2. Deliver in **two places when the host supports it**: a shareable host artifact/doc **and** the repo file (`PRD.md` / `BRIEF.md` / `RFC.md` / `PRD-ADDENDUM.md` / `CREATIVE-BRIEF.md`). For an existing `PRD.md`, append a changelog entry and mark changed sections rather than replacing history.
3. Run `syno plan check` to catch missing sections, duplicate lines, unresolved TBDs, empty CTQ cells, and missing ACs.
4. Once `PRD.md` is written or updated, run `/syno:compliance prd`.
5. **Gatekeeper:** Do **not** generate implementation blueprints, hand off to coding, or edit source code while `Status: Draft` or critical TBDs remain. After the owner marks **Approved**, optionally run `syno plan handoff` and import into `syno tasks import-plan`.
