# App Store Compliance Playbook (Claude / Codex / Gemini)

Follow these exact steps from any coding agent before submitting an app to a store.

1. **Static scan:** run `node "<syno-root>/scripts/syno.js" app-store scan` (read-only).
2. **Inspect findings:** fix every `critical` item (`BLOCKED`) first, then review `major` and `minor` warnings.
3. **Check guides:** verify `references/privacy-and-apis.md`, `references/rejection-playbook.md`, `references/regulatory.md`, and `references/store-readiness.md` against current official store docs.
4. **Confirm & record:** ask the owner before writing `.syno/reports/app-store/scan.json`, then re-run with `--confirm`.
5. **Verify release gate:** run `node "<syno-root>/scripts/syno.js" sigma gate --release`. Only the owner may override a failing item (with a written reason).
6. **Appeals:** for a rejection notice, run `app-store appeal --file <notice.txt>`, apply fixes, and give the owner the draft reply to review and submit manually.
