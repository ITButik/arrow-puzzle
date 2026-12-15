// Stars, combo and coin rules (kept separate so they are easy to test and tune).
import type { LevelKind } from './generator';

export const HINT_COST = 60;
export const UNDO_COST = 40;
export const EXTRA_HEART_COST = 80;
/** Releases closer together than this build the combo. */
export const COMBO_WINDOW_MS = 1200;

/** 3 stars = no mistakes, 2 stars = 1 mistake, 1 star = completed. */
export function starsFor(mistakes: number): number {
  return mistakes <= 0 ? 3 : mistakes === 1 ? 2 : 1;
}

export interface CoinReward {
  base: number;
  starBonus: number;
  comboBonus: number;
  hardBonus: number;
  total: number;
}

/**
 * Coins for finishing a level. Replaying a finished level gives a smaller,
 * fixed reward so coins cannot be farmed, but combos still count.
 */
export function coinsFor(opts: { stars: number; kind: LevelKind; firstClear: boolean; comboBonus: number }): CoinReward {
  const comboBonus = Math.min(20, Math.max(0, opts.comboBonus));
  if (!opts.firstClear) {
    return { base: 5, starBonus: 0, comboBonus, hardBonus: 0, total: 5 + comboBonus };
  }
  const base = 10;
  const starBonus = opts.stars === 3 ? 10 : opts.stars === 2 ? 5 : 0;
  const hardBonus = opts.kind === 'spike' ? 20 : 0;
  return { base, starBonus, comboBonus, hardBonus, total: base + starBonus + comboBonus + hardBonus };
}

/** Bonus coins for one release at the given combo count (x3 and above pay 1 coin). */
export function comboCoin(combo: number): number {
  return combo >= 3 ? 1 : 0;
}
