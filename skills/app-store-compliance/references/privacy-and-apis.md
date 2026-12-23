# Privacy Manifests, Data Safety & Required-Reason APIs

Verify current Apple and Google documentation before every store release.

## Apple `PrivacyInfo.xcprivacy`

Include `PrivacyInfo.xcprivacy` in the app target (and check every bundled SDK includes its own manifest). Declare:
- `NSPrivacyTracking` (`true` only if tracking across apps/websites) and `NSPrivacyTrackingDomains`
- `NSPrivacyCollectedDataTypes` (exact categories, linked/tracking flags, purposes)
- `NSPrivacyAccessedAPITypes` with valid reason codes for:
  - `NSPrivacyAccessedAPICategoryFileTimestamp`
  - `NSPrivacyAccessedAPICategorySystemBootTime`
  - `NSPrivacyAccessedAPICategoryDiskSpace`
  - `NSPrivacyAccessedAPICategoryActiveKeyboards`
  - `NSPrivacyAccessedAPICategoryUserDefaults`

For **Expo**, also declare `expo.ios.privacyManifests` in `app.json` / `app.config.*`. For **Capacitor** and **Flutter**, inspect both the app target and plugin dependencies after syncing pods/packages.

## Google Play Data Safety

Audit the **merged** release manifest and every dependency (analytics, crash reporting, ads, auth, payments):
- Declare every data type collected or shared (including ephemerally if required by policy).
- Declare encryption in transit and whether users can request data deletion (in-app AND web URL if accounts exist).
- Add prominent in-app disclosures before accessing sensitive permissions (location, camera, mic, contacts, broad media).

## Permissions Hygiene

- Request permissions only in context when the user triggers the feature — never blindly on first launch.
- Write specific, plain-language iOS `NS*UsageDescription` strings explaining the user benefit.
- Avoid restricted Android permissions (`REQUEST_INSTALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, `ACCESS_BACKGROUND_LOCATION`) unless genuinely core and pre-declared with a review video.
