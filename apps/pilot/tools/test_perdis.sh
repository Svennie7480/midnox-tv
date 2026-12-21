#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
keytool -genkeypair -storetype PKCS12 -keystore "$work/server.p12" -storepass test-only-password -keypass test-only-password -alias fixture -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=localhost' -ext SAN=dns:localhost,ip:127.0.0.1 >/dev/null 2>&1
javac --add-modules jdk.httpserver -d "$work" src/de/midnox/pilot/PerdisSession.java src/de/midnox/pilot/PerdisSnapshot.java tests/java/PerdisSessionTest.java
java --add-modules jdk.httpserver -cp "$work" de.midnox.pilot.PerdisSessionTest "$work/server.p12"
