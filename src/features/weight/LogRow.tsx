import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Body, Caption } from '@/components';
import { commonCopy } from '@/content/common';
import { colors, radii, spacing } from '@/design/tokens';

/** Rows sit a little taller than the 48dp minimum target. */
const ROW_MIN_HEIGHT = 56;

/**
 * "12 December", with the year when it is not this year. Built from the date's
 * parts at local noon, so no timezone or daylight-saving shift moves the day.
 */
export function formatEntryDate(isoDate: string, now: Date = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = commonCopy.months[Number(match[2]) - 1];
  if (!month) return isoDate;
  const words = `${Number(match[3])} ${month}`;
  return year === now.getFullYear() ? words : `${words} ${year}`;
}

export interface LogRowProps {
  /** The date, in words. It leads, so the number is never the headline. */
  lead: string;
  /** Shown beside the date, e.g. the weight. */
  detail?: string;
  /** Optional second line, e.g. a note. */
  note?: string | null;
  /** Full spoken label, e.g. "12 December, 68.4 kg. Edit." */
  accessibilityLabel: string;
  /** True while the row is open for editing. */
  expanded: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Content shown inside the row while it is open (the edit form). */
  children?: ReactNode;
  /** Content shown under the row whether or not it is open ("Saved"). */
  footer?: ReactNode;
  testID?: string;
}

/**
 * A compact, outlined log row (issue #183, LOG-4). Tapping it opens the edit
 * form inside the row, so the form is always where she tapped.
 */
export function LogRow({
  lead,
  detail,
  note,
  accessibilityLabel,
  expanded,
  onPress,
  disabled = false,
  children,
  footer,
  testID,
}: LogRowProps) {
  return (
    <View
      testID={testID}
      style={{
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: expanded ? colors.plum : colors.mutedSage,
        backgroundColor: colors.ivory,
        paddingHorizontal: spacing.lg,
      }}
    >
      {expanded ? (
        <View style={{ minHeight: ROW_MIN_HEIGHT, justifyContent: 'center' }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              columnGap: spacing.md,
              paddingVertical: spacing.sm,
            }}
          >
            <Body style={{ flexGrow: 1 }}>{lead}</Body>
            {detail ? <Body>{detail}</Body> : null}
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ expanded: false, disabled }}
          disabled={disabled}
          onPress={onPress}
          style={{ minHeight: ROW_MIN_HEIGHT }}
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
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    columnGap: spacing.md,
                  }}
                >
                  <Body style={{ flexGrow: 1 }}>{lead}</Body>
                  {detail ? <Body>{detail}</Body> : null}
                </View>
                {note ? <Caption numberOfLines={1}>{note}</Caption> : null}
              </View>
              <Svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                accessible={false}
              >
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
      )}

      {expanded && children ? (
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          {children}
        </View>
      ) : null}

      {footer ? (
        <View style={{ paddingBottom: spacing.sm }}>{footer}</View>
      ) : null}
    </View>
  );
}

export default LogRow;
