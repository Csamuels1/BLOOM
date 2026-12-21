import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Body } from '@/components';
import { colors, spacing } from '@/design/tokens';

/**
 * Good news in the auth flows (AUTH-2): plum text beside the sage tick used by
 * SavedConfirmation, so it never looks like an error. It stays on screen and is
 * announced politely (a live region on Android, an announcement on iOS).
 */
export function SuccessMessage({ message }: { message: string }) {
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
      }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ paddingTop: 2 }}
        testID="success-tick"
      >
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={11} fill={colors.sage} />
          <Path
            d="M7 12.5l3.2 3.2L17 9"
            fill="none"
            stroke={colors.ivory}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <Body
        accessibilityLiveRegion="polite"
        role="status"
        style={{ flexShrink: 1 }}
      >
        {message}
      </Body>
    </View>
  );
}

export default SuccessMessage;
