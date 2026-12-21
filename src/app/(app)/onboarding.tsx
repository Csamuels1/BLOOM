import { Stack } from 'expo-router';

import {
  OnboardingFlow,
  prevStepId,
  useOnboardingStore,
} from '@/features/onboarding';

/**
 * Onboarding route (issue #13). A single route hosts the whole flow; step
 * navigation is driven by the onboarding store, not the router. Once there is
 * a step to go back to, the iOS edge swipe is turned off so it cannot close
 * setup by surprise; Back and Finish later stay on screen (ONB-2).
 */
export default function OnboardingRoute() {
  const hasPreviousStep = useOnboardingStore(
    (state) => prevStepId(state.currentStepId, state.draft) !== null,
  );
  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !hasPreviousStep }} />
      <OnboardingFlow />
    </>
  );
}
