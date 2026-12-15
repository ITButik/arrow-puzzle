# Kite Rush (working title)

An arrow-escape puzzle game for Android: tap a kite to let it fly away — but only if nothing is in its way!

## How to test (on your Android phone)

1. **First time only:** allow your browser to install apps.
   Settings → Apps → (your browser, e.g. Chrome) → **Install unknown apps** → turn **Allow** on.
2. Open this link on the phone:
   **https://github.com/ITButik/arrow-puzzle/releases/download/test-latest/kite-rush-test.apk**
   (or go to the repository → **Releases** → **Latest test build** → tap `kite-rush-test.apk`).
3. When the download finishes, tap it and choose **Install** (or **Update**).
4. Open **Kite Rush** and play.

The build number and date are shown in the bottom-right corner of the map screen and in **Settings**,
so you can check you have the newest build.

### What to try in the current build (Phase 2)
- **Welcome gift** on first start: 200 coins, 3 hints, 3 undos.
- **City map**: scroll the journey. Jaipur (levels 1–20) and Ahmedabad (21–40) each have their own skyline, colours and music. After that the journey continues under "Open Skies".
- **Stars**: 3 = no mistakes, 2 = one mistake, 1 = completed. Shown on the map and on the level-complete screen.
- **Combo**: release kites quickly one after another (under about 1.2 seconds apart) to see "Whoosh x3!" and earn bonus coins.
- **Coins**: earned for each level (more for 3 stars, combos and hard levels with a flame icon).
- **Hint** (bulb): the kite that can safely fly glows yellow. Uses a free hint, or 60 coins.
- **Undo**: brings back the last kite, or gives back the heart if your last tap was a mistake. Uses a free undo, or 40 coins.
- **Extra heart** (80 coins) on the "Out of hearts" screen. Retry is always free.
- **Sounds, music and vibration**: each can be turned on or off in Settings.
- **Endless levels**: levels 1–30 are handcrafted; from level 31 they are generated (same for everyone), with a harder flame level every 10 levels followed by 2 easier ones.

### Developer menu (test builds only)
Go to **Settings** and tap the **Version** line **7 times**. You can jump to any level,
unlock levels, add coins, hints and undos, pretend a new day started, and reset all progress.

## For developers
- Stack: TypeScript + Vite + Canvas 2D, packaged with Capacitor for Android.
- `npm test` checks every handcrafted level is solvable, and generates the first 2,000 levels to check
  they are all solvable and follow the difficulty curve.
- Every push to `main` (and to `claude/*` work branches) runs `.github/workflows/android-test-build.yml`,
  which builds the APK and replaces the **Latest test build** pre-release (tag `test-latest`).
- Test APKs are signed with one fixed test key stored in GitHub Secrets
  (`ANDROID_TEST_KEYSTORE_BASE64`, `ANDROID_TEST_KEYSTORE_PASSWORD`, added once by the owner).
  Keystores are never committed. The release notes of each test build say which key signed it.
