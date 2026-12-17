// Daily features: 7-day reward calendar, daily streak flame and daily challenge.
import type { SaveData } from '../save';
import { firstDayOfMonth, monthKeyOf, daysInMonth } from './days';

// ---------- 7-day calendar ----------

export interface DayReward {
  coins?: number;
  hints?: number;
  undos?: number;
  chest?: 'epic';
  label: string;
}

export const CALENDAR: DayReward[] = [
  { coins: 500, label: '500 coins' },
  { hints: 1, label: '1 hint' },
  { coins: 1000, label: '1,000 coins' },
  { undos: 1, coins: 500, label: '1 undo + 500 coins' },
  { coins: 1500, label: '1,500 coins' },
  { hints: 2, undos: 1, label: '2 hints + 1 undo' },
  { chest: 'epic', label: 'Epic kite chest' },
];

export function calendarClaimable(save: SaveData, today: number): boolean {
  return save.calendar.lastClaim < today;
}

/** Claim today's calendar reward. Missing a day never resets the calendar. */
export function claimCalendar(save: SaveData, today: number): DayReward | null {
  if (!calendarClaimable(save, today)) return null;
  const reward = CALENDAR[save.calendar.next];
  if (reward.coins) {
    save.coins += reward.coins;
    save.stats.coinsEarned += reward.coins;
  }
  if (reward.hints) save.hints += reward.hints;
  if (reward.undos) save.undos += reward.undos;
  if (reward.chest) save.chests.push(reward.chest);
  save.calendar.next = (save.calendar.next + 1) % CALENDAR.length;
  save.calendar.lastClaim = today;
  return reward;
}

// ---------- Streak flame ----------

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];
export const STREAK_SAVER_COST = 1000;

/** Has the player completed a level today? */
export function playedToday(save: SaveData, today: number): boolean {
  return save.streak.lastDay === today;
}

/** The flame count to show (a missed day shows 0 unless the streak can still be saved). */
export function visibleStreak(save: SaveData, today: number): number {
  return save.streak.lastDay >= today - 1 ? save.streak.count : 0;
}

/**
 * Can the broken streak still be restored? Only if exactly one day was missed,
 * and the saver was not used in the last 7 days.
 */
export function canSaveStreak(save: SaveData, today: number): boolean {
  return save.streak.count >= 2 && save.streak.lastDay === today - 2 && save.streak.saverDay <= today - 7;
}

export function useStreakSaver(save: SaveData, today: number): void {
  save.streak.lastDay = today - 1;
  save.streak.saverDay = today;
}

/** Call when a broken streak cannot (or will not) be saved. */
export function resetBrokenStreak(save: SaveData, today: number): void {
  if (save.streak.lastDay < today - 1) save.streak.count = 0;
}

/** Record that a level was completed today. Returns a milestone reached today, if any. */
export function recordPlay(save: SaveData, today: number): number | null {
  const s = save.streak;
  if (s.lastDay === today) return null;
  s.count = s.lastDay === today - 1 ? s.count + 1 : 1;
  s.lastDay = today;
  s.best = Math.max(s.best, s.count);
  const milestone = STREAK_MILESTONES.find((m) => m === s.count && !s.milestones.includes(m)) ?? null;
  if (milestone) {
    s.milestones.push(milestone);
    save.chests.push(milestone >= 30 ? 'epic' : 'streak');
  }
  return milestone;
}

// ---------- Daily challenge ----------

/** The daily challenge opens once long kites are known. */
export const CHALLENGE_UNLOCK_LEVEL = 13;
export const CHALLENGE_REWARD = 750;
export const TROPHY_GOAL = 20;

export function challengeUnlocked(save: SaveData): boolean {
  return save.unlockedLevel >= CHALLENGE_UNLOCK_LEVEL;
}

/** Missed daily puzzles stay playable for a week: today and the 6 days before it. */
export const CHALLENGE_DAYS_BACK = 6;

export function challengePlayable(day: number, today: number): boolean {
  return day <= today && day >= today - CHALLENGE_DAYS_BACK;
}

export function challengeDone(save: SaveData, day: number): boolean {
  return save.challengeDays.includes(day);
}

export function challengesInMonth(save: SaveData, monthKey: string): number {
  const first = firstDayOfMonth(monthKey);
  const last = first + daysInMonth(monthKey) - 1;
  return save.challengeDays.filter((d) => d >= first && d <= last).length;
}

/** Record a completed challenge. Returns the month key if this earned the month's trophy. */
export function recordChallenge(save: SaveData, day: number): string | null {
  if (challengeDone(save, day)) return null;
  save.challengeDays.push(day);
  save.stats.challengesDone++;
  save.coins += CHALLENGE_REWARD;
  save.stats.coinsEarned += CHALLENGE_REWARD;
  const month = monthKeyOf(day);
  if (challengesInMonth(save, month) >= TROPHY_GOAL && !save.trophies.includes(month)) {
    save.trophies.push(month);
    return month;
  }
  return null;
}
