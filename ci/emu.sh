#!/bin/bash
mkdir -p emu-out
adb logcat -c
adb install -r "$APK" > emu-out/install.txt 2>&1; cat emu-out/install.txt
adb shell am start -n app.voxel.desktop/.MainActivity > emu-out/start.txt 2>&1
sleep 8
adb exec-out screencap -p > emu-out/shot_8.png
PID=$(adb shell pidof app.voxel.desktop | tr -d '\r'); echo "pid $PID" > emu-out/pid.txt
adb forward tcp:9333 localabstract:webview_devtools_remote_$PID
(cd /tmp && npm i puppeteer-core >/dev/null 2>&1; cp -r /tmp/node_modules "$GITHUB_WORKSPACE"/ 2>/dev/null)
curl -s http://127.0.0.1:9333/json > emu-out/json.txt
node ci/emu-cdp.mjs > emu-out/cdp_stdout.txt 2>&1
sleep 3; adb exec-out screencap -p > emu-out/shot_after.png
adb logcat -d | grep -iE "chromium|console|FATAL|AndroidRuntime|voxel" | tail -200 > emu-out/logcat_filtered.txt
exit 0
