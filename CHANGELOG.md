# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.30.0] - 2026-12-23

### Changed
- The English dictionary (`src/lib/i18n/en.js`, `enExtra.js`) is loaded with
  `import()` on demand instead of sitting in the first bundle. `main.jsx` starts
  the fetch with the boot and holds the first render until it settles, so an
  English account never paints Arabic first.
- `package.json` version is now `1.30.0`, equal to the app version it reports as
  `app_version` with push tokens.
- `VERSION.md` describes the current build, the two OTA lines and how a change
  reaches people, instead of the 2026-07 beta.

### Fixed
- Twenty-one Arabic strings the AI coach could still show on an English account
  (plan answers, the pain and sleep replies, the weight-change line, the
  connector before a secondary muscle). A scan in
  `tests/ai-coach-english.test.js` covers the answer engine from now on.

### Added
- `Content-Security-Policy-Report-Only` on every path, the proposal from
  `ci-proposed/csp-proposed.txt`. Report-Only cannot block a request; nothing is
  enforced yet.
- `tests/i18n-lazy-dict.test.js` for the on-demand dictionary and its fallback.

### Performance
- The Food page is lazy-loaded like every other route, so it no longer ships in
  the first bundle.

### Published
- OTA `web-290050` for the native 30 line, carrying the fixes above, signed and
  live in `public/ota/stable-30.json` (valid to 2027-01-22).

### Removed
- `served27/` (the compiled 2026-11-27 bundle kept in the repo) and
  `scripts/use-verified27.mjs`, which only existed to copy it.
- Eleven one-shot workflows that had already done their job and would publish an
  outdated build if they ran again: `android-apk`, `apk25-private`,
  `apk29-private`, `apk29-private-v3`, `apk29-push-candidate`,
  `apk29-push-publish`, `apk29-redeploy`, and `ota-web-280001` to `ota-web-280005`.

## [v1.0.0-beta.1] — 2026-07-28

### Added
- `useStoreVersion` hook: every page now subscribes to data-layer changes,
  so a background sync pull updates the open screen immediately (Sprint 1).
- Supabase Storage upload path for avatar/cover images (`imageUpload.js`),
  with a deterministic per-user file path so re-uploads replace the old
  file instead of accumulating (Sprint 2).
- Cache-busting on avatar/cover URLs so browsers never show a stale cached
  photo after a re-upload (Sprint 2).
- In-memory cache layer inside the local data store, populated on first
  read and kept in sync on every write or remote merge (Sprint 3).
- `Store.invalidateCache()` — a single explicit escape hatch for
  exceptional cache-reset cases (Sprint 3).
- `.gitignore` and `.env.example` (Sprint 5).
- `src/lib/crashReporting.js` — a documented, currently-inert hook point
  for a future real crash-reporting integration (Sprint 6).
- Standard Capacitor ProGuard keep rules added to `proguard-rules.pro` as
  inert groundwork for a future, separately-tested minification pass
  (Sprint 6).

### Changed
- README.md rewritten to describe the app's actual current architecture
  (local-first + optional sync), replacing outdated "Phase 2/3" language
  (Sprint 5).
- `android:allowBackup` changed from `true` to `false` to prevent system
  auto-backup from including signed-in session data (Sprint 6).
- `ErrorBoundary.jsx` now also routes caught render errors through the new
  crash-reporting hook, in addition to its existing console logging
  (Sprint 6).

### Fixed
- Race condition where selecting a second profile photo before the first
  one finished uploading could let the older upload's result overwrite the
  newer one; the latest selection now always wins (Sprint 2).
- Stats page previously never refreshed after data changed elsewhere in
  the app during the same session; it now updates live like every other
  page (Sprint 1).

### Removed
- `src/pages/ExerciseDetail/MoveGuide.jsx` — an unused component with zero
  references anywhere in the project, superseded earlier by
  `MuscleAnatomy.jsx` (Sprint 5).

### Security
- Closed an Android backup exposure (`allowBackup="true"` → `"false"`)
  that could have allowed a signed-in session to be extracted via system
  or ADB backup on unrestricted devices (Sprint 6).

### Internal / Engineering
- Full engineering review, deep technical audit, and evidence-based
  benchmark (before/after measurements on both light and heavy synthetic
  datasets) performed and documented prior to the cache-layer work
  (Sprint 3).
- Two full production-readiness audits performed (code quality, React
  architecture, performance, security, Android/Capacitor config,
  documentation) — see internal engineering reports (Sprint 4, Sprint 7).
