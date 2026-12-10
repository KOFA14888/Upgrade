# CS2 Upgrade

CS2 case-opening and upgrader simulator based on the site source that was supplied in the ZIP. It runs as a Vite web app and is wrapped as an offline-capable Android app with Capacitor. Cases, balances, and upgrades are simulator features; prices and generated catalog entries are illustrative, not live market data.

## Run locally

```bash
npm ci
npm run dev
```

## Catalog checks and web build

```bash
npm run check:catalog
npm run build
```

The catalog checker currently verifies 1,061 unique skin entries and 135 cases, and checks that every case drop points to an existing catalog entry.

## Android APK

Requirements: JDK 17, Android SDK (API 35), and Android build-tools installed and available through `ANDROID_HOME`/`local.properties`.

```bash
npm ci
npm run android:debug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. For release packaging, run `npm run android:release`; sign the release APK/AAB with your own Android signing key before distribution.

The web bundle and local assets are included in the Android project. The project was set up and synced with Capacitor; this environment does not include a Java runtime or Android SDK, so the APK build itself must be run on a machine with those Android prerequisites installed.
