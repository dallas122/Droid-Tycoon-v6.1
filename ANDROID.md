# Install Droid Tycoon on Android

The app already has Capacitor set up. You build it on your computer, then install the APK on your phone.

## What you need
- Node.js (you already use this)
- [Android Studio](https://developer.android.com/studio)
- A USB cable, or just the APK file

## One-time setup
Open a terminal in the `droid-tycoon` folder and run:

```bash
npm install
npx cap add android
npm run android:sync
```

That creates the Android project and copies the game into it.

## Run it on your phone
1. Turn on Developer options and USB debugging on the phone.
2. Plug the phone in.
3. Run:

```bash
npm run android:run
```

Or open Android Studio and press Run:

```bash
npm run android:open
```

## Make an APK you can share
In Android Studio:
1. Build → Build Bundle(s) / APK(s) → Build APK(s)
2. When it finishes, click locate.
3. Copy that APK to the phone and open it.
4. Allow install from unknown sources if Android asks.

## After you change the game
Run this before opening Android Studio again:

```bash
npm run android:sync
```
