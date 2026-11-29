#!/bin/bash
mkdir -p emu-out
adb logcat -c
adb install -r "$APK" > emu-out/install.txt 2>&1; cat emu-out/install.txt
adb shell am start -n app.voxel.desktop/.MainActivity > emu-out/start.txt 2>&1 || adb shell monkey -p app.voxel.desktop -c android.intent.category.LAUNCHER 1 >> emu-out/start.txt 2>&1
for t in 6 15 30; do sleep $t; adb exec-out screencap -p > emu-out/shot_$t.png; done
adb logcat -d > emu-out/logcat.txt
grep -iE "chromium|console|Tauri|voxel|FATAL|AndroidRuntime|crash|WebView" emu-out/logcat.txt | tail -150 > emu-out/logcat_filtered.txt
adb shell pidof app.voxel.desktop > emu-out/pid.txt
adb shell dumpsys window | grep -iE "mCurrentFocus|mFocusedApp" > emu-out/focus.txt
exit 0
