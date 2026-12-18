# Licences

Every asset's licence is recorded in `3d/assets.json` and checked by `manifest.mjs check` and `gates.mjs`. The table of known licences lives in `scripts/manifest.mjs` (`LICENCES`).

| Licence id | Verdict | Notes |
|---|---|---|
| `CC0-1.0` | Allowed | Poly Haven. No attribution needed, but crediting Poly Haven is good practice |
| `CC-BY-4.0`, `CC-BY-SA-4.0` | Allowed with attribution | Record the line with `--attribution`, and show it on a credits page |
| `CC-BY-NC-4.0` | **Blocked** | Non-commercial |
| `owner` | Allowed | Made in-house or supplied by the client |
| `tencent-hunyuan-community` | **Owner must accept** | Hunyuan3D's community licence has territory limits (EU, UK, South Korea) and a user-count limit. Re-read the licence in the repo you used, then record acceptance |
| `tripo-paid` | Allowed | Paid-plan generations are private and commercial |
| `tripo-free` | Allowed with attribution | Free-plan generations are public, CC BY 4.0 |
| `higgsfield-paid`, `sarvam-api` | **Owner must accept** | Confirm the current plan's commercial terms |
| `elevenlabs-paid` | Allowed | |
| `elevenlabs-free` | **Blocked** | Free plan isn't for commercial use |
| `MIT`, `Apache-2.0` | Allowed with attribution | Code libraries, fonts and similar |
| anything else | **Blocked** | Add it to `LICENCES` only after reading the licence |

Vendors change their terms. Before a release that uses a vendor's output, check the vendor's current terms and update the table if they changed.

Recording acceptance takes the owner's own words:

```bash
node manifest.mjs accept-licence <root> hero --note "Owner confirmed on 18 Dec: site serves India only; under the MAU limit"
```

In Syno, `/syno:compliance release` also covers the site's own legal needs: privacy notice for any voice or analytics, cookie consent, and accessibility.
