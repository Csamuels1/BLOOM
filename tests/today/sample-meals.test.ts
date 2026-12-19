import {
  catalogAllergensFor,
  DIETARY_PREFERENCES,
  PROFILE_ALLERGENS,
} from '@/features/recommendations';
import { mockMealsForRegion } from '@/features/today/mockMeals';
import { sampleMealsFor } from '@/features/today/sampleMeals';

const REGIONS = ['general', 'nigeria'] as const;

/** Words in a dish's name or ingredients that reveal an allergen. */
const REVEALS: Record<string, RegExp> = {
  peanuts: /nut butter|groundnut|peanut/i,
  tree_nuts: /nut butter|walnut|almond|cashew/i,
  dairy: /milk|yoghurt|cheese|\bbutter\b/i,
  gluten: /\boats?\b|oatmeal|wheat|bread/i,
  egg: /\begg/i,
  soy: /\bsoy|tofu/i,
  fish: /\bfish/i,
  shellfish: /crayfish|shrimp|prawn/i,
};

describe('sampleMealsFor (#171)', () => {
  it('shows all three ideas when nothing needs leaving out', () => {
    for (const region of REGIONS) {
      expect(sampleMealsFor(region, {})).toEqual(mockMealsForRegion(region));
    }
  });

  it.each(PROFILE_ALLERGENS)(
    'never shows an idea containing %s',
    (allergen) => {
      for (const region of REGIONS) {
        const shown = sampleMealsFor(region, { allergens: [allergen] });
        expect(shown.length).toBeLessThanOrEqual(3);
        for (const meal of shown) {
          for (const avoid of catalogAllergensFor([allergen], null)) {
            expect(`${meal.name} ${meal.ingredients}`).not.toMatch(
              REVEALS[avoid] as RegExp,
            );
          }
        }
      }
    },
  );

  it.each(DIETARY_PREFERENCES)('respects the %s preference', (preference) => {
    for (const region of REGIONS) {
      for (const meal of sampleMealsFor(region, {
        dietaryPreferences: [preference],
      })) {
        const text = `${meal.name} ${meal.ingredients}`;
        if (preference !== 'low_dairy') expect(text).not.toMatch(/chicken/i);
        if (preference === 'vegetarian' || preference === 'vegan') {
          expect(text).not.toMatch(/fish/i);
        }
        if (preference === 'low_dairy' || preference === 'vegan') {
          expect(text).not.toMatch(REVEALS.dairy as RegExp);
        }
      }
    }
  });

  it('fails closed on an allergy or preference it does not recognise', () => {
    expect(sampleMealsFor('general', { allergens: ['sesame'] })).toEqual([]);
    expect(
      sampleMealsFor('nigeria', { dietaryPreferences: ['kosher'] }),
    ).toEqual([]);
  });

  it('ignores case and spacing', () => {
    const ids = sampleMealsFor('general', { allergens: [' Peanut '] }).map(
      (meal) => meal.id,
    );
    expect(ids).toEqual(['general-2', 'general-3']);
  });
});
