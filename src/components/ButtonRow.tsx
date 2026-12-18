import { Children, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { maxFontSizeMultiplier, spacing } from '@/design/tokens';

export interface ButtonRowProps {
  /** The buttons, as direct children (a fragment counts as one button). */
  children: ReactNode;
  /** Width each button needs at normal text size before the row wraps. */
  minButtonWidth?: number;
  testID?: string;
}

/**
 * Buttons side by side that share the width, and stack when they no longer fit
 * (issue #175). The width each one asks for grows with the reader's text size,
 * so at large sizes the row wraps instead of squeezing its labels.
 */
export function ButtonRow({
  children,
  minButtonWidth = 140,
  testID,
}: ButtonRowProps) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), maxFontSizeMultiplier);

  return (
    <View
      testID={testID}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
    >
      {Children.toArray(children).map((child, index) => (
        <View
          key={index}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: minButtonWidth * scale,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

export default ButtonRow;
