import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { commonCopy } from '@/content/common';
import { spacing } from '@/design/tokens';

export interface LoadingRegionProps {
  /** What is loading, read out by screen readers. */
  label?: string;
  /** Skeletons shaped like the content to come. Hidden from screen readers. */
  children: ReactNode;
  /** Layout of the skeletons, e.g. a different gap. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Wraps skeletons so a screen reader meets one labelled "busy" element instead
 * of silence (issue #175).
 */
export function LoadingRegion({
  label = commonCopy.loading,
  children,
  style,
  testID,
}: LoadingRegionProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      testID={testID}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[{ gap: spacing.md }, style]}
      >
        {children}
      </View>
    </View>
  );
}

export default LoadingRegion;
