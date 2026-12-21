import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, SectionTitle } from '@/components';
import { colors, radii, spacing } from '@/design/tokens';

export interface RetryNoticeProps {
  title: string;
  message: string;
  retryLabel: string;
  /**
   * Runs the failed action again. The button shows its loading state until the
   * promise settles; the caller decides whether the notice then goes away.
   */
  onRetry: () => Promise<unknown>;
  testID?: string;
}

/**
 * A gentle notice for an action that did not go through (issue #183, LOG-1).
 * Unlike a plain dismiss, "Try again" re-runs the action and shows that it is
 * working. It sits beside the form or row it belongs to and is announced
 * politely. Calm colours only: a blush edge on ivory, plum text.
 */
export function RetryNotice({
  title,
  message,
  retryLabel,
  onRetry,
  testID,
}: RetryNoticeProps) {
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function retry() {
    if (busy) return;
    setBusy(true);
    try {
      await onRetry();
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <View
      testID={testID}
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: colors.ivory,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: colors.blush,
        padding: spacing.lg,
        gap: spacing.sm,
      }}
    >
      <SectionTitle>{title}</SectionTitle>
      <Body>{message}</Body>
      <Button
        label={retryLabel}
        variant="secondary"
        loading={busy}
        onPress={() => void retry()}
      />
    </View>
  );
}

export default RetryNotice;
