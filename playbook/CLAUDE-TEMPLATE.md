# <APP NAME> — Project Brief

<!--
Template for a new app. Claude: copy this to CLAUDE.md in the new repository, replace every <…>,
delete sections that don't apply, and show the owner the result before Phase 1.
The playbook (playbook/ folder) is part of this brief: follow ADS.md, DESIGN.md, LESSONS.md and RELEASE.md.
-->

## About the owner
The project owner does **not** write code. All code is written by Claude Code (on the web). The owner's **only** way of
testing is to download the APK built by GitHub Actions, install it on an Android phone, use it, and give feedback in
plain language. There is no local computer setup and no browser preview. So:
- Explain every change in simple, non-technical words (what changed, how to test it, what's still open).
- Keep a short "How to test" section in README.md up to date.
- Prefer small, working steps over big rewrites. Every commit leaves the app working.
- For any visible design change, show mockups (on the real app) first and build only after approval.
- Never commit secrets (keystore files, passwords, real ad IDs). Use GitHub Secrets.
- Keep a list of the owner's open decisions and manual tasks, and repeat it until each is done.

## The app in one line
<What the user does, and why it's fun or useful, in one or two sentences.>

- **Name on Google Play:** <Full Name> (checked by the owner on Google Play on <date>)
- **Name under the icon:** <Short Name> (about 12 characters max)
- **App ID:** `com.itbutik.<appname>`. **Never change it.**
- **Type:** <Game / Tool / Quiz / …>, free with ads
- **Audience:** general audience, 13+. Not designed for children.
- **Language:** English UI, no text inside pictures (so it can be translated later)

## Core loop
<The one action the user repeats, in 3–5 bullet points: what they see, what they tap, what happens, how they progress.>

## Progression and rewards
- Currency: <coins / gems / none>. Use big, satisfying numbers (100s and 1,000s).
- Welcome gift on first open: <…>
- Small goals always visible: <for example daily goal, chest bar, streak>
- <Daily reward / streak / achievements / collection: pick what fits the app>
- All rewards are in-app only. No real-money rewards of any kind. Nothing random is ever sold for real money.

## Look and feel
- Use the **Frosted Glass theme**: `playbook/theme/glass-theme.css`. Brand colours for this app:
  `--brand-1: <#…>`, `--brand-2: <#…>`, `--brand-3: <#…>`, sky: <description>.
- Follow `playbook/DESIGN.md` completely (popups, back button, confirmations, one-line labels, safe areas, lite mode).
- Feel: <sounds, haptics and animations that fit this app>.

## Ads
Follow `playbook/ADS.md` exactly (test IDs until the owner says otherwise, UMP consent, the annoyance budget, the
placement table for <games / non-game apps>, 12 rewarded ads per day, interstitial limits, banner only on <screens>).
Rewarded placements for this app:
- <placement>: "<exact button text>"
- <placement>: "<exact button text>"

## Fair-play rules
- The app is never secretly made harder or worse to push ads or purchases. Hints and help are always honest.
- No timer that blocks using the app. The core action is always free to retry or repeat.
- Notifications: ask politely, after the user enjoyed the app; at most 1 per day; none between 10 pm and 8 am local
  time; easy to turn off in Settings.
- Works fully offline, with no account.

## Tech stack
- **TypeScript + Vite**, HTML5 Canvas 2D or plain HTML/CSS (no heavy engine)
- **Capacitor** for Android; **@capacitor-community/admob** (ads + UMP consent);
  **@capacitor/preferences** (save), **@capacitor/haptics**, **@capacitor/local-notifications** (if used),
  **@capacitor/app** (back button)
- **Vitest** for tests
- Target the API level Google Play currently requires (API 36 in 2026); support 16 KB page sizes; pin exact versions
  of Android dependencies (no version ranges)
- 60 fps on low-end phones, small APK, fully offline

**Reuse from `ITButik/arrow-puzzle`** (public; copy and adapt, don't reinvent):
| File | What it gives |
|---|---|
| `.github/workflows/android-test-build.yml` | Test APK on every push, "Latest test build" pre-release, fixed test key |
| `.github/workflows/android-release.yml` | Signed Play AAB, test or real ads switch |
| `android/` signing setup in `android/app/build.gradle`, `android/gradle.properties` | Signing from secrets, version code from the build number, pinned versions |
| `src/ads.ts`, `src/meta/adRules.ts`, `tests/ads.test.ts` | Ads, consent and all ad limits |
| `src/save.ts` | Versioned save with `migrate()` |
| `src/perf.ts` | Automatic "lite" (no blur) mode on slow phones |
| `src/haptics.ts`, `src/audio.ts`, `src/notifications.ts` | Vibration, sounds/music with separate switches, polite daily reminder |
| `src/build-info.ts` + the developer menu code in `src/main.ts` | Build number on screen, hidden developer menu |
| `docs/privacy-policy.html`, `docs/release/store-listing.md` | Privacy policy and store text templates (move the policy to the shared developer website) |

## Screens
1. Splash (fast)
2. Home: main action, top bar (coins/progress), daily reward, <…>
3. <Main screen>: <…>
4. Result: earned amount big, chips for where it came from, goal chips, "Next"
5. <Other screens>
6. Settings: sound, music, vibration, notifications, Privacy options, privacy policy link, version + build number
7. Developer menu (test builds only; tap the version 7 times): jump ahead, add coins, reset, new day, ad counters, blur toggle

## Data and save
Save locally with @capacitor/preferences, in a versioned format with migration. Save after every important action.
No account in v1.

## Builds and testing (APK only)
- Every push to `main` (and to Claude's work branch) builds a **test APK**, published as the GitHub pre-release
  "Latest test build" (tag `test-latest`, replaced on every build), file `<appname>-test.apk`.
  Show the build number and date in Settings and in a corner of the home screen.
- Sign test APKs with **one fixed test keystore** stored in GitHub Secrets, created before the first build.
- Signed **release AAB** for Google Play with a separate upload key (secrets), built by a manual workflow.
- Keep Actions artifacts for 3 days at most. Watch every build to the end; if it fails, read the log, fix it and push
  again before telling the owner it's ready.
- Claude works on its own branch; it merges into `main` only when the owner says "installed build N, it works — merge
  into main".
- Automated tests for the core rules and everything with numbers (rewards, ad limits, save upgrades<, level
  solvability>).

## Phases (one at a time; finish, test, then ask the owner)
0. **Name and ID** (done before this file): name checked, app ID fixed.
1. **Core** as an APK: the main screen and core loop, saving, Capacitor Android project, test keystore, GitHub Actions
   test build, developer menu, frosted-glass theme basics.
2. **Feel and content:** <content>, animations, sounds, vibration, result screen, coins.
3. **Coming back:** <daily reward, streak, goals, achievements, collection, shop>, notifications.
4. **Ads:** AdMob test ads and UMP consent, exactly as in `playbook/ADS.md`.
5. **Release prep:** release AAB, app icon, privacy policy on the developer website, app-ads.txt, store texts,
   screenshots, data safety answers (`playbook/RELEASE.md`).
6. **After launch:** updates from reviews and numbers, events, more content.

At the end of each phase, summarise what was done in simple words and give the owner a short test checklist.
