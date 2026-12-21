import { onboardingCopy } from '@/content/onboarding';
import { settingsCopy as copy } from '@/content/settings';
import type { Profile } from '@/features/profile';

/**
 * Her saved set-up answers in plain words (issue #184, SET-2). The option names
 * are the ones she chose from in set-up, so the two never read differently.
 * Values BLOOM does not recognise are shown as stored rather than hidden.
 */

const GOALS: Record<string, string> = {
  loss: onboardingCopy.goalLossTitle,
  maintenance: onboardingCopy.goalMaintainTitle,
  gain: onboardingCopy.goalGainTitle,
};

const UNITS: Record<string, string> = {
  metric: onboardingCopy.unitMetric,
  imperial: onboardingCopy.unitImperial,
};

const REGIONS: Record<string, string> = {
  NG: onboardingCopy.countryNigeria,
  US: onboardingCopy.countryUnitedStates,
};

const DIETARY: Record<string, string> = {
  vegetarian: onboardingCopy.dietaryVegetarian,
  vegan: onboardingCopy.dietaryVegan,
  pescatarian: onboardingCopy.dietaryPescatarian,
  halal: onboardingCopy.dietaryHalal,
  low_dairy: onboardingCopy.dietaryLowDairy,
};

const ALLERGENS: Record<string, string> = {
  peanut: onboardingCopy.allergenPeanut,
  tree_nut: onboardingCopy.allergenTreeNut,
  milk: onboardingCopy.allergenMilk,
  egg: onboardingCopy.allergenEgg,
  soy: onboardingCopy.allergenSoy,
  wheat: onboardingCopy.allergenWheat,
  fish: onboardingCopy.allergenFish,
  shellfish: onboardingCopy.allergenShellfish,
};

export interface SetupChoice {
  label: string;
  value: string;
}

function one(table: Record<string, string>, value: string | null): string {
  if (!value) return copy.setupNotSet;
  return table[value] ?? value;
}

function many(table: Record<string, string>, values: string[] | null): string {
  if (!values || values.length === 0) return copy.setupNoneChosen;
  return values.map((value) => table[value] ?? value).join(', ');
}

export function describeSetupChoices(profile: Profile): SetupChoice[] {
  return [
    { label: copy.setupGoalLabel, value: one(GOALS, profile.goal) },
    { label: copy.setupUnitsLabel, value: one(UNITS, profile.unit_system) },
    {
      label: copy.setupRegionLabel,
      value: one(REGIONS, profile.country_code),
    },
    {
      label: copy.setupDietaryLabel,
      value: many(DIETARY, profile.dietary_preferences),
    },
    {
      label: copy.setupAllergensLabel,
      value: many(ALLERGENS, profile.allergens),
    },
  ];
}
