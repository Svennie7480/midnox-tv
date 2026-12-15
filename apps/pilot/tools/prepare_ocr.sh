#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/ocr
cp node_modules/tesseract.js/dist/{tesseract.min.js,worker.min.js,tesseract.min.js.LICENSE.txt,worker.min.js.LICENSE.txt} assets/ocr/
cp node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js assets/ocr/
cp node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz assets/ocr/
cp node_modules/tesseract.js-core/LICENSE assets/ocr/LICENSE-Tesseract-core.txt
cp node_modules/tesseract.js/LICENSE.md assets/ocr/LICENSE-Tesseract-js.txt 2>/dev/null || cp node_modules/tesseract.js/LICENSE assets/ocr/LICENSE-Tesseract-js.txt
