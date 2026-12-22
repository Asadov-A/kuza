# Mobile and Android

The mobile target creates a web app with a manifest and service worker. It can
be installed from a browser over HTTPS or localhost. For an Android APK, Kuza
uses Capacitor to package the web build in an Android WebView.

## Android debug build

```sh
npx kuza new pocket-app --target mobile
cd pocket-app
npm install
npx kuza android init
npx kuza android build
```

The debug APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`. Install Android Studio,
the Android SDK and a compatible JDK first. Capacitor 7 requires Node 20+.
The initial command installs Capacitor 7 dependencies and generates the
`android/` project. `kuza android sync` rebuilds the web files and copies them
to Android. `kuza android build` also runs Gradle's `assembleDebug`.

Release signing, Android device testing and Play Store submission require
additional Android configuration. iOS and React Native builds are not included.
See the [Capacitor Android guide](https://capacitorjs.com/docs/android).

## Verification

`npm run verify:android` creates a temporary mobile project and checks
Capacitor initialization and asset synchronization. It does not assemble an
APK without the Android SDK.
