// Copy for the shared controls in src/components (issue #175). Covered by
// tests/copy.test.ts. Anything specific to one screen stays in that screen's
// own content module and is passed in as a prop.
export const commonCopy = {
  // DateField
  dateLabel: 'When was this?',
  /** For forms that start on today; not for editing an earlier entry. */
  dateHintToday: 'Today is already chosen. Pick another day if you like.',
  dateToday: 'Today',
  dateYesterday: 'Yesterday',
  dateAnotherDay: 'Another day',
  datePreviousMonth: 'Previous month',
  dateNextMonth: 'Next month',

  // ConfirmPanel
  cancel: 'Cancel',

  // LoadingRegion
  loading: 'Loading',

  // Calendar names, in the order JavaScript counts them.
  weekdays: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
} as const;
