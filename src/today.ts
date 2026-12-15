// "Today" as a day number. The developer menu can shift it to test daily features.
import { dayNumberOf } from './meta/days';
import { save } from './save';

export function today(): number {
  return dayNumberOf(new Date()) + save.dayOffset;
}
