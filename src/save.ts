// Saved progress. Stored on the phone with @capacitor/preferences.
// The format has a version number so future updates can migrate old saves safely.
import { Preferences } from '@capacitor/preferences';

const SAVE_KEY = 'kiterush.save';
export const SAVE_VERSION = 6;

/** Start-of-game gift so new players can try the tools. */
export const START_GIFT = { coins: 2000, hints: 3, undos: 3 };

export interface Settings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
}

export type ChestType = 'level' | 'star' | 'city' | 'epic' | 'streak';

export interface SaveData {
  version: number;
  /** Highest level the player may play (levels below it are completed). */
  unlockedLevel: number;
  /** Level the "Play" button opens. */
  currentLevel: number;
  coins: number;
  hints: number;
  undos: number;
  /** Best stars per level number (1–3). */
  stars: Record<string, number>;
  settings: Settings;
  /** The welcome gift popup has been shown. */
  giftShown: boolean;
  /** Developer menu: pretend this many extra days have passed. */
  dayOffset: number;
  stats: {
    kitesReleased: number;
    levelsCompleted: number;
    bestCombo: number;
    threeStarStreak: number;
    bestThreeStarStreak: number;
    hintsUsed: number;
    undosUsed: number;
    coinsEarned: number;
    flameLevels: number;
    chestsOpened: number;
    challengesDone: number;
    itemsBought: number;
    biggestBoard: number;
  };
  // ----- Version 3: retention features -----
  /** Collected kites: kite id -> how many copies were found. */
  collection: Record<string, number>;
  /** Chests waiting to be opened. */
  chests: ChestType[];
  /** Levels completed toward the next level chest (0–4). */
  chestBar: number;
  /** Star chests already given (one per 30 stars). */
  starChestsGiven: number;
  /** Cities whose big chest was given. */
  cityChests: string[];
  /** Chests opened since the last Epic (or better) kite. */
  chestsSinceEpic: number;
  /** Kite sets whose completion reward was claimed. */
  setsClaimed: string[];
  skins: string[];
  skin: string;
  skies: string[];
  sky: string;
  /** 7-day reward calendar. */
  calendar: { next: number; lastClaim: number };
  /** Daily streak flame. Days are day numbers (see meta/days.ts). */
  streak: { count: number; best: number; lastDay: number; saverDay: number; milestones: number[] };
  /** Day numbers on which the daily challenge was completed. */
  challengeDays: number[];
  /** Monthly trophy kites earned, e.g. "2026-12". */
  trophies: string[];
  /** Unlocked achievement ids. */
  achievements: string[];
  /** Tutorials already shown. */
  tutorials: string[];
  notify: { asked: boolean; enabled: boolean };
  // ----- Version 4: ads -----
  ads: {
    /** Day number the counter below belongs to. */
    day: number;
    rewardedToday: number;
    /** Time (ms) of the last interstitial. */
    lastInterstitial: number;
    levelsSinceInterstitial: number;
    /** Time (ms) the game was first opened (0 = not yet). */
    firstOpen: number;
    /** How many times the app was started. */
    sessions: number;
  };
  // ----- Version 5: festivals -----
  /** Festival progress by festival id (e.g. "uttarayan-2027"): levels done, milestones claimed. */
  events: Record<string, { done: number; claimed: number }>;
  /** Developer menu: preview this festival now ('' = follow the calendar). */
  devEvent: string;
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    unlockedLevel: 1,
    currentLevel: 1,
    coins: START_GIFT.coins,
    hints: START_GIFT.hints,
    undos: START_GIFT.undos,
    stars: {},
    settings: { sound: true, music: true, haptics: true },
    giftShown: false,
    dayOffset: 0,
    stats: {
      kitesReleased: 0,
      levelsCompleted: 0,
      bestCombo: 0,
      threeStarStreak: 0,
      bestThreeStarStreak: 0,
      hintsUsed: 0,
      undosUsed: 0,
      coinsEarned: 0,
      flameLevels: 0,
      chestsOpened: 0,
      challengesDone: 0,
      itemsBought: 0,
      biggestBoard: 0,
    },
    collection: {},
    chests: [],
    chestBar: 0,
    starChestsGiven: 0,
    cityChests: [],
    chestsSinceEpic: 0,
    setsClaimed: [],
    skins: ['classic'],
    skin: 'classic',
    skies: ['city'],
    sky: 'city',
    calendar: { next: 0, lastClaim: -1 },
    streak: { count: 0, best: 0, lastDay: -1, saverDay: -100, milestones: [] },
    challengeDays: [],
    trophies: [],
    achievements: [],
    tutorials: [],
    notify: { asked: false, enabled: false },
    ads: { day: -1, rewardedToday: 0, lastInterstitial: 0, levelsSinceInterstitial: 0, firstOpen: 0, sessions: 0 },
    events: {},
    devEvent: '',
  };
}

