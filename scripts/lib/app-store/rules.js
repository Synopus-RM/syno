// Clean-room App Store, Google Play and Desktop Store compliance rules (PRD S-19).
// Authored from public official Apple, Google, Microsoft, Snap and Flathub documentation.
// Verify current official store documentation before every submission; not legal advice.

export const STALE_DAYS = 60;
export const DISCLAIMER = "This is engineering pre-flight guidance, not legal advice. Verify against current official Apple, Google, Microsoft, Snap or Flathub documentation before submitting.";

export const STORE_LABELS = {
  "apple-app-store": "Apple App Store (iOS / iPadOS)",
  "google-play": "Google Play Store (Android)",
  "mac-app-store": "Mac App Store (macOS)",
  "microsoft-store": "Microsoft Store (Windows)",
  snap: "Snap Store (Linux)",
  flathub: "Flathub (Linux)",
};

export const IOS_USAGE_KEYS = [
  ["NSCameraUsageDescription", "camera"],
  ["NSMicrophoneUsageDescription", "microphone"],
  ["NSPhotoLibraryUsageDescription", "photo library"],
  ["NSLocationWhenInUseUsageDescription", "location"],
  ["NSUserTrackingUsageDescription", "App Tracking Transparency"],
  ["NSContactsUsageDescription", "contacts"],
  ["NSFaceIDUsageDescription", "Face ID"],
];

