# Pocket Games

Three small puzzle games in one Android app. It works offline, asks for no permissions, has no ads, and saves your progress by itself.

| Home | Thread | Quilt | Quint |
|---|---|---|---|
| ![Home](docs/home.png) | ![Thread](docs/thread.png) | ![Quilt](docs/quilt.png) | ![Quint](docs/quint.png) |

- **Thread:** draw one line through every square, passing the numbers in order.
- **Quilt:** cover the board with patches, one number in each.
- **Quint:** find the five-letter word in six tries.

The [wiki](wiki/Home.md) has how to play, building, and how saves work.

## Install

Needs Android 7 or later.

1. On your phone, download [**PocketGames.apk**](../../raw/main/download/PocketGames.apk).
2. Open it. If Android asks, allow installs from the app you opened it with.
3. Tap **Install**.

If the file arrives with a different ending, such as `.bin`, rename it to `PocketGames.apk`.

## Build

On Ubuntu, Debian, or Windows with WSL:

```
sudo apt install nodejs default-jdk-headless curl aapt zipalign apksigner dalvik-exchange
./build.sh
```

The app lands in `build/PocketGames.apk`, signed with a test key made on your computer. The [wiki](wiki/Building-the-app.md) says how to use your own key.

Run the tests with `node test/core.test.js`.

## What's inside

- `src/` is the games: plain HTML, CSS and JavaScript, no libraries.
- `app/` is the small Java shell that shows them and keeps the saves.
- `data/` is the levels and the word list.
- `download/` is the ready-made app, version 1.0.

## Tested so far

The rules, all 14,240 board layouts and thousands of damaged saves are covered by the tests here. The screens were tested in a desktop browser at phone sizes, which is also where the pictures above come from. **It has not yet been tested on a real phone or an emulator**, so please open an issue if something is off.

## License

The code and levels are under the [MIT license](LICENSE). The font and the word list have their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md).
