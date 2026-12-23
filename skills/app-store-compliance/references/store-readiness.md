# Store Listing & Desktop Store Readiness

## Mobile (Apple App Store & Google Play)

- Accurate, current screenshots for all required device sizes (no debug banners, lorem ipsum, or fake ratings).
- Working Privacy Policy URL, Support URL, and (for Play with accounts) Web Account Deletion URL returning HTTP 200.
- Non-expiring demo account credentials, sample OTP/bypass note (scoped strictly for review), and brief reviewer walkthrough video if hardware/NFC/location is needed.
- Subscription/IAP screens clearly state price, billing cadence, auto-renewal cancellation steps, Restore Purchases, EULA, and Privacy Policy.
- Release build strips `localhost`/`127.0.0.1` URLs, test payment keys, and `android:debuggable="true"`.

## Desktop Stores

- **Mac App Store:** Enable App Sandbox (`com.apple.security.app-sandbox`), hardened runtime, valid signing & provisioning profile, minimal entitlements, notarisation check for direct DMG/pkg.
- **Microsoft Store:** Ensure MSIX / `AppxManifest.xml` Publisher CN and package Identity match Partner Center; declare capabilities minimally; attach Privacy Policy URL.
- **Snap Store:** Complete `snapcraft.yaml` summary, description, icon, licence, and version; prefer `strict` confinement (`classic` requires manual store review).
- **Flathub:** Provide reverse-DNS AppStream `.metainfo.xml` with screenshots, release notes, content rating (`oars-1.1`), and minimal `finish-args` sandbox permissions.
