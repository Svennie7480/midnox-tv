#!/bin/sh
# Baut midnox-wand.apk (HA-Wandkiosk, WebView-Huelle). Braucht midnox.jks im App-Ordner.
set -e
SDK=${ANDROID_HOME:-$HOME/sdk}
B=$SDK/build-tools/35.0.0; J=$SDK/platforms/android-28/android.jar
rm -rf build && mkdir -p build/res build/classes build/dex build/gen
$B/aapt2 compile --dir res -o build/res/
$B/aapt2 link -o build/base.apk -I $J --manifest AndroidManifest.xml build/res/*.flat --java build/gen --min-sdk-version 22 --target-sdk-version 28
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $J -classpath $J -d build/classes $(find src build/gen -name '*.java')
[ -f build/classes/de/midnox/wand/MainActivity.class ] || { echo "Kompilieren fehlgeschlagen"; exit 1; }
(cd build/classes && jar cf ../classes.jar .)
$B/d8 --release --min-api 22 --lib $J --output build/dex build/classes.jar
cp build/base.apk build/unsigned.apk && (cd build/dex && zip -q -j ../unsigned.apk classes*.dex)
$B/zipalign -f 4 build/unsigned.apk build/aligned.apk
$B/apksigner sign --ks midnox.jks --ks-pass pass:midnox123 --out build/midnox-wand.apk build/aligned.apk
echo "fertig: build/midnox-wand.apk ($(du -h build/midnox-wand.apk | cut -f1))"
