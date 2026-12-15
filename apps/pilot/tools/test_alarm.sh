#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
javac -d "$work" src/de/midnox/pilot/AlarmPlan.java tests/java/AlarmPlanTest.java
java -cp "$work" de.midnox.pilot.AlarmPlanTest
