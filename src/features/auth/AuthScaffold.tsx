import { type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Body,
  FadeIn,
  Illustration,
  KeyboardSafeScrollView,
  PageTitle,
  Typography,
} from '@/components';
import { colors, spacing } from '@/design/tokens';

/**
 * Shared layout for the auth screens (issue #10): safe area, a keyboard-aware
 * scroll that keeps the primary action reachable on Android too (#146), a
 * centered single column, and the brand wordmark and screen heading. The
 * wordmark is not a heading, so each screen has one main heading (AUTH-4).
 * Sign-in and register add the blossom, which settles in gently and simply
 * appears under Reduce Motion.
 */
export function AuthScaffold({
  heading,
  intro,
  children,
  footer,
  illustration = false,
}: {
  heading: string;
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Show the decorative blossom above the wordmark (sign-in, register). */
  illustration?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ivory }}>
      <KeyboardSafeScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      >
        <View
          style={{
            gap: spacing.lg,
            padding: spacing.xl,
            maxWidth: 480,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {illustration ? (
            <FadeIn variant="settle" style={{ alignItems: 'center' }}>
              <Illustration name="blossom" size={96} />
            </FadeIn>
          ) : null}
          <Typography variant="display">BLOOM</Typography>
          <PageTitle>{heading}</PageTitle>
          {intro ? <Body>{intro}</Body> : null}
          {children}
          {footer ? <View style={{ gap: spacing.sm }}>{footer}</View> : null}
        </View>
      </KeyboardSafeScrollView>
    </SafeAreaView>
  );
}

export default AuthScaffold;
