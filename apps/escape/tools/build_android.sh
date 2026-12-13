#!/usr/bin/env bash
# One source-to-APK path for both editions. No prior APKs or signing fallback.
set -euo pipefail
cd "$(dirname "$0")/.."
edition="${1:-midnox}"
case "$edition" in midnox|amazon) ;; *) exit 2;; esac
: "${ANDROID_SDK_ROOT:?Set Android SDK root}"
: "${JAVA_HOME:?Set JAVA_HOME}"
: "${ESCAPE_KEYSTORE_PATH:?Set private keystore path}"
: "${ESCAPE_KEY_ALIAS:?Set signing alias}"
: "${ESCAPE_KEY_PASS:?Set signing password}"
buildtools="$ANDROID_SDK_ROOT/build-tools/36.0.0"
template="${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/4.7.2.stable/android_release.apk"
export GODOT_SILENCE_ROOT_WARNING=1
mkdir -p build
original="$(cat edition.json)"
trap 'printf "%s\n" "$original" > edition.json; rm -f build/midnox-escape-unsigned.apk build/tv-unsigned.apk build/aligned.apk' EXIT
printf '{"edition":"%s"}\n' "$edition" > edition.json
godot --headless --path . --editor --import --quit
settings="${XDG_CONFIG_HOME:-$HOME/.config}/godot/editor_settings-4.7.tres"
python3 - "$settings" "$JAVA_HOME" "$ANDROID_SDK_ROOT" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1]); s=p.read_text()
keys={"export/android/java_sdk_path":sys.argv[2],"export/android/android_sdk_path":sys.argv[3]}
s="\n".join(l for l in s.splitlines() if not any(l.startswith(k+" =") for k in keys))
p.write_text(s+"\n"+"\n".join(k+' = "'+v+'"' for k,v in keys.items())+"\n")
PY
godot --headless --path . --export-release "Android TV / Tablet" build/midnox-escape-unsigned.apk
python3 tools/tv_manifest.py build/midnox-escape-unsigned.apk "$template" art/banner.png build/tv-unsigned.apk
"$buildtools/zipalign" -P 16 -f 4 build/tv-unsigned.apk build/aligned.apk
out="build/midnox-escape-$edition.apk"
"$buildtools/apksigner" sign --ks "$ESCAPE_KEYSTORE_PATH" --ks-key-alias "$ESCAPE_KEY_ALIAS" --ks-pass env:ESCAPE_KEY_PASS --key-pass env:ESCAPE_KEY_PASS --out "$out" build/aligned.apk
"$buildtools/apksigner" verify --verbose --print-certs "$out" | tee build/certificate.txt
grep -qi 'cb30893c51322482955f7d9c5f2c311ff9b00654fc0721d5866fa16c479b430a' build/certificate.txt
"$buildtools/zipalign" -c -P 16 4 "$out"
"$buildtools/aapt" dump badging "$out" > build/badging.txt
grep -q "package: name='de.midnox.escape'" build/badging.txt
"$buildtools/aapt" dump xmltree "$out" AndroidManifest.xml > build/manifest.txt
grep -q 'android.intent.category.LEANBACK_LAUNCHER' build/manifest.txt
grep -q 'android.hardware.touchscreen' build/manifest.txt
grep -q 'de.midnox.escape.androidx-startup' build/manifest.txt
grep -q 'de.midnox.escape.fileprovider' build/manifest.txt
echo "Verified signed $out"