export const REQUIRED_REASON_API_PATTERNS = [
  { id: "file-timestamp", regex: /creationDate|modificationDate|NSFileCreationDate|NSFileModificationDate|stat\s*\(/, category: "NSPrivacyAccessedAPICategoryFileTimestamp" },
  { id: "user-defaults", regex: /UserDefaults|NSUserDefaults|SharedPreferences|AsyncStorage|@capacitor\/preferences/, category: "NSPrivacyAccessedAPICategoryUserDefaults" },
  { id: "system-boot-time", regex: /systemUptime|mach_absolute_time|CLOCK_UPTIME/, category: "NSPrivacyAccessedAPICategorySystemBootTime" },
  { id: "disk-space", regex: /volumeAvailableCapacity|NSFileSystemFreeSize|statvfs/, category: "NSPrivacyAccessedAPICategoryDiskSpace" },
];

export const PLAY_SENSITIVE_PERMISSIONS = [
  ["android.permission.CAMERA", "Declare camera purpose and request at runtime."],
  ["android.permission.RECORD_AUDIO", "Declare microphone purpose in Data Safety and runtime prompt."],
  ["android.permission.ACCESS_FINE_LOCATION", "Provide prominent disclosure and justify foreground/background location."],
  ["android.permission.ACCESS_BACKGROUND_LOCATION", "Requires Google Play background-location declaration and video review."],
  ["android.permission.READ_MEDIA_IMAGES", "Use Android Photo Picker where possible; justify broad media access."],
  ["android.permission.READ_CONTACTS", "Provide prominent disclosure and update Data Safety."],
  ["android.permission.REQUEST_INSTALL_PACKAGES", "Restricted permission; remove unless app is a qualifying store/updater."],
  ["android.permission.MANAGE_EXTERNAL_STORAGE", "Restricted; use scoped storage or submit Play declaration."],
];

export const REJECTION_PATTERNS = [
  {
    match: /\b2\.1\b|app completeness|demo account|crash|bug|login credentials/i,
    store: "apple-app-store",
    guideline: "2.1 App Completeness",
    cause: "Reviewer could not complete testing due to crash, missing backend, broken link, or missing demo credentials.",
    fixes: ["Provide working non-expiring demo account credentials in App Review Notes.", "Verify all flows run cleanly on a fresh install against production APIs.", "Remove dead buttons, coming-soon screens, and placeholder content."],
  },
  {
    match: /\b2\.3\b|accurate metadata|screenshot|misleading/i,
    store: "apple-app-store",
    guideline: "2.3 Accurate Metadata",
    cause: "Screenshots, description, or previews do not accurately reflect shipped functionality or current UI.",
    fixes: ["Retake screenshots from the submitted build across required device sizes.", "Remove beta/price/competitor claims and unshipped features from listing text."],
  },
  {
    match: /\b3\.1\.1\b|in-app purchase|external payment|subscription/i,
    store: "apple-app-store",
    guideline: "3.1.1 In-App Purchase",
    cause: "Digital goods or subscriptions unlock features via external checkout without permitted IAP/entitlement rules.",
    fixes: ["Use StoreKit / Google Play Billing for digital unlocks unless a documented regional/reader exception applies.", "Add a visible Restore Purchases control on paywalls.", "Link Terms of Use (EULA) and Privacy Policy on subscription screens."],
  },
  {
    match: /\b4\.2\b|minimum functionality|repackaged website|webview/i,
    store: "apple-app-store",
    guideline: "4.2 Minimum Functionality",
    cause: "Wrapped web app offers too little native utility or feels like a bare browser shell.",
    fixes: ["Add genuine mobile utility (offline caching, native navigation, push notifications, haptics, share sheet).", "Eliminate browser chrome artifacts, double scrollbars, and broken safe-area insets."],
  },
  {
    match: /\b4\.8\b|login services|sign in with apple/i,
    store: "apple-app-store",
    guideline: "4.8 Sign in with Apple",
    cause: "App offers third-party social login without an equivalent privacy-preserving sign-in option.",
    fixes: ["Add Sign in with Apple with equal visual prominence whenever Google/Facebook/X login is offered.", "Skip only if the app uses first-party email/enterprise auth exclusively."],
  },
  {
    match: /\b5\.1\.1\b|account deletion|delete account|data collection|privacy/i,
    store: "apple-app-store",
    guideline: "5.1.1 Data Collection & Account Deletion",
    cause: "App allows account creation without an in-app path to delete the account and associated data, or lacks a valid privacy policy.",
    fixes: ["Provide a clear in-app Delete Account flow (Settings -> Account) deleting data, not just deactivating.", "Include a publicly reachable Privacy Policy URL in-app and in store metadata.", "Match Google Play's external web account-deletion URL requirement as well."],
  },
  {
    match: /\b5\.1\.2\b|privacy manifest|required reason|NSPrivacy|app tracking|ATT/i,
    store: "apple-app-store",
    guideline: "5.1.2 Privacy Manifest & Data Use",
    cause: "Missing or incomplete PrivacyInfo.xcprivacy, required-reason API declaration, or ATT prompt.",
    fixes: ["Bundle PrivacyInfo.xcprivacy with exact NSPrivacyAccessedAPITypes and NSPrivacyCollectedDataTypes.", "Verify third-party SDK manifests are included via current SDK versions.", "Show ATT prompt before any cross-app tracking or IDFA read."],
  },
  {
    match: /data safety|play console|prominent disclosure|target api|api level|foreground service/i,
    store: "google-play",
    guideline: "Google Play Policy / Data Safety",
    cause: "Data Safety form, runtime disclosure, target SDK level, or foreground-service justification does not match actual SDK/permission behavior.",
    fixes: ["Audit merged AndroidManifest.xml and third-party SDKs against Data Safety answers.", "Target the current Play required API level (re-verify against Play Console deadlines).", "Add in-app prominent disclosure before collecting sensitive data."],
  },
];

export const REGULATORY_ITEMS = [
  { id: "REG-DSA", place: "EU", label: "Digital Services Act (DSA) trader verification & contact details in App Store Connect / Play Console" },
  { id: "REG-EU-AI", place: "EU", label: "EU AI Act transparency disclosures & prohibited-practice check if the app ships AI features" },
  { id: "REG-COPPA", place: "US", label: "COPPA parental consent & Kids/Families policy if users under 13 can access the app" },
  { id: "REG-AGE", place: "Global", label: "Regional age-rating & age-verification rules (Apple Declared Age Range, US state laws, UK/EU/Australia)" },
  { id: "REG-DPDP", place: "IN", label: "India DPDP Act consent notice, purpose limitation, grievance contact & retention alignment" },
];

export const STORE_CHECKLISTS = {
  apple: [
    "Valid PrivacyInfo.xcprivacy bundled for app and embedded SDKs.",
    "In-app account deletion present when account creation exists.",
    "Sign in with Apple offered if third-party social login is present.",
    "Restore Purchases + EULA + Privacy Policy links on paywall/subscriptions.",
    "Accurate screenshots for required iPhone/iPad sizes and working demo login in Review Notes.",
  ],
  google: [
    "Signed AAB targeting current Google Play required API level.",
    "Data Safety form matches merged manifest permissions and all bundled SDKs.",
    "In-app and web-URL account deletion paths active for apps with accounts.",
    "Restricted permissions removed or formally declared with review video.",
    "Content rating questionnaire, privacy policy URL, and Play App Signing complete.",
  ],
  desktop: [
    "Mac App Store: App Sandbox enabled, hardened runtime, valid entitlements, notarisation.",
    "Microsoft Store: MSIX/package manifest publisher & identity match Partner Center; privacy URL set.",
    "Snap Store: snapcraft.yaml summary, description, confinement (strict preferred), icon & license.",
    "Flathub: reverse-DNS AppStream metainfo XML, screenshots, release notes, minimal finish-args.",
  ],
};
