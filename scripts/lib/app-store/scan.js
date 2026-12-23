// Static pre-submission scanner for App Store, Google Play and Desktop stores (PRD S-19).
// Produces deterministic CLEAR / WARN / BLOCKED verdicts. Pure Node stdlib, read-only.
import { relative, join } from "node:path";
import { readJson, readText } from "../fsutil.js";
import { collectSourceFiles, detectProject } from "./detect.js";
import { IOS_USAGE_KEYS, PLAY_SENSITIVE_PERMISSIONS, REQUIRED_REASON_API_PATTERNS } from "./rules.js";

const norm = (root, abs) => relative(root, abs).replace(/\\/g, "/");
const add = (list, item) => list.push(item);

function scanIos(root, info, combinedSrc, findings) {
  if (!info.stores.includes("apple-app-store") && !info.files.iosPlists.length) return;
  if (info.files.iosPlists.length && !info.files.privacyManifests.length) {
    add(findings, { id: "AS-IOS-PRIVACY-001", severity: "critical", store: "apple-app-store", guideline: "5.1.2 / Privacy Manifest", file: norm(root, info.files.iosPlists[0]), message: "Missing PrivacyInfo.xcprivacy in iOS project.", fix: "Add PrivacyInfo.xcprivacy declaring NSPrivacyAccessedAPITypes and NSPrivacyCollectedDataTypes." });
  }
  const privacyText = info.files.privacyManifests.map((f) => readText(f, "") ?? "").join("\n");
  for (const api of REQUIRED_REASON_API_PATTERNS) {
    if (api.regex.test(combinedSrc) && info.files.privacyManifests.length && !privacyText.includes(api.category)) {
      add(findings, { id: `AS-IOS-API-${api.id}`, severity: "critical", store: "apple-app-store", guideline: "5.1.2 / Required Reason API", file: norm(root, info.files.privacyManifests[0]), message: `Code appears to use ${api.id} API without ${api.category} in PrivacyInfo.xcprivacy.`, fix: `Add ${api.category} with valid reason code(s) to PrivacyInfo.xcprivacy.` });
    }
  }
  for (const plist of info.files.iosPlists) {
    const txt = readText(plist, "") ?? "";
    const file = norm(root, plist);
    if (/NSAllowsArbitraryLoads[\s\S]{0,80}<true\s*\/>/.test(txt)) {
      add(findings, { id: "AS-IOS-ATS-001", severity: "major", store: "apple-app-store", guideline: "App Transport Security", file, message: "NSAllowsArbitraryLoads is enabled.", fix: "Use HTTPS and remove NSAllowsArbitraryLoads or scope exceptions narrowly." });
    }
    for (const [key, label] of IOS_USAGE_KEYS) {
      if (new RegExp(`<key>${key}</key>\\s*<string>\\s*</string>`).test(txt)) {
        add(findings, { id: `AS-IOS-DESC-${key}`, severity: "critical", store: "apple-app-store", guideline: "5.1.1 / Permissions", file, message: `${key} is empty (${label}).`, fix: `Write a plain-language reason explaining why the app uses ${label}.` });
      }
    }
  }
}

function scanAndroid(root, info, findings) {
  for (const mf of info.files.androidManifests) {
    const txt = readText(mf, "") ?? "";
    const file = norm(root, mf);
    if (/android:usesCleartextTraffic\s*=\s*"true"/.test(txt)) {
      add(findings, { id: "AS-AND-HTTP-001", severity: "major", store: "google-play", guideline: "Network Security", file, message: "android:usesCleartextTraffic is true.", fix: "Disable cleartext traffic in release builds and use HTTPS." });
    }
    if (/android:debuggable\s*=\s*"true"/.test(txt)) {
      add(findings, { id: "AS-AND-DBG-001", severity: "critical", store: "google-play", guideline: "Play Release Security", file, message: "android:debuggable=\"true\" found in AndroidManifest.xml.", fix: "Remove android:debuggable=\"true\" before building release AAB." });
    }
    for (const [perm, fix] of PLAY_SENSITIVE_PERMISSIONS) {
      if (txt.includes(perm)) {
        add(findings, { id: `AS-AND-PERM-${perm.split(".").pop()}`, severity: perm.includes("INSTALL_PACKAGES") || perm.includes("MANAGE_EXTERNAL_STORAGE") ? "critical" : "major", store: "google-play", guideline: "Permissions & Data Safety", file, message: `Sensitive permission declared: ${perm}.`, fix });
      }
    }
  }
  for (const gf of info.files.gradleFiles) {
    const txt = readText(gf, "") ?? "";
    const m = /targetSdk(?:Version)?\s*[= ]\s*(\d{2})/.exec(txt);
    if (m && Number(m[1]) < 34) {
      add(findings, { id: "AS-AND-SDK-001", severity: "critical", store: "google-play", guideline: "Target API Level", file: norm(root, gf), message: `targetSdk ${m[1]} is below modern Play minimums.`, fix: "Verify current Play Console targetSdk deadline and upgrade (35+ recommended)." });
    }
  }
}

