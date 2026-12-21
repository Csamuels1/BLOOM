import { notificationsCopy as copy } from '@/content/notifications';

import {
  ALL_WEEKDAYS,
  formatTime,
  type NotificationPrefs,
  type Weekday,
} from './notificationPrefs';

/** Short weekday labels (Sunday-first), keyed by the schedule model's weekday. */
export const WEEKDAY_LABELS: Record<Weekday, string> = {
  1: copy.daySunday,
  2: copy.dayMonday,
  3: copy.dayTuesday,
  4: copy.dayWednesday,
  5: copy.dayThursday,
  6: copy.dayFriday,
  7: copy.daySaturday,
};

/** "Mon", "Mon and Wed", "Mon, Wed and Fri", or "Every day". */
export function describeDays(weekdays: readonly Weekday[]): string {
  if (weekdays.length === ALL_WEEKDAYS.length) return copy.summaryEveryDay;
  const labels = weekdays.map((day) => WEEKDAY_LABELS[day]);
  if (labels.length <= 1) return labels.join('');
  return `${labels.slice(0, -1).join(', ')} ${copy.summaryAnd} ${labels[labels.length - 1]}`;
}

/**
 * A plain summary of when reminders arrive (issue #184, REM-2), such as
 * "Mon, Wed and Fri at 9:00 AM". Says so when reminders are off, or on with no
 * days, so nobody waits for a reminder that will never come.
 */
export function describeSchedule(prefs: NotificationPrefs): string {
  if (!prefs.enabled) return copy.summaryOff;
  if (prefs.weekdays.length === 0) return copy.summaryNoDays;
  return `${describeDays(prefs.weekdays)} ${copy.summaryAt} ${formatTime(prefs.time)}`;
}
