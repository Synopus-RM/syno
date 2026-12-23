# Reusable Plain-Language Test Packs

Append the matching pack(s) to the interactive test guide whenever a project ships these features.

## 1. Mobile & App Store Review Pack
- Fresh install opens cleanly with no crash, blank screen, or `localhost` error.
- Reviewer demo account logs in and reaches every core feature without OTP deadlock.
- Deleting an account from inside Settings removes the account cleanly (no "email support" dead-end).
- Paywall displays price, billing cadence, Terms/Privacy links, and working **Restore Purchases**.
- Every permission prompt explains clearly why it is needed and handles **Deny** gracefully.
- Social login (if present) offers **Sign in with Apple** with equal prominence on iOS.

## 2. Accessibility & WCAG AA Pack
- Tabbing through the page visits every button/link in logical order with a visible focus ring.
- Body text is crisp and readable on both light/dark surfaces (`>= 4.5:1` contrast).
- Interactive buttons and icons are comfortably tappable on a phone (`>= 44×44 px`).
- Zooming text/page to 200% causes no clipped text or horizontal scrolling.
- Meaningful images have alt text; errors announce clearly without relying on colour alone.

## 3. Motion Website Pack
- Enabling OS "Reduce Motion" calms or disables scroll transforms, smooth scroll, and looping shaders.
- Scrolling up and down quickly on a mid-range phone stays smooth (target 60 fps) with no stuck scroll lock.
- Enabling Data Saver or disabling WebGL displays the static poster fallback cleanly.
- No unexpected free-tier Spline watermark or Rive splash screen appears on production.

## 4. 3D Website Pack
- Initial hero loads promptly (first-load assets `<= 5 MB`) and stays responsive on mobile.
- Error/no-WebGL fallback renders the static poster without breaking page copy or navigation.
- Narration/captions/language switch work cleanly (if enabled) and video never autoplays with sound.
- Locked credit footer ("Designed & Developed by Akmo Solutions Private Limited") is visible and linked correctly.
