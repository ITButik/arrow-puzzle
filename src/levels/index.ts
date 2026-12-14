import type { LevelData } from '../game/board';
import data from './levels.json';

/** Handcrafted levels. Level number N is LEVELS[N - 1]. */
export const LEVELS: LevelData[] = data.levels;
