#!/usr/bin/env bash
# Best-effort Wayland run: cage (wlroots headless) + grim screenshots + wtype keys.
set -uo pipefail
mkdir -p shots
BIN="$PWD/src-tauri/target/release/voxel"
# pixman = software rendering; the CI VM has no DRM node for vulkan.
export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman
export WLR_HEADLESS_OUTPUTS=1

cat > /tmp/qa-wayland-inner.sh <<INNER
#!/usr/bin/env bash
"$BIN" &
for i in $(seq 1 90); do
  grim /tmp/qa-wprobe.png 2>/dev/null
  sz=$(stat -c%s /tmp/qa-wprobe.png 2>/dev/null || echo 0)
  [ "$sz" -gt 50000 ] && break
  sleep 2
done
echo "wayland first paint after ~$((i*2))s (probe $sz bytes)"
grim "$PWD/shots/w01-home.png" 2>/dev/null
for i in 2 3 4 5; do
  wtype -M ctrl "\$i" -m ctrl 2>/dev/null
  sleep 2
  grim "$PWD/shots/w0\$i-key\$i.png" 2>/dev/null
done
kill %1 2>/dev/null
sleep 1
INNER
chmod +x /tmp/qa-wayland-inner.sh

timeout 90 cage -- /tmp/qa-wayland-inner.sh || echo "wayland run failed"
ls -la shots/ | grep -c "^.*w0" || true
