# GYMAK — Version Information

**App version:** 1.30 (Android `versionCode` 30, release tag `apk-30`)
**package.json version:** 1.30.0 — kept equal to the app version on purpose. It
is sent as `app_version` with every push token and shown next to feedback in the
owner panel, so it should read as the app version, not as a leftover 0.1.0.
**Site:** built from `web-production`, deployed by Vercel to
`gymak-eight.vercel.app`. The APK is served at `/download/GYMAK.apk`, and
`/download/version.json` carries its tag, size, sha256, versionCode and name.
**OTA (web bundle for installed apps):** one signed file per native line.
`public/ota/stable.json` is the APK 29 line, `public/ota/stable-30.json` is the
APK 30 line. Latest published at the time of writing: `web-290049` (native 30,
2026-12-18). An OTA publish updates the bundled web app only; anything native
still needs a new APK.
**Database:** Supabase, migrations `0001` to `0089` in `supabase/migrations/`
(68 files, some numbers have variants).

## How a change reaches people

1. Work on a branch, tests green (`npm test`, 1665 tests across 288 files).
2. Merge into `web-production`. CI gates that branch and Vercel deploys it.
3. Publish an OTA if the change is web-only and should reach installed apps
   without reinstalling.
4. A new APK only for native changes, built on GitHub Actions and published as
   a `apk-N` release.

## Earlier beta

The first beta (`v1.0.0-beta.1`, 2026-07-28) is described in `CHANGELOG.md`. The
app has moved well past it: Android APK 30, the OTA line above, and the site.
