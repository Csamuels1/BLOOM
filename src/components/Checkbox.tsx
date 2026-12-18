import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, minTouchTarget, radii, spacing } from '@/design/tokens';

import { FieldError } from './TextField';
import { Body } from './Typography';

export interface CheckboxProps {
  /** Visible label; also the control's accessibility label. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Inline validation message shown when the box must be checked. */
  error?: string;
}

/**
 * The ivory tick for a selected plum box or disc. Drawn, not typed, so large
 * text settings can't push it out of its fixed-size container.
 */
export function TickMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" testID="tick-mark">
      <Path
        d="M6 12.5l4 4L18.5 8"
        fill="none"
        stroke={colors.ivory}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Accessible checkbox (issue #10). Exposes the `checkbox` role and checked
 * state to screen readers, and the whole row is a single 48dp touch target.
 */
export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        hitSlop={8}
        onPress={() => onChange(!checked)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: minTouchTarget,
          paddingVertical: spacing.xs,
        }}
      >
        <View
          // Decorative: the Pressable already conveys role and state.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: 24,
            height: 24,
            borderRadius: radii.button / 2,
            borderWidth: 2,
            borderColor: error ? colors.terracotta : colors.plum,
            backgroundColor: checked ? colors.plum : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {checked ? <TickMark /> : null}
        </View>
        <Body style={{ flex: 1 }}>{label}</Body>
      </Pressable>

      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

export default Checkbox;
