import { describe, expect, it } from 'vitest';
import {
  FIRST_SESSION_GRACE_MS,
  INTERSTITIAL_MIN_GAP_MS,
  REWARDED_DAILY_CAP,
  interstitialAllowed,
  noteLevelCompleted,
  recordInterstitial,
  recordRewarded,
  rewardedLeftToday,
  type InterstitialContext,
} from '../src/meta/adRules';
import { SAVE_VERSION, defaultSave, migrate } from '../src/save';

const HOUR = 3_600_000;

function veteran() {
  const s = defaultSave();
  s.ads.firstOpen = 1_000;
  s.ads.sessions = 5;
  return s;
}

function ctx(over: Partial<InterstitialContext> = {}): InterstitialContext {
  return { level: 20, daily: false, tutorial: false, watchedRewarded: false, now: 10 * HOUR, sessionStart: 9 * HOUR, ...over };
}

describe('rewarded ad cap', () => {
  it('allows 12 rewarded ads a day, then resets the next day', () => {
    const s = veteran();
    for (let i = 0; i < REWARDED_DAILY_CAP; i++) {
      expect(rewardedLeftToday(s, 100)).toBeGreaterThan(0);
      recordRewarded(s, 100);
    }
    expect(rewardedLeftToday(s, 100)).toBe(0);
    expect(rewardedLeftToday(s, 101)).toBe(REWARDED_DAILY_CAP);
  });
});

describe('interstitial rules', () => {
  const ready = () => {
    const s = veteran();
    for (let i = 0; i < 3; i++) noteLevelCompleted(s);
    return s;
  };

  it('shows after 3 levels from level 10', () => {
    expect(interstitialAllowed(ready(), ctx())).toBe(true);
  });

  it('never before level 10', () => {
    expect(interstitialAllowed(ready(), ctx({ level: 9 }))).toBe(false);
  });

  it('at most once every 3 levels', () => {
    const s = ready();
    recordInterstitial(s, 10 * HOUR - HOUR);
    noteLevelCompleted(s);
    noteLevelCompleted(s);
    expect(interstitialAllowed(s, ctx())).toBe(false);
    noteLevelCompleted(s);
    expect(interstitialAllowed(s, ctx())).toBe(true);
  });

  it('at least 90 seconds apart', () => {
    const s = ready();
    s.ads.lastInterstitial = 10 * HOUR - INTERSTITIAL_MIN_GAP_MS + 1000;
    expect(interstitialAllowed(s, ctx())).toBe(false);
  });

  it('never in the first 5 minutes of the first session', () => {
    const s = ready();
    s.ads.sessions = 1;
    s.ads.firstOpen = 10 * HOUR - FIRST_SESSION_GRACE_MS + 1000;
    expect(interstitialAllowed(s, ctx())).toBe(false);
    s.ads.firstOpen = 10 * HOUR - FIRST_SESSION_GRACE_MS - 1000;
    expect(interstitialAllowed(s, ctx())).toBe(true);
  });

  it('never on daily challenges, after tutorials or right after a rewarded ad', () => {
    const s = ready();
    expect(interstitialAllowed(s, ctx({ daily: true }))).toBe(false);
    expect(interstitialAllowed(s, ctx({ tutorial: true }))).toBe(false);
    expect(interstitialAllowed(s, ctx({ watchedRewarded: true }))).toBe(false);
  });
});

describe('save migration', () => {
  it('adds ad bookkeeping to version 3 saves', () => {
    const v3 = { ...defaultSave(), version: 3 } as Record<string, unknown>;
    delete v3.ads;
    const s = migrate(v3);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.ads.rewardedToday).toBe(0);
    expect(s.ads.sessions).toBe(0);
  });
});
