# Technical RFC / ADR Template

Use for architecture choices, refactors, data migrations, or infrastructure changes.

```
# RFC — <Decision Title>
Version: 0.1 · Date: YYYY-MM-DD · Owner: <Name> · Status: Draft

## 1. Context & Problem
Current state, measurable pain, and why a decision is needed now.

## 2. Goals & Non-Goals
Concrete outcomes required and explicitly excluded work.

## 3. Options Considered
Table: Option | Summary | Pros | Cons | Cost / Risk

## 4. Proposed Decision
Chosen approach, component/data-flow changes, API or schema contracts.

## 5. Security, Compliance & Licence Impact
Auth/secrets/injection boundaries, regulatory impacts, third-party licences.

## 6. Rollout, Migration & Rollback Plan
Safe phased rollout, idempotency, observability, exact rollback steps.

## 7. Risks & Assumptions
Table: Risk | Likelihood | Mitigation | Owner. Mark defaults "(assumed)".

## 8. Approval Gatekeeper
Owner marks `Status: Approved` before implementation.

## Changelog
| Date | Change |
```
