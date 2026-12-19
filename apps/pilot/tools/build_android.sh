#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-release}"
[[ "$mode" == release || "$mode" == preview ]]
: "${ANDROID_HOME:?Android SDK required}"
bt="$ANDROID_HOME/build-tools/36.0.0"
jar="$ANDROID_HOME/platforms/android-36/android.jar"
test -f "$jar"
rm -rf build
mkdir -p build/res build/classes build/gen
cp AndroidManifest.xml build/manifest.xml
pkg=de.midnox.pilot
if [[ "$mode" == preview ]]; then
  pkg=de.midnox.pilot.preview
  sed -i 's/package="de.midnox.pilot"/package="de.midnox.pilot.preview"/;s/@string\/app_name/@string\/preview_name/' build/manifest.xml
fi
"$bt/aapt2" compile --dir res -o build/res/
"$bt/aapt2" link -o build/base.apk -I "$jar" --manifest build/manifest.xml -A assets --java build/gen build/res/*.flat
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar" -classpath "$jar" -d build/classes $(find src build/gen -name '*.java' -print)
(cd build/classes && jar cf ../classes.jar .)
"$bt/d8" --min-api 23 --lib "$jar" --output build build/classes.jar
cp build/base.apk build/unsigned.apk
(cd build && zip -q -j unsigned.apk classes.dex)
"$bt/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
: "${PILOT_KEYSTORE_PATH:?Signing key required}"
: "${PILOT_KEY_ALIAS:?Alias required}"
: "${PILOT_KEY_PASS:?Password required}"
"$bt/apksigner" sign --ks "$PILOT_KEYSTORE_PATH" --ks-key-alias "$PILOT_KEY_ALIAS" --ks-pass env:PILOT_KEY_PASS --key-pass env:PILOT_KEY_PASS --out "build/midnox-pilot-$mode.apk" build/aligned.apk
"$bt/apksigner" verify --verbose --print-certs "build/midnox-pilot-$mode.apk" > build/certificate.txt
"$bt/aapt" dump badging "build/midnox-pilot-$mode.apk" > build/badging.txt
version_code="$(sed -n 's/.*android:versionCode="\([^"]*\)".*/\1/p' AndroidManifest.xml | head -1)"
version_name="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml | head -1)"
grep -Fq "name='$pkg' versionCode='$version_code' versionName='$version_name'" build/badging.txt
# Only the explicit PERDIS import uses network access; no broad file access.
if grep -q 'android.permission.READ_EXTERNAL_STORAGE\|android.permission.WRITE_EXTERNAL_STORAGE' build/badging.txt; then echo "Unexpected permission"; exit 1; fi
grep -Fq "android.permission.INTERNET" build/badging.txt
grep -Fq "android.permission.ACCESS_NETWORK_STATE" build/badging.txt
grep -Fq "android.permission.SCHEDULE_EXACT_ALARM" build/badging.txt
grep -Fq "android.permission.POST_NOTIFICATIONS" build/badging.txt
echo "Verified $pkg ($mode)"
