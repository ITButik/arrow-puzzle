// Phone vibration feedback. The player can turn it off in Settings.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let enabled = true;
const native = Capacitor.isNativePlatform();

export function setHaptics(on: boolean): void {
  enabled = on;
}

function run(fn: () => Promise<void>): void {
  if (!enabled || !native) return;
  fn().catch(() => undefined);
}

export const haptics = {
  /** Light tap when a kite is released. */
  release: () => run(() => Haptics.impact({ style: ImpactStyle.Light })),
  /** Stronger buzz on a mistake. */
  mistake: () => run(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  /** Happy pattern when the level is complete. */
  success: () => run(() => Haptics.notification({ type: NotificationType.Success })),
  fail: () => run(() => Haptics.notification({ type: NotificationType.Error })),
  tick: () => run(() => Haptics.selectionChanged()),
};
