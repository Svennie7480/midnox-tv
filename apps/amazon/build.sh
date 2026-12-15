#!/bin/sh
# Baut die Amazon-Appstore-Ausgabe einer midnox-App (Fire OS, nicht Vega).
#   sh build.sh party|krimi|karten|quiz      (oder: sh build.sh alle)
# Die midnox-Store-Ausgabe (apps/<app>/build.sh) bleibt davon unberührt.
#
# Unterschiede zur Store-Ausgabe:
#  - eigene Paket-ID <paket>.fire  -> läuft parallel zur Store-Version
#  - targetSdkVersion 36 (Amazon-Pflicht für Fire OS 14/16), minSdk bleibt 22
#  - Amazon Appstore SDK + de.midnox.shop.Shop (Vollversion per In-App-Kauf)
#  - Touch-Bedienung für Fire-Tablets (web/touch.js in tv.html; das Quiz kann Touch schon selbst)
#  - Apps ohne eigenen Shop-Aufruf (Führerschein, Netz): Aufruf wird vor setContentView(web) eingesetzt,
#    Gratis/Vollversion-Logik aus web/pro-<app>.js in die index.html gehängt
#  - assets/shop.json (SKU) und, falls vorhanden, keys/<app>.pem als AppstoreAuthenticationKey.pem
set -e
cd "$(dirname "$0")"; HERE=$(pwd)
SDK=${ANDROID_HOME:-$HOME/sdk}; B=$SDK/build-tools/35.0.0; J=$SDK/platforms/android-36/android.jar
IAP_VER=3.0.9; IAP_JAR=$HERE/lib/amazon-appstore-sdk-$IAP_VER.jar

if [ "$1" = "alle" ]; then for a in $(grep -v "^#" apps.conf | cut -d"|" -f1 | grep -vx escape); do sh "$HERE/build.sh" $a; done; exit 0; fi
APP=$1; [ -n "$APP" ] && [ -d "../$APP" ] || { echo "Aufruf: sh build.sh <app aus apps.conf>|alle"; exit 1; }
LINE=$(grep "^$APP|" apps.conf) || { echo "$APP fehlt in apps.conf"; exit 1; }
SKU=$(echo "$LINE" | cut -d'|' -f2); PRICE=$(echo "$LINE" | cut -d'|' -f3); VC=$(echo "$LINE" | cut -d'|' -f4); VN=$(echo "$LINE" | cut -d'|' -f5)

# SDK von Maven Central (Amazon Program Materials License – nicht ins Repo legen)
if [ ! -f "$IAP_JAR" ]; then mkdir -p lib; curl -sSfL -o "$IAP_JAR" "https://repo1.maven.org/maven2/com/amazon/device/amazon-appstore-sdk/$IAP_VER/amazon-appstore-sdk-$IAP_VER.jar"; fi
[ -f "$J" ] || { echo "android-36 fehlt: sdkmanager \"platforms;android-36\""; exit 1; }

W=$HERE/work/$APP; rm -rf "$W"; mkdir -p "$W"
cp -r ../$APP/AndroidManifest.xml ../$APP/res ../$APP/assets ../$APP/src "$W/"
cp -r src/de "$W/src/"
LB=$(echo "$LINE" | cut -d'|' -f6); [ "$LB" = "16:9" ] && LB=true || LB=false   # 16:9-Rahmen auf 16:10-Tablets
printf '{"sku":"%s","price":"%s","letterbox":%s}\n' "$SKU" "$PRICE" "$LB" > "$W/assets/shop.json"
# Shop-Aufruf einsetzen, falls die App ihn nicht selbst (per Reflection) macht
if ! grep -rq "de.midnox.shop.Shop" "$W/src/de/midnox/$APP" 2>/dev/null; then
  F=$(grep -rl "setContentView(web);" "$W/src" | head -1); [ -n "$F" ] || { echo "kein setContentView(web) gefunden"; exit 1; }
  sed -i '0,/setContentView(web);/s//try { de.midnox.shop.Shop.attach(this, web); } catch (Throwable t) {}\n        setContentView(web);/' "$F"
