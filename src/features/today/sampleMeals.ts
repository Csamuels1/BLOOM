import {
  catalogAllergensFor,
  PROFILE_ALLERGENS,
  type CatalogAllergen,
  type DietaryPreference,
} from '@/features/recommendations';

import {
  mockMealsForRegion,
  type MealRegion,
  type MockMeal,
} from './mockMeals';

/**
 * Sample meals that respect a person's allergies and eating preferences (#171).
 *
 * SAFETY-CRITICAL. Every screen that shows the sample meals to a person must
 * use `sampleMealsFor`, never `mockMealsForRegion` directly. It FAILS CLOSED: an
 * untagged meal, or an allergy or preference we do not recognise, means the meal
 * is left out.
 *
 * The tags are deliberately cautious and cover common recipes as well as the
 * listed ingredients: stock cubes can contain wheat, soy or crayfish, and moi
 * moi is often made with egg, fish or crayfish. They are not a dietitian's
 * review (#33).
 */
interface SampleMealSafety {
  /** Allergens the dish contains or is commonly made with. */
  readonly mayContain: readonly CatalogAllergen[];
  /** Preferences the dish clearly suits. Anything uncertain is left out. */
  readonly suits: readonly DietaryPreference[];
}

const SAMPLE_MEAL_SAFETY: Readonly<Record<string, SampleMealSafety>> = {
  'general-1': {
    mayContain: ['dairy', 'gluten', 'peanuts', 'tree_nuts'],
    suits: ['vegetarian', 'pescatarian'],
  },
  'general-2': { mayContain: [], suits: ['low_dairy'] },
  'general-3': { mayContain: ['dairy', 'fish'], suits: ['pescatarian'] },
  'nigeria-1': {
    mayContain: ['gluten', 'shellfish', 'soy'],
    suits: ['low_dairy'],
  },
  'nigeria-2': {
    mayContain: ['egg', 'fish', 'shellfish'],
    suits: ['pescatarian', 'low_dairy'],
  },
  'nigeria-3': {
    mayContain: ['fish', 'gluten', 'shellfish', 'soy'],
    suits: ['pescatarian', 'low_dairy'],
  },
};

export interface SampleMealNeeds {
  readonly allergens?: readonly string[] | null;
  readonly dietaryPreferences?: readonly string[] | null;
}

const normalize = (value: string) => value.trim().toLowerCase();

/** The region's sample meals that clearly fit these needs; possibly none. */
export function sampleMealsFor(
  region: MealRegion,
  { allergens, dietaryPreferences }: SampleMealNeeds,
): readonly MockMeal[] {
  const knownAllergens: readonly string[] = PROFILE_ALLERGENS;
  if ((allergens ?? []).some((a) => !knownAllergens.includes(normalize(a)))) {
    return [];
  }
  const avoid = catalogAllergensFor(allergens, dietaryPreferences);
  const preferences = (dietaryPreferences ?? []).map(normalize);

  return mockMealsForRegion(region).filter((meal) => {
    const safety = SAMPLE_MEAL_SAFETY[meal.id];
    if (!safety) return false;
    const suits: readonly string[] = safety.suits;
    return (
      !safety.mayContain.some((allergen) => avoid.includes(allergen)) &&
      preferences.every((preference) => suits.includes(preference))
    );
  });
}
