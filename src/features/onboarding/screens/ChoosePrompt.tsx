import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { Body } from '@/components';

/**
 * A polite line shown when Continue is pressed before anything is chosen
 * (ONB-11). Continue stays enabled, so she is never left guessing why nothing
 * happens. Plum body text, not an error colour; announced politely.
 */
export function ChoosePrompt({ message }: { message: string }) {
  useEffect(() => {
    // iOS has no live regions; announce once instead.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  return (
    <Body accessibilityLiveRegion="polite" role="status">
      {message}
    </Body>
  );
}

export default ChoosePrompt;
