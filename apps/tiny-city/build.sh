#!/bin/sh
# Android SDK platforms;android-35, build-tools;35.0.0; JDK 17+.
set -eu
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/sdk}}
B="$SDK/build-tools/35.0.0"
J="$SDK/platforms/android-35/android.jar"
if [ ! -f "$J" ] || [ ! -x "$B/aapt2" ]; then echo "Android SDK 35 / Build-tools 35.0.0 fehlen." >&2; exit 1; fi
rm -rf build
mkdir -p build/res build/gen build/classes build/dex
"$B/aapt2" compile --dir res -o build/res/
"$B/aapt2" link -o build/base.apk -I "$J" --manifest AndroidManifest.xml -A assets build/res/*.flat --java build/gen
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$J" -classpath "$J" -d build/classes $(find src build/gen -name '*.java')
(cd build/classes && jar cf ../classes.jar .)
"$B/d8" --release --min-api 22 --lib "$J" --output build/dex build/classes.jar
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q -j ../unsigned.apk classes*.dex)
"$B/zipalign" -f 4 build/unsigned.apk build/aligned.apk
# Explicit private release key when supplied, otherwise locally generated debug/test key.
if [ -n "${MIDNOX_KEYSTORE:-}" ]; then
  : "${MIDNOX_KEYSTORE_PASS:?Keystore-Passwort fehlt}"
  : "${MIDNOX_KEY_ALIAS:?Key-Alias fehlt}"
  "$B/apksigner" sign --ks "$MIDNOX_KEYSTORE" --ks-key-alias "$MIDNOX_KEY_ALIAS" --ks-pass env:MIDNOX_KEYSTORE_PASS ${MIDNOX_KEY_PASS:+--key-pass env:MIDNOX_KEY_PASS} --out build/midnox-tiny-city.apk build/aligned.apk
else
  KS="${HOME}/.android/debug.keystore"
  mkdir -p "$(dirname "$KS")"
  if [ ! -f "$KS" ]; then keytool -genkeypair -keystore "$KS" -storepass android -alias androiddebugkey -keypass android -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000 >/dev/null 2>&1; fi
  "$B/apksigner" sign --ks "$KS" --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out build/midnox-tiny-city.apk build/aligned.apk
fi
"$B/apksigner" verify --verbose build/midnox-tiny-city.apk
"$B/aapt2" dump badging build/midnox-tiny-city.apk | head -15
echo "Fertig: build/midnox-tiny-city.apk"
