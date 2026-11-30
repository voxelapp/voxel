#!/usr/bin/env bash
# Drives the built Linux binary under Xvfb, screenshots every section.
set -uo pipefail
mkdir -p shots
BIN=src-tauri/target/release/voxel
[ -x "$BIN" ] || { echo "binary missing: $BIN"; exit 1; }

export DISPLAY=:99
Xvfb :99 -screen 0 1440x900x24 &
XVFB=$!
sleep 2
"$BIN" & APP=$!

shot() { import -window root "shots/$1.png" 2>/dev/null || scrot -o "shots/$1.png"; }

# WebKitGTK's first paint under Xvfb is slow: wait for real pixels (a blank
# root is a few hundred bytes) before the walk starts, up to 3 minutes.
for i in $(seq 1 90); do
  import -window root /tmp/qa-probe.png 2>/dev/null
  sz=$(stat -c%s /tmp/qa-probe.png 2>/dev/null || echo 0)
  [ "$sz" -gt 50000 ] && break
  sleep 2
done
echo "first paint after ~$((i*2))s (probe $sz bytes)"

shot 01-home
for i in 2 3 4 5 6 7 8 9; do
  xdotool key "ctrl+$i"
  sleep 2
  shot "0$i-key$i"
done
xdotool key ctrl+k; sleep 2; shot 10-palette; xdotool key Escape; sleep 1
xdotool key ctrl+n; sleep 2; shot 11-capture; xdotool key Escape; sleep 1
xdotool key ctrl+b; sleep 1; shot 12-sidebar-hidden; xdotool key ctrl+b; sleep 1
shot 13-final

kill $APP 2>/dev/null
kill $XVFB 2>/dev/null
ls -la shots/
