On Ubuntu, Debian, or Windows with WSL:

```
sudo apt install nodejs default-jdk-headless curl aapt zipalign apksigner dalvik-exchange
./build.sh
```

The first build downloads about 340 MB of Android framework files, used only for compiling. The app lands in `build/PocketGames.apk`.

## Your own key

Without a key, the build makes a test key in `keys/`. To sign with your own:

```
keytool -genkeypair -keystore my.jks -alias myalias -keyalg RSA -keysize 4096 -validity 10000
KEYSTORE=my.jks KEY_ALIAS=myalias KEYSTORE_PASS_FILE=pass.txt ./build.sh
```

`pass.txt` holds the key's password on one line. Keep both files private and out of git.

Android only updates an app signed with the same key. A build of your own won't install over the one from this project: uninstall that first, which also deletes its saves, or change the `package` name in `app/AndroidManifest.xml` and in the Java files.

## Changing the games

- `src/core.js` holds the rules and the save format.
- `src/ui.js` and `src/style.css` hold the screens.
- `node page.js` joins everything into `build/assets/index.html`, which also opens in a browser.
- `node test/core.test.js` runs the tests.
