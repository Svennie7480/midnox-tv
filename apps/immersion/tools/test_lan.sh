#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p /tmp/immersion-lan
javac -d /tmp/immersion-lan src/de/midnox/immersion/LocalSession.java tests/LanTest.java tests/LanBrowserHarness.java
java -cp /tmp/immersion-lan de.midnox.immersion.LanTest
node tests/controller.test.js
