import { View } from 'react-native';

import { Skeleton } from '@/components';
import { colors, radii, spacing } from '@/design/tokens';

import { COMPACT_THUMB_SIZE } from './MealCard';

/**
 * Loading placeholder shaped like a MealCard (#181, TOD-9), so the meals area
 * holds its space and settles calmly instead of jumping when photos land.
 * `full` matches the lead photo card (a 16:10 photo block, then the slot, name
 * and calories); `compact` matches a "Later today" row with its 72dp square.
 * Purely decorative for assistive tech; the surrounding `LoadingRegion`
 * announces that the day is loading. The pulse stops under reduce-motion.
 */
export function MealCardSkeleton({
  variant = 'full',
}: {
  variant?: 'full' | 'compact';
}) {
  const frame = {
    backgroundColor: colors.ivory,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.blush,
    overflow: 'hidden' as const,
  };

  if (variant === 'compact') {
    return (
      <View
        testID="meal-skeleton-compact"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          ...frame,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          marginTop: 3,
        }}
      >
        <Skeleton
          width={COMPACT_THUMB_SIZE}
          height={COMPACT_THUMB_SIZE}
          radius={radii.button}
        />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <Skeleton width="30%" height={12} />
          <Skeleton width="85%" height={16} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
    );
  }

  return (
    <View
      testID="meal-skeleton-full"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={frame}
    >
      <View style={{ width: '100%', aspectRatio: 16 / 10 }}>
        <Skeleton width="100%" height={0} radius={0} style={{ flex: 1 }} />
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.sm, marginTop: 3 }}>
        <Skeleton width="25%" height={12} />
        <Skeleton width="80%" height={18} />
        <Skeleton width="40%" height={12} />
        <Skeleton width="30%" height={12} />
      </View>
    </View>
  );
}

export default MealCardSkeleton;
