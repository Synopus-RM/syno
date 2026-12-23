// Syno App Store Compliance (PRD S-19): detection, static scan, staleness, appeal, Sigma gate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { detectProject } from "../scripts/lib/app-store/detect.js";
import { scanProject } from "../scripts/lib/app-store/scan.js";
import { diagnoseRejection } from "../scripts/lib/app-store/report.js";
import { REPORT_PATH, gateItems, isStale } from "../scripts/lib/app-store/cli.js";

const tmp = () => mkdtempSync(join(tmpdir(), "syno-appstore-"));
const put = (root, rel, content) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), content);
};

test("AC-AS.2 detects Capacitor, iOS, Android, Flutter, Expo and Tauri targets", () => {
  const root = tmp();
  put(root, "package.json", JSON.stringify({ dependencies: { "@capacitor/core": "^6.0.0", expo: "^52.0.0" } }));
  put(root, "capacitor.config.ts", "export default {};");
  put(root, "ios/App/App/Info.plist", "<plist><dict></dict></plist>");
  put(root, "android/app/src/main/AndroidManifest.xml", "<manifest></manifest>");
  put(root, "pubspec.yaml", "name: demo\n");
  put(root, "src-tauri/tauri.conf.json", JSON.stringify({ identifier: "com.example.demo", bundle: {} }));
  const info = detectProject(root);
  for (const fw of ["capacitor", "expo", "ios", "android", "flutter", "tauri"]) assert.ok(info.frameworks.includes(fw), fw);
  assert.ok(info.stores.includes("apple-app-store"));
  assert.ok(info.stores.includes("google-play"));
});

test("AC-AS.3 flags missing PrivacyInfo.xcprivacy, empty usage strings, debuggable, old SDK, auth deletion, SIWA and desktop issues", () => {
  const root = tmp();
  put(root, "ios/App/App/Info.plist", "<plist><dict><key>NSCameraUsageDescription</key><string></string></dict></plist>");
  put(root, "android/app/src/main/AndroidManifest.xml", '<manifest android:debuggable="true"><uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE"/></manifest>');
  put(root, "android/app/build.gradle", "android { defaultConfig { targetSdkVersion 33 } }");
  put(root, "src/auth.ts", 'import { GoogleAuthProvider, signIn } from "firebase/auth"; const url = "http://localhost:3000";');
  put(root, "macos/App.entitlements", "<plist><dict></dict></plist>");
  put(root, "snap/snapcraft.yaml", "name: demo\nconfinement: classic\n");
  put(root, "windows/Package.appxmanifest", '<Identity Publisher="CN=TODO" />');
  const r = scanProject(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "BLOCKED");
  const ids = new Set(r.findings.map((f) => f.id));
  for (const expected of ["AS-IOS-PRIVACY-001", "AS-IOS-DESC-NSCameraUsageDescription", "AS-AND-DBG-001", "AS-AND-PERM-MANAGE_EXTERNAL_STORAGE", "AS-AND-SDK-001", "AS-ALL-DEL-001", "AS-IOS-SIWA-001", "AS-ALL-URL-001", "AS-MAC-SBX-001", "AS-SNAP-CONF-001", "AS-WIN-PUB-001"]) {
    assert.ok(ids.has(expected), `missing ${expected}`);
  }
});

test("AC-AS.2 clean mobile project passes CLEAR", () => {
  const root = tmp();
  put(root, "ios/App/App/Info.plist", "<plist><dict><key>NSCameraUsageDescription</key><string>Scan receipts.</string></dict></plist>");
  put(root, "ios/App/App/PrivacyInfo.xcprivacy", "<plist><dict></dict></plist>");
  put(root, "android/app/src/main/AndroidManifest.xml", '<manifest android:usesCleartextTraffic="false"></manifest>');
  put(root, "android/app/build.gradle", "android { defaultConfig { targetSdkVersion 35 } }");
  put(root, "src/app.ts", 'export const api = "https://api.example.com";');
  const r = scanProject(root, { nowIso: "2026-12-24T00:00:00.000Z" });
  assert.equal(r.verdict, "CLEAR");
  assert.equal(r.summary.total, 0);
});

test("AC-AS.4 diagnoses rejection notices without auto-submitting", () => {
  const d = diagnoseRejection("Guideline 5.1.1(v) - account deletion missing and Guideline 4.8 Sign in with Apple");
  assert.equal(d.matched, true);
  assert.ok(d.matches.some((m) => m.guideline.includes("5.1.1")));
  assert.ok(d.matches.some((m) => m.guideline.includes("4.8")));
  assert.match(d.replyDraft, /Hello App Review Team/);
});

test("AC-AS.5 & AC-AS.6 staleness (>60d or manifest mtime) and release gateItems", () => {
  const root = tmp();
  put(root, "ios/App/App/Info.plist", "<plist><dict></dict></plist>");
  assert.equal(gateItems(root, "release")[0].id, "app-store:not-run");
  assert.deepEqual(gateItems(root, "done"), []);

  const rec = {
    schemaVersion: 1,
    checkedAt: "2026-10-01T00:00:00.000Z",
    date: "2026-10-01",
    verdict: "BLOCKED",
    manifestsChecked: [{ path: "ios/App/App/Info.plist", mtimeMs: 0 }],
    findings: [{ id: "AS-IOS-PRIVACY-001", severity: "critical", guideline: "5.1.2", message: "Missing PrivacyInfo.xcprivacy" }],
  };
  put(root, REPORT_PATH, JSON.stringify(rec));
  assert.equal(isStale(root, rec, new Date("2026-12-24T00:00:00.000Z").getTime()), true);
  const items = gateItems(root, "release");
  assert.ok(items.some((i) => i.id === "app-store:AS-IOS-PRIVACY-001"));
  assert.ok(items.some((i) => i.id === "app-store:stale"));

  const fresh = { ...rec, checkedAt: "2026-12-23T00:00:00.000Z", verdict: "CLEAR", findings: [] };
  const plist = join(root, "ios/App/App/Info.plist");
  utimesSync(plist, new Date("2026-12-22T00:00:00Z"), new Date("2026-12-22T00:00:00Z"));
  assert.equal(isStale(root, fresh, new Date("2026-12-24T00:00:00.000Z").getTime()), false);
  utimesSync(plist, new Date("2026-12-24T00:00:00Z"), new Date("2026-12-24T00:00:00Z"));
  assert.equal(isStale(root, fresh, new Date("2026-12-24T00:00:00.000Z").getTime()), true);
});
