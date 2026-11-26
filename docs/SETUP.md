# GariCheck: Development Setup (Windows)

The steps used to set up this project on Windows 11, in order.

## 1. Create the Expo project with pnpm

Run this from inside the empty project folder (`E:\WORKSPACE_E\garicheck`):

```bash
pnpm dlx create-expo-app@latest .
```

- `pnpm dlx` makes the project use **pnpm**. Running it with `npx` would use npm instead.
- The `.` creates the app in the current folder instead of a new subfolder.
- Check that it worked: the folder should contain a `pnpm-lock.yaml` and no `package-lock.json`.
- The template also creates a git repo on `main` with an "Initial commit", so you don't need to run `git init`.

## 2. Install the Claude skills

- The JS Mastery skills were installed into `.claude/skills/`. Their versions are recorded in `skills-lock.json`.
- Both were committed:

```bash
git add .claude && git commit -m "Add Claude skills"
```

## 3. Add to .gitignore

These lines were added to the end of `.gitignore`:

```gitignore
# Claude Code personal settings (permissions, local overrides)
.claude/settings.local.json

# env files (API keys etc.)
.env
```

```bash
git add .gitignore skills-lock.json
git commit -m "Track skills lockfile and ignore local settings/env"
```

## 4. Reinstall Android Studio cleanly

The old Android Studio 4.2.2 (from 2021) was too old for React Native 0.88, and its emulators had errors.

1. Uninstalled it with `E:\ANDROID STUDIO\uninstall.exe`, ticking **Android User Settings** so the old settings were removed too.
2. Deleted the old 32-bit emulator images, running this in PowerShell:
   ```powershell
   Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Android\Sdk\system-images\android-29", "$env:LOCALAPPDATA\Android\Sdk\system-images\android-30"
   ```
   The old virtual device `Pixel_4_API_29` had already been removed by the uninstaller.
3. Deleted the leftover files in `E:\ANDROID STUDIO`.
4. Installed the latest Android Studio (**2026.2.2**) into `E:\ANDROID STUDIO`.

The Android **SDK** was kept. It lives separately from the program, at:

```
C:\Users\<you>\AppData\Local\Android\Sdk
```

## 5. Point Android Studio to the SDK and update it

In Android Studio, open **Settings → Languages & Frameworks → Android SDK**.

1. The **Android SDK Location** box was empty. Click **Edit** and set it to `C:\Users\<you>\AppData\Local\Android\Sdk`.
2. On the **SDK Platforms** tab, install:
   - Android 17.0 "CinnamonBun" (API 37.0)
   - Android 16.0 "Baklava" (API 36.0)

   Skip the Preview, DEV and CANARY entries; they're unstable.
3. On the **SDK Tools** tab, install or update:
   - Android SDK Build-Tools (37.0.0)
   - Android SDK Command-line Tools (latest)
   - Android Emulator (37.3.10)
   - Android SDK Platform-Tools (37.0.3), which provides `adb`
4. Leave NDK, CMake and the hypervisor driver unticked. Gradle downloads NDK and CMake by itself if a build needs them, and Windows' own hypervisor (WHPX) already works.

Optional: tick **Google USB Driver** to test on a real Android phone over USB.

## 6. Create the emulator

Go to **Device Manager → + (Create Virtual Device)**.

1. **Device:** Pixel 8. Choose one with the ▶ Play icon, which means Google Play is supported.
2. **System image:** API 36.0 "Baklava", Google Play, **Google Play Intel x86_64 Atom System Image** (the starred row, about 2 GB). It works on AMD processors too.
   - Don't use plain 32-bit **x86** images; those caused the earlier errors.
   - Skip the "16 KB Page Size" variant.
3. Click **Finish**, then ▶ to start it. The first boot is slow.

To check the emulator is connected, run this from the project folder:

```bash
"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" devices
# expected: emulator-5554   device
```

## 7. Run the app

```bash
pnpm run android
```

The first build takes several minutes. After that, saving a file reloads the app on the emulator automatically.

- Open the dev menu with `Ctrl+M` in the emulator, or `m` in the terminal.

## 8. Remove the template boilerplate

```bash
echo n | node ./scripts/reset-project.js
```

- This deleted the example screens, components and images, and left a blank `src/app/index.tsx` and `_layout.tsx`.
- The `reset-project` entry was then removed from `package.json`.

## 9. Test with a real OBD adapter (development build)

Expo Go and the emulator have no Bluetooth, so the real adapter (feature 9, [spec 0007](specs/0007-real-bluetooth-adapter.md)) needs a development build on a physical Android phone. Until you do this, the app simply hides the Bluetooth option and runs the simulator.

1. On the phone, turn on Developer options and USB debugging, plug it in by USB, and accept the prompt. Check it shows up:
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices
   ```
2. Build and install the development build (the first build takes a while; it generates the `android/` folder, which is gitignored):
   ```powershell
   npx expo run:android --device
   ```
   Pick the phone when asked. If you'd rather build in the cloud, `npx eas-cli@latest build --profile development --platform android` works too, but it needs an Expo account and an `eas.json` first.
3. Pair the adapter in the phone's **Bluetooth settings** (the PIN is usually `1234` or `0000`). Plug it into the car's OBD port and turn the key to ON (engine off is fine for the first scan).
4. In the app: **Scan my car → Adapter: Bluetooth OBD adapter**, pick the adapter (names like `OBDII`, `OBD2`, `V-LINK` are picked for you), then **Connect and scan**.
5. Log every car you try in [car-tests.md](car-tests.md).

**If something goes wrong**

| What you see | What it likely means |
|---|---|
| The adapter never shows in the phone's Bluetooth list, or it pairs but never connects | It may be a **BLE** adapter, not Classic. The current code assumes Classic. See spec 0007. |
| The app crashes when you pick Bluetooth or connect | `react-native-bluetooth-classic` failing on the New Architecture. `expo-doctor` flags it as untested there. |
| "Could not connect to the adapter" | Bluetooth off, the Nearby devices permission refused, the key not at ON, or another app holding the adapter. |
| Connects, but every reading says "not available" | The car uses a protocol the auto detect missed. Note it in the car log, with the `ATDPN` reply if you can. |

To go back to the demo, choose **Adapter: Simulated adapter (demo)** on the Scan screen.

## Optional: ANDROID_HOME

`ANDROID_HOME` isn't set. Expo found the SDK in its default location anyway. If a tool ever says it can't find the Android SDK or `adb`, set these Windows **user** environment variables, then restart VS Code:

- `ANDROID_HOME` = `C:\Users\<you>\AppData\Local\Android\Sdk`
- Add `%ANDROID_HOME%\platform-tools` to `Path`

## Useful commands

| Command | What it does |
|---|---|
| `pnpm run android` | Start the app on the emulator |
| `pnpm exec tsc --noEmit` | Typecheck |
| `pnpm run lint` | Lint |
| `pnpm dlx expo-doctor` | Check dependency and config health |
| `npx expo install <pkg>` | Add a package at an SDK-compatible version |
