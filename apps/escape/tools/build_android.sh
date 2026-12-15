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
# Amazon-Ausgabe: eigene Paket-ID, damit sie parallel zur midnox-Store-Version läuft
pkg="de.midnox.escape"; [ "$edition" = amazon ] && pkg="de.midnox.escape.fire"
original="$(cat edition.json)"
original_presets="$(cat export_presets.cfg)"
trap 'printf "%s\n" "$original" > edition.json; printf "%s\n" "$original_presets" > export_presets.cfg; rm -rf build/midnox-escape-unsigned.apk build/tv-unsigned.apk build/aligned.apk build/amazon' EXIT
printf '{"edition":"%s"}\n' "$edition" > edition.json
sed -i "s/^package\/unique_name=.*/package\/unique_name=\"$pkg\"/" export_presets.cfg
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
python3 tools/tv_manifest.py build/midnox-escape-unsigned.apk "$template" art/banner.png build/tv-unsigned.apk "$pkg"
if [ "$edition" = amazon ]; then
  # Vollversion per Amazon In-App-Kauf: Shop-Klassen + Amazon Appstore SDK (von Maven Central, nicht im Repo)
  amazon=../amazon; work=build/amazon; mkdir -p "$work/classes" "$work/dex"
  iap="$work/amazon-appstore-sdk-3.0.9.jar"
  curl -sSfL -o "$iap" https://repo1.maven.org/maven2/com/amazon/device/amazon-appstore-sdk/3.0.9/amazon-appstore-sdk-3.0.9.jar
  jar="$ANDROID_SDK_ROOT/platforms/android-36/android.jar"
  javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$jar" -classpath "$jar:$iap" -d "$work/classes" "$amazon/src/de/midnox/shop/Shop.java" "$amazon/src/de/midnox/shop/GodotShop.java"
  (cd "$work/classes" && jar cf ../shop.jar .)
  "$buildtools/d8" --release --min-api 24 --lib "$jar" --output "$work/dex" "$work/shop.jar" "$iap"
  sku="$(grep '^escape|' "$amazon/apps.conf" | cut -d'|' -f2)"; price="$(grep '^escape|' "$amazon/apps.conf" | cut -d'|' -f3)"
  test -n "$sku"
  printf '{"sku":"%s","price":"%s","letterbox":false}\n' "$sku" "$price" > "$work/shop.json"
  key="$amazon/keys/escape.pem"
  if [ ! -f "$key" ]; then
    if [ "${ESCAPE_ALLOW_MISSING_AMAZON_KEY:-}" = 1 ]; then echo "WARNUNG: keys/escape.pem fehlt – nur für den App Tester geeignet"; key=-; else echo "keys/escape.pem fehlt (Developer Console → View Public Key)"; exit 1; fi
  fi
  python3 tools/amazon_patch.py build/tv-unsigned.apk "$work/dex/classes.dex" "$work/shop.json" "$key" "$work/amazon.apk"
  mv "$work/amazon.apk" build/tv-unsigned.apk
fi
"$buildtools/zipalign" -P 16 -f 4 build/tv-unsigned.apk build/aligned.apk
out="build/midnox-escape-$edition.apk"
"$buildtools/apksigner" sign --ks "$ESCAPE_KEYSTORE_PATH" --ks-key-alias "$ESCAPE_KEY_ALIAS" --ks-pass env:ESCAPE_KEY_PASS --key-pass env:ESCAPE_KEY_PASS --out "$out" build/aligned.apk
"$buildtools/apksigner" verify --verbose --print-certs "$out" | tee build/certificate.txt
grep -qi 'cb30893c51322482955f7d9c5f2c311ff9b00654fc0721d5866fa16c479b430a' build/certificate.txt
"$buildtools/zipalign" -c -P 16 4 "$out"
"$buildtools/aapt" dump badging "$out" > build/badging.txt
grep -q "package: name='$pkg'" build/badging.txt
"$buildtools/aapt" dump xmltree "$out" AndroidManifest.xml > build/manifest.txt
grep -q 'android.intent.category.LEANBACK_LAUNCHER' build/manifest.txt
grep -q 'android.hardware.touchscreen' build/manifest.txt
grep -q "$pkg.androidx-startup" build/manifest.txt
grep -q "$pkg.fileprovider" build/manifest.txt
if [ "$edition" = amazon ]; then grep -q 'com.amazon.device.iap.ResponseReceiver' build/manifest.txt; grep -q 'com.amazon.venezia' build/manifest.txt; fi
echo "Verified signed $out"
