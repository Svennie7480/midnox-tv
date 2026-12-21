#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Android SDK required}" "${LEITSTELLE_KEYSTORE_PATH:?Signing key required}" "${LEITSTELLE_KEY_ALIAS:?Alias required}" "${LEITSTELLE_KEY_PASS:?Password required}"
bt="$ANDROID_HOME/build-tools/36.0.0"; jar="$ANDROID_HOME/platforms/android-36/android.jar"
rm -rf build; mkdir -p build/res build/classes build/gen
"$bt/aapt2" compile --dir res -o build/res/
"$bt/aapt2" link -o build/base.apk -I "$jar" --manifest AndroidManifest.xml -A assets --java build/gen build/res/*.flat
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar" -classpath "$jar" -d build/classes $(find src build/gen -name '*.java' -print)
(cd build/classes && jar cf ../classes.jar .)
"$bt/d8" --min-api 23 --lib "$jar" --output build build/classes.jar
cp build/base.apk build/unsigned.apk
(cd build && zip -q -j unsigned.apk classes.dex)
"$bt/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
"$bt/apksigner" sign --ks "$LEITSTELLE_KEYSTORE_PATH" --ks-key-alias "$LEITSTELLE_KEY_ALIAS" --ks-pass env:LEITSTELLE_KEY_PASS --key-pass env:LEITSTELLE_KEY_PASS --out build/midnox-leitstelle.apk build/aligned.apk
"$bt/apksigner" verify --verbose --print-certs build/midnox-leitstelle.apk > build/certificate.txt
"$bt/aapt" dump badging build/midnox-leitstelle.apk > build/badging.txt
grep -Fq "name='de.midnox.leitstelle.nordhafen'" build/badging.txt
if grep -q '^uses-permission:' build/badging.txt; then echo "Unexpected permission";exit 1;fi
grep -q 'leanback' build/badging.txt || true
echo "Verified signed offline APK: MIDNOX Leitstelle"
