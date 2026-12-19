import { useEffect, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';

import { motion } from '@/design/motion';
import { useReducedMotion } from '@/design/useReducedMotion';
import {
  colors,
  minTouchTarget,
  radii,
  semanticColors,
  spacing,
} from '@/design/tokens';

import { TickMark } from './Checkbox';
import { Body, SectionTitle } from './Typography';

export interface ChoiceCardProps {
  /** Visible title; the first part of the control's accessibility label. */
  title: string;
  /** Optional supporting line, read out after the title. */
  body?: string;
  selected: boolean;
  onSelect: () => void;
  /**
   * Semantics of the choice. `radio` for a single-select group (wrap the group
   * in a View with accessibilityRole="radiogroup"); `checkbox` for multi-select.
   */
  role?: 'radio' | 'checkbox';
}

/** Joins the title and body so neither depends on hints being turned on. */
function spokenLabel(title: string, body?: string): string {
  if (!body) return title;
  return /[.!?]$/.test(title) ? `${title} ${body}` : `${title}. ${body}`;
}

/** The tick fades in softly; under reduce-motion it is simply there. */
function FadingTick({ reduceMotion }: { reduceMotion: boolean }) {
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: motion.duration.quick,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion]);

  return (
    <Animated.View style={reduceMotion ? null : { opacity }}>
      <TickMark />
    </Animated.View>
  );
}

/**
 * Accessible selectable card for onboarding choices (issue #13). Exposes its
 * role and selected state to screen readers and is a single large touch target.
 * Selection is shown by a plum tick mark (round for radio, square for checkbox)
 * as well as a terracotta border and sage tint, so it never relies on colour.
 */
export function ChoiceCard({
  title,
  body,
  selected,
  onSelect,
  role = 'radio',
}: ChoiceCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={spokenLabel(title, body)}
      accessibilityState={{ selected, checked: selected }}
      onPress={onSelect}
    >
      {/* Visual on a plain View, not the style function (#146: not applied on Android). */}
      {({ pressed }) => (
        <View
          style={{
            minHeight: minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.lg,
            borderRadius: radii.card,
            borderWidth: 2,
            borderColor: selected
              ? colors.terracotta
              : semanticColors.borderStrong,
            backgroundColor: selected ? colors.mutedSage : colors.ivory,
            opacity: pressed && !reduceMotion ? 0.9 : 1,
          }}
        >
          <View style={{ flex: 1, gap: spacing.xs }}>
            <SectionTitle>{title}</SectionTitle>
            {body ? <Body>{body}</Body> : null}
          </View>
          <View
            // Decorative: the Pressable already conveys role and state.
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="choice-indicator"
            style={{
              width: 24,
              height: 24,
              borderRadius: role === 'radio' ? radii.pill : radii.button / 2,
              borderWidth: 2,
              borderColor: selected ? colors.plum : semanticColors.borderStrong,
              backgroundColor: selected ? colors.plum : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {selected ? <FadingTick reduceMotion={reduceMotion} /> : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

export default ChoiceCard;
