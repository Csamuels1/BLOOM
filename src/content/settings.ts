// Voice-sensitive copy for Settings, privacy controls, legal placeholders, and
// help (issue #52). Covered by tests/copy.test.ts.
//
// Voice rules (docs/BRAND_AND_COPY.md): calm, plain, no pressure. Errors say
// what happened and offer a retry; nothing here blames the person.
//
// LEGAL: BLOOM does not ship legal text written by engineering. The legal
// screens are clearly marked placeholders until the owner provides the final
// documents before launch.
export const settingsCopy = {
  title: 'Settings',
  intro: 'Your account, privacy, and reminders, all in one calm place.',
  homeLink: 'Settings',
  backToSettings: 'Back to settings',
  retry: 'Try again',
  loadingLabel: 'Loading your settings…',

  // ---- Account ----
  accountTitle: 'Account',
  emailLabel: 'Signed in as',
  emailUnavailable: 'Your email is not available right now.',
  planLabel: 'Your plan',
  planFree: 'Free',
  planPro: 'Pro',
  planChecking: 'Checking your plan…',
  planError: 'We could not check your plan right now. You can try again.',
  planLink: 'See plans',
  setupLink: 'Set up your space',
  setupLinkCaption: 'A few gentle questions. You can stop anytime.',
  signOut: 'Sign out',
  signingOut: 'Signing out…',
  signOutError: 'We could not sign you out. Please try again.',

  // ---- Your space (#184) ----
  spaceTitle: 'Your space',
  setupChoicesTitle: 'Your set-up choices',
  setupGoalLabel: 'Goal',
  setupUnitsLabel: 'Units',
  setupRegionLabel: 'Region',
  setupDietaryLabel: 'Eating preferences',
  setupAllergensLabel: 'Allergens to avoid',
  setupNoneChosen: 'None chosen',
  setupNotSet: 'Not set',
  setupChangeLink: 'Change your set-up choices',
  setupChangeCaption: 'Opens set-up, where you can choose again.',

  // ---- Reminders ----
  notificationsTitle: 'Reminders',
  notificationsBody: 'Choose if and when BLOOM sends gentle reminders.',
  notificationsLink: 'Reminder settings',

  // ---- Privacy ----
  privacyTitle: 'Privacy',
  privacyBody:
    'Your data is private to you. Here you can manage who you see in Community and check on reports you have sent.',

  // ---- Your data ----
  dataTitle: 'Your data',
  dataBody:
    'You can take a copy of your data or delete your account at any time.',
  exportData: 'Export my data',
  exportReady: 'Your copy is ready.',
  // Shown before anything is shared (#184, SET-3).
  exportPrivacyNote:
    'This copy includes your health notes. Choose somewhere only you can see.',
  exportShare: 'Share a copy',
  exportShareError:
    'We could not open sharing on this device. Please try again.',
  exportError: 'We could not prepare your data. Please try again.',
  deleteAccount: 'Delete my account',
  deleteConfirmTitle: 'Delete your account?',
  deleteConfirmBody:
    'This permanently removes your profile and data. This cannot be undone.',
  deleteConfirm: 'Yes, delete permanently',
  deleteCancel: 'Keep my account',
  deleteError: 'We could not delete your account. Nothing was removed yet.',
  deleteDone: 'Your account has been deleted.',

  cycleTitle: 'Cycle tracking',
  cycleLabel: 'Track my cycle',
  cycleBody: 'Optional. You can turn this on or off whenever you like.',
  cycleSaving: 'Saving…',
  cycleSaved: 'Saved.',
  cycleError:
    'We could not save that change, so nothing changed. Please try again.',
  preferencesLoadError:
    'We could not load your privacy preferences. Your settings are unchanged.',
  preferencesEmptyBody:
    'Once you set up your space, your privacy preferences appear here.',

  blockedLink: 'Blocked members',
  reportsLink: 'Your reports',

  // ---- Legal ----
  privacyPolicyLink: 'Privacy policy',
  termsLink: 'Terms of use',
  privacyPolicyTitle: 'Privacy policy',
  termsTitle: 'Terms of use',
  legalPlaceholderLabel: 'Placeholder',
  legalPlaceholderBody:
    'This is a placeholder. The final document will be provided by BLOOM’s owner before launch.',
  legalPlaceholderNote: 'Nothing on this page is a final legal document yet.',

  // ---- Photo credits (#167) ----
  // Attribution for the meal photos lives ONLY here; meal cards show the photo
  // alone (owner instruction, 2026-11-27).
  photoCreditsLink: 'Photo credits',
  photoCreditsTitle: 'Photo credits',
  photoCreditsIntro:
    'The meal photos are shared by their photographers under open licences. Thank you to each of them.',
  photoCreditsAuthorPrefix: 'Photo:',
  photoCreditsLicenceLink: 'Licence',
  photoCreditsSourceLink: 'Source',
  photoCreditsLinkHint: 'Opens in your browser',
  photoCreditsLinkError:
    'We could not open that link on this device. Please try again.',

  // ---- Help and legal ----
  helpTitle: 'Help and legal',
  helpBody:
    'If things feel hard right now, you do not have to figure it out alone.',
  supportLink: 'Talk to someone',
  // Contact the team (#195, owner decision 2026-12-22).
  contactEmail: 'ichimezie7@gmail.com',
  contactLink: 'Contact the BLOOM team',
  contactHint: 'Opens your email app.',
  contactError:
    'We could not open your email app. You can write to us at ichimezie7@gmail.com.',

  // ---- The readable data export (#184, SET-3) ----
  exportFileTitle: 'Your BLOOM data',
  exportFileName: 'bloom-data',
  exportedOn: 'Exported on',
  exportFileNote:
    'This copy includes your health notes. Keep it somewhere only you can see.',
  exportSectionSetup: 'Your set-up choices',
  exportSectionWeights: 'Weight entries',
  exportSectionCycle: 'Cycle start dates',
  exportSectionPosts: 'Your community posts',
  exportSectionReports: 'Reports you sent',
  exportSectionBlocks: 'Members you blocked',
  exportSectionPlan: 'Your plan',
  exportNothingYet: 'Nothing here yet.',
  exportBlockedOn: 'A member, blocked on',
  exportPostAwaiting: 'awaiting review',
  exportPostRemoved: 'removed',
  exportReportReason: 'Reason',
  exportReportStatus: 'Status',
  exportFullCopyTitle: 'Full copy',
  exportFullCopyNote:
    'Everything above, and the rest of what BLOOM holds for you, in a format other apps can read.',
} as const;
