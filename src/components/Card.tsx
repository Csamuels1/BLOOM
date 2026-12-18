import { View, type ViewProps, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '@/design/tokens';

export interface CardProps extends ViewProps {
  /**
   * `surface` (muted sage) is the default card background. `plain` is ivory
   * with a thin muted-sage edge, so it is visible on an ivory screen.
   */
  tone?: 'surface' | 'plain';
}

/**
 * Soft, low-elevation surface for grouping content (docs/BRAND_AND_COPY.md:
 * 16px radius, minimal elevation; pure white is never a default background).
 */
export function Card({ tone = 'surface', style, ...rest }: CardProps) {
  const base: ViewStyle = {
    backgroundColor: tone === 'surface' ? colors.mutedSage : colors.ivory,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    ...(tone === 'plain'
      ? { borderWidth: 1, borderColor: colors.mutedSage }
      : null),
  };

  return <View style={[base, style]} {...rest} />;
}

export default Card;
