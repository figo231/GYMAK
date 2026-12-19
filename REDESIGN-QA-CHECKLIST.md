# GYMAK Redesign QA Checklist

- [ ] Install dependencies with `npm ci`.
- [ ] Run `npm test` and confirm all existing tests pass.
- [ ] Run `npm run build` for the main app.
- [ ] Build the admin app from `gymak-admin`.
- [ ] Verify dark mode on a fresh install (no saved theme preference).
- [ ] Verify light mode can still be selected and persists after reload.
- [ ] Review dashboard, training, exercise detail, food, meal plan, stats, measurements, history, profile, settings, inbox, conversation, auth, onboarding, and admin pages.
- [ ] Verify Arabic RTL layout at 360px, 390px, 430px, tablet, and desktop widths.
- [ ] Verify English/LTR layout if enabled.
- [ ] Verify all buttons, forms, navigation, message actions, media attachments, and sheets still work.
- [ ] Verify Supabase login, data reads/writes, realtime chat, uploads, and permissions.
- [ ] Compare screenshots before/after and fix any contrast, overflow, clipping, or keyboard/safe-area issues.
- [ ] Do not deploy or publish APK until all checks pass.
