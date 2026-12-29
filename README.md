# Kite Escape Puzzle

An arrow-escape puzzle game for Android: tap a kite to let it fly away — but only if nothing is in its way!

## How to test (on your Android phone)

1. **First time only:** allow your browser to install apps.
   Settings → Apps → (your browser, e.g. Chrome) → **Install unknown apps** → turn **Allow** on.
2. Open this link on the phone:
   **https://github.com/ITButik/arrow-puzzle/releases/download/test-latest/kite-rush-test.apk**
   (or go to the repository → **Releases** → **Latest test build** → tap `kite-rush-test.apk`).
3. When the download finishes, tap it and choose **Install** (or **Update**).
4. Open **Kite Escape** and play.

**Note (build 27 and later):** the app's ID changed to `com.itbutik.kiteescape`, so Android sees it as a new app.
Uninstall the old "Kite Escape" once, then install this one. Your progress starts fresh (use the developer menu
to jump to a level or add coins). Later builds install over it as usual.

The build number and date are shown in the bottom-right corner of the map screen and in **Settings**,
so you can check you have the newest build.

### What to try in the current build (new look: "Uttarayan Sunrise")
- Every screen has a new **frosted-glass** look in kite-festival colours: see-through buttons and panels,
  orange-to-pink main buttons, teal "go" buttons, glowing side buttons on the map, and a **marigold garland**
  on top of every popup.
- Each city keeps its own sky and skyline; the board is now frosted glass in every city.
- On slow phones the game turns the blur off by itself (same colours, no blur) so it stays smooth.
  To compare, developer menu → **Glass blur: Switch**.
- Every popup has an **X** in its top corner. Simple popups (pause, daily rewards, tutorials, reminder, streak,
  out of hints, welcome gift) also close with a tap outside them. Closing never loses anything: it does what
  "Later / Not now / Resume" would do. "Level complete" and "Out of hearts" close only with the X (goes to the map),
  so a stray tap can't skip them. The phone's back button does the same as the X.
- **Shop:** buying now asks "Buy …?" first, showing the price and how many coins you'll have left.
- **Daily challenge:** the last 7 days are shown at the top; tap any of them (or a date in the calendar) to play
  that day's puzzle. Missed days still give the coins and count for that month's trophy. Finished days can be
  played again for fun.
- **Level complete, simpler:** the big number is the coins this level earned (e.g. **+350**), with small chips
  saying where they came from (Level, stars, Combo, Achievements). Below them, two chips show your chest goals:
  stars towards the next Star chest (e.g. 26/30) and levels towards the next Level chest (4/5); a chip turns teal
  when that chest is earned. The ad button says exactly what you get ("+350 more coins"); after it the number
  grows and shows "×2".
- **Bigger coin numbers:** every coin amount is now 10× bigger, rewards and prices alike (hint 600, undo 400,
  extra heart 800, finishing a level 100+). Your saved coins were multiplied by 10 too, so you can buy exactly
  as much as before. Big numbers show with commas, e.g. 12,500.
