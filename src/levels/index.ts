import type { LevelData } from '../game/board';
import { generateLevel, levelKind, type LevelKind } from '../game/generator';
import data from './levels.json';

/** Handcrafted levels 1–30. Level number N is HANDCRAFTED[N - 1]. */
export const HANDCRAFTED: LevelData[] = data.levels as LevelData[];

/** Highest level number the game offers (generated levels are endless in practice). */
export const MAX_LEVEL = 9999;

/** The board for level n: handcrafted for the first 30, generated (same for everyone) after that. */
export function getLevel(n: number): LevelData {
  return n <= HANDCRAFTED.length ? HANDCRAFTED[n - 1] : generateLevel(n);
}

export { levelKind, type LevelKind };
