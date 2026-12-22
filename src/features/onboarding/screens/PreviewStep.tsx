import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  FieldError,
  SectionTitle,
} from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { confirmHaptic } from '@/design/haptics';
import { colors, minTouchTarget, spacing } from '@/design/tokens';
import { persistOnboarding, useProfileStore } from '@/features/profile';
import { track } from '@/features/telemetry';
import { regionForCountry } from '@/features/today/mockMeals';
import { sampleMealsFor } from '@/features/today/sampleMeals';
import { getSupabaseClient } from '@/lib/supabase';

import { ALLERGEN_OPTIONS, DIETARY_OPTIONS, foodLabel } from '../foodOptions';
import { feetInchesFromCm } from '../height';
import { useOnboardingStore } from '../onboardingStore';
import {
  POSTPARTUM_TIME_LABELS,
  postpartumTimeForMonths,
} from '../postpartumTime';
import type { Goal, OnboardingDraft, UnitSystem } from '../schema';
import type { OnboardingStepId } from '../steps';
import { StepHeading } from './StepHeading';

const GOAL_LABELS: Record<Goal, string> = {
  loss: copy.goalLossTitle,
  maintenance: copy.goalMaintainTitle,
  gain: copy.goalGainTitle,
};

const COUNTRY_LABELS: Record<string, string> = {
  NG: copy.countryNigeria,
  US: copy.countryUnitedStates,
};

const UNIT_LABELS: Record<UnitSystem, string> = {
  metric: copy.unitMetric,
  imperial: copy.unitImperial,
};

function recoveryValue(draft: OnboardingDraft): string {
  switch (draft.postpartumStatus) {
    case 'postpartum': {
      const time = postpartumTimeForMonths(draft.postpartumMonths);
      return time
        ? copy.previewRecoveryPostpartum(POSTPARTUM_TIME_LABELS[time])
        : copy.postpartumYes;
    }
    case 'not_postpartum':
      return copy.postpartumNo;
    case 'prefer_not_to_say':
      return copy.postpartumPreferNot;
    default:
      return copy.previewNotSet;
  }
}

function heightValue(draft: OnboardingDraft): string {
  if (draft.heightCm === undefined) return copy.previewNotSet;
  if (draft.unitSystem === 'imperial') {
    const { feet, inches } = feetInchesFromCm(draft.heightCm);
    return copy.heightFeetInchesValue(feet, inches);
  }
  return copy.heightCmValue(Math.round(draft.heightCm));
}

function listValue(
  options: readonly { value: string; title: string }[],
  values: string[] | undefined,
): string {
  if (!values || values.length === 0) return copy.previewNone;
  return values.map((value) => foodLabel(options, value)).join(', ');
}

/** One answer with an Edit control that opens its step, then comes back. */
function SummaryRow({
  label,
  value,
  step,
  divider,
}: {
  label: string;
  value: string;
  step: OnboardingStepId;
  divider: boolean;
}) {
  const editStep = useOnboardingStore((state) => state.editStep);
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: colors.mutedSage,
      }}
    >
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160, gap: 2 }}>
        <Caption>{label}</Caption>
        <Body>{value}</Body>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.summaryEditLabel(label)}
        onPress={() => editStep(step)}
        hitSlop={4}
        style={{ minHeight: minTouchTarget, minWidth: minTouchTarget }}
      >
        {/* Visual on a plain View, not the style function (#146). */}
        {({ pressed }) => (
          <View
            style={{
              minHeight: minTouchTarget,
              justifyContent: 'center',
              paddingHorizontal: spacing.sm,
              opacity: pressed ? 0.6 : 1,
            }}
          >
            <Body style={{ textDecorationLine: 'underline' }}>
              {copy.summaryEdit}
            </Body>
          </View>
        )}
      </Pressable>
    </View>
  );
}

/**
 * Plan reveal and onboarding finish (issue #16). Narrative-led and gentle:
 * words first, then an editable summary of her answers (ONB-10), the sample
 * meals that fit her allergies and preferences (#171), and a CTA. No calorie
 * figure is shown until reviewed guidance exists (owner decision, ONB-5).
 */
export function PreviewStep() {
  const draft = useOnboardingStore((state) => state.draft);
  const reset = useOnboardingStore((state) => state.reset);
  const setProfile = useProfileStore((state) => state.setProfile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async () => {
    setBusy(true);
    setError(null);
    // The first real backend write: persist the draft to the RLS-protected
    // profile before leaving onboarding.
    const result = await persistOnboarding(getSupabaseClient(), draft);
    setBusy(false);
    if (!result.ok) {
      setError(copy.planSaveError);
      return;
    }
    // A single soft tap confirms the plan was saved — never a celebration.
    confirmHaptic();
    void track('onboarding_completed');
    setProfile(result.profile);
    reset();
    router.replace('/');
  };

  // Never show an idea that conflicts with what she just told us (#171).
  const meals = sampleMealsFor(regionForCountry(draft.countryCode), {
    allergens: draft.allergens,
    dietaryPreferences: draft.dietaryPreferences,
  });

  const rows: { label: string; value: string; step: OnboardingStepId }[] = [
    {
      label: copy.previewGoalLabel,
      value: draft.goal ? GOAL_LABELS[draft.goal] : copy.previewNotSet,
      step: 'goal',
    },
    {
      label: copy.previewRegionLabel,
      value: draft.countryCode
        ? (COUNTRY_LABELS[draft.countryCode] ?? draft.countryCode)
        : copy.previewNotSet,
      step: 'region-units',
    },
    {
      label: copy.previewUnitsLabel,
      value: draft.unitSystem
        ? UNIT_LABELS[draft.unitSystem]
        : copy.previewNotSet,
      step: 'region-units',
    },
    {
      label: copy.previewHeightLabel,
      value: heightValue(draft),
      step: 'stats',
    },
    {
      label: copy.previewRecoveryLabel,
      value: recoveryValue(draft),
      step: 'postpartum',
    },
    {
      label: copy.previewDietaryLabel,
      value: listValue(DIETARY_OPTIONS, draft.dietaryPreferences),
      step: 'dietary-allergens',
    },
    {
      label: copy.previewAllergensLabel,
      value: listValue(ALLERGEN_OPTIONS, draft.allergens),
      step: 'dietary-allergens',
    },
  ];

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{copy.planHeading}</StepHeading>
      {/* Narrative leads; no calorie number is shown on this screen. */}
      <Body>{copy.planNarrative}</Body>

      <SectionTitle>{copy.summaryHeading}</SectionTitle>
      <View>
        {rows.map((row, index) => (
          <SummaryRow
            key={row.label}
            label={row.label}
            value={row.value}
            step={row.step}
            divider={index < rows.length - 1}
          />
        ))}
      </View>

      <SectionTitle>{copy.planMealsLabel}</SectionTitle>
      <View style={{ gap: spacing.md }}>
        {meals.length === 0 ? <Body>{copy.planNoMeals}</Body> : null}
        {meals.map((meal) => (
          <Card key={meal.id}>
            <Body>{meal.name}</Body>
          </Card>
        ))}
      </View>

      {error ? <FieldError message={error} /> : null}

      <Button
        label={copy.planCta}
        onPress={onFinish}
        loading={busy}
        disabled={busy}
      />
    </View>
  );
}

export default PreviewStep;
