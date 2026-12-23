---
name: app-store-compliance
description: Syno App Store Compliance. Pre-submission checks for Apple App Store, Google Play, Capacitor, React Native/Expo, Flutter, native Swift/Kotlin, and desktop stores (Mac App Store, Microsoft Store, Snap, Flathub): static BLOCKED/WARN/CLEAR scan, rejection playbook, privacy manifests, regulatory checklist, and rejection-appeal helper.
---

# Syno App Store Compliance

**DMAIC steps: Analyze (before submission) and Control (release gate).** Catches store rejection blockers locally before building or uploading. Clean-room MIT playbook authored from public official store documentation.

> Every report says: "This is engineering pre-flight guidance, not legal advice. Verify against current official Apple, Google, Microsoft, Snap or Flathub documentation before submitting."

The CLI is `node "${CLAUDE_PLUGIN_ROOT}/scripts/syno.js"`, written `syno` below. Cross-agent steps live in `PLAYBOOK.md`.

## Optional external companion

If the owner wants to run `mjmirza/app-store-compliance` separately for extra checks, note it uses **LicenseRef-OpenRoots-ORA-2.3** (not MIT). Syno does not bundle it; never copy its content into Syno.

## When to run

- Before any mobile or desktop store release, or after changing native manifests, permissions, auth, billing, or SDKs.
- Re-check whenever the previous report is **> 60 days old** or any native manifest changed.
- `/syno:app-store scan | status | checklist | appeal`.

## Steps

1. **Scan.** Run `syno app-store scan`. Review every `critical` (`BLOCKED`), `major`, and `minor` finding.
2. **Record.** Show the verdict and ask with AskUserQuestion: "Record this App Store Compliance scan?" Options: "Record it (Recommended)" and "Not now". Run `syno app-store scan --confirm` only on a yes.
3. **Deep review.** Walk through:
   - `references/privacy-and-apis.md` (PrivacyInfo.xcprivacy, required-reason APIs, Data Safety)
   - `references/rejection-playbook.md` (account deletion, demo login, Sign in with Apple, IAP/restore, permissions)
   - `references/regulatory.md` (DSA trader status, EU AI Act, COPPA, age verification, DPDP India)
   - `references/store-readiness.md` (screenshots, metadata, review notes, desktop store packaging)
4. **Fix & re-scan.** Fix blockers in code/manifests, run builds through `gov run`, and re-run `syno app-store scan --confirm`.
5. **Rejections & appeals.** When the owner pastes a Resolution Center or Play Console notice, run `syno app-store appeal --text "<notice>"` (or `--file`), verify each fix in the codebase, and draft a reply. Never submit appeals automatically.

## The gate

`syno sigma gate --release` auto-includes App Store Compliance whenever mobile/desktop store targets exist (or a scan report is recorded). Critical blockers, missing scans, or stale checks (> 60 days / manifest changed) block release until fixed or overridden by the owner with a written reason (`/syno:sigma`).
