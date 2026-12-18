import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Card,
  Caption,
  Display,
  PageTitle,
  SafetyNotice,
  SectionTitle,
} from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { confirmHaptic } from '@/design/haptics';
import { spacing } from '@/design/tokens';
import { persistOnboarding, useProfileStore } from '@/features/profile';
import { track } from '@/features/telemetry';
import { regionForCountry } from '@/features/today/mockMeals';
import { sampleMealsFor } from '@/features/today/sampleMeals';
import { getSupabaseClient } from '@/lib/supabase';

import { useOnboardingStore } from '../onboardingStore';
import type { Goal, UnitSystem } from '../schema';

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

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Caption>{label}</Caption>
      <Body>{value}</Body>
    </View>
  );
}

/**
 * Plan reveal and onboarding finish (issue #16). Narrative-led and gentle:
 * words first, then a sample calorie *range* (illustrative only — never a
 * per-user calculation; real guidance is professionally reviewed, Phase 7/11),
 * the mock regional meals that fit her allergies and preferences, and a CTA. Entirely local — no backend access on
 * any path. Persisting the draft to a profile is Phase 4.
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

  return (
    <View style={{ gap: spacing.lg }}>
      <PageTitle>{copy.planHeading}</PageTitle>
      {/* Narrative leads — a number is never the first thing shown. */}
      <Body>{copy.planNarrative}</Body>

      <SummaryRow
        label={copy.previewGoalLabel}
        value={draft.goal ? GOAL_LABELS[draft.goal] : copy.previewNotSet}
      />
      <SummaryRow
        label={copy.previewRegionLabel}
        value={
          draft.countryCode
            ? (COUNTRY_LABELS[draft.countryCode] ?? draft.countryCode)
            : copy.previewNotSet
        }
      />
      <SummaryRow
        label={copy.previewUnitsLabel}
        value={
          draft.unitSystem ? UNIT_LABELS[draft.unitSystem] : copy.previewNotSet
        }
      />

      <Card>
        <Caption>{copy.planRangeLabel}</Caption>
        <Display>{copy.planRange}</Display>
      </Card>
      <SafetyNotice title={copy.planRangeLabel} message={copy.planRangeNote} />

      <SectionTitle>{copy.planMealsLabel}</SectionTitle>
      <View style={{ gap: spacing.md }}>
        {meals.length === 0 ? <Body>{copy.planNoMeals}</Body> : null}
        {meals.map((meal) => (
          <Card key={meal.id}>
            <Body>{meal.name}</Body>
          </Card>
        ))}
      </View>

      {error ? (
        <Body color="terracotta" accessibilityLiveRegion="polite" role="alert">
          {error}
        </Body>
      ) : null}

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
