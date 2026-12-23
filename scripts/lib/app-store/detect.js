// Detects mobile/desktop store frameworks and records manifest timestamps (PRD S-19).
// Pure Node stdlib filesystem reads only; no processes or network.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { readJson, readText } from "../fsutil.js";

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "out", ".syno", "Pods", ".dart_tool"]);

const norm = (root, abs) => relative(root, abs).replace(/\\/g, "/");

function findFiles(root, testFn, maxDepth = 4) {
  const out = [];
  const walk = (dir, depth) => {
    if (depth > maxDepth) return;
    let entries = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (SKIP.has(e.name)) continue;
      const abs = join(dir, e.name);
      if (e.isDirectory()) walk(abs, depth + 1);
      else if (testFn(norm(root, abs), e.name)) out.push(abs);
    }
  };
  walk(root, 0);
  return out.sort();
}

export function detectProject(root) {
  const pkg = readJson(join(root, "package.json"), {}) ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const appSync = readJson(join(root, "app-sync.json"), null);
  const appJson = readJson(join(root, "app.json"), null);
  const has = (p) => existsSync(join(root, p));

  const iosPlists = findFiles(root, (rel, name) => name === "Info.plist" && !rel.includes("Tests"));
  const privacyManifests = findFiles(root, (_rel, name) => name === "PrivacyInfo.xcprivacy");
  const androidManifests = findFiles(root, (rel, name) => name === "AndroidManifest.xml" && rel.includes("main"));
  const gradleFiles = findFiles(root, (rel, name) => name === "build.gradle" || name === "build.gradle.kts");
  const entitlements = findFiles(root, (_rel, name) => name.endsWith(".entitlements"));
  const appxManifests = findFiles(root, (_rel, name) => name.toLowerCase() === "appxmanifest.xml" || name.toLowerCase() === "package.appxmanifest");
  const snapFiles = findFiles(root, (_rel, name) => name === "snapcraft.yaml");
  const flatpakFiles = findFiles(root, (_rel, name) => name.endsWith(".metainfo.xml") || name.endsWith(".appdata.xml") || name.endsWith(".flatpak.json") || name.endsWith(".flatpak.yml"));

  const frameworks = [];
  if (deps["@capacitor/core"] || has("capacitor.config.ts") || has("capacitor.config.json") || has("capacitor.config.js")) frameworks.push("capacitor");
  if (deps["expo"] || appJson?.expo) frameworks.push("expo");
  if (deps["react-native"]) frameworks.push("react-native");
  if (has("pubspec.yaml")) frameworks.push("flutter");
  if (iosPlists.length || has("ios/Podfile")) frameworks.push("ios");
  if (androidManifests.length || has("android/build.gradle") || has("android/build.gradle.kts")) frameworks.push("android");
  if (has("src-tauri/tauri.conf.json") || deps["@tauri-apps/api"]) frameworks.push("tauri");

  const stores = [];
  if (frameworks.includes("ios") || appSync?.platforms?.ios?.enabled || frameworks.includes("capacitor") || frameworks.includes("expo") || frameworks.includes("react-native") || frameworks.includes("flutter")) stores.push("apple-app-store");
  if (frameworks.includes("android") || appSync?.platforms?.android?.enabled || frameworks.includes("capacitor") || frameworks.includes("expo") || frameworks.includes("react-native") || frameworks.includes("flutter")) stores.push("google-play");
  if (entitlements.length || appSync?.platforms?.desktop?.enabled) stores.push("mac-app-store");
  if (appxManifests.length || (frameworks.includes("tauri") && readText(join(root, "src-tauri/tauri.conf.json"), "")?.includes("bundle"))) stores.push("microsoft-store");
  if (snapFiles.length) stores.push("snap");
  if (flatpakFiles.length) stores.push("flathub");

  const manifestAbs = [
    ...["package.json", "app-sync.json", "app.json", "pubspec.yaml", "capacitor.config.ts", "capacitor.config.json", "capacitor.config.js", "src-tauri/tauri.conf.json"].map((p) => join(root, p)).filter(existsSync),
    ...iosPlists, ...privacyManifests, ...androidManifests, ...gradleFiles, ...entitlements, ...appxManifests, ...snapFiles, ...flatpakFiles,
  ];
  const uniqueManifests = [...new Set(manifestAbs)].sort();
  const manifestsChecked = uniqueManifests.map((abs) => {
    let mtimeMs = 0;
    try { mtimeMs = statSync(abs).mtimeMs; } catch {}
    return { path: norm(root, abs), mtimeMs };
  });

  return {
    frameworks: [...new Set(frameworks)],
    stores: [...new Set(stores)],
    files: { iosPlists, privacyManifests, androidManifests, gradleFiles, entitlements, appxManifests, snapFiles, flatpakFiles },
    manifestsChecked,
    deps,
    appJson,
  };
}

export function hasStoreTargets(root) {
  const info = detectProject(root);
  return info.frameworks.length > 0 || info.stores.length > 0;
}

export function collectSourceFiles(root, maxFiles = 200) {
  const exts = /\.(?:js|jsx|ts|tsx|mjs|swift|kt|java|dart|m|mm)$/i;
  return findFiles(root, (_rel, name) => exts.test(name), 5).slice(0, maxFiles);
}
