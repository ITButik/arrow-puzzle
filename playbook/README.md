# App Playbook: how we build and launch every app

This folder is a reusable guide for making ad-supported Android apps and games with Claude Code, without
setting everything up from scratch each time. It's based on what worked (and what needed fixing) while
building **Kite Escape Puzzle**.

| File | What it's for | Who reads it |
|---|---|---|
| **README.md** (this page) | The step-by-step process for a new app, the one-time setup, and the messages to send | You |
| [ADS.md](ADS.md) | How to earn from ads without annoying players: exact rules and limits | You + Claude |
| [DESIGN.md](DESIGN.md) | The default frosted-glass look and the "super easy to use" rules | You + Claude |
| [RELEASE.md](RELEASE.md) | Google Play checklist: store listing, forms, testing, launch, after launch | You |
| [LESSONS.md](LESSONS.md) | Things we learned the hard way on Kite Escape | You + Claude |
| [CLAUDE-TEMPLATE.md](CLAUDE-TEMPLATE.md) | The project brief to fill in for each new app (it becomes that app's `CLAUDE.md`) | Claude |
| [theme/](theme/) | The frosted-glass theme file, a preview page and a picture | Claude |

![Frosted glass theme preview](theme/preview.png)

---

## Part 1: One-time setup (do this once, use it for every app)

These are shared by all your apps. Most are already done for Kite Escape.

| # | What | Why | Status |
|---|---|---|---|
| 1 | **GitHub account** with the Claude GitHub app installed | Claude writes the code and builds the APKs there | Done |
| 2 | **Google Play developer account** (one-time fee, identity check) | Publishing | To do |
| 3 | **AdMob account** (admob.google.com), linked to the same Google account | Ad revenue for all apps | To do |
| 4 | **Developer website**: one free GitHub Pages site at `https://itbutik.github.io` | Holds `app-ads.txt` (needed for full ad revenue) and the privacy policy of every app | To do: ask Claude to set it up |
| 5 | **Tester group**: a Google Group with **at least 15 people** (friends, family, colleagues) who agree to install your test apps | New personal Play accounts must run a closed test with 12+ testers for 14 days **for every new app**. One group can be reused for all apps; 15 gives a margin if some drop out | To do |
| 6 | **Password manager** (or two private, safe places) | Backups of every app's signing keys. Losing one causes days of trouble (Google can reset an upload key, slowly) | Use for every app |
| 7 | Phone: **"Install unknown apps"** allowed for your browser | To install test APKs | Done |

> **Tip:** the developer website (item 4) means each app's code repository doesn't need its own website.
> Privacy policies for all apps live at `https://itbutik.github.io/<app-name>/privacy-policy.html`.

---

## Part 2: The process for every new app

Every app goes through the same 8 steps. You only test and give feedback; Claude does the rest.

### Step 0: Idea and name (1 session)
1. Write the idea in 2–3 sentences: what the player does, why it's fun or useful, who it's for.
2. Ask Claude for **5 name ideas and 3 app-ID options**.
3. **Search Google Play for each name yourself** (Claude can't search Google Play). Pick one nobody else uses.
4. Decide the **app ID** now, for example `com.itbutik.<appname>`. **It can never change after the first Play upload.**

### Step 1: Create the repository and start
1. On github.com create a new repository (for example `itbutik/<app-name>`). Public is simplest: unlimited free builds
   and a direct APK download link. (Private works too, but builds are limited to 2,000 minutes a month on the free
   plan, and you must be signed in to GitHub on your phone to download the APK.)
2. Start a new Claude Code session on that repository and paste the **starter message** below.

**Starter message (copy, fill in the idea, paste):**
```
Read the playbook in the public repository https://github.com/ITButik/arrow-puzzle (folder playbook/)
and copy that folder into this repository.
Then create CLAUDE.md for this new app from playbook/CLAUDE-TEMPLATE.md.
The app: <your 2–3 sentence idea>.
Name: <chosen name>. App ID: <com.itbutik.xxx>.
Fill in the brief, show me the phase plan, and wait for my OK before you start Phase 1.
```

### Step 2: Keys (once per app, about 5 minutes)
Claude creates two signing keys for the app and sends you the files:
- **Test key**: signs the test APKs, so each new build installs over the last one and keeps your progress.
- **Upload key**: signs the Google Play file.

You add them as **GitHub Secrets** (Claude gives exact names and steps) and **back up all files** in your password
manager. Use **new keys for each app**: then a lost or leaked key only affects one app.

### Step 3: Build in phases, with a test APK after each
Phases (Claude fills in the details for each app in its `CLAUDE.md`):

| Phase | What gets built | You test |
|---|---|---|
| 1. Core | The main screen and the one core action, saving, the build pipeline, the developer menu | Is the core fun or useful? |
| 2. Feel | Content, animations, sounds, vibration, polish, the frosted-glass look | Does it feel good? |
| 3. Keep coming back | Daily rewards, streaks, goals, collections, achievements, notifications | Is there a reason to return tomorrow? |
| 4. Ads | Test ads + consent, exactly as in [ADS.md](ADS.md) | Are ads fair and never in the way? |
| 5. Release prep | Play file, icon, privacy policy, store texts, screenshots | Final full play-through |
| 6. After launch | Updates based on reviews and numbers | Ongoing |

After every change, Claude makes a **test build**. The download link always stays the same, and the build number is
shown on the main screen and in Settings so you know which one you have.

### Step 4: Test like this (5–15 minutes per build)
1. Install the newest APK from the link Claude gives you.
2. Go through Claude's checklist for that build.
3. Also always check:
   - The phone's **back button** works on every screen and popup.
   - Close the app completely and reopen it: **progress is still there**.
   - **Airplane mode**: the app still works offline.
   - Nothing is hidden under the **notch or status bar**, or behind the bottom bar.
   - Text is easy to read and every button is easy to hit.
4. If something looks wrong, **send a screenshot** and say in plain words what you expected.
5. If you have one, try an **older or cheaper phone** too: that's where slowness shows up.

### Step 5: Give feedback with these messages
| You want | Send |
|---|---|
| Start the next phase | `Start phase 3` |
| Approve a tested build | `installed build 12, it works — merge into main` |
| See design options before anything changes | `give me options first, implement only after my approval` |
| Report a problem | screenshot + "this looks/feels wrong because…" |
| Undo a change | `go back to how it was in build 10` |
| Check what's left for you | `list all tasks pending for me to do manually` |
| Adjust numbers | `coin rewards feel too small` / `ads feel too often` |

### Step 6: Release on Google Play
Follow [RELEASE.md](RELEASE.md). Expect about **3 weeks** for the first release of a new app, because of the 14-day
closed test. Start the closed test as soon as the app is stable; you can keep improving it during those 14 days.

### Step 7: Turn on real ads
Only after the app is live (or in its closed test) and you're happy with it. Steps are in [ADS.md](ADS.md#switching-to-real-ads).

### Step 8: After launch (every 1–2 weeks)
- Read **reviews** in Play Console. Reply kindly and fix what people mention.
- Check **Android vitals** (crashes and freezes) in Play Console.
- Check **AdMob**: earnings, impressions per user, and which ad placement earns most.
- Ship small updates often. Each update is a new version number (1.0.1, 1.1.0, …).

---

## Part 3: Golden rules (short version)

1. **Fun or useful first, ads second.** Players who stay for weeks earn far more than players who leave after one
   annoying day.
2. **Rewarded ads are the main income.** The player chooses them and gets something they want. Forced ads are limited.
3. **Never put an ad between the player and what they're doing.** Ads appear only at natural breaks.
4. **Everything works offline and without an account.**
5. **One tap to start.** The main action is the biggest button on the screen.
6. **Every popup can be closed** with an X, the back button, or (for simple popups) a tap outside.
7. **Ask before spending** coins on shop items; never spend by surprise.
8. **Show progress everywhere**: a goal that's always close is what brings people back.
9. **Mockups before big visual changes.** It's cheaper to change a picture than code.
10. **Small steps:** every build must install and work. Never break the save.
