# Licences

Every asset's licence is recorded in `3d/assets.json` and checked by `manifest.mjs check` and `gates.mjs`. The table of known licences lives in `scripts/manifest.mjs` (`LICENCES`).

| Licence id | Verdict | Notes |
|---|---|---|
| `CC0-1.0` | Allowed | Poly Haven. No attribution needed, but crediting Poly Haven is good practice |
| `CC-BY-4.0`, `CC-BY-SA-4.0` | Allowed with attribution | Record the line with `--attribution`, and show it on a credits page |
| `CC-BY-NC-4.0` | **Blocked** | Non-commercial |
| `owner` | Allowed | Made in-house or supplied by the client |
| `tencent-hunyuan-community` | **Owner must accept** | Hunyuan3D's licence excludes the EU, the UK and South Korea (outputs may not be used or displayed there), and needs a separate Tencent licence above 1 million monthly active users. A site that must serve visitors in those places can't use Hunyuan3D output, so use Tripo or Blender for those models. Re-read the licence in the repo you used, then record acceptance |
| `tripo-paid` | Allowed | Paid-plan generations are private and commercial |
| `tripo-free` | Allowed with attribution | Free-plan generations are public, CC BY 4.0 |
| `higgsfield-paid` | **Owner must accept** | Higgsfield images and videos (`higgsfield.py`). Confirm the current plan allows commercial use of outputs, and that no real person's likeness or a brand is reproduced without permission |
| `sarvam-api` | **Owner must accept** | Sarvam narration (`voice.mjs`). Confirm the API plan's terms cover commercial use of generated audio |
| `elevenlabs-paid` | Allowed | ElevenLabs narration and sound effects on a paid plan. A cloned voice also needs the speaker's written consent, kept by the owner |
| `elevenlabs-free` | **Blocked** | The free plan isn't for commercial use and needs attribution |
| `MIT`, `Apache-2.0` | Allowed with attribution | Code libraries, fonts, CPP 3D Styles original recipes (excluding any upstream third-party sample footage/audio), and similar |
| `map-anything` weights (`CC-BY-NC-4.0`) | **Blocked** | Code is Apache-2.0, but pretrained weights (`facebook/map-anything`) are `CC-BY-NC-4.0` (non-commercial only). Never ship reconstructed outputs on commercial/client sites without a separate commercial licence |
| anything else | **Blocked** | Add it to `LICENCES` only after reading the licence |

**Derived files keep their source's licence.** A cleaned, rigged, animated or optimised version of an asset is recorded with `manifest.mjs add ... --from <source id>`, so a Hunyuan3D model rigged by UniRig still needs the Hunyuan acceptance. The tools themselves (UniRig, NullMotion, Astryx, the Tripo SDK) are MIT-licensed code, and their licences don't change the output's.

Vendors change their terms. Before a release that uses a vendor's output, check the vendor's current terms and update the table if they changed.

Recording acceptance takes the owner's own words:

```bash
node manifest.mjs accept-licence <root> hero --note "Owner confirmed on 18 Dec: site serves India only; under the MAU limit"
```

In Syno, `/syno:compliance release` also covers the site's own legal needs: privacy notice for any voice or analytics, cookie consent, and accessibility.
