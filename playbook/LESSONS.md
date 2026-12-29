# Lessons from Kite Escape Puzzle

What happened during development and testing, and the rule that came out of it. Claude: treat each rule as a
requirement for new apps.

## Name, identity, keys
| What happened | Rule for next time |
|---|---|
| "Kite Rush" turned out to be taken on Google Play after the whole app was built with that name | Check the name on Google Play **before Phase 1** (Step 0) |
| A variant of a taken name ("Kite Rush: Puzzle") was suggested | Don't use "taken name + extra word": Play can reject it and the other developer can complain. Pick a clearly different name |
| The app ID had to change from `…kiterush` to `…kiteescape`, so the owner had to uninstall and start over | Fix the app ID in Step 0, together with the name |
| The first test build used a temporary key, so build 2 couldn't install over build 1 | Create the fixed test key **before** the first build, and add its secrets on day 1 |
| Internal file names and the download link still say "kite-rush" | Fine (players never see them), but for new apps use the final name from the start |

## Build pipeline
| What happened | Rule |
|---|---|
| One build failed because a download server limited requests (a dependency was resolved by "any version in a range") | Pin exact dependency versions in the Android build; never use version ranges |
| The owner can only test through APKs | Every push builds an APK; the link never changes; the build number is shown on the main screen and in Settings |

Also keep (worked well): build artifacts kept for 3 days at most; the release page holds just the newest test APK;
Claude watches every build to the end and fixes failures **before** saying "ready".

## Look and feel (owner feedback)
| Feedback | Rule |
|---|---|
| "Buttons look very solid and opaque" | Use the frosted-glass theme by default (DESIGN.md) |
| "Pop-up is more transparent, hard to read" | Popups are nearly solid (97%), and the background behind them is darkened |
| "Board should be a bit less transparent, but not like the popup" | Big content areas are about 85–90% solid |
| Small icons on the side looked flat | Side and icon buttons get glass plus a soft coloured glow |
| Several rounds of design options | Always show **mockups on the real app** first; build only after approval |
| "117 at the top doesn't look good" (an unexplained number) | Never show a bare number: say what it means or show it as a goal ("26/30 to a chest") |
| "Focus on how much I earn, not the total" | Result screens show **earned** as the big number, with chips for where it came from |
| "Remove the words 'coins earned', it's self-explanatory" | Prefer icons and numbers over labels when the meaning is obvious |
| "Coin rewards look very small" | Use big, satisfying numbers (100s and 1,000s); scale prices together so nothing changes in difficulty |
| Long button texts broke onto 2 lines | Keep button labels to one line |

## Usability (owner feedback)
| Feedback | Rule |
|---|---|
| "Every popup should have a close button or close when tapping outside" | X on every popup; the back button works too; simple popups close with a tap outside (DESIGN.md) |
| "No way to skip or close the chest opening" | Every animation longer than about 1 second can be skipped with a tap |
| "Add confirmation before buying" | Confirm every shop purchase, showing the price and the balance after |
| "Play daily puzzles of the last 7 days / replay solved ones / open a puzzle by tapping a date" | Daily content: the last 7 days are playable, missed days still give rewards, finished ones can be replayed for fun, and dates are tappable |
| Game coin counter behind the popup didn't update | Every counter on screen updates at the same moment the value changes |

## Ads
| What happened | Rule |
|---|---|
| While testing "tap to skip" on the chest, a tap landed on the ad button that had just appeared | Ad buttons ignore taps for 0.7 s after they appear |
| "Double your coins" was unclear when other coins were also shown | Ad buttons state the exact reward ("+350 more coins"); after the ad, show "×2" only when it really doubled |
| — | All ad limits live in one tested file, so tuning is a one-line change |

## Working with the owner
- Explain every change in plain words: what changed, how to test it, and what's still open.
- Give a short checklist with every build.
- Keep a list of the owner's open decisions, and repeat it until each one is answered (merge, app ID, …).
- When the owner says "it works — merge into main", merge, watch the main build, and confirm.
- Things only the owner can do (accounts, secrets, payments, name searches) go in a clear "your tasks" list.
- Private data (email, name) goes only where the owner asked (for example the privacy policy), never in code
  comments or outside requests.
