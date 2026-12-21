import { type ComponentType, useEffect } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Body, Button, FadeIn, KeyboardSafeScrollView } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { colors, minTouchTarget, spacing } from '@/design/tokens';
import { track } from '@/features/telemetry';

import { leaveOnboarding } from './leave';
import { useOnboardingStore } from './onboardingStore';
import { CycleStep } from './screens/CycleStep';
import { DietaryAllergensStep } from './screens/DietaryAllergensStep';
import { FeedingStep } from './screens/FeedingStep';
import { GoalStep } from './screens/GoalStep';
import { PostpartumMonthsStep } from './screens/PostpartumMonthsStep';
import { PostpartumStep } from './screens/PostpartumStep';
import { PregnancyBoundaryStep } from './screens/PregnancyBoundaryStep';
import { PregnancyStep } from './screens/PregnancyStep';
import { PreviewStep } from './screens/PreviewStep';
import { RegionUnitsStep } from './screens/RegionUnitsStep';
import { StatsStep } from './screens/StatsStep';
import { WelcomeStep } from './screens/WelcomeStep';
import { SectionProgress } from './SectionProgress';
import {
  isOptionalStep,
  prevStepId,
  sectionFor,
  type OnboardingStepId,
} from './steps';

/**
 * Store-driven onboarding host (issue #13). Renders the component for the
 * current step and the shared chrome: Back, Finish later, and the section
 * progress bar. Navigation lives in the store, so this is a single route
 * rather than one route per step. Every step has a finished screen (the record
 * below is exhaustive).
 */
// A full record: TypeScript enforces that every onboarding step has a screen.
const STEP_COMPONENTS: Record<OnboardingStepId, ComponentType> = {
  welcome: WelcomeStep,
  goal: GoalStep,
  pregnancy: PregnancyStep,
  'pregnancy-boundary': PregnancyBoundaryStep,
  postpartum: PostpartumStep,
  'postpartum-months': PostpartumMonthsStep,
  feeding: FeedingStep,
  stats: StatsStep,
  'region-units': RegionUnitsStep,
  'dietary-allergens': DietaryAllergensStep,
  cycle: CycleStep,
  preview: PreviewStep,
};

/** A quiet text control in the top bar; plum text (SYS-1), 48dp target. */
function HeaderAction({
  label,
  onPress,
  chevron = false,
}: {
  label: string;
  onPress: () => void;
  chevron?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={{ minHeight: minTouchTarget }}
    >
      {/* Visual on a plain View, not the style function (#146). */}
      {({ pressed }) => (
        <View
          style={{
            minHeight: minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            opacity: pressed ? 0.6 : 1,
          }}
        >
          {chevron ? (
            <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
              <Path
                d="M15 5l-7 7 7 7"
                stroke={colors.plum}
                strokeWidth={2}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ) : null}
          <Body>{label}</Body>
        </View>
      )}
    </Pressable>
  );
}

export function OnboardingFlow() {
  const currentStepId = useOnboardingStore((state) => state.currentStepId);
  const draft = useOnboardingStore((state) => state.draft);
  const back = useOnboardingStore((state) => state.back);
  const skip = useOnboardingStore((state) => state.skip);

  // Allowlisted, fixed-schema analytics (#53): fired once when the flow opens.
  useEffect(() => {
    void track('onboarding_started');
  }, []);

  const StepComponent = STEP_COMPONENTS[currentStepId];
  const canGoBack = prevStepId(currentStepId, draft) !== null;
  const canSkip = isOptionalStep(currentStepId);
  const section = sectionFor(currentStepId);
  // The care boundary carries its own way back to BLOOM.
  const canFinishLater = currentStepId !== 'pregnancy-boundary';

  // Android Back goes one step back while there is one (ONB-2); on the first
  // step it leaves setup as usual. Her answers are saved either way.
  useEffect(() => {
    if (!canGoBack) return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        back();
        return true;
      },
    );
    return () => subscription.remove();
  }, [canGoBack, back]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ivory }}>
      <View
        style={{
          gap: spacing.sm,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.sm,
          maxWidth: 528,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: minTouchTarget,
          }}
        >
          {canGoBack ? (
            <HeaderAction label={copy.back} onPress={() => back()} chevron />
          ) : (
            <View />
          )}
          {canFinishLater ? (
            <HeaderAction label={copy.finishLater} onPress={leaveOnboarding} />
          ) : null}
        </View>
        {section ? <SectionProgress section={section} /> : null}
      </View>

      {/* Keyed by step: each step opens at the top (ONB-1). */}
      <KeyboardSafeScrollView
        key={currentStepId}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      >
        <View
          style={{
            padding: spacing.xl,
            gap: spacing.sm,
            maxWidth: 480,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {/* A soft fade between steps; none under Reduce Motion. */}
          <FadeIn>
            <StepComponent />
          </FadeIn>
          {canSkip ? (
            <Button label={copy.skip} variant="ghost" onPress={() => skip()} />
          ) : null}
        </View>
      </KeyboardSafeScrollView>
    </SafeAreaView>
  );
}

export default OnboardingFlow;
