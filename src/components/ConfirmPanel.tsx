import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { commonCopy } from '@/content/common';
import { colors, radii, spacing } from '@/design/tokens';

import { Button } from './Button';
import { ButtonRow } from './ButtonRow';
import { Body, SectionTitle } from './Typography';

export interface ConfirmPanelProps {
  title: string;
  /** What will happen, in plain words. */
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** True while the confirmed action is running; both buttons pause. */
  busy?: boolean;
  testID?: string;
}

/**
 * A calm question shown in place, before something is removed (issue #175).
 * Mount it when the question is asked; it announces itself once.
 */
export function ConfirmPanel({
  title,
  body,
  confirmLabel,
  cancelLabel = commonCopy.cancel,
  onConfirm,
  onCancel,
  busy = false,
  testID,
}: ConfirmPanelProps) {
  useEffect(() => {
    if (Platform.OS === 'ios') {
      // iOS has no live regions; announce once instead.
      AccessibilityInfo.announceForAccessibility(`${title} ${body}`);
    }
    // Only when the question first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      testID={testID}
      accessibilityLiveRegion="polite"
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: colors.blush,
        backgroundColor: colors.ivory,
      }}
    >
      <View style={{ gap: spacing.xs }}>
        <SectionTitle>{title}</SectionTitle>
        <Body>{body}</Body>
      </View>
      <ButtonRow>
        <Button
          label={confirmLabel}
          variant="secondary"
          onPress={onConfirm}
          loading={busy}
        />
        <Button
          label={cancelLabel}
          variant="ghost"
          onPress={onCancel}
          disabled={busy}
        />
      </ButtonRow>
    </View>
  );
}

export default ConfirmPanel;
