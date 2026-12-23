# Feature Addendum / Change Order Template

Use when updating an existing product or `PRD.md` without replacing prior decisions.

```
# <Feature / Change Name> — Addendum
Parent PRD: PRD.md · Version: 0.1 · Date: YYYY-MM-DD · Owner: <Name> · Status: Draft

## 1. Summary of Change
One-line summary, reason for change, and impact on current MVP/release.

## 2. Delta vs Existing PRD
Table: Section / Feature | Before | After | Breaking?

## 3. New or Updated Features & Acceptance Criteria
- **F-XX <Name>** — delta description
  - Acceptance criteria (`AC-XX.1`: Given/When/Then or checklist)

## 4. Security, Compliance & Store Impact
List any new auth/abuse cases (`syno security`), law deltas (`syno compliance prd`), or App Store / Play deltas (`syno app-store`).

## 5. Migration, Rollback & Compatibility
Existing data migration, feature flag/rollback plan, backward compatibility.

## 6. Assumptions
Every default chosen on the user's behalf, marked "(assumed)".

## 7. Approval Gatekeeper
Owner marks `Status: Approved` before editing code.

## Changelog
| Date | Change |
```
