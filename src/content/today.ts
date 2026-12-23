// Voice-sensitive copy for the Today screen (issue #22). Covered by the
// prohibited-language test (tests/copy.test.ts).
//
// Voice rules (docs/BRAND_AND_COPY.md, AGENTS.md): the daily overview leads with
// warmth and context, never a number or a score. Calories are secondary and
// illustrative. Day-to-day weight changes are explicitly NOT the headline — we
// speak about gentle trends over weeks. Meals are ideas to explore, never rules,
// and never framed as "good" or "bad" food.
export const todayCopy = {
  // Header — a calm daily overview, not a performance dashboard. The tab bar
  // already says "Today", so the screen leads with the greeting instead (#181).
  // `title` remains for the tab-free contexts that still name the screen.
  title: 'Today',
  intro: 'No scores, no pressure. Just your day, gently.',

  // Support, one tap from the top of Today (#181, TOD-2). The button's label
  // is supportCopy.title ("Talk to someone"), so the two always match.
  talkToSomeoneHint: 'Opens people and places who can help.',

  // Time-of-day greeting (#151), chosen from the device clock only — never from
  // location. The small hours (00:00–04:59) get their own quiet greeting
  // (#181, TOD-10) that assumes nothing about why she is awake.
  greetingMorning: 'Good morning',
  greetingAfternoon: 'Good afternoon',
  greetingEvening: 'Good evening',
  greetingNight: 'Hello. These are quiet hours.',

  // Daily gentle note (#151). The notes themselves are in `todayDailyNotes`.
  dailyNoteLabel: 'A gentle note for today',
  dailyNoteLabelNight: 'A gentle note for tonight',

  // Trend context (#181, TOD-4). Reads her real weight entries but never shows
  // a weight number on Today: only a calm, weeks-not-days sentence.
  trendTitle: 'The bigger picture',
  trendBody:
    'Your body changes from day to day for all sorts of reasons. BLOOM looks at gentle trends over weeks, so a single day never defines your progress.',
  trendPending:
    'Once you start logging, your weekly trend will appear here — calmly, and in your own time.',
  trendFirstWeek:
    'Your first week is noted. A gentle trend takes shape over time.',
  trendWeeksNote: 'Drawn from weekly averages, so no single day decides it.',
  trendLoadingLabel: 'Loading the bigger picture',

  // Quick log (#181, TOD-5): weight logging is open; meal notes are not built
  // yet, so there is no meal-note button anywhere on Today.
  quickLogTitle: 'Quick log',
  quickLogWeight: 'Log a weight',

  // Meals — ideas, not rules. The meal for this time of day leads (#181,
  // TOD-1); the rest sit below as compact rows.
  mealsNowTitle: 'For right now',
  mealsLaterTitle: 'Later today',
  mealsDisclaimer:
    'Example ideas only, not medical advice. Real regional meal guidance is reviewed by qualified professionals before launch.',
  mealCaloriesLabel: 'Approx.',
  mealCaloriesUnit: 'kcal',
  // Spoken form of the calorie range in a meal's accessibility label (TOD-8).
  mealCaloriesSpokenJoin: 'to',
  // Only shown if a caller passes a meal-note action; Today does not (TOD-5).
  mealLog: 'Note this meal',
  mealExpandHint: 'Shows what goes into it.',
  mealCompactHint: 'Opens the full idea with what goes into it.',
  // Slot names, shown above each meal's name (TOD-8).
  mealSlotBreakfast: 'Breakfast',
  mealSlotLunch: 'Lunch',
  mealSlotDinner: 'Dinner',
  mealSlotSnack: 'Snack',

  // Test builds only (#159): shown whenever Today is rotating the unreviewed
  // draft catalog (ADR-0010). Production never shows drafts, so never this.
  draftMealsLabel:
    'Sample ideas for testing — not yet reviewed by a dietitian.',
  // Heading for a slot the engine left open rather than fill unsafely.
  draftGapBreakfast: 'Breakfast',
  draftGapLunch: 'Lunch',
  draftGapDinner: 'Dinner',
  draftGapSnack: 'Snack',
  // Neutral labels for catalog dietary tags on draft cards. Descriptive only:
  // never "good", "clean", or a judgment about the food.
  draftTagHighFibre: 'High fibre',
  draftTagHighProtein: 'High protein',
  draftTagBalanced: 'Balanced',
  draftTagVegetarian: 'Vegetarian',
  draftTagVegan: 'Vegan',
  draftTagGlutenFree: 'Gluten-free',

  // Presentation states (#23) — gentle, accessible, nothing lost.
  loadingLabel: 'Loading your day…',
  errorTitle: 'We could not load your setup',
  errorBody:
    'Your meal ideas will be back once we know what to leave out for you. Please try again.',
  noSampleMeals:
    'Our sample ideas may not fit what you asked us to leave out, so we are not showing them here.',
  errorRetry: 'Try again',

  // Setup, first on Today while it is unfinished (#181, TOD-3). Never a forced
  // redirect: she can always choose to look around first.
  setupTitle: "Let's make this yours",
  setupBody: 'A few gentle questions. You can stop and come back anytime.',
  setupCta: 'Set up your space',
  setupResumeCta: 'Carry on where you left off',

  // During pregnancy (#191): support only, never food or weight guidance.
  pregnancyTitle: 'Congratulations',
  pregnancyBody:
    'BLOOM is here for after your baby arrives. During pregnancy, your midwife or doctor is the best guide for food and weight.',
  pregnancyBabyArrived: 'My baby has arrived',
  pregnancyBabyArrivedHint:
    'Opens a few gentle questions about life after birth.',

  // Other places, below the day itself (#181, TOD-1).
  moreTitle: 'More for you',
  moreCycleCaption: 'Notes on your cycle, only if you want them.',
  morePhotosCaption: 'Kept private to you, never shared.',
} as const;

/**
 * One short, gentle note per day (#151), rotated deterministically by calendar
 * date (see src/features/today/greeting.ts). Calm and kind: rest, nourishment,
 * patience, and asking for help. Never body shape, weight change, "bouncing
 * back", streaks, or pressure. Checked by tests/today/today-greeting.test.ts.
 */
export const todayDailyNotes: readonly string[] = [
  'Rest counts as part of your day, not a break from it.',
  'A glass of water and a few slow breaths are a kind way to begin.',
  'Asking for help is a strength. Let someone share the load today.',
  'Small, steady meals can carry you gently through a busy day.',
  'There is no timeline to keep. Go at your own pace.',
  'If you can, sit down for a moment and simply breathe.',
  'You are allowed to set aside anything that can wait.',
  'Nourishing yourself matters too. You deserve care as well.',
  'Some days move slowly. That is okay.',
  'Saying yes to an offer of help is a gift to you both.',
  'A short rest when you can find one is worth more than a long to-do list.',
  'Be as patient with yourself as you would be with a dear friend.',
  'Reaching out to someone you trust can make today feel a little lighter.',
];

/**
 * Notes for the small hours, 00:00–04:59 (#181, TOD-10), rotated by calendar
 * date like the daily notes. Kind and short, and they assume nothing: not
 * feeding, not a crying baby, not why she is awake. Checked by
 * tests/today/today-greeting.test.tsx.
 */
export const todayNightNotes: readonly string[] = [
  'Being awake at this hour is hard. Be gentle with yourself.',
  'Nothing here needs you tonight.',
  'Whatever brought you here at this hour, you are welcome.',
  'The night can feel long. Morning will come in its own time.',
  'If you can rest, even for a little while, that is enough.',
];
