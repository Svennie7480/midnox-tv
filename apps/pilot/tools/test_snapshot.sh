#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
javac -encoding UTF-8 -d "$tmp" src/de/midnox/pilot/PerdisSnapshot.java tests/java/PerdisSnapshotTest.java
java -cp "$tmp" de.midnox.pilot.PerdisSnapshotTest
