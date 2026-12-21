import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Pill, SafetyNotice, SectionTitle } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { useOnboardingStore } from '../onboardingStore';
import { StepHeading } from './StepHeading';

/** Profile vocabulary; keep in step with src/features/recommendations/allergens.ts. */
export const DIETARY = [
  { value: 'vegetarian', title: copy.dietaryVegetarian },
  { value: 'vegan', title: copy.dietaryVegan },
  { value: 'pescatarian', title: copy.dietaryPescatarian },
  { value: 'halal', title: copy.dietaryHalal },
  { value: 'low_dairy', title: copy.dietaryLowDairy },
] as const;

export const ALLERGENS = [
  { value: 'peanut', title: copy.allergenPeanut },
  { value: 'tree_nut', title: copy.allergenTreeNut },
  { value: 'milk', title: copy.allergenMilk },
  { value: 'egg', title: copy.allergenEgg },
  { value: 'soy', title: copy.allergenSoy },
  { value: 'wheat', title: copy.allergenWheat },
  { value: 'fish', title: copy.allergenFish },
  { value: 'shellfish', title: copy.allergenShellfish },
] as const;

function toggle(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

/** One group of wrapping checkbox pills, led by "None of these". */
function PillGroup({
  title,
  noneLabel,
  options,
  values,
  onChange,
}: {
  title: string;
  noneLabel: string;
  options: readonly { value: string; title: string }[];
  values: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <View style={{ gap: spacing.md }}>
      <SectionTitle>{title}</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Pill
          role="checkbox"
          label={copy.noneOfThese}
          accessibilityLabel={noneLabel}
          selected={values.length === 0}
          onPress={() => onChange([])}
        />
        {options.map((option) => (
          <Pill
            key={option.value}
            role="checkbox"
            label={option.title}
            selected={values.includes(option.value)}
            onPress={() => onChange(toggle(values, option.value))}
          />
        ))}
      </View>
    </View>
  );
}

/**
 * Dietary preferences and allergens (issue #15, ONB-8). Both optional
 * multi-selects as wrapping pills, so the step stays short one-handed. "None of
 * these" is the visible default. A note makes clear allergen tags are a filter,
 * not medical advice, and do not replace reading labels (ADR-0003).
 */
export function DietaryAllergensStep() {
  const draft = useOnboardingStore((state) => state.draft);
  const patch = useOnboardingStore((state) => state.patch);
  const next = useOnboardingStore((state) => state.next);

  const [dietary, setDietary] = useState<string[]>(
    draft.dietaryPreferences ?? [],
  );
  const [allergens, setAllergens] = useState<string[]>(draft.allergens ?? []);

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.lg }}>
        <StepHeading>{copy.dietaryHeading}</StepHeading>
        <Body>{copy.dietaryIntro}</Body>
      </View>

      <PillGroup
        title={copy.dietaryLabel}
        noneLabel={copy.dietaryNoneLabel}
        options={DIETARY}
        values={dietary}
        onChange={setDietary}
      />

      <PillGroup
        title={copy.allergensLabel}
        noneLabel={copy.allergensNoneLabel}
        options={ALLERGENS}
        values={allergens}
        onChange={setAllergens}
      />

      <SafetyNotice
        title={copy.allergenNoticeTitle}
        message={copy.allergenDisclaimer}
      />

      <Button
        label={copy.continue}
        onPress={() => {
          patch({ dietaryPreferences: dietary, allergens });
          next();
        }}
      />
    </View>
  );
}

export default DietaryAllergensStep;
