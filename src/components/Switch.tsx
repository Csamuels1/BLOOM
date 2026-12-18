import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';

import { motion } from '@/design/motion';
import { colors, minTouchTarget, radii, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';

import { Body, Caption } from './Typography';

const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 32;
const TRACK_EDGE = 2;
const KNOB_SIZE = 20;
const KNOB_INSET = 4;
const KNOB_TRAVEL = TRACK_WIDTH - 2 * (TRACK_EDGE + KNOB_INSET) - KNOB_SIZE;

export interface SwitchProps {
  /** Visible label; also the control's accessibility label. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Optional supporting line under the label, read out as a hint. */
  caption?: string;
  disabled?: boolean;
  testID?: string;
}

/**
 * On/off setting (issue #175). The whole row is one touch target. Off and on
 * differ by fill and knob position, and the plum edge stays visible on both
 * ivory and sage surfaces.
 */
export function Switch({
  label,
  checked,
  onChange,
  caption,
  disabled = false,
  testID,
}: SwitchProps) {
  const reduceMotion = useReducedMotion();
  const [slide] = useState(() => new Animated.Value(checked ? 1 : 0));
  const shown = useRef(checked);

  useEffect(() => {
    const toValue = checked ? 1 : 0;
    const changed = shown.current !== checked;
    shown.current = checked;
    if (reduceMotion || !changed) {
      slide.setValue(toValue);
      return;
    }
    const animation = Animated.timing(slide, {
      toValue,
      duration: motion.duration.quick,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [checked, reduceMotion, slide]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={caption}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={{ minHeight: minTouchTarget }}
      testID={testID}
    >
      {({ pressed }) => (
        <View
          style={{
            minHeight: minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingVertical: spacing.xs,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          }}
        >
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Body>{label}</Body>
            {caption ? <Caption>{caption}</Caption> : null}
          </View>
          <View
            testID={testID ? `${testID}-track` : undefined}
            style={{
              width: TRACK_WIDTH,
              height: TRACK_HEIGHT,
              borderRadius: radii.pill,
              borderWidth: TRACK_EDGE,
              borderColor: colors.plum,
              backgroundColor: checked ? colors.plum : colors.ivory,
              justifyContent: 'center',
              paddingHorizontal: KNOB_INSET,
            }}
          >
            <Animated.View
              testID={testID ? `${testID}-knob` : undefined}
              style={{
                width: KNOB_SIZE,
                height: KNOB_SIZE,
                borderRadius: radii.pill,
                backgroundColor: checked ? colors.ivory : colors.plum,
                transform: [
                  {
                    translateX: slide.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, KNOB_TRAVEL],
                    }),
                  },
                ],
              }}
            />
          </View>
        </View>
      )}
    </Pressable>
  );
}

export default Switch;
