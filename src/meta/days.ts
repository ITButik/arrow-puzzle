// Calendar days in the player's own time zone. A "day number" counts days since 1970,
// so "yesterday" is simply today - 1. The developer menu can shift days to test daily features.

export function dayNumberOf(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function dateOfDay(day: number): Date {
  const d = new Date(day * 86400000);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Month key like "2026-12" for a day number. */
export function monthKeyOf(day: number): string {
  const d = new Date(day * 86400000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Day number of the first day of a month. */
export function firstDayOfMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, 1) / 86400000);
}

export function formatDay(day: number): string {
  const d = new Date(day * 86400000);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
