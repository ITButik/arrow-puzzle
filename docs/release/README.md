# Releasing Kite Rush on Google Play (step by step)

This is the owner's checklist. Nothing here needs a computer setup; a desktop browser is easier for Play Console,
but every step works in a phone browser too ("Desktop site" mode helps).

## 0. Before anything: the name
Search Google Play for **"Kite Rush"**. If a game with that name exists, pick another name and tell Claude:
the name appears in the app, the store listing and the privacy policy.

## 1. Upload key (one time)
Claude made a Google Play **upload key** and sent you 4 files. Add two GitHub Secrets
(repository → Settings → Secrets and variables → Actions → New repository secret):

| Secret name | Value |
|---|---|
| `ANDROID_UPLOAD_KEYSTORE_BASE64` | whole content of `ANDROID_UPLOAD_KEYSTORE_BASE64.txt` |
| `ANDROID_UPLOAD_KEYSTORE_PASSWORD` | content of `ANDROID_UPLOAD_KEYSTORE_PASSWORD.txt` |

**Back up all 4 files** in two private places (for example a password manager and a private cloud folder).
Never share them or commit them.

## 2. Privacy policy web page (one time)
The page is in `docs/privacy-policy.html`. It needs your developer name and a contact email (Claude will fill
them in when you send them), then GitHub Pages is switched on:
repository → Settings → Pages → Source: **Deploy from a branch**, Branch: **main**, folder **/docs** → Save.
The address will be: `https://itbutik.github.io/arrow-puzzle/privacy-policy.html`
(the game's Settings screen already links there).

## 3. Build the file for Google Play
GitHub → **Actions** → **Android release (Google Play)** → **Run workflow** → type the version (first one: `1.0.0`)
→ Run. After about 10 minutes, the release **"Latest Play upload (AAB)"** has the file `kite-rush-1.0.0.aab`.
This file is only for Play Console; it cannot be installed on a phone.

Until you decide to switch to real ads (step 6), the Play build shows Google **test** ads. That is fine for
internal testing, but switch to real ads before the public release.

## 4. Play Console
1. Create a developer account at play.google.com/console (one-time fee; identity check can take a few days).
2. **Create app**: name, default language English, **Game**, **Free**. Accept the declarations.
3. **Set up your app** tasks (left menu "Dashboard"); answers are in [store-listing.md](store-listing.md):
   privacy policy URL, app access (all features available, no login), ads (**yes, contains ads**),
   content rating questionnaire, target audience (**13+**), data safety, government app (no),
   financial features (none), health (no), advertising ID (**yes, used for advertising**).
4. **Main store listing**: texts from [store-listing.md](store-listing.md), and the pictures from the `store/` folder:
   app icon `store/play-icon-512.png`, feature graphic `store/feature-graphic-1024x500.png`, phone screenshots
   `store/screenshots/*.png` (use 4–8 of them).
5. **Testing → Internal testing → Create new release**: Play App Signing → keep the recommended option
   (Google manages the app signing key). Upload the `.aab`, add release notes, save, review, roll out.
   Add your own email as a tester and install from the opt-in link.
6. New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before they can
   publish to production. Play Console shows this requirement if it applies to you.
7. When ready: **Production → Create new release** with the same kind of `.aab` (always a new version number;
   the workflow raises the version code by itself).

## 5. Every update
Run the release workflow again with a higher version (1.0.1, 1.1.0, ...) and upload the new `.aab`.

## 6. Switching to real ads (only when you decide)
1. Create an AdMob account (admob.google.com), add the app (Android, link it to the Play listing once it exists).
2. Create 3 ad units: **Banner**, **Interstitial**, **Rewarded**.
3. In AdMob → **Privacy & messaging**, create and publish a **European regulations (GDPR) message** for the app.
   Without it, the consent form cannot show in Europe and ads there will be limited.
4. Add 4 GitHub Secrets: `ADMOB_APP_ID` (looks like `ca-app-pub-…~…`), `ADMOB_BANNER_ID`,
   `ADMOB_INTERSTITIAL_ID`, `ADMOB_REWARDED_ID` (each looks like `ca-app-pub-…/…`).
5. Add a repository **variable** (Settings → Secrets and variables → Actions → Variables tab):
   `USE_REAL_ADS` = `true`.
6. Run the release workflow again. The release notes will say "Real AdMob ads".
   Test APKs (the "Latest test build") always keep using test ads, so you never click your own real ads.
   **Never tap ads in the Play version on purpose**: AdMob can suspend accounts for that.
7. **app-ads.txt**: see [app-ads.md](app-ads.md).
