import { notificationsCopy as copy } from '@/content/notifications';
import {
  describeDays,
  describeSchedule,
} from '@/features/notifications/scheduleSummary';
import { DEFAULT_PREFS } from '@/features/notifications/notificationPrefs';

describe('describeDays', () => {
  it.each([
    [[2], 'Mon'],
    [[2, 4], 'Mon and Wed'],
    [[2, 4, 6], 'Mon, Wed and Fri'],
    [[1, 2, 3, 4, 5, 6, 7], copy.summaryEveryDay],
  ] as const)('%p reads as %s', (days, expected) => {
    expect(describeDays(days)).toBe(expected);
  });
});

describe('describeSchedule', () => {
  it('says when reminders are off', () => {
    expect(describeSchedule(DEFAULT_PREFS)).toBe(copy.summaryOff);
  });

  it('says when reminders are on with no days', () => {
    expect(
      describeSchedule({ ...DEFAULT_PREFS, enabled: true, weekdays: [] }),
    ).toBe(copy.summaryNoDays);
  });

  it('gives the days and the time', () => {
    expect(
      describeSchedule({
        enabled: true,
        time: { hour: 19, minute: 0 },
        weekdays: [1, 7],
      }),
    ).toBe('Sun and Sat at 7:00 PM');
  });
});
