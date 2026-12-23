# Rejection Playbook (Clean-Room Summary)

Common Apple App Store and Google Play rejection reasons mapped to engineering fixes. Always confirm current wording in App Store Review Guidelines and Play Console Policy Center.

| Code / Topic | Typical Trigger | Fix |
|---|---|---|
| Apple `2.1` App Completeness | Crash, dead button, unreachable API, missing demo login | Provide non-expiring demo credentials in Review Notes; test fresh install on production backend; remove placeholder views. |
| Apple `2.3` Accurate Metadata | Stale screenshots, unshipped features, pricing/beta claims | Capture screenshots from the submitted build for required sizes; match copy to live UI. |
| Apple `3.1.1` In-App Purchase | Digital unlocks sold via external checkout, missing Restore Purchases | Use StoreKit / Play Billing unless a documented exception applies; add visible Restore Purchases + EULA + Privacy links. |
| Apple `4.2` Minimum Functionality | Thin WebView wrapper with no native value | Add offline caching, native nav, push/share/haptics; fix safe areas and double scrollbars. |
| Apple `4.8` Login Services | Google/Meta/X login offered without Sign in with Apple | Add Sign in with Apple with equal prominence when social login is present. |
| Apple `5.1.1(v)` / Play Deletion | Account creation without deletion flow | Add in-app Delete Account (deleting data, not only deactivating) + Play web deletion URL. |
| Apple `5.1.2` Privacy Manifest / ATT | Missing `PrivacyInfo.xcprivacy`, missing required-reason API, IDFA without ATT | Add manifest entries for app and all SDKs; gate tracking behind ATT prompt. |
| Play Data Safety / Permissions | SDK collects data undeclared in Data Safety; restricted permission | Audit merged `AndroidManifest.xml` and SDKs; add prominent disclosure; remove restricted permissions. |
| Play Target API Level | `targetSdk` below current Play floor | Re-verify current Play Console deadline and upgrade `targetSdk` (35+ recommended). |
| Capacitor / Expo / Flutter traps | Hardcoded `localhost`, missing plugin usage descriptions, outdated native pod/SDK manifests | Strip dev URLs for release; sync native projects; run `syno app-store scan` after every native plugin change. |
