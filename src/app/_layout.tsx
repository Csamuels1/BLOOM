import '../../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useBrandFonts } from '@/design/fonts';
import { useScreenAnimation } from '@/design/screenTransitions';
import {
  AuthProvider,
  needsAgeConfirmation,
  useAuthStore,
} from '@/features/auth';
import { installGlobalCrashHandler } from '@/features/telemetry';

/**
 * Auth-gated navigator (issues #9, #10).
 *
 * Routing is decided by session state, not UI: each group only exists in the
 * navigation tree when its guard holds — `(recovery)` during a password reset,
 * `(consent)` while a new Google or Apple account has not confirmed 18+ (#203),
 * `(app)` while authenticated, `(auth)` otherwise — so a protected route cannot
 * be reached by manipulating screen state or deep links. While fonts load or the
 * session is still being restored, the splash is held.
 */
export function RootNavigator() {
  const status = useAuthStore((state) => state.status);
  const recovering = useAuthStore((state) => state.recovering);
  const needsAge = useAuthStore((state) =>
    needsAgeConfirmation(state.session?.user),
  );
  const fontsLoaded = useBrandFonts();
  // Signing in or out cross-fades between areas; none under Reduce Motion.
  const animation = useScreenAnimation('switch');

  if (!fontsLoaded || status === 'loading') {
    return null;
  }

  const isAuthenticated = status === 'authenticated';

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation }}>
        {/* Recovery takes precedence: after a reset link the user must set a new
            password before reaching the app, even though the session is valid. */}
        <Stack.Protected guard={recovering}>
          <Stack.Screen name="(recovery)" />
        </Stack.Protected>
        <Stack.Protected guard={!isAuthenticated && !recovering}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* 18+ gate (#203): a new Google or Apple account confirms before the
            app group exists at all. Email accounts confirmed on the register
            form and are never gated. */}
        <Stack.Protected guard={isAuthenticated && !recovering && needsAge}>
          <Stack.Screen name="(consent)" />
        </Stack.Protected>
        <Stack.Protected guard={isAuthenticated && !recovering && !needsAge}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // Sanitized, first-party crash reporting (#53). The app's own error handling
  // is unchanged — the previous global handler always still runs.
  useEffect(() => {
    installGlobalCrashHandler();
  }, []);

  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
