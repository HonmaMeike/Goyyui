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
[[ "$api" = 34 || "$api" = 35 || "$api" = 36 ]]
# On stock WebView builds, SwiftShader can terminate the emulator on
# entering a 3D scene. Use Mesa for the game and updater smoke tests.
# Preserve the renderer used for the separate Mobile Ads SDK test suite.
default_backend=mesa
if [[ "$1" == "--rewarded" ]]; then default_backend=swiftshader; fi
backend="${RAIL_RENDERER:-$default_backend}"
if [[ "$api" = 34 ]]; then backend=mesa; fi
[[ "$backend" = mesa || "$backend" = swiftshader ]]
if [[ "$backend" = mesa && -z "${DISPLAY:-}" ]]; then
  sudo apt-get update -qq
  sudo apt-get install -y libgl1-mesa-dri libglx-mesa0 xvfb xauth
  export LIBGL_ALWAYS_SOFTWARE=true GALLIUM_DRIVER=llvmpipe
  exec xvfb-run -a -s "-screen 0 1600x2560x24 +extension GLX +render -noreset" bash "$0" "$@"
fi
image="system-images;android-$api;google_apis;x86_64"
for attempt in 1 2 3; do
  if "$sdk/sdkmanager" "platform-tools" "emulator" "$image"; then
    break
  fi
  echo "::warning::Failed to retrieve Android $api SDK packages on attempt $attempt"
  if [[ $attempt = 3 ]]; then exit 1; fi
  sleep $((attempt * 10))
done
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
# Keep diagnostics free of app data and network logs.
report_emulator_failure() {
  local state
  state=$(timeout 8s adb -s emulator-5554 get-state 2>&1 || :)
  echo "::notice::Android $api ADB $state, runner space $(df -h "$ANDROID_AVD_HOME" | tail -1), $(free -m | grep Mem)"
  if kill -0 "$emu" >/dev/null 2>&1; then
    echo "::notice::Emulator process is alive"
  else
    echo "::notice::Emulator process stopped"
  fi
  local info
  info=$(grep -Ei 'error|fail|fatal|vulkan|graphics|swiftshader|segfault|aborted|crash|egl' "$RUNNER_TEMP/rail-emulator.log" | grep -Eiv 'http|token|key=|certificate|identifier|auth|secret' | tail -n 10 | cut -c1-105 | tr '\n' ' ' || :)
  echo "::notice::Emulator renderer • ${info:-no renderer errors logged}"
}
renderer=(-gpu swiftshader -memory 3072 -cores 2 -feature -Vulkan)
if [[ "$backend" = mesa ]]; then
  renderer=(-gpu host -memory 4096 -cores 3)
  # llvmpipe provides desktop GL. The emulator can still advertise a
  # Vulkan device after failing to create its host instance on API 34.
  if [[ "$api" = 34 || "$api" = 36 ]]; then renderer+=(-feature -Vulkan); fi
fi
echo "::notice::Emulator renderer ${renderer[*]}"
emulator -avd RailSmoke -port 5554 -no-window -no-audio -no-snapshot -no-boot-anim \
  -no-metrics -camera-front none -camera-back none "${renderer[@]}" > "$RUNNER_TEMP/rail-emulator.log" 2>&1 &
emu=$!
trap report_emulator_failure ERR
trap 'kill "$emu" >/dev/null 2>&1 || true' EXIT
for i in {1..100}; do
  if [[ "$(adb -s emulator-5554 shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]]; then
    if [[ "$1" == "--updates" ]]; then
      node tests/android-update.mjs emulator-5554
    elif [[ "$1" == "--rewarded" ]]; then
      node tests/android-rewarded.mjs emulator-5554 "$2"
    else
      node tests/android-smoke.mjs emulator-5554 "$1"
    fi
    exit 0
  fi
  kill -0 "$emu" 2>/dev/null || break
  sleep 2
done
report_emulator_failure
echo "::error::Failed to start emulator on API $api."
exit 1
