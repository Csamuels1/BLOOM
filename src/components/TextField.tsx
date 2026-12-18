import { type Ref, useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  colors,
  maxFontSizeMultiplier,
  minTouchTarget,
  radii,
  semanticColors,
  spacing,
  typography,
} from '@/design/tokens';

import { Caption, Typography } from './Typography';

export interface TextFieldProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor'
> {
  /** Visible label; also the input's accessibility label. */
  label: string;
  /** Inline validation message. Presence marks the field invalid. */
  error?: string;
  /** Optional helper text shown under the label. */
  hint?: string;
  /** Lets a form move focus to this field (return key "next", #146). */
  ref?: Ref<TextInput>;
}

/** Keeps the field the same size when its edge thickens on focus. */
const RESTING_BORDER = 1.5;
const FOCUS_BORDER = 2;

/**
 * Inline validation message shared by form controls: plum text beside a small
 * terracotta alert mark, so it is readable and never signalled by colour alone.
 * The mark is decorative; the text is announced politely.
 */
export function FieldError({ message }: { message: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.xs,
      }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ paddingTop: 1 }}
        testID="field-error-icon"
      >
        <Svg width={16} height={16} viewBox="0 0 16 16">
          <Circle
            cx={8}
            cy={8}
            r={7}
            fill="none"
            stroke={colors.terracotta}
            strokeWidth={1.6}
          />
          <Path
            d="M8 4.4v4.2"
            stroke={colors.terracotta}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Circle cx={8} cy={11.3} r={1.1} fill={colors.terracotta} />
        </Svg>
      </View>
      <Typography
        variant="caption"
        accessibilityLiveRegion="polite"
        role="alert"
        style={{ flexShrink: 1 }}
      >
        {message}
      </Typography>
    </View>
  );
}

/**
 * Accessible labeled text input (issue #10).
 *
 * The visible label is the accessibility label; errors are announced politely
 * and mark the field `aria-invalid`. Secure fields get an inline show/hide
 * toggle. An error is a warm terracotta edge and mark with plum text, never red
 * (docs/BRAND_AND_COPY.md).
 */
export function TextField({
  label,
  error,
  hint,
  secureTextEntry,
  onFocus,
  onBlur,
  ref,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isSecure = Boolean(secureTextEntry);
  const hideText = isSecure && !revealed;

  const borderColor = error
    ? colors.terracotta
    : focused
      ? colors.plum
      : semanticColors.borderStrong;
  const borderWidth = focused ? FOCUS_BORDER : RESTING_BORDER;
  const borderInset = FOCUS_BORDER - borderWidth;

  return (
    <View style={{ gap: spacing.xs }}>
      <Caption color="plum">{label}</Caption>
      {hint ? <Caption color="plum">{hint}</Caption> : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth,
          borderColor,
          borderRadius: radii.button,
          backgroundColor: colors.ivory,
          paddingHorizontal: spacing.md + borderInset,
          paddingVertical: borderInset,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          aria-invalid={Boolean(error)}
          secureTextEntry={hideText}
          placeholderTextColor={semanticColors.textMuted}
          allowFontScaling
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          ref={ref}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            // Compose with the caller (react-hook-form) instead of being
            // replaced by it, so the focus border clears on blur.
            setFocused(false);
            onBlur?.(event);
          }}
          style={{
            flex: 1,
            minHeight: minTouchTarget,
            paddingVertical: spacing.sm,
            color: colors.plum,
            fontFamily: 'Manrope',
            fontSize: typography.body.fontSize,
          }}
          {...rest}
        />

        {isSecure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={8}
            onPress={() => setRevealed((value) => !value)}
            style={{
              minHeight: minTouchTarget,
              justifyContent: 'center',
              paddingLeft: spacing.sm,
            }}
          >
            <Caption color="plum">{revealed ? 'Hide' : 'Show'}</Caption>
          </Pressable>
        ) : null}
      </View>

      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

export default TextField;
