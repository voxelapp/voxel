#!/usr/bin/env bash
# Launches the built macOS app and screenshots every section.
# Keystroke injection needs accessibility permission; if it is denied the
# launch screenshot still lands and the step reports what happened.
set -uo pipefail
mkdir -p shots
APP=src-tauri/target/release/bundle/macos/Voxel.app
[ -d "$APP" ] || { echo "app missing: $APP"; exit 1; }

open "$APP"
sleep 14
osascript -e 'tell application "Voxel" to activate' 2>/dev/null || true
sleep 1

KEYS_OK=yes
osascript -e 'tell application "System Events" to keystroke ""' 2>/dev/null || KEYS_OK=no
echo "keystroke injection: $KEYS_OK"

shot() { screencapture -x "shots/$1.png"; }
key() { [ "$KEYS_OK" = yes ] && osascript -e "tell application \"System Events\" to keystroke \"$1\" using control down" 2>/dev/null; sleep 2; }

shot 01-home
for i in 2 3 4 5 6 7 8 9; do
  key "$i"
  shot "0$i-key$i"
done

pkill -f "Voxel.app" 2>/dev/null || true
ls -la shots/
