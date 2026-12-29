# Mirav Mobile · Android

This is a separate app, not a responsive mode in the desktop site. Its React entry point is `src/main.tsx`. It reuses the repository’s language files, geometric renderer, lesson texts, sound cues and study illustrations at build time. It does not connect to the laptop. The APK has no internet permission, no analytics service and no login.

## Install

1. Copy **`mobile/build/Mirav.apk`** to the phone (USB file transfer works). Only the APK is needed.
2. Open it from Android’s file manager. If necessary, allow that file manager to install unknown apps for this installation, then turn the permission off again.
3. Open **Mirav**. Android 8.0 or newer is required; use an up-to-date Android System WebView (Chromium 100+). Internet is not needed to start or use the app.

Use **Practice** to choose 5, 10, 25 or 50 questions. Recognition drills all 28 letters, Vowel marks drills the 132 combinations, and Vocabulary asks for the English meaning of selected unambiguous nouns and properties. Recent errors and slow answers inform new rounds when adaptive practice is enabled. Responses are timed, but there is no deadline. Back pauses the quiz. The final answer saves the round unless recording is off. Interrupted drills are not saved across app restarts.

**Records → Export** saves a phone-only JSON backup through the system file picker. Choose local storage if you want it to stay on the device. Import replaces all local sessions after confirmation. Back up before clearing app data or uninstalling. Desktop exports and phone backups are intentionally incompatible.

## Develop and package

From the repository root, use the existing `nix develop` shell and run `npm ci` once for the shared React, Vite and TypeScript tooling. No separate npm install is needed in `mobile/`.

```sh
npm --prefix mobile test
npm --prefix mobile run dev
npm --prefix mobile run build
```

The browser preview uses browser storage, vibration where supported, and normal file downloads. For packaging, set `JAVA_HOME` to a JDK 17 installation and `ANDROID_HOME` to an Android SDK with `platforms/android-35` and `build-tools/35.0.0`. These are additional prerequisites, not part of the desktop shell. On Linux or macOS:

```sh
npm --prefix mobile run apk
```

This builds the phone bundle, compiles the small native WebView shell using the Android SDK, packages the bundle and reference images as local assets, aligns, signs and verifies `mobile/build/Mirav.apk`. It doesn't require Gradle, Capacitor, a local server or an Android Studio project. The native shell handles the Back button, haptic feedback and system document picker. Test those on Android after updating the shell.

**Updates:** Keep a private, secure backup of the entire ignored `mobile/.signing/` directory (the key and its password). It is generated only on first build. Do not commit it, include it in a shared project archive or transfer it with the APK. Maintain the application ID and signing identity, and increment `versionCode` and `versionName` in `android/AndroidManifest.xml` for releases. Install the new APK over the old one without uninstalling. Losing the key means existing installations cannot accept an in-place update.
