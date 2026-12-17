import { describe, expect, it } from 'vitest';
import { openChest, PITY_LIMIT } from '../src/meta/chests';
import { KITES } from '../src/meta/catalog';
import { CALENDAR, CHALLENGE_REWARD, canSaveStreak, challengePlayable, claimCalendar, recordChallenge, recordPlay, TROPHY_GOAL, useStreakSaver, visibleStreak } from '../src/meta/daily';
import { afterWin } from '../src/meta/progress';
import { checkAchievements, ACHIEVEMENTS } from '../src/meta/achievements';
import { firstDayOfMonth } from '../src/meta/days';
import { SAVE_VERSION, defaultSave, migrate } from '../src/save';
import { makeRng } from '../src/game/rng';

describe('catalogue', () => {
  it('has at least 60 collectible kites with unique ids', () => {
    expect(KITES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(KITES.map((k) => k.id)).size).toBe(KITES.length);
  });
  it('has at least 30 achievements', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
  });
});

describe('chests', () => {
  it('give kites and coins; duplicates become coins', () => {
    const s = defaultSave();
    const coins = s.coins;
    const res = openChest('level', s, makeRng(1));
    expect(res.cards.length).toBe(2);
    expect(s.coins).toBe(coins + res.coins);
    const total = Object.values(s.collection).reduce((a, b) => a + b, 0);
    expect(total).toBe(2);
  });

  it(`guarantee an Epic after ${PITY_LIMIT} chests without one`, () => {
    const s = defaultSave();
    s.chestsSinceEpic = PITY_LIMIT;
    const res = openChest('level', s, () => 0.99); // worst luck
    expect(res.cards.some((c) => c.kite.rarity === 'epic' || c.kite.rarity === 'legendary')).toBe(true);
    expect(s.chestsSinceEpic).toBe(0);
  });

  it('never go longer than the limit without an Epic', () => {
    const s = defaultSave();
    const rand = makeRng(7);
    let since = 0;
    for (let i = 0; i < 300; i++) {
      const res = openChest('level', s, rand);
      since = res.cards.some((c) => c.kite.rarity === 'epic' || c.kite.rarity === 'legendary') ? 0 : since + 1;
      expect(since).toBeLessThanOrEqual(PITY_LIMIT);
    }
  });
});

describe('daily calendar', () => {
  it('gives one reward per day and restarts after day 7', () => {
    const s = defaultSave();
    for (let d = 0; d < 7; d++) {
      expect(claimCalendar(s, 100 + d)).toBe(CALENDAR[d]);
      expect(claimCalendar(s, 100 + d)).toBeNull();
    }
    expect(s.chests).toContain('epic');
    expect(s.calendar.next).toBe(0);
  });
  it('does not reset when a day is missed', () => {
    const s = defaultSave();
    claimCalendar(s, 100);
    claimCalendar(s, 105);
    expect(s.calendar.next).toBe(2);
  });
});

describe('streak', () => {
  it('counts consecutive days and gives milestone chests', () => {
    const s = defaultSave();
    expect(recordPlay(s, 10)).toBeNull();
    recordPlay(s, 10); // same day: no change
    recordPlay(s, 11);
    expect(recordPlay(s, 12)).toBe(3);
    expect(s.streak.count).toBe(3);
    expect(s.chests).toContain('streak');
  });
  it('can be saved once a week after missing exactly one day', () => {
    const s = defaultSave();
    recordPlay(s, 10);
    recordPlay(s, 11);
    expect(visibleStreak(s, 13)).toBe(0);
    expect(canSaveStreak(s, 13)).toBe(true);
    useStreakSaver(s, 13);
    recordPlay(s, 13);
    expect(s.streak.count).toBe(3);
    // Missing again within the week cannot be saved.
    expect(canSaveStreak(s, 15)).toBe(false);
  });
});

describe('daily challenge', () => {
  it('earns the monthly trophy after 20 challenges in a month', () => {
    const s = defaultSave();
    const first = firstDayOfMonth('2026-12');
    let trophy: string | null = null;
    for (let i = 0; i < TROPHY_GOAL; i++) trophy = recordChallenge(s, first + i) ?? trophy;
    expect(trophy).toBe('2026-12');
    expect(recordChallenge(s, first)).toBeNull(); // same day twice gives nothing
  });
  it('keeps the last 7 days playable (today and the 6 days before), never future days', () => {
    const t = 20000;
    expect(challengePlayable(t, t)).toBe(true);
    expect(challengePlayable(t - 6, t)).toBe(true);
    expect(challengePlayable(t - 7, t)).toBe(false);
    expect(challengePlayable(t + 1, t)).toBe(false);
  });
  it('a missed day played later pays once and counts for its own month', () => {
    const s = defaultSave();
    const lastOfNov = firstDayOfMonth('2026-12') - 1;
    const coins = s.coins;
    recordChallenge(s, lastOfNov);
    expect(s.coins).toBe(coins + CHALLENGE_REWARD);
    recordChallenge(s, lastOfNov); // replay: no second reward
    expect(s.coins).toBe(coins + CHALLENGE_REWARD);
    expect(s.challengeDays).toEqual([lastOfNov]);
  });
});

describe('progress after a win', () => {
  it('fills the level chest bar and gives a chest every 5 new levels', () => {
    const s = defaultSave();
    let chests = 0;
    for (let i = 0; i < 10; i++) chests += afterWin(s, { firstClear: true, kind: 'normal', kites: 5, today: 50 }).chestsEarned.filter((c) => c === 'level').length;
    expect(chests).toBe(2);
  });
  it('gives the city chest when Jaipur is finished', () => {
    const s = defaultSave();
    s.unlockedLevel = 21;
    const out = afterWin(s, { firstClear: true, kind: 'spike', kites: 30, today: 50 });
    expect(out.chestsEarned).toContain('city');
    expect(s.stats.flameLevels).toBe(1);
  });
  it('unlocks achievements once and pays their coins', () => {
    const s = defaultSave();
    s.stats.kitesReleased = 150;
    const coins = s.coins;
    const a = checkAchievements(s);
    expect(a.map((x) => x.id)).toContain('kites-100');
    expect(s.coins).toBeGreaterThan(coins);
    expect(checkAchievements(s).length).toBe(0);
  });
});

describe('save version 3', () => {
  it('upgrades a version 2 save, keeping progress and adding a welcome chest', () => {
    const v2 = { version: 2, unlockedLevel: 30, currentLevel: 30, coins: 900, hints: 1, undos: 2, stars: { 1: 3, 2: 2 }, settings: { sound: false, music: true, haptics: true }, giftShown: true };
    const s = migrate(v2);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.coins).toBe(9000); // coins were multiplied by 10 in save version 6
    expect(s.settings.sound).toBe(false);
    expect(s.chests).toEqual(['level']);
    expect(s.tutorials).toContain('long');
    expect(s.tutorials).toContain('tied');
    expect(s.skin).toBe('classic');
  });
});
