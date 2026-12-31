#!/bin/sh
# Baut midnox-wand.apk (HA-Wandkiosk, WebView-Huelle + libVLC-Kamera). Braucht midnox.jks im App-Ordner.
# libVLC: libs/libvlc.jar + native/lib/arm64-v8a/*.so (nicht im Repo, siehe .gitignore).
set -e
SDK=${ANDROID_HOME:-$HOME/sdk}
B=$SDK/build-tools/35.0.0; J=$SDK/platforms/android-28/android.jar
L=""; [ -d libs ] && L=$(ls libs/*.jar 2>/dev/null | tr '\n' ':')
rm -rf build && mkdir -p build/res build/classes build/dex build/gen
$B/aapt2 compile --dir res -o build/res/
$B/aapt2 link -o build/base.apk -I $J --manifest AndroidManifest.xml -A assets build/res/*.flat --java build/gen --min-sdk-version 22 --target-sdk-version 28
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $J -classpath "$J:$L" -d build/classes $(find src build/gen -name '*.java')
[ -f build/classes/de/midnox/wand/MainActivity.class ] || { echo "Kompilieren fehlgeschlagen"; exit 1; }
(cd build/classes && jar cf ../classes.jar .)
$B/d8 --release --min-api 22 --lib $J --output build/dex build/classes.jar $(ls libs/*.jar 2>/dev/null)
cp build/base.apk build/unsigned.apk && (cd build/dex && zip -q -j ../unsigned.apk classes*.dex)
# Nicht-Class-Ressourcen aus den Bibliotheken mit in die APK:
#  - Paho .properties (Fehlertexte)
#  - META-INF/services/* (ServiceLoader -> TCP/SSL NetworkModule), sonst "no NetworkModule installed for scheme tcp"
rm -rf build/jarres && mkdir -p build/jarres
for jar in libs/*.jar; do [ -f "$jar" ] && unzip -oq "$jar" -x '*.class' -d build/jarres; done
# nur die Signatur-/Manifest-Dateien entfernen (sonst beschwert sich apksigner); services/ bleibt erhalten
rm -f build/jarres/META-INF/*.SF build/jarres/META-INF/*.RSA build/jarres/META-INF/*.DSA build/jarres/META-INF/*.EC build/jarres/META-INF/MANIFEST.MF
(cd build/jarres && zip -q -r ../unsigned.apk . >/dev/null 2>&1) || true
[ -d native/lib ] && (cd native && zip -q -r ../build/unsigned.apk lib)
$B/zipalign -f 4 build/unsigned.apk build/aligned.apk
$B/apksigner sign --ks midnox.jks --ks-pass pass:midnox123 --out build/midnox-wand.apk build/aligned.apk
echo "fertig: build/midnox-wand.apk ($(du -h build/midnox-wand.apk | cut -f1))"
