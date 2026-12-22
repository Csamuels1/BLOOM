// Voice-sensitive copy for optional cycle logging (issue #34). Covered by the
// prohibited-language test (tests/copy.test.ts once the supervisor wires in
// cycleCopy).
//
// SAFETY / VOICE (AGENTS.md, docs/BRAND_AND_COPY.md): BLOOM never diagnoses and
// never predicts. Cycle insights are ESTIMATES with explicit uncertainty — a
// rough guide, not medical advice, and never a certainty or a forecast stated as
// fact. When the dates are sparse or irregular we say so honestly rather than
// inventing a phase. All copy stays calm: no alarm, no verdicts, every error
// gentle and retryable, and nothing a person has typed is ever discarded.
export const cycleCopy = {
  // Screen header.
  title: 'Cycle notes',
  intro:
    'An optional, private place to note the day a period starts. Logging is entirely up to you, and anything here is a rough guide — not medical advice.',

  // Add / edit a start date.
  formAddTitle: 'Add a start date',
  formEditTitle: 'Edit this date',
  // Chosen with the shared DateField (issue #183, SYS-5). The add form also
  // shows the shared "Today is already chosen" hint.
  dateLabel: 'Period start date',
  saveAdd: 'Save date',
  saveEdit: 'Save changes',
  cancelEdit: 'Cancel',
  saving: 'Saving…',
  // Shown briefly after any successful save; the same neutral word every time (#153).
  savedConfirmation: 'Saved',

  // Validation — gentle, specific, never blaming.
  dateInvalid: 'Please choose a day.',
  dateFuture: 'Please choose today or an earlier day.',
  // A date can be noted only once; said before anything is sent (LOG-2).
  dateAlreadyNoted: 'That date is already in your notes.',

  // List.
  listTitle: 'Your dates',
  emptyTitle: 'No dates yet',
  emptyBody: 'When you note a start date, it will appear here.',
  // NEEDS CLINICAL REVIEW before production (issue #183, CYC-2): speaks to
  // postpartum cycles without implying anything is late or missing.
  emptyPostpartumBody:
    'After a birth, periods can take their own time to return, especially while breastfeeding. There is nothing you need to note until you want to.',
  editAction: 'Edit',
  // Spoken label for a compact row: "12 December. Edit."
  rowLabel: (date: string) => `${date}. Edit.`,
  showEarlier: 'Show earlier dates',
  deleteAction: 'Remove this date',
  deleteConfirmTitle: 'Remove this date?',
  deleteConfirmBody:
    'This takes the date out of your notes. You can add it again anytime.',
  deleteConfirm: 'Remove',
  deleteCancel: 'Keep it',

  // Insight framing — always an estimate, always uncertain.
  insightTitle: 'A rough estimate',
  insightDisclaimer:
    'This is an estimate based only on the dates you have logged. It is a rough guide, not medical advice, and not a prediction.',

  // Not enough data to estimate anything — said honestly.
  insufficientTitle: 'Not enough to estimate yet',
  insufficientBody:
    'With one date or none, there is not enough to estimate a pattern. Add a couple more start dates whenever you like, and a rough guide can appear here.',

  // Confidence notes, surfaced alongside any estimate.
  confidenceLow:
    'These dates vary quite a bit, so this estimate is especially rough.',
  confidenceModerate:
    'These dates have been fairly steady, though this is still only an estimate.',

  // Average length, phrased as an approximation.
  averageLengthLabel: 'Estimated average length',
  averageLengthValue: (days: number) => `around ${days} days`,

  // Estimated phase labels + soft, non-diagnostic descriptions.
  phaseMenstrualLabel: 'Around the start of your cycle',
  phaseMenstrualBody: 'Your most recent logged start was in the last few days.',
  phaseFollicularLabel: 'Early in your estimated cycle',
  phaseFollicularBody:
    'This is roughly the stretch after a period and before the middle of a cycle.',
  phaseOvulatoryLabel: 'Around the middle of your estimated cycle',
  phaseOvulatoryBody:
    'This is an approximate midpoint, which can shift from cycle to cycle.',
  phaseLutealLabel: 'Later in your estimated cycle',
  phaseLutealBody:
    'This is roughly the stretch before the next start might be expected.',
  phaseUncertainLabel: 'Hard to estimate right now',
  phaseUncertainBody:
    'It has been a while since your last logged start, so there is not enough recent data for even a rough guess. Adding a new start date can help.',

  // Estimated day within the cycle, phrased approximately.
  cycleDayValue: (day: number) => `about day ${day} of your estimated cycle`,

  // Disable flow — history is handled explicitly, never silently dropped.
  // The settings sit at the bottom of the page (CYC-1).
  trackingSectionTitle: 'Cycle notes settings',
  trackingOnBody:
    'Cycle notes are on. You can turn them off at any time and decide what happens to the dates you have saved.',
  trackingOffBody:
    'Cycle notes are off. You can turn them back on whenever you like.',
  turnOffAction: 'Turn off cycle notes',
  turnOnAction: 'Turn on cycle notes',
  disablePromptTitle: 'Turn off cycle notes?',
  disablePromptBody:
    'Before turning this off, choose what to do with the dates you have saved. Nothing is removed unless you ask for it.',
  disableKeepHistory: 'Turn off and keep my dates',
  disableDeleteHistory: 'Turn off and delete my dates',
  disableCancel: 'Never mind',
  disableKeepNote:
    'Your dates are kept and will be here if you turn cycle notes back on.',

  // Errors — nothing is lost; retry is always offered.
  trackingSaveErrorTitle: 'Your setting did not change',
  trackingSaveErrorBody:
    'We could not save that just now, so cycle tracking stays as it was. Please check your connection and try again.',
  saveErrorTitle: 'That did not save',
  saveErrorBody:
    'Your date is still here — nothing was lost. Please check your connection and try again.',
  // A failed removal gets its own words: the date is still there (LOG-1).
  removeErrorTitle: 'We could not remove that date',
  removeErrorBody:
    'It is still in your notes. Please check your connection and try again.',
  loadErrorTitle: 'We could not load your dates',
  loadErrorBody: 'Your notes are safe. You can try loading them again.',
  clearErrorTitle: 'We could not delete your dates',
  clearErrorBody:
    'Nothing was removed. Your dates are still here — please try again.',
  retry: 'Try again',

  // A11y / live-region announcements.
  loadingLabel: 'Loading your dates…',
  // Shown until the profile says whether cycle notes are on (CYC-3).
  trackingLoadingLabel: 'Loading your cycle notes…',
} as const;

export default cycleCopy;
