#!/bin/bash
# Baut das Browser-Paket der midnox Spiele: release/midnox-spiele-web.zip (Ordner "spiele" zum Hochladen auf midnox.de)
set -e
cd "$(dirname "$0")/../.."
OUT=$(mktemp -d)/spiele
mkdir -p "$OUT"
cp web/spiele/index.html web/spiele/web.js "$OUT/"
for g in arcade netz leitstelle pfote zoo musikquiz; do
  mkdir -p "$OUT/$g"
  cp -r apps/$g/assets/. "$OUT/$g/"
  rm -f "$OUT/$g/phone.html"
  cp apps/$g/res/drawable-xhdpi/banner.png apps/$g/res/drawable-xhdpi/icon.png "$OUT/$g/"
  # Browser-Steuerung einbinden und Symbol setzen
  sed -i "s#</body>#<script src=\"../web.js\" data-game=\"$g\"></script>\n</body>#; s#<head>#<head><link rel=\"icon\" href=\"icon.png\">#" "$OUT/$g/index.html"
done
rm -f release/midnox-spiele-web.zip
(cd "$OUT/.." && zip -qr - spiele) > release/midnox-spiele-web.zip
echo "fertig: release/midnox-spiele-web.zip ($(du -h release/midnox-spiele-web.zip | cut -f1)) – Vorschau: $OUT"
