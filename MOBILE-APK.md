# iQra Traders — Android APK (mobile app)

This web app is **also packaged as a native Android app** with [Capacitor](https://capacitorjs.com).
Nothing about the web app changed; the same Next.js screens are bundled into an APK.

## The APK

- **File:** `iQra-Traders.apk` (in this folder)
- **Raw build output:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **App name:** `iQra Traders`
- **Package / applicationId:** `com.iqtratraders.erp`
- **minSdk 23** (Android 6.0+), **targetSdk 35** (Android 15)
- **App type:** *debug-signed* APK — installable on any phone, not for Play Store upload.

### How to share it
1. Send `iQra-Traders.apk` to the phone (WhatsApp, Drive, email, USB…).
2. On Android, open it and **Allow installing unknown apps** for the app you used to open it.
3. Install. The app runs **fully offline** — no server, no internet needed (the UI is all local mock data).

> No Android device/emulator was available in this environment, so the APK was verified to build
> successfully and to contain a valid `com.iqtratraders.erp` package (checked with `aapt dump badging`),
> but it was **not installed and run on a physical phone**. Smoke-test on a device before sharing widely.

## Rebuild the APK

You need **JDK 21** and the **Android SDK** (platform `android-35`, build-tools `35.0.0`, platform-tools).
Set `JAVA_HOME` and `ANDROID_HOME` (or `ANDROID_SDK_ROOT`).

```powershell
npm install
npm run build:apk
# then copy the result:
Copy-Item android/app/build/outputs/apk/debug/app-debug.apk iQra-Traders.apk -Force
```

`npm run build:apk` = `next build` (static export to `out/`) → `cap sync android` → `gradlew.bat assembleDebug`.

Manual steps:

```powershell
npm run build                 # static-export the Next.js app into out/
npx cap sync android          # copy web assets into the Android project
cd android
.\gradlew.bat assembleDebug   # -> app/build/outputs/apk/debug/app-debug.apk
```

### Release build (optional, for Play Store / sideloading signed)
```powershell
cd android
.\gradlew.bat assembleRelease
```
A release build must be **signed** with your own keystore (`android/app/build.gradle` → `signingConfigs`)
before it can be installed. The debug APK above is already debug-signed and installable.

## How it works
- `next.config.mjs` uses `output: "export"` + `images.unoptimized` + `trailingSlash`, producing a fully
  static site in `out/`. (No API routes, no server components, no `next/image` — verified the build.)
- `capacitor.config.ts` points Capacitor at `webDir: "out"`, `appId`, `appName`. No remote `server.url`,
  so everything is served from inside the app.
- `android/` is the generated native project (keep it; `npx cap sync android` refreshes the web assets).
- The web app is unchanged: `npm run dev` / `npm run start` still serve it in a browser.

## Same app, still a website
The "ready to share on mobile" web path also still works: run `npm start` on a PC on the same Wi-Fi and open
`http://<shop-pc-ip>:3000` on a phone. The APK is the no-server, installable version of the same UI.
