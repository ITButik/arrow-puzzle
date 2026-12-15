// Bookkeeping after a level is won: chest bar, star and city chests, streak and achievements.
import { CITIES } from '../cities';
import type { LevelKind } from '../game/generator';
import { totalStarsOf, type ChestType, type SaveData } from '../save';
import { checkAchievements, type Achievement } from './achievements';
import { recordPlay } from './daily';

export const LEVELS_PER_LEVEL_CHEST = 5;
export const STARS_PER_STAR_CHEST = 30;

export interface WinOutcome {
  /** Progress of the level chest bar after this win (0..5, 5 = chest earned). */
  chestBar: number;
  chestsEarned: ChestType[];
  streakMilestone: number | null;
  achievements: Achievement[];
}

/** Give city chests for every finished city that has not had one yet. */
export function grantCityChests(save: SaveData): ChestType[] {
  const out: ChestType[] = [];
  for (const city of CITIES) {
    if (save.unlockedLevel > city.last && !save.cityChests.includes(city.id)) {
      save.cityChests.push(city.id);
      save.chests.push('city');
      out.push('city');
    }
  }
  return out;
}

/**
 * Call after the stars, coins and unlocked level are saved for a won level.
 * `firstClear` = the level was never completed before.
 */
export function afterWin(save: SaveData, opts: { firstClear: boolean; kind: LevelKind; kites: number; today: number }): WinOutcome {
  const chestsEarned: ChestType[] = [];
  if (opts.kind === 'spike' && opts.firstClear) save.stats.flameLevels++;
  save.stats.biggestBoard = Math.max(save.stats.biggestBoard, opts.kites);

  let chestBar = save.chestBar;
  if (opts.firstClear) {
    chestBar = save.chestBar + 1;
    if (chestBar >= LEVELS_PER_LEVEL_CHEST) {
      save.chests.push('level');
      chestsEarned.push('level');
      save.chestBar = 0;
    } else {
      save.chestBar = chestBar;
    }
  }

  const starChests = Math.floor(totalStarsOf(save) / STARS_PER_STAR_CHEST);
  while (save.starChestsGiven < starChests) {
    save.starChestsGiven++;
    save.chests.push('star');
    chestsEarned.push('star');
  }
  chestsEarned.push(...grantCityChests(save));
  const before = save.chests.length;
  const streakMilestone = recordPlay(save, opts.today);
  if (save.chests.length > before) chestsEarned.push(save.chests[save.chests.length - 1]);
  const achievements = checkAchievements(save);
  return { chestBar, chestsEarned, streakMilestone, achievements };
}