function scanSharedFlows(info, combinedSrc, findings) {
  const hasAuth = /\b(signIn|createUser|signup|signUp|registerAccount|firebase\/auth|@supabase\/auth|next-auth|clerk)\b/.test(combinedSrc);
  const hasDeletion = /\b(deleteAccount|deleteUser|accountDeletion|removeAccount|Delete Account)\b/i.test(combinedSrc);
  if (hasAuth && !hasDeletion) {
    add(findings, { id: "AS-ALL-DEL-001", severity: "critical", store: "apple-app-store", guideline: "5.1.1(v) / Play Account Deletion", file: "(project source)", message: "Authentication/account creation detected with no visible account-deletion flow.", fix: "Implement in-app Delete Account plus web deletion URL for Google Play." });
  }
  const hasSocialLogin = /\b(GoogleAuthProvider|signInWithGoogle|FacebookAuth|TwitterAuth|LoginWithGoogle|google-signin)\b/i.test(combinedSrc);
  const hasAppleSignIn = /\b(OAuthProvider\(['"]apple|SignInWithApple|AppleAuthentication|appleid\.auth)\b/i.test(combinedSrc);
  if (hasSocialLogin && !hasAppleSignIn && info.stores.includes("apple-app-store")) {
    add(findings, { id: "AS-IOS-SIWA-001", severity: "critical", store: "apple-app-store", guideline: "4.8 Login Services", file: "(project source)", message: "Third-party social login detected without Sign in with Apple.", fix: "Add Sign in with Apple with equal visual prominence (or confirm an exemption)." });
  }
  const hasIap = /\b(StoreKit|react-native-iap|purchases-js|revenuecat|in_app_purchase|BillingClient)\b/i.test(combinedSrc);
  const hasRestore = /\b(restorePurchases|restoreCompletedTransactions|Restore Purchases)\b/i.test(combinedSrc);
  if (hasIap && !hasRestore) {
    add(findings, { id: "AS-ALL-IAP-001", severity: "major", store: "apple-app-store", guideline: "3.1.1 / Subscriptions", file: "(project source)", message: "In-app purchase SDK detected without a Restore Purchases flow.", fix: "Add a clearly reachable Restore Purchases button on paywall/account screens." });
  }
  if (/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\b/.test(combinedSrc)) {
    add(findings, { id: "AS-ALL-URL-001", severity: "major", store: "apple-app-store", guideline: "2.1 App Completeness", file: "(project source)", message: "Hardcoded localhost/127.0.0.1 URL found in source files.", fix: "Ensure release builds point only to live HTTPS production endpoints." });
  }
  if (info.frameworks.includes("expo") && !info.appJson?.expo?.ios?.privacyManifests && info.stores.includes("apple-app-store")) {
    add(findings, { id: "AS-EXPO-PM-001", severity: "minor", store: "apple-app-store", guideline: "5.1.2 / Expo Privacy Manifest", file: "app.json", message: "Expo config does not declare expo.ios.privacyManifests.", fix: "Populate expo.ios.privacyManifests and verify SDK privacy manifests before EAS build." });
  }
}

function scanDesktop(root, info, findings) {
  for (const ent of info.files.entitlements) {
    const txt = readText(ent, "") ?? "";
    if (info.stores.includes("mac-app-store") && !txt.includes("com.apple.security.app-sandbox")) {
      add(findings, { id: "AS-MAC-SBX-001", severity: "critical", store: "mac-app-store", guideline: "Mac App Store Sandboxing", file: norm(root, ent), message: "Mac entitlements file is missing com.apple.security.app-sandbox.", fix: "Enable App Sandbox with minimal required entitlements." });
    }
  }
  for (const snap of info.files.snapFiles) {
    const txt = readText(snap, "") ?? "";
    if (/confinement:\s*classic/.test(txt)) {
      add(findings, { id: "AS-SNAP-CONF-001", severity: "major", store: "snap", guideline: "Snap Store Confinement", file: norm(root, snap), message: "Snap uses classic confinement, which requires manual store approval.", fix: "Use strict confinement with explicit plugs where possible." });
    }
  }
  for (const appx of info.files.appxManifests) {
    const txt = readText(appx, "") ?? "";
    if (/CN=\s*(?:TODO|PLACEHOLDER|Example)/i.test(txt)) {
      add(findings, { id: "AS-WIN-PUB-001", severity: "critical", store: "microsoft-store", guideline: "Microsoft Store Identity", file: norm(root, appx), message: "Placeholder Publisher CN found in AppxManifest.", fix: "Replace with your exact Partner Center Publisher identity." });
    }
  }
  const tauriCfg = readJson(join(root, "src-tauri/tauri.conf.json"), null);
  if (tauriCfg && !tauriCfg.identifier && !tauriCfg.tauri?.bundle?.identifier) {
    add(findings, { id: "AS-TAURI-ID-001", severity: "major", store: "microsoft-store", guideline: "Desktop Bundle Identifier", file: "src-tauri/tauri.conf.json", message: "Tauri config is missing a bundle identifier.", fix: "Set a unique reverse-DNS identifier in tauri.conf.json." });
  }
}

export function scanProject(root, { nowIso } = {}) {
  const info = detectProject(root);
  const srcFiles = collectSourceFiles(root);
  const combinedSrc = srcFiles.map((f) => readText(f, "") ?? "").join("\n");
  const findings = [];

  scanIos(root, info, combinedSrc, findings);
  scanAndroid(root, info, findings);
  scanSharedFlows(info, combinedSrc, findings);
  scanDesktop(root, info, findings);

  const critical = findings.filter((f) => f.severity === "critical").length;
  const major = findings.filter((f) => f.severity === "major").length;
  const minor = findings.filter((f) => f.severity === "minor").length;
  const verdict = critical > 0 ? "BLOCKED" : major > 0 || minor > 0 ? "WARN" : "CLEAR";
  const checkedAt = nowIso ?? new Date().toISOString();

  return {
    schemaVersion: 1,
    checkedAt,
    date: checkedAt.slice(0, 10),
    verdict,
    frameworks: info.frameworks,
    stores: info.stores,
    manifestsChecked: info.manifestsChecked,
    findings,
    summary: { critical, major, minor, total: findings.length },
  };
}
