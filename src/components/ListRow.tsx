import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, spacing } from '@/design/tokens';

import { Body, Caption } from './Typography';

/** Rows sit a little taller than the 48dp minimum target. */
const ROW_MIN_HEIGHT = 56;

export interface ListRowProps {
  label: string;
  /** Optional supporting line; read out after the label. */
  caption?: string;
  onPress: () => void;
  /** `link` (default) opens another page; `button` acts in place. */
  role?: 'link' | 'button';
  /** Draws a line under the row. Leave it off the last row in a group. */
  divider?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * One row in a list of places to go (issue #175). It has no side padding or
 * border of its own, so rows can be grouped inside one card.
 */
export function ListRow({
  label,
  caption,
  onPress,
  role = 'link',
  divider = false,
  disabled = false,
  accessibilityHint,
  testID,
}: ListRowProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={caption ? `${label}. ${caption}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: ROW_MIN_HEIGHT,
        borderBottomWidth: divider ? 1 : 0,
        borderBottomColor: colors.mutedSage,
      }}
      testID={testID}
    >
      {({ pressed }) => (
        <View
          style={{
            minHeight: ROW_MIN_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingVertical: spacing.sm,
            opacity: disabled ? 0.5 : pressed ? 0.6 : 1,
          }}
        >
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Body>{label}</Body>
            {caption ? <Caption>{caption}</Caption> : null}
          </View>
          <Svg width={16} height={16} viewBox="0 0 24 24" accessible={false}>
            <Path
              d="M9 5l7 7-7 7"
              fill="none"
              stroke={colors.plum}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      )}
    </Pressable>
  );
}

export default ListRow;
