#!/usr/bin/env bash
set -Eeuo pipefail
mkdir -p verification
salvage() {
  local status=$?
  trap - EXIT
  printf 'exit_status=%s\n' "$status" > verification/ui-exit-status.txt
  timeout --kill-after=1s 15s adb logcat -d -v threadtime > verification/ui-logcat.txt || true
  timeout --kill-after=1s 30s adb pull /sdcard/Android/data/com.gymak.app/files/ verification/ui-screens || true
  exit "$status"
}
trap salvage EXIT
adb install -r -g android/app/build/outputs/apk/debug/app-debug.apk
adb install -r -g -t android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell am instrument -w -e class com.gymak.app.MainScreensThemeTest com.gymak.app.test/androidx.test.runner.AndroidJUnitRunner > verification/main-themes.txt 2>&1
cat verification/main-themes.txt
grep -q 'OK (1 test)' verification/main-themes.txt