- **Chests:** tap anywhere while a chest opens to skip the animation; the X closes the chest screen any time
  (chests you haven't opened stay waiting for later).

### What to try in Phase 6 (festivals, cities, new kites)
- **Festivals** switch on by date, with a **Festival** button on the map while one is on (from level 8):
  - **Winter Lights**: 18 December – 5 January (snow, New Year firecracker kites)
  - **Uttarayan Kite Festival** (Makar Sankranti): 9 – 20 January (kites fill the sky)
  - **Holi Colour Festival**: around Holi (colour clouds, wind tiles)
  - **Diwali Lights**: around Diwali (night sky, sky lanterns, firecracker kites)
  - Each festival has 15 levels. At 5, 10 and 15 levels done you win a special festival kite (only from festivals),
    coins, an Epic chest (at 10) and the festival's sky theme (at 15).
  - To try one now: developer menu → **Festival: Change** (previews each festival in turn for a week).
- **New kite types** (with a short tutorial the first time):
  - Level 80: **spinner kites** (purple ring of arrows). Tap to turn a quarter turn (free), **double-tap** to fly.
  - Level 100: **firecracker kites** (little red cracker). When one flies, every kite next to it with a clear path
    flies too.
  - From level 120 every level mixes all kite types, each level with its own favourite.
- **10 new cities**, 20 levels each, each with its own skyline, colours and music:
  Varanasi, Mumbai, Kolkata, Delhi, Rio de Janeiro, Tokyo, Paris, New York, Cairo, Sydney.
- **City postcards**: finish a city to get its postcard (Album, near the bottom) and a big city chest.
- Note: generated levels 80 and up changed in this build (they now use the new kite types).

### Getting ready for Google Play (Phase 5)
Step-by-step guide: [docs/release/README.md](docs/release/README.md). Store texts and Play Console answers:
[docs/release/store-listing.md](docs/release/store-listing.md). Store pictures: the [store/](store/) folder.
New in the app: a fresh app icon, and **Settings → Privacy policy**.

### What to try in the current build (Phase 4: ads)
Test builds show only **Google's official test ads** (they say "Test Ad"). Tapping them is safe and earns no money.
Ads need an internet connection; without one the ad buttons simply don't appear and the game works as normal.
- **Privacy / consent**: in regions where the law requires it (for example the EU/UK), Google's consent form
  appears on first start. Settings → **Privacy options** lets you change your choice.
- **Rewarded ads** (always your choice, the button says exactly what you get):
  - **Hint** button when you have no free hints left → "Watch an ad: get 1 free hint" (or pay 600 coins)
  - "Out of hearts" screen → "Watch an ad: +1 heart" (once per attempt)
  - Level complete → "Watch an ad: double your coins"
  - After opening a chest → "Watch an ad to open a second chest of the same type"
  - Streak saver popup → "Watch an ad to keep my streak" (once a week)
  - At most 12 rewarded ads a day; the developer menu shows today's count.
- **Full-screen ad (interstitial)**: only when leaving the level-complete screen, from level 10, at most once every
  3 levels and 90 seconds apart. Never in the first 5 minutes of your very first session, never after a failed level,
  never after a level with a tutorial, never on the daily challenge.
- **Banner**: only at the bottom of the map and the shop, with a gap above it. Never during play or in popups.

### Earlier phases (still in the game)
Phase 2: stars, combos, coins, hint, undo, sounds, city map. Phase 3:
- **Daily rewards** (calendar button on the map): a reward every day for 7 days; day 7 is an Epic kite chest.
  Missing a day never resets it.
- **Streak flame** (top left of the map): finish at least 1 level a day to grow it. Milestones at 3, 7, 14, 30,
  60 and 100 days give a chest. If you miss one day, you can keep your streak once a week for 1,000 coins.
- **Chests**: a level chest every 5 new levels (the bar above the Play button), a star chest every 30 stars,
  and a big city chest when you finish a city. Tap the chest to open it and see the kites inside.
- **Kite album**: 60 kites in 10 sets. Duplicates turn into coins. After 10 chests without an Epic kite,
  the next chest always has one (the album shows the count). A complete set gives 5,000 coins and a new kite skin.
- **Shop**: kite skins and sky themes, for coins only. They only change how the game looks.
- **Daily challenge** (unlocks at level 13): one special puzzle a day, the same for everyone. Finish 20 in a month
  to win that month's trophy kite. The calendar shows your stars for each day.
- **Profile**: your stats, the trophy calendar and 35 achievements (each gives coins once).
- **New kite types**, each with a short animated tutorial the first time:
  - Level 12: **long kites** (2–3 cells; the whole kite needs a clear path)
  - Level 25: **tied kites** (fly together; both paths must be clear)
  - Level 40: **locked kites** (open only after the kite with the matching key has flown)
  - Level 60: **wind tiles** (a kite crossing one turns in the wind's direction)
- **Daily reminder**: after a few levels the game asks if you'd like one reminder a day (early evening,
  never at night). Turn it on or off in Settings.
- Note: generated levels (31 and up) changed in this build, because the generator now uses the new kite types.

### Developer menu (test builds only)
Go to **Settings** and tap the **Version** line **7 times**. You can jump to any level,
unlock levels, add coins, hints, undos and chests, pretend a new day started (to test daily rewards,
streak and the daily challenge), preview a festival, restart festival progress, show the kite tutorials again,
and reset all progress.

## Making your next app
The [playbook/](playbook/) folder is a reusable guide for building and launching new apps the same way
(process, ads, frosted-glass design, Google Play release, lessons learned). Start with [playbook/README.md](playbook/README.md).

## For developers
- Stack: TypeScript + Vite + Canvas 2D, packaged with Capacitor for Android.
- `npm test` checks every handcrafted level is solvable, and generates the first 2,000 levels to check
  they are all solvable and follow the difficulty curve.
- Every push to `main` (and to `claude/*` work branches) runs `.github/workflows/android-test-build.yml`,
  which builds the APK and replaces the **Latest test build** pre-release (tag `test-latest`).
- Play release: `.github/workflows/android-release.yml` (run by hand) builds the signed `.aab` with the upload key
  (`ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`) and publishes it as "Latest Play upload (AAB)".
  Release builds have no developer menu.
- Store art: `tools/store-art.html` draws the icon layers, Play icon and feature graphic from the game's kite art;
  screenshots are taken from the real game in a phone-sized browser. Privacy policy page: `docs/` (GitHub Pages).
- Festivals: `src/meta/events.ts` (dates, prizes, festival levels). Holi and Diwali dates are listed per year up to
  2030; add later years there. Cities: `src/cities.ts`, skylines drawn in `src/skylines.ts`.
- Ads: `src/ads.ts` (AdMob plugin, consent) and `src/meta/adRules.ts` (when ads may appear, unit-tested).
  Test builds always use Google's demo ad units and the sample AdMob app ID. Real IDs will only be passed to the
  release build (phase 5) from GitHub Secrets (`ADMOB_APP_ID`, `VITE_ADMOB_*`).
- Test APKs are signed with one fixed test key stored in GitHub Secrets
  (`ANDROID_TEST_KEYSTORE_BASE64`, `ANDROID_TEST_KEYSTORE_PASSWORD`, added once by the owner).
  Keystores are never committed. The release notes of each test build say which key signed it.
