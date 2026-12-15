// When ads may be shown. Pure rules (no ad SDK here) so they can be tested.
// Follows the brief: rewarded ads are always the player's choice and capped per day;
// interstitials only on the level-complete screen, from level 10, at most once every
// 3 levels and 90 seconds apart, never in the first 5 minutes of the first session,
// never after a failed level and never right after a tutorial.
import type { SaveData } from '../save';

export const REWARDED_DAILY_CAP = 12;
export const INTERSTITIAL_FROM_LEVEL = 10;
export const INTERSTITIAL_EVERY_LEVELS = 3;
export const INTERSTITIAL_MIN_GAP_MS = 90_000;
export const FIRST_SESSION_GRACE_MS = 5 * 60_000;

export type RewardedPlacement = 'hint' | 'heart' | 'double' | 'chest' | 'streak';

function rollDay(save: SaveData, today: number): void {
  if (save.ads.day !== today) {
    save.ads.day = today;
    save.ads.rewardedToday = 0;
  }
}

export function rewardedLeftToday(save: SaveData, today: number): number {
  rollDay(save, today);
  return Math.max(0, REWARDED_DAILY_CAP - save.ads.rewardedToday);
}

/** Call when a rewarded ad was shown (counts toward the daily cap). */
export function recordRewarded(save: SaveData, today: number): void {
  rollDay(save, today);
  save.ads.rewardedToday++;
}

/** Call once each time a regular level is completed. */
export function noteLevelCompleted(save: SaveData): void {
  save.ads.levelsSinceInterstitial++;
}

export interface InterstitialContext {
  level: number;
  /** The level was a daily challenge (no interstitials there). */
  daily: boolean;
  /** A tutorial was shown during this level. */
  tutorial: boolean;
  /** The player just watched a rewarded ad on this screen. */
  watchedRewarded: boolean;
  now: number;
  /** When this app session started (ms). */
  sessionStart: number;
}

export function interstitialAllowed(save: SaveData, ctx: InterstitialContext): boolean {
  if (ctx.daily || ctx.tutorial || ctx.watchedRewarded) return false;
  if (ctx.level < INTERSTITIAL_FROM_LEVEL) return false;
  if (save.ads.levelsSinceInterstitial < INTERSTITIAL_EVERY_LEVELS) return false;
  if (ctx.now - save.ads.lastInterstitial < INTERSTITIAL_MIN_GAP_MS) return false;
  if (save.ads.sessions <= 1 && ctx.now - save.ads.firstOpen < FIRST_SESSION_GRACE_MS) return false;
  return true;
}

export function recordInterstitial(save: SaveData, now: number): void {
  save.ads.lastInterstitial = now;
  save.ads.levelsSinceInterstitial = 0;
}
