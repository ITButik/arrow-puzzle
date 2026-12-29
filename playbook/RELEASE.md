# Releasing an app on Google Play (checklist)

Plan about **3 weeks** for a new app's first release; most of it is the 14-day closed test.
Play Console works in a phone browser ("Desktop site" mode helps), but a computer is easier.

---

## A. Before the first upload (per app)

- [ ] **Name checked** on Google Play (search it yourself). Title on Play: up to 30 characters. Under the icon on
      phones only about 12 characters show, so there's also a short name.
- [ ] **App ID fixed** (`com.itbutik.<appname>`). It can never change after the first upload.
- [ ] **Upload key** created, both secrets added, all key files backed up in 2 private places.
      (With Google Play App Signing, a lost upload key can be reset through Play support, but it takes days.
      A lost test key only means reinstalling the test app.)
- [ ] **Privacy policy page** live on the developer website: `https://itbutik.github.io/<app-name>/privacy-policy.html`.
      Developer name and contact email filled in. It must mention ads (AdMob), the advertising ID and the consent choice.
- [ ] **Store texts** (Claude writes them in `docs/release/store-listing.md`):
      short description (up to 80 characters) and full description (up to 4,000).
- [ ] **Store pictures** (Claude makes them in `store/`):
      - icon: 512 × 512 PNG
      - feature graphic: 1024 × 500
      - 4–8 phone screenshots
      - Pictures: no misleading text, no "best/#1" claims, no other apps' names.
- [ ] **Play file (AAB)**: GitHub → Actions → **Android release (Google Play)** → Run workflow → version `1.0.0`.

## B. Play Console setup (per app)

1. **Create app:** name, default language, App or Game, Free.
2. Dashboard → **Set up your app** forms. Typical answers for our apps:

| Form | Our answer |
|---|---|
| Privacy policy | The page address above |
| App access | All features available without login |
| Ads | **Yes**, the app contains ads |
| Content rating (questionnaire) | Answer honestly; our games usually get "Everyone" / 3+ / 7+ |
| Target audience | **13+ only** (avoids the stricter children's rules) |
| Data safety | Data is collected and shared **by the AdMob SDK** for advertising and analytics: device or other IDs, approximate location (from IP), app interactions, crash/diagnostics. Data is encrypted in transit. No account, so there's no "delete account" option; progress is only on the phone. Claude prepares the exact answers in `store-listing.md` |
| Advertising ID | **Yes**, used for advertising |
| Government, financial, health, news | No |

3. **Store listing:** paste the texts, upload the pictures, choose a category, and add the contact email.
   Under Store settings, set **Website** to `https://itbutik.github.io` (needed for app-ads.txt).

## C. Testing tracks (in this order)

1. **Internal testing** (up to 100 testers, available within minutes): upload the AAB. Keep **Google-managed app
   signing** (the recommended option). Add yourself, install from the opt-in link, and play everything once.
2. **Closed testing** (required for new personal accounts): **at least 12 testers opted in for 14 days in a row.**
   - Use your **Google Group tester list** (set up once, reused for every app).
   - Ask testers to install from the Play link and **open the app a few times** during the 14 days.
   - Keep shipping updates during the test; Google likes to see an app being improved.
3. **Apply for production:** Play Console asks a few questions about the test (what testers said, what you changed).
   Answer honestly and specifically.
4. **Production:** create a release. Use a **staged rollout** (for example 20%, then 100% after a few days without
   crashes).

## D. Every update

- [ ] Run the release workflow with a **higher version** (1.0.1 for fixes, 1.1.0 for new features). The build
      number goes up by itself.
- [ ] Test the matching test APK first ("installed build N, it works").
- [ ] Write short, friendly release notes ("New: 20 levels in Mumbai. Fixed: …").
- [ ] Check the **pre-launch report** in Play Console (automatic test on real devices) for crashes.

## E. Yearly and policy checks (Claude checks these at the start of each new app)

- **Target API level:** Google Play requires apps to target a recent Android version (API 36 for new apps and updates
  in 2026), raised every year around August.
- **16 KB memory pages:** builds must support them (already handled in our build setup).
- **Developer verification for apps installed outside Play:** Google is rolling this out from late 2026 in some
  countries, more widely later. If a test APK is ever blocked from installing, ask Claude to check the current rule
  and register the app and its test key in Play Console.
- **AdMob and consent rules** change from time to time; Claude rereads them when setting up ads.

## F. After launch

- Reply to reviews within a few days, politely, and fix what people report.
- Check **Android vitals** (crash and freeze rates). Google lowers the visibility of apps with high crash rates.
- Check AdMob and retention numbers (see [ADS.md](ADS.md#7-measure-and-tune-after-launch-every-12-weeks)).
- Plan a small update every 2–4 weeks: new content, seasonal events, fixes.
