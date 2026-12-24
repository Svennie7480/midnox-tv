#!/usr/bin/env bash
# Baut Tiny City aus dem Quellcode: "midnox" (alles frei, midnox Store), "amazon" (Gratis-Teil + Vollversion per IAP)
# oder "beta" (reine Testversion: eigene Paket-ID neben der normalen App, BETA-Symbol im Spiel und auf dem Icon).
set -euo pipefail
cd "$(dirname "$0")/.."
edition="${1:-midnox}"
case "$edition" in midnox|amazon|beta) ;; *) echo "Ausgabe: midnox, amazon oder beta"; exit 2;; esac
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${MIDNOX_KEYSTORE:?Private signing key path}"
: "${MIDNOX_KEY_ALIAS:?Signing key alias}"
: "${MIDNOX_KEY_PASS:?Private signing password (env)}"
BT="$ANDROID_HOME/build-tools/36.0.0"
TEMPLATE="${GODOT_TEMPLATE:-$HOME/.local/share/godot/export_templates/4.7.2.stable/android_release.apk}"
AMAZON_DIR="${AMAZON_DIR:-../../amazon}"
mkdir -p build
# Amazon-Ausgabe: eigene Paket-ID, damit sie parallel zur midnox-Store-Version installiert sein kann
pkg="de.midnox.tinycity3d"; [ "$edition" = amazon ] && pkg="de.midnox.tinycity3d.fire"; [ "$edition" = beta ] && pkg="de.midnox.tinycity3d.beta"
original_edition="$(cat edition.json)"
original_presets="$(cat export_presets.cfg)"
cp icon.png build/.icon-orig.png; cp banner.png build/.banner-orig.png
trap 'printf "%s\n" "$original_edition" > edition.json; printf "%s\n" "$original_presets" > export_presets.cfg; cp build/.icon-orig.png icon.png; cp build/.banner-orig.png banner.png; rm -rf build/amazon' EXIT
if [ "$edition" = beta ]; then
  printf '{"edition":"midnox","beta":true}\n' > edition.json
  sed -i 's/^package\/name=.*/package\/name="Tiny City BETA"/' export_presets.cfg
  sed -i 's/^version\/name="\([^"]*\)"/version\/name="\1-beta"/' export_presets.cfg
  python3 tools/beta_icons.py icon.png banner.png
  # Vibration als Tipp-Bestätigung nur in der Beta (normale Ausgaben bleiben ohne Zusatzrecht)
  sed -i '/^package\/unique_name=/a permissions/vibrate=true' export_presets.cfg
else
  printf '{"edition":"%s"}\n' "$edition" > edition.json
fi
sed -i "s/^package\/unique_name=.*/package\/unique_name=\"$pkg\"/" export_presets.cfg
godot --headless --path . --editor --import --quit
godot --headless --path . --export-release "Android TV / Tablet" build/midnox-tiny-city-3d-unsigned.apk
python3 tools/tv_manifest.py build/midnox-tiny-city-3d-unsigned.apk "$TEMPLATE" banner.png build/midnox-tiny-city-3d-tv.apk "$pkg"
if [ "$edition" = amazon ]; then
  # Shop-Klassen + Amazon Appstore SDK (von Maven Central, nicht im Repo) als zusätzliche dex-Datei
  work=build/amazon; mkdir -p "$work/classes" "$work/dex"
  iap="$work/amazon-appstore-sdk-3.0.9.jar"
  curl -sSfL -o "$iap" https://repo1.maven.org/maven2/com/amazon/device/amazon-appstore-sdk/3.0.9/amazon-appstore-sdk-3.0.9.jar
  jar="$ANDROID_HOME/platforms/android-36/android.jar"
  javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$jar" -classpath "$jar:$iap" -d "$work/classes" "$AMAZON_DIR/src/de/midnox/shop/Shop.java" "$AMAZON_DIR/src/de/midnox/shop/GodotShop.java"
  (cd "$work/classes" && jar cf ../shop.jar .)
  "$BT/d8" --release --min-api 24 --lib "$jar" --output "$work/dex" "$work/shop.jar" "$iap"
  sku="$(grep '^tinycity|' "$AMAZON_DIR/apps.conf" | cut -d'|' -f2)"; price="$(grep '^tinycity|' "$AMAZON_DIR/apps.conf" | cut -d'|' -f3)"
  test -n "$sku"
  printf '{"sku":"%s","price":"%s","letterbox":false}\n' "$sku" "$price" > "$work/shop.json"
  key="$AMAZON_DIR/keys/tinycity.pem"
  if [ ! -f "$key" ]; then
    if [ "${ALLOW_MISSING_AMAZON_KEY:-}" = 1 ]; then echo "WARNUNG: keys/tinycity.pem fehlt – nur für den App Tester geeignet"; key=-; else echo "keys/tinycity.pem fehlt (Developer Console → View Public Key)"; exit 1; fi
  fi
  python3 tools/amazon_patch.py build/midnox-tiny-city-3d-tv.apk "$work/dex/classes.dex" "$work/shop.json" "$key" "$work/amazon.apk"
  mv "$work/amazon.apk" build/midnox-tiny-city-3d-tv.apk
fi
out="build/midnox-tiny-city-3d.apk"; [ "$edition" = amazon ] && out="build/midnox-tiny-city-3d-amazon.apk"; [ "$edition" = beta ] && out="build/midnox-tiny-city-3d-beta.apk"
"$BT/zipalign" -P 16 -f 4 build/midnox-tiny-city-3d-tv.apk build/midnox-tiny-city-3d-aligned.apk
"$BT/apksigner" sign --ks "$MIDNOX_KEYSTORE" --ks-key-alias "$MIDNOX_KEY_ALIAS" --ks-pass env:MIDNOX_KEY_PASS --key-pass env:MIDNOX_KEY_PASS --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$out" build/midnox-tiny-city-3d-aligned.apk
"$BT/apksigner" verify --verbose --print-certs "$out"
"$BT/zipalign" -c -P 16 4 "$out"
"$BT/aapt" dump badging "$out" | grep -q "package: name='$pkg'"
"$BT/aapt" dump xmltree "$out" AndroidManifest.xml > build/manifest.txt
grep -q 'android.intent.category.LEANBACK_LAUNCHER' build/manifest.txt
grep -q "$pkg.fileprovider" build/manifest.txt
if [ "$edition" = amazon ]; then grep -q 'com.amazon.device.iap.ResponseReceiver' build/manifest.txt; grep -q 'com.amazon.venezia' build/manifest.txt; fi
echo "Fertig: $out ($edition)"
