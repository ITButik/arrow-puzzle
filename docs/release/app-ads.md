# app-ads.txt (for AdMob)

AdMob asks for an `app-ads.txt` file so advertisers can check that ads in your app are really sold by you.
Without it, ads still work, but AdMob shows a warning and some advertisers may bid less.

**What it needs:** a website **domain** that you list as "Website" in the Play Console store listing
(Store presence → Store settings → Contact details). The file must be at the **root** of that domain,
for example `https://example.com/app-ads.txt`. A sub-folder like `itbutik.github.io/arrow-puzzle/app-ads.txt` does **not** count.

**The file content** (AdMob shows the exact line for your account in AdMob → Apps → app-ads.txt):

```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

**Free option with GitHub:** create a public repository named exactly `itbutik.github.io`, add a file `app-ads.txt`
with the line above, and turn on GitHub Pages for it. Then use `https://itbutik.github.io` as the website in the
Play listing. Claude can set this up for you when your AdMob publisher ID (`pub-…`) exists.

**Own domain:** if you own a domain, put `app-ads.txt` at its root and use that domain as the website.

AdMob checks the file within about 24 hours after the Play listing is live.
