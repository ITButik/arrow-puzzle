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

### What to try in the current build (Phase 1)
- Play levels 1–15. Tap a kite: it flies away if its path to the edge is clear.
- Tap a blocked kite: it bumps, the kite in the way flashes red and you lose a heart.
- Lose all 3 hearts → "Out of hearts" screen → **Retry** is always free.
- Clear all kites → "Level complete" → **Next level**.
- Close and reopen the app: your progress is kept.
- Android back button: pauses the game; on the map it closes the app.

### Developer menu (test builds only)
Go to **Settings** and tap the **Version** line **7 times**. You can jump to any level,
unlock all levels, add coins, pretend a new day started, and reset all progress.

## For developers
- Stack: TypeScript + Vite + Canvas 2D, packaged with Capacitor for Android.
- `npm test` checks every handcrafted level is solvable.
- Every push to `main` (and to `claude/*` work branches) runs `.github/workflows/android-test-build.yml`,
  which builds the APK and replaces the **Latest test build** pre-release (tag `test-latest`).
- Test APKs are signed with one fixed test key stored in GitHub Secrets
  (`ANDROID_TEST_KEYSTORE_BASE64`, `ANDROID_TEST_KEYSTORE_PASSWORD`, added once by the owner).
  Keystores are never committed. The release notes of each test build say which key signed it.
