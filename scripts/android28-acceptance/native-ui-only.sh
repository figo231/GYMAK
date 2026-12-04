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
adb shell pm grant com.gymak.app android.permission.POST_NOTIFICATIONS
adb shell am instrument -w -e class com.gymak.app.OfflineUpgradeTest#freshOfflineInstall,com.gymak.app.FinalCandidateTest,com.gymak.app.Apk27ReminderTest,com.gymak.app.OtaCryptoTest com.gymak.app.test/androidx.test.runner.AndroidJUnitRunner > verification/final-native.txt 2>&1
cat verification/final-native.txt
adb shell am instrument -w -e class com.gymak.app.AvatarFullPhotoTest com.gymak.app.test/androidx.test.runner.AndroidJUnitRunner > verification/avatar-storage.txt 2>&1
cat verification/avatar-storage.txt
adb shell am instrument -w -e class com.gymak.app.MainScreensThemeTest com.gymak.app.test/androidx.test.runner.AndroidJUnitRunner > verification/main-themes.txt 2>&1
cat verification/main-themes.txt
grep -q 'OK (1 test)' verification/main-themes.txt
# rerun on final code
# final
# merged audit
