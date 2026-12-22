import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Body, Button, SafetyNotice } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { spacing } from '@/design/tokens';

import { leaveOnboarding } from '../leave';
import { useOnboardingStore } from '../onboardingStore';
import { StepHeading } from './StepHeading';

/**
 * Pregnancy care boundary (issue #14, ONB-3). The terminus for a pregnant user:
 * a gentle stop that directs to qualified care and never offers a weight or
 * calorie target (docs/PRODUCT_BRIEF.md non-goal, ADR-0003). It is not a dead
 * end: she can return to BLOOM, reach support, or go back to change the answer.
 * No path leads on into a plan.
 */
export function PregnancyBoundaryStep() {
  const patch = useOnboardingStore((state) => state.patch);
  const back = useOnboardingStore((state) => state.back);

  useEffect(() => {
    patch({ pregnancyBoundaryAcknowledged: true });
  }, [patch]);

  return (
    <View style={{ gap: spacing.lg }}>
      <StepHeading>{copy.boundaryHeading}</StepHeading>
      <Body>{copy.boundaryBody}</Body>
      <SafetyNotice
        title={copy.boundaryResourcesTitle}
        message={copy.boundaryResources}
      />
      <View style={{ gap: spacing.sm }}>
        <Button label={copy.boundaryReturn} onPress={leaveOnboarding} />
        <Button
          label={copy.boundaryTalk}
          variant="secondary"
          onPress={() => router.push('/support')}
        />
        <Button
          label={copy.boundaryChange}
          variant="ghost"
          onPress={() => back()}
        />
      </View>
    </View>
  );
}

export default PregnancyBoundaryStep;
