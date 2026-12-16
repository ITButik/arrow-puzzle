// Daily reminder notifications: at most one per day, in the early evening (never at night),
// only after the player said yes, and easy to turn off in Settings.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { SaveData } from './save';

const REMINDER_HOUR = 18;
const REMINDER_MINUTE = 30;
const DAYS_AHEAD = 3;
const IDS = [101, 102, 103];

const native = Capacitor.isNativePlatform();

/** Ask the phone for permission. Returns true if allowed. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!native) return true;
  try {
    const status = await LocalNotifications.requestPermissions();
    return status.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Replace the scheduled reminders with fresh ones for the next few days.
 * Call when the app starts, after a level is played and when settings change.
 */
export async function scheduleReminders(save: SaveData, playedToday: boolean): Promise<void> {
  if (!native) return;
  try {
    await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) });
    if (!save.notify.enabled) return;
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    const now = new Date();
    const notifications = [];
    let slot = 0;
    for (let d = 0; d <= DAYS_AHEAD && slot < IDS.length; d++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, REMINDER_HOUR, REMINDER_MINUTE);
      if (at.getTime() <= now.getTime() + 60_000) continue; // already past today
      if (d === 0 && playedToday) continue; // already played today: no need to remind
      const streak = save.streak.count;
      const body =
        streak >= 2
          ? `Your ${streak}-day streak flame is waiting. One quick puzzle keeps it burning!`
          : "Today's daily challenge is ready. Come and fly some kites!";
      notifications.push({
        id: IDS[slot++],
        title: 'Kite Escape Puzzle',
        body,
        schedule: { at, allowWhileIdle: false },
        isExactNotification: false,
      });
    }
    if (notifications.length) await LocalNotifications.schedule({ notifications });
  } catch {
    // Notifications are a nice extra; never let them break the game.
  }
}

export async function cancelReminders(): Promise<void> {
  if (!native) return;
  try {
    await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) });
  } catch {
    /* ignore */
  }
}
