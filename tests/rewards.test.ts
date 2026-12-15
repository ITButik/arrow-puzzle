import { describe, expect, it } from 'vitest';
import { coinsFor, starsFor } from '../src/game/rewards';
import { migrate, START_GIFT, SAVE_VERSION, defaultSave } from '../src/save';

describe('stars and coins', () => {
  it('gives 3/2/1 stars for 0/1/2+ mistakes', () => {
    expect(starsFor(0)).toBe(3);
    expect(starsFor(1)).toBe(2);
    expect(starsFor(2)).toBe(1);
  });

  it('pays more for 3 stars, hard levels and combos', () => {
    const plain = coinsFor({ stars: 1, kind: 'normal', firstClear: true, comboBonus: 0 }).total;
    expect(coinsFor({ stars: 3, kind: 'normal', firstClear: true, comboBonus: 0 }).total).toBeGreaterThan(plain);
    expect(coinsFor({ stars: 1, kind: 'spike', firstClear: true, comboBonus: 0 }).total).toBeGreaterThan(plain);
    expect(coinsFor({ stars: 1, kind: 'normal', firstClear: true, comboBonus: 5 }).total).toBe(plain + 5);
  });

  it('replays give a small reward', () => {
    expect(coinsFor({ stars: 3, kind: 'spike', firstClear: false, comboBonus: 0 }).total).toBe(5);
  });
});

describe('save migration', () => {
  it('new players get the start gift', () => {
    const s = defaultSave();
    expect(s.coins).toBe(START_GIFT.coins);
    expect(s.hints).toBe(3);
    expect(s.undos).toBe(3);
  });

  it('upgrades a version 1 save without losing progress', () => {
    const s = migrate({ version: 1, unlockedLevel: 8, currentLevel: 8, coins: 500, dayOffset: 2, stats: { kitesReleased: 40, levelsCompleted: 7 } });
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.unlockedLevel).toBe(8);
    expect(s.coins).toBe(700);
    expect(s.hints).toBe(3);
    expect(s.stars[7]).toBe(1);
    expect(s.stars[8]).toBeUndefined();
    expect(s.stats.kitesReleased).toBe(40);
    expect(s.settings.music).toBe(true);
  });

  it('keeps a version 2 save as it is', () => {
    const v2 = { ...defaultSave(), coins: 12, hints: 0, stars: { 1: 3 } };
    const s = migrate(JSON.parse(JSON.stringify(v2)));
    expect(s.coins).toBe(12);
    expect(s.hints).toBe(0);
    expect(s.stars[1]).toBe(3);
  });

  it('survives a broken save', () => {
    expect(migrate('nonsense').unlockedLevel).toBe(1);
    expect(migrate(null).coins).toBe(START_GIFT.coins);
  });
});
