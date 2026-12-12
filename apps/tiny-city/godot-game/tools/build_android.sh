#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${MIDNOX_KEYSTORE:?Private signing key path}"
: "${MIDNOX_KEY_ALIAS:?Signing key alias}"
: "${MIDNOX_KEY_PASS:?Private signing password (env)}"
BT="$ANDROID_HOME/build-tools/36.0.0"
TEMPLATE="${GODOT_TEMPLATE:-$HOME/.local/share/godot/export_templates/4.7.2.stable/android_release.apk}"
mkdir -p build
godot --headless --path . --editor --import --quit
godot --headless --path . --export-release "Android TV / Tablet" build/midnox-tiny-city-3d-unsigned.apk
python3 tools/tv_manifest.py build/midnox-tiny-city-3d-unsigned.apk "$TEMPLATE" banner.png build/midnox-tiny-city-3d-tv.apk
"$BT/zipalign" -P 16 -f 4 build/midnox-tiny-city-3d-tv.apk build/midnox-tiny-city-3d-aligned.apk
"$BT/apksigner" sign --ks "$MIDNOX_KEYSTORE" --ks-key-alias "$MIDNOX_KEY_ALIAS" --ks-pass env:MIDNOX_KEY_PASS --key-pass env:MIDNOX_KEY_PASS --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out build/midnox-tiny-city-3d.apk build/midnox-tiny-city-3d-aligned.apk
"$BT/apksigner" verify --verbose --print-certs build/midnox-tiny-city-3d.apk
"$BT/zipalign" -c -P 16 4 build/midnox-tiny-city-3d.apk