const int = (v: unknown, min: number, fallback: number): number => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(min, n) : fallback;
};

/** Bring any older save up to the current format. */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const old = raw as Partial<SaveData> & { version?: number };
  const version = Number(old.version) || 1;

  const save: SaveData = {
    ...base,
    ...old,
    settings: { ...base.settings, ...(old.settings ?? {}) },
    stats: { ...base.stats, ...(old.stats ?? {}) },
    stars: { ...(old.stars ?? {}) },
    collection: { ...(old.collection ?? {}) },
    calendar: { ...base.calendar, ...(old.calendar ?? {}) },
    streak: { ...base.streak, ...(old.streak ?? {}) },
    notify: { ...base.notify, ...(old.notify ?? {}) },
    ads: { ...base.ads, ...(old.ads ?? {}) },
    events: old.events && typeof old.events === 'object' ? { ...old.events } : {},
    devEvent: typeof old.devEvent === 'string' ? old.devEvent : '',
    version: SAVE_VERSION,
  };
  for (const key of ['chests', 'cityChests', 'setsClaimed', 'skins', 'skies', 'challengeDays', 'trophies', 'achievements', 'tutorials'] as const) {
    if (!Array.isArray(save[key])) (save as unknown as Record<string, unknown>)[key] = [...(base[key] as unknown[])];
  }
  if (!save.skins.includes('classic')) save.skins.unshift('classic');
  if (!save.skies.includes('city')) save.skies.unshift('city');

  if (version < 6) {
    // Version 6 multiplied every coin amount by 10. Old balances are
    // multiplied too, so players keep exactly the same buying power.
    save.coins = int(save.coins, 0, 0) * 10;
    save.stats.coinsEarned = int(save.stats.coinsEarned, 0, 0) * 10;
  }
  if (version < 2) {
    // Version 1 had no stars, hints or undos. Give the start gift and
    // 1 star for every level already completed.
    save.coins += START_GIFT.coins;
    save.hints = START_GIFT.hints;
    save.undos = START_GIFT.undos;
    save.giftShown = false;
    for (let n = 1; n < int(old.unlockedLevel, 1, 1); n++) save.stars[n] = 1;
  }
  if (version < 3) {
    // Version 3 added chests, the album and daily features. Players who already
    // passed the tutorial levels do not need those tutorials again.
    const unlocked = int(save.unlockedLevel, 1, 1);
    if (unlocked > 12) save.tutorials.push('long');
    if (unlocked > 25) save.tutorials.push('tied');
    // A welcome chest so the album is not empty.
    save.chests.push('level');
    // Star chests already "earned" by old stars are not given again in bulk.
    let stars = 0;
    for (const v of Object.values(save.stars)) stars += v;
    save.starChestsGiven = Math.floor(stars / 30);
  }

  save.unlockedLevel = int(save.unlockedLevel, 1, 1);
  save.currentLevel = int(save.currentLevel, 1, 1);
  save.coins = int(save.coins, 0, 0);
  save.hints = int(save.hints, 0, 0);
  save.undos = int(save.undos, 0, 0);
  save.dayOffset = int(save.dayOffset, 0, 0);
  return save;
}

export let save: SaveData = defaultSave();

export function totalStarsOf(s: SaveData): number {
  let sum = 0;
  for (const v of Object.values(s.stars)) sum += v;
  return sum;
}

export function totalStars(): number {
  return totalStarsOf(save);
}

export async function loadSave(): Promise<SaveData> {
  try {
    const { value } = await Preferences.get({ key: SAVE_KEY });
    save = migrate(value ? JSON.parse(value) : null);
  } catch {
    save = defaultSave();
  }
  return save;
}

let writing: Promise<void> = Promise.resolve();

export function persist(): Promise<void> {
  const snapshot = JSON.stringify(save);
  writing = writing
    .then(() => Preferences.set({ key: SAVE_KEY, value: snapshot }))
    .catch(() => undefined);
  return writing;
}

export async function resetSave(): Promise<void> {
  save = defaultSave();
  await persist();
}
