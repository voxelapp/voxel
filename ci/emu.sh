#!/bin/bash
mkdir -p emu-out
adb shell settings put global hide_error_dialogs 1
adb logcat -c
adb install -r "$APK" > emu-out/install.txt 2>&1; cat emu-out/install.txt
adb shell input keyevent 224; adb shell wm dismiss-keyguard
launch(){ adb shell am start -n app.voxel.desktop/.MainActivity >> emu-out/start.txt 2>&1; }
launch
for t in 5 10 20 40 70; do sleep 5; [ -z "$(adb shell pidof app.voxel.desktop)" ] && { echo "died before shot $t, relaunch" >> emu-out/start.txt; launch; sleep 8; }; adb exec-out screencap -p > emu-out/shot_$t.png; done
adb shell input keyevent 187; sleep 4; adb exec-out screencap -p > emu-out/recents.png
adb shell input keyevent 3; sleep 3; adb shell input swipe 1280 1450 1280 300 300; sleep 3; adb exec-out screencap -p > emu-out/drawer.png
adb shell dumpsys package app.voxel.desktop | grep -iE "versionName|label|icon" > emu-out/pkg.txt
adb logcat -d > emu-out/logcat.txt
grep -iE "chromium|console|Tauri|voxel|FATAL|AndroidRuntime|crash|WebView" emu-out/logcat.txt | tail -200 > emu-out/logcat_filtered.txt
adb shell pidof app.voxel.desktop > emu-out/pid.txt
adb shell dumpsys window | grep -iE "mCurrentFocus|mFocusedApp" > emu-out/focus.txt
exit 0
