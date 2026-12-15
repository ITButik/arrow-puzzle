// AdMob: consent (UMP), rewarded ads, interstitials and the banner.
// Test builds always use Google's official demo ad units, so taps never count as real traffic.
// Real ad unit IDs can only come from the build environment (GitHub Secrets) for the release build.
import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { IS_TEST_BUILD } from './build-info';

/** Google's official demo ad units for Android. */
const TEST_IDS = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
};

const env = import.meta.env;
const useTestAds = IS_TEST_BUILD || !env.VITE_ADMOB_REWARDED_ID;
const IDS = useTestAds
  ? TEST_IDS
  : {
      banner: env.VITE_ADMOB_BANNER_ID ?? '',
      interstitial: env.VITE_ADMOB_INTERSTITIAL_ID ?? '',
      rewarded: env.VITE_ADMOB_REWARDED_ID ?? '',
    };

const native = Capacitor.isNativePlatform();

type Listener = () => void;

class Ads {
  /** Ads may be requested (consent given or not needed, SDK started). */
  ready = false;
  rewardedLoaded = false;
  interstitialLoaded = false;
  privacyOptionsRequired = false;
  bannerHeight = 0;
  private bannerWanted = false;
  private bannerShown = false;
  private loadingRewarded = false;
  private loadingInterstitial = false;
  private listeners: Listener[] = [];
  /** Browser preview only: pretend ads exist so the buttons can be checked. */
  private fake = !native && IS_TEST_BUILD;

  onChange(fn: Listener): void {
    this.listeners.push(fn);
  }

  private changed(): void {
    for (const fn of this.listeners) fn();
  }

  /** Ask for consent where the law requires it, then start the ad SDK. Never throws. */
  async init(): Promise<void> {
    if (this.fake) {
      this.ready = this.rewardedLoaded = this.interstitialLoaded = true;
      this.changed();
      return;
    }
    if (!native) return;
    try {
      await this.listen();
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }
      this.privacyOptionsRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      if (!info.canRequestAds) {
        this.changed();
        return;
      }
      await AdMob.initialize({
        tagForChildDirectedTreatment: false,
        maxAdContentRating: MaxAdContentRating.ParentalGuidance,
      });
      this.ready = true;
      this.loadRewarded();
      this.loadInterstitial();
      if (this.bannerWanted) void this.showBanner();
    } catch {
      // No ads (offline, blocked, no Play Services): the game simply carries on without them.
    }
    this.changed();
  }

  private async listen(): Promise<void> {
    await AdMob.addListener(RewardAdPluginEvents.Loaded, () => {
      this.rewardedLoaded = true;
      this.loadingRewarded = false;
      this.changed();
    });
    await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
      this.rewardedLoaded = false;
      this.loadingRewarded = false;
      this.changed();
      window.setTimeout(() => this.loadRewarded(), 45_000);
    });
    await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
      this.interstitialLoaded = true;
      this.loadingInterstitial = false;
    });
    await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
      this.interstitialLoaded = false;
      this.loadingInterstitial = false;
      window.setTimeout(() => this.loadInterstitial(), 60_000);
    });
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => {
      this.bannerHeight = this.bannerWanted ? size.height : 0;
      document.documentElement.style.setProperty('--banner-h', `${this.bannerHeight}px`);
    });
  }

  private loadRewarded(): void {
    if (!this.ready || this.fake || this.rewardedLoaded || this.loadingRewarded) return;
    this.loadingRewarded = true;
    AdMob.prepareRewardVideoAd({ adId: IDS.rewarded, isTesting: useTestAds }).catch(() => {
      this.loadingRewarded = false;
    });
  }

  private loadInterstitial(): void {
    if (!this.ready || this.fake || this.interstitialLoaded || this.loadingInterstitial) return;
    this.loadingInterstitial = true;
    AdMob.prepareInterstitial({ adId: IDS.interstitial, isTesting: useTestAds }).catch(() => {
      this.loadingInterstitial = false;
    });
  }

  get rewardedAvailable(): boolean {
    return this.ready && this.rewardedLoaded;
  }

  /**
   * Show a rewarded ad. Resolves true only if the player earned the reward
   * (the reward callback fired), false if they closed it early or it failed.
   */
  async showRewarded(): Promise<boolean> {
    if (!this.rewardedAvailable) return false;
    if (this.fake) return fakeAd('Test rewarded ad');
    this.rewardedLoaded = false;
    this.changed();
    try {
      await this.hideBannerForFullscreen();
      await AdMob.showRewardVideoAd();
      return true;
    } catch {
      return false;
    } finally {
      this.loadRewarded();
      this.restoreBanner();
    }
  }

  /** Show an interstitial if one is loaded. Resolves when it is closed (or immediately). */
  async showInterstitial(): Promise<boolean> {
    if (!this.ready || !this.interstitialLoaded) return false;
    if (this.fake) {
      await fakeAd('Test interstitial ad');
      return true;
    }
    this.interstitialLoaded = false;
    try {
      await this.hideBannerForFullscreen();
      await AdMob.showInterstitial();
      // showInterstitial resolves when the ad opens; wait until it is closed.
      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          void h1.then((h) => h.remove());
          void h2.then((h) => h.remove());
          resolve();
        };
        const h1 = AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish);
        const h2 = AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish);
        window.setTimeout(finish, 120_000);
      });
      return true;
    } catch {
      return false;
    } finally {
      this.loadInterstitial();
      this.restoreBanner();
    }
  }

  // ----- Banner (map and shop screens only) -----

  setBanner(wanted: boolean): void {
    if (wanted === this.bannerWanted) return;
    this.bannerWanted = wanted;
    if (wanted) void this.showBanner();
    else void this.hideBanner();
  }

  private async showBanner(): Promise<void> {
    if (!this.ready || this.fake || !native) return;
    try {
      if (this.bannerShown) await AdMob.resumeBanner();
      else
        await AdMob.showBanner({
          adId: IDS.banner,
          adSize: BannerAdSize.ADAPTIVE_BANNER,
          position: BannerAdPosition.BOTTOM_CENTER,
          margin: 0,
          isTesting: useTestAds,
        });
      this.bannerShown = true;
    } catch {
      /* no banner, no problem */
    }
  }

  private async hideBanner(): Promise<void> {
    document.documentElement.style.setProperty('--banner-h', '0px');
    this.bannerHeight = 0;
    if (!this.bannerShown || !native) return;
    try {
      await AdMob.hideBanner();
    } catch {
      /* ignore */
    }
  }

  private async hideBannerForFullscreen(): Promise<void> {
    if (this.bannerWanted && this.bannerShown) await this.hideBanner();
  }

  private restoreBanner(): void {
    if (this.bannerWanted) void this.showBanner();
  }

  async showPrivacyOptions(): Promise<boolean> {
    if (!native) return false;
    try {
      await AdMob.showPrivacyOptionsForm();
      return true;
    } catch {
      return false;
    }
  }
}

/** Browser preview of a full-screen ad (test builds in a browser only). */
function fakeAd(label: string): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'fake-ad';
    el.textContent = label;
    document.body.appendChild(el);
    window.setTimeout(() => {
      el.remove();
      resolve(true);
    }, 900);
  });
}

export const ads = new Ads();
