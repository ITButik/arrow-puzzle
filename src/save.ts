// Saved progress. Stored on the phone with @capacitor/preferences.
// The format has a version number so future updates can migrate old saves safely.
import { Preferences } from '@capacitor/preferences';

const SAVE_KEY = 'kiterush.save';
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  /** Highest level the player may play (levels below it are completed). */
  unlockedLevel: number;
  /** Level the "Play" button opens. */
  currentLevel: number;
  coins: number;
  /** Developer menu: pretend this many extra days have passed. */
  dayOffset: number;
  stats: { kitesReleased: number; levelsCompleted: number };
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    unlockedLevel: 1,
    currentLevel: 1,
    coins: 0,
    dayOffset: 0,
    stats: { kitesReleased: 0, levelsCompleted: 0 },
  };
}

/** Bring any older save up to the current format. */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const old = raw as Partial<SaveData>;
  // Version 1 is the first format; future versions add steps here, e.g. `if (v < 2) {...}`.
  const merged: SaveData = {
    ...base,
    ...old,
    stats: { ...base.stats, ...(old.stats ?? {}) },
    version: SAVE_VERSION,
  };
  merged.unlockedLevel = Math.max(1, Math.floor(Number(merged.unlockedLevel) || 1));
  merged.currentLevel = Math.max(1, Math.floor(Number(merged.currentLevel) || 1));
  merged.coins = Math.max(0, Math.floor(Number(merged.coins) || 0));
  return merged;
}

export let save: SaveData = defaultSave();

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
