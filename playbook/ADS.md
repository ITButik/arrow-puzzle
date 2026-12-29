# Ads: earn well without annoying players

**The goal:** steady ad revenue *and* good reviews. These pull in the same direction more than people expect:
revenue = (number of people who keep using the app) × (ads each person sees per day) × (what each ad pays).
An app that annoys people loses the first number fast, and that hurts far more than one ad fewer per session.

---

## 1. The three ad types, ranked

| Type | What it is | Earns | Annoys | How we use it |
|---|---|---|---|---|
| **Rewarded** | The player *chooses* to watch a ~30 s video in exchange for something | High per view | Almost never: it's their choice | **Main income.** Offer it at moments where the player really wants something |
| **Interstitial** | Full-screen ad the player didn't ask for | High per view | Yes, if too frequent | Only at natural breaks, with strict limits (below) |
| **Banner** | Small strip at the bottom | Low per view | A little | Only on menu-type screens, never where the main action happens |

We **don't** use app-open ads (ads when the app starts) or ads that pop up by surprise. If an app ever needs an
app-open ad (some utility apps), see section 6.

---

## 2. The "annoyance budget" (the rules that keep players happy)

**A player should never see an ad they didn't choose more often than about once every 3–5 minutes of use,
and almost none in their first session.**

Hard limits (Kite Escape uses exactly these; keep them in one settings file so they're easy to tune):

| Rule | Value |
|---|---|
| Rewarded ads per player per day (all placements together) | **12 max** |
| First interstitial | Not before level/task **10**, and never in the **first 5 minutes** of the very first session |
| Between interstitials | At least **3 levels/tasks** *and* at least **90 seconds** |
| After a rewarded ad on the same screen | **No interstitial** (they just gave you an ad) |
| After a failure / lost level | **Never** an interstitial |
| During or right after a tutorial | **Never** an ad |
| Daily challenge, festival or special levels | No interstitials |
| Banner | Only on home/map/menu and shop screens. **Never** on the main game or task screen |

---

## 3. Where ads go (default plans)

### For games (like Kite Escape)
| Placement | Type | Button text (be exact) |
|---|---|---|
| Out of hints | Rewarded | "Watch an ad: get 1 free hint" |
| Out of lives/hearts | Rewarded (once per attempt) | "Watch an ad: +1 heart" |
| Level complete | Rewarded (once per level) | "Watch an ad: +350 more coins" (show the real number) |
| Chest opened | Rewarded (once per chest) | "Watch an ad to open a second chest of the same type" |
| Missed a day (streak) | Rewarded (max once a week) | "Watch an ad to keep my streak" |
| Leaving the level-complete screen | Interstitial | none (only within the limits above) |
| Home/map and shop | Banner | none |

There must always be a **free or coin alternative** next to each rewarded ad (Retry is always free, hints can be
bought with coins). Ads are an extra, never a wall.

### For non-game apps (tools, trackers, calculators, quizzes…)
| Placement | Type | Notes |
|---|---|---|
| Unlock a premium feature for a while (for example "No limits for 1 hour", "Export without watermark") | Rewarded | The best earner for tools. The free version must still be useful |
| After a task is **finished** (saved, exported, quiz completed) | Interstitial | Same limits: not in the first 5 minutes, at least 3 finished tasks and 90 s apart |
| Lists, history, home screen | Banner, or a native ad in a list | One native ad per ~10 list items, clearly labelled "Ad" |
| While the user is typing, editing, measuring or reading a result | **None** | Never interrupt the actual job |

---

## 4. Never do this (AdMob and Google Play policy; breaking it can get the account banned)

- Never ask or encourage people to click ads, and never click your own real ads. Use test ads while testing.
- Never place an ad where it can be tapped by accident: not next to game controls, not where a button just was.
  After a reveal or animation, ignore taps for about **0.7 s** before an ad button becomes tappable.
  (Kite Escape had this exact bug: a skip-tap landed on an ad button that had just appeared.)
- Never show an interstitial when the app opens, while the app is loading, during play, or as the user leaves the app.
- Never cover content with a banner, and never let a banner overlap buttons.
- Never mislabel a reward. Give exactly what the button said, and only after the ad was fully watched
  (the "reward earned" signal from AdMob).
- Never give real-money rewards (cash, gift cards, recharges, crypto). Rewards stay inside the app.
- Never target children (set the audience to 13+ in Play Console). Children's apps have much stricter ad rules.
- Never hide ads in places users don't expect (lock screen, notifications, outside the app).

---

## 5. Technical rules for Claude (copy from Kite Escape)

Reuse these files from `ITButik/arrow-puzzle` as the starting point:
- `src/meta/adRules.ts`: all the limits above as plain, tested functions (no ad code in it).
- `src/ads.ts`: AdMob setup, consent, preloading, rewarded/interstitial/banner, failure handling.
- `tests/ads.test.ts`: tests for the limits.
- `.github/workflows/android-release.yml`: switches between test and real ad IDs.

Rules:
1. **Test builds always use Google's official test ad unit IDs.** Real IDs only come from GitHub Secrets in the
   release build, and only when the repository variable `USE_REAL_ADS` = `true`. Never commit real IDs.
2. **Consent first:** show Google's UMP consent form where required (EU/UK/Switzerland, and the US-states message if
   enabled in AdMob) before requesting ads. Settings has a **"Privacy options"** entry that reopens it.
