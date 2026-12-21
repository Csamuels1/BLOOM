// Voice-sensitive copy for the weight log (issue #25). Covered by the
// prohibited-language test (tests/copy.test.ts once the supervisor wires it in).
//
// Voice rules (docs/BRAND_AND_COPY.md, AGENTS.md): weight is neutral data, never
// a verdict. No shame, punishment, fear, or body-transformation language; no
// "good/bad", no before/after, no goals to "crush". We never celebrate a
// direction or scold a number — loss, gain, and maintenance are equal. Errors
// are gentle and always retryable, and we never clear what someone has typed.
export const weightCopy = {
  // Screen header — calm and matter-of-fact.
  title: 'Weight log',
  intro:
    'A private place to note your weight when you want to. There is no schedule to keep and no number to reach.',

  // Add / edit form.
  formAddTitle: 'Add an entry',
  formEditTitle: 'Edit this entry',
  weightLabel: 'Weight',
  weightHintMetric: 'Entered in kilograms.',
  weightHintImperial: 'Entered in pounds.',
  // The date is chosen with the shared DateField (issue #183, SYS-5). Add
  // forms also show the shared "Today is already chosen" hint.
  dateLabel: 'When was this?',
  noteLabel: 'Note (optional)',
  noteHint: 'Anything you would like to remember alongside this entry.',
  saveAdd: 'Save entry',
  saveEdit: 'Save changes',
  cancelEdit: 'Cancel',
  saving: 'Saving…',
  // Shown briefly after any successful save. Deliberately the same neutral
  // word every time: never praise, and never tied to the number or its
  // direction (#153).
  savedConfirmation: 'Saved',

  // Validation — gentle, specific, never blaming.
  weightRequired: 'Enter a weight to continue.',
  weightOutOfRange: 'That weight is outside the range we can record.',
  dateInvalid: 'Please choose a day.',
  dateFuture: 'Please choose today or an earlier day.',

  // List.
  listTitle: 'Your entries',
  emptyTitle: 'No entries yet',
  emptyBody:
    'When you add an entry, it will appear here. You are always in control of what you record.',
  editAction: 'Edit',
  // Spoken label for a compact row, date first: "12 December, 68.4 kg. Edit."
  rowLabel: (date: string, weight: string) => `${date}, ${weight}. Edit.`,
  showEarlier: 'Show earlier entries',
  deleteAction: 'Remove this entry',
  deleteConfirmTitle: 'Remove this entry?',
  deleteConfirmBody:
    'This takes the entry out of your log. You can add it again anytime.',
  deleteConfirm: 'Remove',
  deleteCancel: 'Keep it',

  // Errors — nothing is lost; retry is always offered.
  saveErrorTitle: 'That did not save',
  saveErrorBody:
    'Your entry is still here — nothing was lost. Please check your connection and try again.',
  // A failed removal gets its own words: the entry is still there (LOG-1).
  removeErrorTitle: 'We could not remove that entry',
  removeErrorBody:
    'It is still in your log. Please check your connection and try again.',
  loadErrorTitle: 'We could not load your entries',
  loadErrorBody: 'Your log is safe. You can try loading it again.',
  retry: 'Try again',

  // A11y / live-region announcements.
  loadingLabel: 'Loading your entries…',
  savedAnnouncement: 'Entry saved.',
  removedAnnouncement: 'Entry removed.',
} as const;

export default weightCopy;
