# PRD Template (software)

Use these sections in order. Omit a section only if it truly doesn't apply, and say so in one line rather than silently dropping it. Prefer tables and lists over paragraphs. Keep diagrams optional (Mermaid with a table fallback).

```
# <Product / Feature Name> — PRD
Version: 0.1 · Date: YYYY-MM-DD · Owner: <Name> · Status: Draft

## At a glance
One-line verdict, then 3–5 plain-language bullets: what this is, who it's for, what ships first.

## 1. Overview
Problem statement (2–3 lines), goals, non-goals.

## 2. Users & Roles
Table: Role | Description | Key permissions

## 3. Scope
### MVP (Phase 1)  ### Later phases  ### Out of scope

## 4. Features & Requirements
Per feature:
- **F-01 <Name>** — what it does, who uses it
  - Requirements (numbered)
  - Acceptance criteria (`AC-01.1`: Given/When/Then or `- [ ]` checklist)
  - Priority: Must / Should / Could

## 5. User Flows
Step-by-step for each main flow (numbered steps; note branches, empty states, and error states).

## 6. Data Model
Table per entity: Field | Type | Constraints / Notes. Plus relationships.

## 7. Integrations
Table: Service | Purpose | Auth / Env Var | Notes

## 8. Tech Stack & Architecture
Frontend, backend, database, hosting, environments, key libraries.

## Quality (critical to quality)
Table: Requirement | Why it matters to the user | How it is measured | Target. These become Syno Sigma's opportunities and the tasks' acceptance criteria.

## 9. Security & Auth
Login method, sessions, role enforcement, data protection, audit logging, plus the abuse-case register from Syno Security: Role | Must never be able to | Control | Test.

## 10. Compliance
The requirements from Syno Compliance: Law and section | Why it applies | What it requires | Status | Feature.
- **India (always checked):** DPDP Act (consent, retention, deletion, grievance), GST, RBI/KYC, SMS DLT (only what applies).
- **Global (when applicable):** GDPR, EU AI Act, DSA trader status, COPPA, regional age ratings/verification.

## 11. App Store Readiness *(if mobile or desktop store)*
Target stores (Apple App Store, Google Play, Mac App Store, Microsoft Store, Snap, Flathub), Privacy Manifest / Data Safety, account deletion, IAP/restore purchases, review demo login.

## 12. Localisation
User-selected languages (e.g. English, Tamil, Hindi, other), where each applies (UI, notifications, PDFs), date/currency formats.

## 13. UI/UX Direction & Anti-Slop
Chosen direction (of 3 distinct options), key screens, responsive breakpoints, WCAG AA contrast/keyboard/touch targets, micro-interaction feel (cross-link `ui-ux-design`).

## 14. Motion / 3D Plan *(if web visual)*
Motion engines, storyboard/NullMotion plan, `prefers-reduced-motion` and poster/`saveData` fallbacks, Spline/Rive watermark plan, 3D budgets (`5 MB` first load, `60 fps` mobile) if applicable.

## 15. Licensing & Third-Party Constraints
OSS/commercial licences, attribution obligations, territory or non-commercial bans (e.g. Hunyuan3D territory, `CC-BY-NC-4.0`, paid API plan commercial rights), spend cap.

## 16. Pricing & Monetisation
Plans, pricing, trial, billing cycle, payment collection, refund/cancellation terms.

## 17. Non-functional Requirements
Performance, scale, availability, backups, offline behavior, observability.

## 18. Timeline & Phases
Table: Phase | Scope | Target date

## 19. Success Metrics
Measurable KPIs with numeric targets and measurement method.

## 20. Assumptions
Every default chosen on the user's behalf, marked "(assumed)".

## 21. Open Questions & Risks
Table: Item | Severity | Mitigation / Owner

## Approval Gatekeeper
Status must be changed from `Draft` to `Approved` by the owner before generating the Implementation Plan, Task Execution Document, or writing code.

## Changelog
| Date | Change |
```
