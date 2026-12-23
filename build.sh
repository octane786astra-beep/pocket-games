#!/bin/bash
# Builds build/PocketGames.apk. Needs: node, a JDK (17 or 21), curl, and on Ubuntu or Debian:
#   sudo apt install aapt zipalign apksigner dalvik-exchange
#
# Without a key of your own it makes a test key in keys/. To sign with yours:
#   KEYSTORE=my.jks KEY_ALIAS=myalias KEYSTORE_PASS_FILE=pass.txt ./build.sh
set -euo pipefail
cd "$(dirname "$0")"

# The Android framework, for the compiler only. It does not go into the app.
MAVEN=https://repo1.maven.org/maven2/org/robolectric/android-all
fetch() { # version, sha256
  local f="libs/android-all-$1.jar"
  if [ ! -f "$f" ]; then mkdir -p libs; echo "downloading $f"; curl -fsSL --retry 3 -o "$f.part" "$MAVEN/$1/android-all-$1.jar"; mv "$f.part" "$f"; fi
  echo "$2  $f" | sha256sum -c --quiet
}
fetch 14-robolectric-10818077 6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977
fetch 16-robolectric-13921718-2 ead18e465e8a4c2b93a59d7d7a68c1830f3cd8f1b6bcdfd96f45d658ba979ce3
RES=libs/android-all-14-robolectric-10818077.jar
API=libs/android-all-16-robolectric-13921718-2.jar

rm -rf ./build
mkdir -p build/gen build/obj
node page.js
aapt package -f -m -J build/gen -M app/AndroidManifest.xml -S app/res -A build/assets -I "$RES" -0 arsc --no-version-vectors -F build/u.apk
find app/java build/gen -name '*.java' > build/sources.txt
javac --release 8 -Xlint:-options -nowarn -cp "$API" -d build/obj @build/sources.txt
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/obj
(cd build && aapt add u.apk classes.dex > /dev/null)
zipalign -f -p 4 build/u.apk build/a.apk

if [ -z "${KEYSTORE:-}" ]; then
  KEYSTORE=keys/test.jks KEY_ALIAS=test KEYSTORE_PASS_FILE=keys/test-pass.txt
  if [ ! -f "$KEYSTORE" ]; then
    mkdir -p keys
    echo android > "$KEYSTORE_PASS_FILE"
    keytool -genkeypair -keystore "$KEYSTORE" -storepass:file "$KEYSTORE_PASS_FILE" -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Test
  fi
  echo "signing with the test key in keys/"
fi
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYSTORE_PASS_FILE" --ks-key-alias "$KEY_ALIAS" --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out build/PocketGames.apk build/a.apk
apksigner verify --min-sdk-version 24 build/PocketGames.apk
zipalign -c -p 4 build/PocketGames.apk
echo "built: build/PocketGames.apk"
