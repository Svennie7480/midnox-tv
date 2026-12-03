#!/bin/sh
# Baut midnox-leitstelle.apk (benoetigt Android SDK: platforms;android-35, build-tools;35.0.0)
set -e
B=${ANDROID_HOME:-$HOME/sdk}/build-tools/35.0.0; J=${ANDROID_HOME:-$HOME/sdk}/platforms/android-35/android.jar

rm -rf build && mkdir -p build/res build/classes build/dex
$B/aapt2 compile --dir res -o build/res/
$B/aapt2 link -o build/base.apk -I $J --manifest AndroidManifest.xml -A assets build/res/*.flat --java build/gen
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $J -classpath $J -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "^Note:\|^warning: \[options\]\|^1 warning\|^Picked up" || true
[ -f build/classes/de/midnox/leitstelle/GameActivity.class ] || { echo "Kompilieren fehlgeschlagen"; exit 1; }
(cd build/classes && jar cf ../classes.jar .)
$B/d8 --release --min-api 22 --lib $J --output build/dex build/classes.jar 2>&1 | grep -v "^Warning\|Missing class\|^  " | head -20 || true
cp build/base.apk build/unsigned.apk && (cd build/dex && zip -q -j ../unsigned.apk classes*.dex)
$B/zipalign -f 4 build/unsigned.apk build/aligned.apk
$B/apksigner sign --ks midnox.jks --ks-pass pass:midnox123 --out build/midnox-leitstelle.apk build/aligned.apk
echo "fertig: build/midnox-leitstelle.apk ($(du -h build/midnox-leitstelle.apk | cut -f1))"
