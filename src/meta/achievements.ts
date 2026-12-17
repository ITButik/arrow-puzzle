// Achievements: each gives coins once and a badge in the profile.
import { KITES } from './catalog';
import { totalStarsOf, type SaveData } from '../save';

export type BadgeIcon = 'kite' | 'level' | 'star' | 'combo' | 'city' | 'flame' | 'chest' | 'album' | 'trophy' | 'coin' | 'tool' | 'shop';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  reward: number;
  icon: BadgeIcon;
  done: (s: SaveData) => boolean;
}

const owned = (s: SaveData) => KITES.filter((k) => (s.collection[k.id] ?? 0) > 0).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'kites-100', name: 'First Breeze', description: 'Release 100 kites', reward: 500, icon: 'kite', done: (s) => s.stats.kitesReleased >= 100 },
  { id: 'kites-1000', name: 'Kite Runner', description: 'Release 1,000 kites', reward: 1500, icon: 'kite', done: (s) => s.stats.kitesReleased >= 1000 },
  { id: 'kites-10000', name: 'Sky Filler', description: 'Release 10,000 kites', reward: 5000, icon: 'kite', done: (s) => s.stats.kitesReleased >= 10000 },
  { id: 'levels-10', name: 'Getting Started', description: 'Complete 10 levels', reward: 500, icon: 'level', done: (s) => s.stats.levelsCompleted >= 10 },
  { id: 'levels-50', name: 'Rooftop Regular', description: 'Complete 50 levels', reward: 1500, icon: 'level', done: (s) => s.stats.levelsCompleted >= 50 },
  { id: 'levels-100', name: 'Hundred Skies', description: 'Complete 100 levels', reward: 3000, icon: 'level', done: (s) => s.stats.levelsCompleted >= 100 },
  { id: 'levels-250', name: 'Kite Master', description: 'Complete 250 levels', reward: 6000, icon: 'level', done: (s) => s.stats.levelsCompleted >= 250 },
  { id: 'perfect-10', name: 'Flawless Ten', description: '10 three-star levels in a row', reward: 2000, icon: 'star', done: (s) => s.stats.bestThreeStarStreak >= 10 },
  { id: 'perfect-25', name: 'Untouchable', description: '25 three-star levels in a row', reward: 5000, icon: 'star', done: (s) => s.stats.bestThreeStarStreak >= 25 },
  { id: 'stars-30', name: 'Starry Eyed', description: 'Collect 30 stars', reward: 500, icon: 'star', done: (s) => totalStarsOf(s) >= 30 },
  { id: 'stars-150', name: 'Star Gazer', description: 'Collect 150 stars', reward: 2000, icon: 'star', done: (s) => totalStarsOf(s) >= 150 },
  { id: 'stars-500', name: 'Constellation', description: 'Collect 500 stars', reward: 5000, icon: 'star', done: (s) => totalStarsOf(s) >= 500 },
  { id: 'combo-5', name: 'Whoosh!', description: 'Reach a x5 combo', reward: 500, icon: 'combo', done: (s) => s.stats.bestCombo >= 5 },
  { id: 'combo-10', name: 'Whirlwind', description: 'Reach a x10 combo', reward: 1500, icon: 'combo', done: (s) => s.stats.bestCombo >= 10 },
  { id: 'combo-15', name: 'Hurricane', description: 'Reach a x15 combo', reward: 3000, icon: 'combo', done: (s) => s.stats.bestCombo >= 15 },
  { id: 'city-jaipur', name: 'Pink City', description: 'Finish Jaipur', reward: 2000, icon: 'city', done: (s) => s.unlockedLevel > 20 },
  { id: 'city-ahmedabad', name: 'Kite Capital', description: 'Finish Ahmedabad', reward: 3000, icon: 'city', done: (s) => s.unlockedLevel > 40 },
  { id: 'flame-1', name: 'Feel the Heat', description: 'Clear a flame level', reward: 500, icon: 'flame', done: (s) => s.stats.flameLevels >= 1 },
  { id: 'flame-10', name: 'Fire Walker', description: 'Clear 10 flame levels', reward: 2500, icon: 'flame', done: (s) => s.stats.flameLevels >= 10 },
  { id: 'streak-3', name: 'Spark', description: 'Reach a 3-day streak', reward: 500, icon: 'flame', done: (s) => s.streak.best >= 3 },
  { id: 'streak-7', name: 'Week of Wind', description: 'Reach a 7-day streak', reward: 1500, icon: 'flame', done: (s) => s.streak.best >= 7 },
  { id: 'streak-30', name: 'Eternal Flame', description: 'Reach a 30-day streak', reward: 5000, icon: 'flame', done: (s) => s.streak.best >= 30 },
  { id: 'chests-1', name: 'Treasure!', description: 'Open your first chest', reward: 250, icon: 'chest', done: (s) => s.stats.chestsOpened >= 1 },
  { id: 'chests-25', name: 'Treasure Hunter', description: 'Open 25 chests', reward: 2000, icon: 'chest', done: (s) => s.stats.chestsOpened >= 25 },
  { id: 'album-10', name: 'Collector', description: 'Collect 10 different kites', reward: 1000, icon: 'album', done: (s) => owned(s) >= 10 },
  { id: 'album-30', name: 'Curator', description: 'Collect 30 different kites', reward: 3000, icon: 'album', done: (s) => owned(s) >= 30 },
  { id: 'album-all', name: 'Complete Album', description: `Collect all ${KITES.length} kites`, reward: 10000, icon: 'album', done: (s) => owned(s) >= KITES.length },
  { id: 'set-1', name: 'Full Set', description: 'Complete a kite set', reward: 1000, icon: 'album', done: (s) => s.setsClaimed.length >= 1 },
  { id: 'challenge-1', name: 'Daily Flyer', description: 'Complete a daily challenge', reward: 500, icon: 'trophy', done: (s) => s.stats.challengesDone >= 1 },
  { id: 'challenge-10', name: 'Challenger', description: 'Complete 10 daily challenges', reward: 2000, icon: 'trophy', done: (s) => s.stats.challengesDone >= 10 },
  { id: 'trophy-1', name: 'Monthly Champion', description: 'Win a monthly trophy kite', reward: 4000, icon: 'trophy', done: (s) => s.trophies.length >= 1 },
  { id: 'coins-5000', name: 'Piggy Bank', description: 'Earn 50,000 coins in total', reward: 2000, icon: 'coin', done: (s) => s.stats.coinsEarned >= 50000 },
  { id: 'tools-hint', name: 'Bright Idea', description: 'Use a hint', reward: 200, icon: 'tool', done: (s) => s.stats.hintsUsed >= 1 },
  { id: 'big-board', name: 'Crowded Sky', description: 'Clear a level with 50 or more kites', reward: 1500, icon: 'kite', done: (s) => s.stats.biggestBoard >= 50 },
  { id: 'shop-1', name: 'New Look', description: 'Buy something in the shop', reward: 500, icon: 'shop', done: (s) => s.stats.itemsBought >= 1 },
];

/** Unlock any achievements that are now done. Gives their coins and returns them. */
export function checkAchievements(save: SaveData): Achievement[] {
  const fresh: Achievement[] = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements.includes(a.id) || !a.done(save)) continue;
    save.achievements.push(a.id);
    save.coins += a.reward;
    save.stats.coinsEarned += a.reward;
    fresh.push(a);
  }
  return fresh;
}
