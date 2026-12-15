// Saved progress. Stored on the phone with @capacitor/preferences.
// The format has a version number so future updates can migrate old saves safely.
import { Preferences } from '@capacitor/preferences';

const SAVE_KEY = 'kiterush.save';
export const SAVE_VERSION = 2;

/** Start-of-game gift so new players can try the tools. */
export const START_GIFT = { coins: 200, hints: 3, undos: 3 };

export interface Settings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
}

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
  };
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
    stats: { kitesReleased: 0, levelsCompleted: 0, bestCombo: 0, threeStarStreak: 0, bestThreeStarStreak: 0 },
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
    version: SAVE_VERSION,
  };

  if (version < 2) {
    // Version 1 had no stars, hints or undos. Give the start gift and
    // 1 star for every level already completed.
    save.coins = int(old.coins, 0, 0) + START_GIFT.coins;
    save.hints = START_GIFT.hints;
    save.undos = START_GIFT.undos;
    save.giftShown = false;
    for (let n = 1; n < int(old.unlockedLevel, 1, 1); n++) save.stars[n] = 1;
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

export function totalStars(): number {
  let sum = 0;
  for (const v of Object.values(save.stars)) sum += v;
  return sum;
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
