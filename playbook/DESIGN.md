# Design: frosted glass look and "super easy to use"

## 1. The default look: Frosted Glass

Every new app starts with the frosted-glass theme from Kite Escape: soft see-through glass controls over a bright
sky gradient, colourful glossy buttons and nearly solid popups.

![Frosted glass theme preview](theme/preview.png)

- **Theme file:** [theme/glass-theme.css](theme/glass-theme.css). Import it once and use its class names.
- **Preview page:** [theme/preview.html](theme/preview.html) shows every component.
- **Per-app colours:** change only the "Brand" variables at the top of the file (`--brand-1/2/3`, `--go-1/2`, `--sky`).
  Keep the ad button violet in every app, so players always recognise "this button shows an ad".

### Colour roles (same meaning in every app)
| Button | Class | Used for |
|---|---|---|
| Orange to pink (brand) | `.btn` | The main action on a screen: Play, Start, Buy |
| Teal to blue | `.btn.go` | Next, Continue, Confirm, Claim |
| Violet | `.btn.ad` | **Only** "Watch an ad: …" buttons |
| White | `.btn.secondary` | Later, Cancel, Home, Map |
| Glass | `.pill`, `.icon-btn`, `.panel` | Counters (coins, stars), small icon buttons, info panels |

### Glass rules (learned from feedback)
- **Popups are nearly solid (about 97%).** Half see-through popups were hard to read; the owner asked for them to be more solid.
- **Big content areas** (game board, lists) are mostly solid (around 85–90%), with a hint of glass.
- **Small controls** (pills, icon buttons) are the most see-through.
- The background behind a popup is **darkened**, so the popup stands out.
- **Slow phones:** blur is costly. The app measures its frame speed during the first minute of use; if frames are slow,
  it adds `lite` to `<body>`, which keeps the colours but turns the blur off. The developer menu can toggle it.
  (Kite Escape: `src/perf.ts`.)

---

## 2. Super easy to use: the rules

### First 60 seconds
1. **No sign-in, no account, no permission requests at start.** The app opens straight into something useful or fun.
2. **Splash or loading under 2 seconds.** Everything is bundled in the app; nothing is downloaded.
3. **Teach by doing, not by reading:** one short screen per new idea, with a tiny animation and at most one sentence.
   Show a tutorial once, when the feature first appears, never all at the start.
4. **Welcome gift** on first open (Kite Escape: 3 hints, 3 undos, 2,000 coins), so new users try the tools.
5. Ask for **notification permission later**, politely, after the user has enjoyed the app (Kite Escape: after a few levels),
   and accept "Not now" without asking again soon.

### Every screen
- **One main action, and it's the biggest button**, near the bottom where thumbs reach.
- Touch targets are **at least 48 px**; main buttons 56–68 px tall.
- **Three taps or fewer** from opening the app to the main action.
- Button labels are **verbs and say exactly what happens**: "Next level", "Buy 8,000", "Watch an ad: +350 coins".
  Keep them on **one line** (shorten the words or use the `.price` style).
- **Numbers use thousands separators:** 12,500 not 12500.
- Respect the **notch, status bar and bottom gesture bar** (safe areas). Nothing important touches the edges.
- Text: at least 15 px for body text, high contrast on glass, simple English (easy to translate later; **no text inside pictures**).

### Popups
- **Every popup has an X** in the top-right corner.
- **The phone's back button** closes the popup (it does the same as the X).
- **Simple popups also close with a tap outside** (pause, info, tips, offers).
- **Important result popups close only with their X or buttons** (level complete, failed, purchase), so a stray tap
  can't skip rewards.
- Closing never loses anything: it does what "Later / Not now / Resume" would do.
- **Popups never stack.** One at a time; queue the rest (achievements are short messages at the bottom instead).
- Long animations (chest opening, celebrations) are **skippable with a tap**.

### Money and rewards (in-game coins)
- **Confirm before buying** anything in the shop: "Buy Sunset? Costs 8,000 coins. You have 28,590, so you'll have
  20,590 left."
- On result screens, **show what was earned, not the total** ("+350" big, with chips saying where it came from).
  The total balance lives in the top bar.
- **Generous-feeling numbers:** rewards of 100s and 1,000s feel better than 10s (Kite Escape multiplied everything ×10;
  prices went up too, so nothing changed in difficulty).
- **Always show the next goal:** small progress chips ("26/30 stars to a chest", "4/5 levels to a chest").

### Feel ("juice")
- Every tap answers within 0.1 s: a small press animation, a sound and a light vibration.
- Success feels great: sparkles, counting-up numbers, a happy sound. Mistakes are gentle: a shake, never a harsh buzz.
- **Separate switches** in Settings for sound effects, music and vibration.
- Respect Android's **"Remove animations"** setting (the theme file already does).

### Standard screens every app has
| Screen | Must include |
|---|---|
| Home | The main action, coins/progress in a glass top bar, the daily reward, small badges for new things |
| Settings | Sound, music, vibration, notifications, **Privacy options** (ads consent), privacy policy link, version + build number |
| Developer menu (test builds only, tap the version 7 times) | Jump to any level/stage, add coins, reset progress, simulate a new day, ad counters, blur toggle |

---

## 3. Performance and size (cheap phones matter)

- **60 frames per second** on a low-end Android phone; test on the cheapest phone you can borrow.
- **Fully offline.** Fonts, sounds and pictures are bundled (the theme uses the phone's own font, so nothing downloads).
- **Small APK:** compress sounds, draw simple art in code or SVG where possible, no huge libraries.
- Save progress **after every important action**, so closing the app never loses anything.
- **Versioned save file with upgrades** (Kite Escape: `src/save.ts`, `migrate()`). New versions must read old saves.

---

## 4. Design process

1. For any visible change, **Claude shows mockups first** (2–4 options, drawn on the real app) and waits for your choice.
2. You pick one, or ask to mix options ("A buttons with popup 3").
3. Claude builds it, checks it in a phone-sized browser (normal and small phones), then makes a test build.
4. You check it on your phone and reply with a screenshot if anything's off.