fi
# Gratis/Vollversion-Logik für Apps, deren Store-Ausgabe keine hat
if [ -f web/pro-$APP.js ]; then
  IX=$(find "$W/assets" -name index.html | awk '{print length, $0}' | sort -n | head -1 | cut -d' ' -f2-)
  cp web/pro-$APP.js "$(dirname "$IX")/pro.js"; sed -i 's#</body>#<script src="pro.js"></script>\n</body>#' "$IX"
fi
# Tablets: Touch-Bedienung in die WebView-Spiele einhängen (Fire TV merkt davon nichts)
if [ -f "$W/assets/tv.html" ]; then cp web/touch.js "$W/assets/touch.js"; sed -i 's#</body>#<script src="/touch.js"></script>\n</body>#' "$W/assets/tv.html"; fi
if [ -f keys/$APP.pem ]; then cp keys/$APP.pem "$W/assets/AppstoreAuthenticationKey.pem"; else echo "WARNUNG: keys/$APP.pem fehlt – vor dem Hochladen aus der Developer Console holen!"; fi
python3 - "$W/AndroidManifest.xml" "$VC" "$VN" <<'PY'
import re,sys
p,vc,vn=sys.argv[1:4]; s=open(p).read()
pkg=re.search(r'package="([^"]+)"',s).group(1); new=pkg+'.fire'
s=re.sub(r'android:name="\.',f'android:name="{pkg}.',s)                       # relative Klassennamen festschreiben
s=s.replace(f'package="{pkg}"',f'package="{new}"',1)
s=re.sub(r'android:authorities="'+re.escape(pkg)+r'\.',f'android:authorities="{new}.',s)
s=re.sub(r'android:versionCode="\d+"',f'android:versionCode="{vc}"',s); s=re.sub(r'android:versionName="[^"]*"',f'android:versionName="{vn}"',s)
s=re.sub(r'android:targetSdkVersion="\d+"','android:targetSdkVersion="36"',s)
s=re.sub(r'<activity(?![^>]*android:exported)',r'<activity android:exported="true"',s)
s=s.replace('<application','''<queries>
    <package android:name="com.amazon.sdktestclient"/>
    <package android:name="com.amazon.venezia"/>
  </queries>
  <application''',1)
s=s.replace('</application>','''    <receiver android:name="com.amazon.device.iap.ResponseReceiver" android:exported="true"
        android:permission="com.amazon.inapp.purchasing.Permission.NOTIFY">
      <intent-filter><action android:name="com.amazon.inapp.purchasing.NOTIFY"/></intent-filter>
    </receiver>
  </application>''',1)
open(p,'w').write(s); print('Paket:',new,'Version',vn,'('+vc+')')
PY

cd "$W"; mkdir -p build/res build/classes build/dex
$B/aapt2 compile --dir res -o build/res/
$B/aapt2 link -o build/base.apk -I $J --manifest AndroidManifest.xml -A assets build/res/*.flat --java build/gen
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $J -classpath "$J:$IAP_JAR" -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "^Note:\|^warning: \[options\]\|^1 warning\|^Picked up" || true
[ -f build/classes/de/midnox/shop/Shop.class ] || { echo "Kompilieren fehlgeschlagen"; exit 1; }
(cd build/classes && jar cf ../classes.jar .)
$B/d8 --release --min-api 22 --lib $J --output build/dex build/classes.jar "$IAP_JAR" 2>&1 | grep -v "^Warning\|Missing class\|^  \|Picked up\|stack map" | head -20 || true
cp build/base.apk build/unsigned.apk && (cd build/dex && zip -q -j ../unsigned.apk classes*.dex)
$B/zipalign -f 4 build/unsigned.apk build/aligned.apk
KS=${MIDNOX_KS:-/home/claude/laden/midnox.jks}
$B/apksigner sign --ks "$KS" --ks-pass pass:midnox123 --out "$HERE/apk/midnox-$APP-amazon.apk" build/aligned.apk 2>&1 | grep -v "Picked up" || true
cd "$HERE"; rm -rf "$W"
echo "fertig: apk/midnox-$APP-amazon.apk ($(du -h apk/midnox-$APP-amazon.apk | cut -f1))"
