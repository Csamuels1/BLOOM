import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';

import { Caption } from '@/components';
import { onboardingCopy as copy } from '@/content/onboarding';
import { motion } from '@/design/motion';
import { colors, radii, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';

import { ONBOARDING_SECTIONS, type OnboardingSection } from './steps';

const SECTION_NAMES: Record<OnboardingSection, string> = {
  about: copy.sectionAboutYou,
  recovery: copy.sectionRecovery,
  food: copy.sectionFood,
  nearly: copy.sectionNearlyThere,
};

/**
 * Where she is in setup (ONB-6): a section name over a quiet 4dp bar. It moves
 * by section, never by step, so it does not jump when an answer adds a step,
 * and it never goes backwards along the flow. The fill glides over 280ms, and
 * simply changes under Reduce Motion.
 */
export function SectionProgress({ section }: { section: OnboardingSection }) {
  const reduceMotion = useReducedMotion();
  const total = ONBOARDING_SECTIONS.length;
  const part = ONBOARDING_SECTIONS.indexOf(section) + 1;
  const name = SECTION_NAMES[section];
  const [fill] = useState(() => new Animated.Value(part / total));

  useEffect(() => {
    if (reduceMotion) {
      fill.stopAnimation();
      fill.setValue(part / total);
      return;
    }
    const animation = Animated.timing(fill, {
      toValue: part / total,
      duration: motion.duration.gentle,
      // Width cannot run on the native driver.
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [fill, part, total, reduceMotion]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={copy.progressLabel(part, total, name)}
      accessibilityValue={{ min: 0, max: total, now: part }}
      style={{ gap: spacing.xs }}
    >
      <Caption>{name}</Caption>
      <View
        style={{
          height: 4,
          borderRadius: radii.pill,
          backgroundColor: colors.mutedSage,
          overflow: 'hidden',
        }}
      >
        <Animated.View
          testID="section-progress-fill"
          style={{
            height: 4,
            borderRadius: radii.pill,
            backgroundColor: colors.plum,
            width: fill.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          }}
        />
      </View>
    </View>
  );
}

export default SectionProgress;
