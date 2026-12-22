#!/usr/bin/env bash
# For a disposable GitHub-hosted Linux runner. A real device must never be selected.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test -c /dev/kvm
if [[ ! -w /dev/kvm ]]; then
  sudo chgrp "$(id -gn)" /dev/kvm
  sudo chmod g+rw /dev/kvm
fi
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
sdk="$ANDROID_HOME/cmdline-tools/latest/bin"
api="${API_LEVEL:-35}"
[[ "$api" = 35 || "$api" = 36 ]]
image="system-images;android-$api;google_apis;x86_64"
"$sdk/sdkmanager" "platform-tools" "emulator" "$image"
export ANDROID_AVD_HOME="$RUNNER_TEMP/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo no | "$sdk/avdmanager" create avd --name RailSmoke --device pixel_4 --package "$image"
echo "::notice::Android test space $(df -h "$ANDROID_AVD_HOME" | tail -1) / $(emulator -accel-check 2>&1 | tr '\n' ' ' | cut -c1-260)"
if ! ldconfig -p | grep 'libpulse.so.0' > /dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y libpulse0
fi
mkdir -p playtest-output/android
adb start-server
emulator -avd RailSmoke -port 5554 -no-window -no-audio -no-snapshot -no-boot-anim \
  -no-metrics -camera-front none -camera-back none -gpu swiftshader \
  -memory 3072 -cores 2 -feature -Vulkan > "$RUNNER_TEMP/rail-emulator.log" 2>&1 &
emu=$!
trap 'kill "$emu" >/dev/null 2>&1 || true' EXIT
for i in {1..100}; do
  if [[ "$(adb -s emulator-5554 shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]]; then
    if [[ "$1" == "--updates" ]]; then
      node tests/android-update.mjs emulator-5554
    else
      node tests/android-smoke.mjs emulator-5554 "$1"
    fi
    exit 0
  fi
  kill -0 "$emu" 2>/dev/null || break
  sleep 2
done
tail -n 40 "$RUNNER_TEMP/rail-emulator.log"
echo "::error::Failed to start emulator on API $api. $(tail -n 15 "$RUNNER_TEMP/rail-emulator.log" | cut -c1-140 | tr '\n' ' ')"
exit 1
