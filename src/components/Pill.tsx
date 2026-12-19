import {
  Pressable,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import {
  colors,
  minTouchTarget,
  radii,
  semanticColors,
  spacing,
} from '@/design/tokens';

import { Typography } from './Typography';

export interface PillProps extends Omit<
  PressableProps,
  'children' | 'style' | 'disabled' | 'role'
> {
  label: string;
  /** Selected (filled) vs unselected (outlined). */
  selected?: boolean;
  disabled?: boolean;
  /**
   * Semantics of the pill. `button` (default) reports `selected`; `radio` (in a
   * View with accessibilityRole="radiogroup") and `checkbox` report `checked`.
   */
  role?: 'button' | 'radio' | 'checkbox';
}

/**
 * Fully-rounded selectable chip for choices and filters (docs/BRAND_AND_COPY.md:
 * pills use full radius). Exposes its selected state to assistive tech.
 */
export function Pill({
  label,
  selected = false,
  disabled = false,
  role = 'button',
  accessibilityLabel,
  ...rest
}: PillProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        role === 'button'
          ? { selected, disabled }
          : { checked: selected, disabled }
      }
      disabled={disabled}
      hitSlop={8}
      style={{ alignSelf: 'flex-start' }}
      {...rest}
    >
      {/* Visual on a plain View, not the style function (#146): a selected
          pill is ivory text and vanished when the fill was not applied. */}
      {({ pressed }) => {
        const face: ViewStyle = {
          minHeight: minTouchTarget,
          justifyContent: 'center',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: selected ? colors.plum : semanticColors.borderStrong,
          backgroundColor: selected ? colors.plum : 'transparent',
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        };
        return (
          <View style={face}>
            <Typography variant="caption" color={selected ? 'ivory' : 'plum'}>
              {label}
            </Typography>
          </View>
        );
      }}
    </Pressable>
  );
}

export default Pill;
