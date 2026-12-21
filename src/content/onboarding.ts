// Voice-sensitive onboarding copy (issues #13+). Covered by tests/copy.test.ts.
// Warm, non-judgmental, offers choices (docs/BRAND_AND_COPY.md). No shame, no
// body-transformation language, no BMI/scale framing.
export const onboardingCopy = {
  // Shared chrome
  back: 'Back',
  skip: 'Skip',
  continue: 'Continue',
  finishLater: 'Finish later',
  // A gentle nudge when Continue is pressed before anything is chosen (ONB-11).
  choosePrompt: 'Choose the one that fits best.',

  // Section progress (ONB-6): a quiet bar under a section name, never a count
  // that jumps with her answers.
  sectionAboutYou: 'About you',
  sectionRecovery: 'Your recovery',
  sectionFood: 'Your food',
  sectionNearlyThere: 'Nearly there',
  progressLabel: (part: number, total: number, section: string) =>
    `Setup, part ${part} of ${total}: ${section}`,

  // Welcome step
  welcomeTagline: 'Your body, your pace.',
  welcomeBody:
    'A little space for care, at your own pace. We will set things up together, and you can pause anytime — your answers are saved on your device.',
  welcomeBegin: "Let's begin",

  // Goal step
  goalHeading: 'What feels right for you right now?',
  goalIntro:
    'There is no wrong choice, and you can change this whenever you like.',
  goalLossTitle: 'Gentle loss',
  goalLossBody: 'Ease toward feeling lighter, at a kind and steady pace.',
  goalMaintainTitle: 'Maintain',
  goalMaintainBody: 'Find a steady rhythm and keep feeling like yourself.',
  goalGainTitle: 'Healthy gain',
  goalGainBody: 'Build strength and nourish your body with care.',
  goalContinue: 'Continue',

  // Pregnancy question (#14)
  pregnancyHeading: 'Are you currently pregnant?',
  pregnancyIntro:
    'We ask so we can care for you safely. BLOOM is made for postpartum and general wellbeing, not pregnancy.',
  pregnancyYes: 'Yes, I am pregnant',
  pregnancyNo: 'No',

  // Pregnancy care boundary (#14) — a gentle stop, never a weight plan.
  boundaryHeading: 'Let us keep you and your baby safe',
  boundaryBody:
    'Because you are pregnant, BLOOM will not set weight or calorie targets for you. Nutrition during pregnancy is best guided by someone who knows your history.',
  boundaryResources:
    'Please talk with your doctor, midwife, or antenatal clinic about eating well during pregnancy. We will be here for your postpartum journey whenever you are ready.',
  boundaryResourcesTitle: 'Good people to talk to',
  boundaryReturn: 'Return to BLOOM',
  boundaryTalk: 'Talk to someone',
  boundaryChange: "That isn't right, go back",

  // Postpartum status (#14)
  postpartumHeading: 'Are you in a postpartum period?',
  postpartumIntro:
    'This helps us offer gentle, recovery-aware context. You can skip anything that does not fit.',
  postpartumYes: 'Yes, I am postpartum',
  postpartumNo: 'Not right now',
  postpartumPreferNot: 'Prefer not to say',

  // Postpartum months (#14, conditional)
  monthsHeading: 'About how long ago?',
  monthsIntro: 'A rough answer is perfectly fine.',
  monthsUnder6Weeks: 'Under 6 weeks',
  months6WeeksTo3Months: '6 weeks to 3 months',
  months3To6Months: '3 to 6 months',
  months6To12Months: '6 to 12 months',
  monthsOverAYear: 'Over a year',

  // Feeding context (#14, optional)
  feedingHeading: 'How are you feeding your baby?',
  feedingIntro:
    'This is optional and never used to judge you. It helps us keep suggestions gentle.',
  feedingBreastfeeding: 'Breastfeeding',
  feedingMixed: 'Mixed feeding',
  feedingFormula: 'Formula feeding',
  feedingNotFeeding: 'Not feeding a baby',
  feedingPreferNot: 'Prefer not to say',

  // Stats — height (#15)
  statsHeading: 'How tall are you?',
  statsIntro:
    'We use this to personalize gentle suggestions. Nothing here is used to judge you.',
  heightLabel: 'Height in centimetres',
  heightPlaceholder: 'e.g. 165',
  heightImperial: (feet: number, inches: number) =>
    `About ${feet} ft ${inches} in`,
  errHeightRange: 'Please enter a height between 120 and 230 cm.',
  // Imperial height (ONB-7): entered in feet and inches, stored in centimetres.
  heightFeetLabel: 'Feet',
  heightFeetPlaceholder: 'e.g. 5',
  heightInchesLabel: 'Inches',
  heightInchesPlaceholder: 'e.g. 5',
  errHeightRangeImperial:
    'Please enter a height between 4 ft and 7 ft 6 in, with inches from 0 to 11.',

  // Region and units (#15)
  regionHeading: 'Where are you based?',
  regionIntro:
    'We use your region for food suggestions — never your exact location. You can change this.',
  countryNigeria: 'Nigeria',
  countryUnitedStates: 'United States',
  unitsLabel: 'Units',
  unitMetric: 'Metric (kg, cm)',
  unitImperial: 'Imperial (lb, in)',

  // Dietary and allergens (#15)
  dietaryHeading: 'Anything we should keep in mind?',
  dietaryIntro: 'All optional. Choose any that fit — or none at all.',
  dietaryLabel: 'Eating preferences',
  dietaryVegetarian: 'Vegetarian',
  dietaryVegan: 'Vegan',
  dietaryPescatarian: 'Pescatarian',
  dietaryHalal: 'Halal',
  dietaryLowDairy: 'Low dairy',
  // "None of these" is the visible default in each group (ONB-8). The spoken
  // labels name the group, because both pills read "None of these".
  noneOfThese: 'None of these',
  dietaryNoneLabel: 'None of these eating preferences',
  allergensNoneLabel: 'None of these allergens',
  allergensLabel: 'Allergens to avoid',
  allergenPeanut: 'Peanut',
  allergenTreeNut: 'Tree nuts',
  allergenMilk: 'Milk',
  allergenEgg: 'Egg',
  allergenSoy: 'Soy',
  allergenWheat: 'Wheat',
  allergenFish: 'Fish',
  allergenShellfish: 'Shellfish',
  allergenNoticeTitle: 'A note on allergies',
  allergenDisclaimer:
    'Allergen tags help us filter suggestions, but always check ingredient labels yourself and talk with a professional about serious allergies. BLOOM is not medical advice.',

  // Cycle (#15, optional)
  cycleHeading: 'Would you like gentle cycle context?',
  cycleIntro:
    'Optional. Cycle context can help explain normal fluctuations. You can turn it on later instead.',
  cycleYes: 'Yes, include cycle context',
  cycleNo: 'Not now',

  // Preview / finish (#15)
  previewHeading: 'You are all set',
  previewIntro: 'Here is what we noted. You can change any of it later.',
  previewGoalLabel: 'Goal',
  previewRegionLabel: 'Region',
  previewUnitsLabel: 'Units',
  previewNotSet: 'Not set',
  // Editable summary (ONB-10).
  summaryHeading: 'What you told us',
  previewRecoveryLabel: 'Your recovery',
  previewRecoveryPostpartum: (time: string) => `Postpartum: ${time}`,
  previewHeightLabel: 'Height',
  heightCmValue: (cm: number) => `${cm} cm`,
  heightFeetInchesValue: (feet: number, inches: number) =>
    `${feet} ft ${inches} in`,
  previewDietaryLabel: 'Eating preferences',
  previewAllergensLabel: 'Allergens to avoid',
  previewNone: 'None',
  summaryEdit: 'Edit',
  summaryEditLabel: (label: string) => `Edit ${label.toLowerCase()}`,
  previewFinish: 'Finish setup',

  // Plan reveal (#16) — gentle and narrative. No calorie figure is shown here
  // until reviewed guidance exists (owner decision, ONB-5).
  planHeading: 'A gentle place to begin',
  planNarrative:
    'Small, steady steps matter more than any single number. Here is a soft starting picture — think of it as a gentle guide, not a target to chase.',
  planMealsLabel: 'A few meal ideas to explore',
  planCta: 'Start exploring BLOOM',
  planSaveError:
    'We could not save your setup. Please check your connection and try again.',

  planNoMeals:
    'Our sample ideas may not fit what you asked us to leave out, so we are not showing them here.',
} as const;