3. AdMob settings: `tagForChildDirectedTreatment: false`, `maxAdContentRating: ParentalGuidance` (general 13+ audience).
4. **Preload** rewarded and interstitial ads. Retry after a failure with a delay (45–60 s). Never block the app waiting
   for an ad.
5. **No ad available, offline or blocked? Hide the button.** Never show a broken button, never break the flow.
6. Count a rewarded ad toward the daily cap when it starts. Give the reward only on the reward callback. If the ad
   wasn't finished, show a kind message: "The ad did not finish, so there is no reward this time."
7. Pause music and sounds during an ad, and hide the banner while a full-screen ad shows.
8. Keep all limits in **one file** of constants, so tuning ("ads feel too often") is a one-line change.
9. Developer menu (test builds only): shows how many rewarded ads were used today, and can reset it.

---

## 6. Optional extras (add only when there's a reason)

| Extra | When | Rule |
|---|---|---|
| **"Remove ads" purchase** (one-time, Google Play Billing) | Once the app has steady users; some players happily pay to remove ads | Removes interstitials and banners; keeps *optional* rewarded ads (players still like their rewards). Needs a Play payments profile |
| **App-open ad** | Only for utility apps people open many times a day | Never on the very first launch, at most once every 4 hours, only when returning after a long break, with a "Welcome back" loading screen |
| **Mediation / bidding** (AdMob → Mediation) | After you have steady traffic | Lets more ad networks compete for each slot, which raises what each ad pays. No code change for bidding partners in most cases |
| **Native ads** | List-based apps | Must look clearly like an ad ("Ad" label) and be easy to scroll past |
| **Remote tuning** (Firebase Remote Config) | When you want to change limits without an app update | Optional; adds a Firebase project and must be listed in the privacy policy |

---

## 7. Measure and tune (after launch, every 1–2 weeks)

| Where | Look at | What it tells you |
|---|---|---|
| Play Console → Statistics / Retention | How many players come back on day 1, day 7 and day 30 | If day-1 return is low, fix the first 5 minutes before adding ads |
| Play Console → Ratings & reviews | Mentions of "ads", "too many ads" | If people mention ads, reduce interstitials first (raise "every 3 levels" to 4 or 5) |
| AdMob → Reports | Earnings per placement, impressions per user, eCPM (pay per 1,000 views) | Which rewarded offers players like; move effort there |
| AdMob → Ad units | Match rate (how often an ad was actually available) | Low? Check app-ads.txt, consent message, and mediation |

**Rule of thumb when changing ads:** change one thing at a time, wait a week, compare.

---

## Switching to real ads

Do this only when the app is ready for real players.
1. **AdMob:** add the app (Android). After it's live on Play, link it to the store listing.
2. **Create ad units:** Banner, Interstitial, Rewarded (one of each per app).
3. **AdMob → Privacy & messaging:** create and publish the **European regulations (GDPR)** message. Optional but
   recommended: the **US state regulations** message.
4. **Add GitHub Secrets:** `ADMOB_APP_ID`, `ADMOB_BANNER_ID`, `ADMOB_INTERSTITIAL_ID`, `ADMOB_REWARDED_ID`.
5. **Add a GitHub variable:** `USE_REAL_ADS` = `true`. Then run the release workflow.
6. **Add your own phone as a test device** in AdMob (Settings → Test devices), so you never trigger real ads yourself.
7. **app-ads.txt:** send Claude your publisher ID (`pub-…`). The file goes on your developer website
   (`https://itbutik.github.io/app-ads.txt`), and that address must be the "Website" in each Play listing.
   One file covers all your apps.
8. Test APKs keep using test ads forever. Only the Play version shows real ads.
