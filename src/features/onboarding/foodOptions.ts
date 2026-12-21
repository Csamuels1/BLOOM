/**
 * Eating preferences and allergens offered in onboarding (issue #15). The
 * values are the profile vocabulary that src/features/recommendations/allergens.ts
 * maps onto the meal catalog; keep the two in step.
 */
// The arrays live in the step, where the allergen drift guard
// (tests/toolchain/allergen-vocabulary.test.cjs) reads them.
export {
  ALLERGENS as ALLERGEN_OPTIONS,
  DIETARY as DIETARY_OPTIONS,
} from './screens/DietaryAllergensStep';

/** The visible name for a stored value, or the value itself if unknown. */
export function foodLabel(
  options: readonly { value: string; title: string }[],
  value: string,
): string {
  return options.find((option) => option.value === value)?.title ?? value;
}
