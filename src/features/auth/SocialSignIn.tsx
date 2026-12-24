import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { Caption, FieldError } from '@/components';
import { authCopy as copy } from '@/content/auth';
import { motion } from '@/design/motion';
import { useReducedMotion } from '@/design/useReducedMotion';
import {
  minTouchTarget,
  radii,
  semanticColors,
  spacing,
} from '@/design/tokens';
import { getSupabaseClient } from '@/lib/supabase';

import { GoogleLogo } from './GoogleLogo';
import {
  AppleSignInButton,
  isAppleSignInAvailable,
  isGoogleSignInAvailable,
} from './socialProviders';
import {
  signInWithApple,
  signInWithGoogle,
  type SocialSignInResult,
} from './socialAuthService';

// Google's branding guidelines for the light button: white fill, a 1px
// #747775 edge and #1F1F1F label. These are Google's values, not BLOOM tokens.
const GOOGLE_FILL = '#FFFFFF';
const GOOGLE_EDGE = '#747775';
const GOOGLE_TEXT = '#1F1F1F';

type Provider = 'google' | 'apple';

/**
 * "Continue with Google" (Android and iOS) and "Sign in with Apple" (iOS
 * only), with a quiet "or use your email" divider, shown above the email form
 * on sign-in and register (#203).
 *
 * A button only appears when it can work: its client ID is configured and the
 * native module is present (not Expo Go, not web). With neither available the
 * whole block, divider included, renders nothing. A cancelled sheet does
 * nothing; a failure shows calm copy. On success the session flips and the
 * root guard routes on, so there is no navigation here.
 */
export function SocialSignIn() {
  const [googleAvailable] = useState(isGoogleSignInAvailable);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void isAppleSignInAvailable().then((available) => {
      if (active) setAppleAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!googleAvailable && !appleAvailable) return null;

  async function run(provider: Provider) {
    if (busy) return;
    setBusy(provider);
    setError(null);
    let result: SocialSignInResult;
    try {
      const client = getSupabaseClient();
      result =
        provider === 'google'
          ? await signInWithGoogle(client)
          : await signInWithApple(client);
    } catch {
      result = { status: 'failed' };
    }
    setBusy(null);
    if (result.status === 'failed') {
      setError(
        provider === 'google' ? copy.errGoogleSignIn : copy.errAppleSignIn,
      );
    }
  }

  return (
    <View style={{ gap: spacing.md }} testID="social-sign-in">
      {googleAvailable ? (
        <GoogleButton
          loading={busy === 'google'}
          disabled={busy !== null}
          onPress={() => void run('google')}
        />
      ) : null}
      {appleAvailable ? (
        <AppleSignInButton
          disabled={busy !== null}
          onPress={() => void run('apple')}
        />
      ) : null}

      {error ? <FieldError message={error} /> : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: spacing.xs,
        }}
      >
        <View
          style={{
            flex: 1,
            height: 1,
            backgroundColor: semanticColors.borderStrong,
          }}
        />
        <Caption>{copy.socialDivider}</Caption>
        <View
          style={{
            flex: 1,
            height: 1,
            backgroundColor: semanticColors.borderStrong,
          }}
        />
      </View>
    </View>
  );
}

/**
 * Google's standard light "Continue with Google" button: the "G" logo and
 * label on white, 48dp tall. Visuals live on an inner View (never a Pressable
 * style function, #146).
 */
function GoogleButton({
  onPress,
  loading,
  disabled,
}: {
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy.continueWithGoogle}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: minTouchTarget }}
      testID="google-sign-in-button"
    >
      {({ pressed }) => {
        const pressedActive = pressed && !disabled;
        const face: ViewStyle = {
          minHeight: minTouchTarget,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          borderRadius: radii.button,
          borderWidth: 1,
          borderColor: GOOGLE_EDGE,
          backgroundColor: GOOGLE_FILL,
          opacity: disabled && !loading ? 0.6 : pressedActive ? 0.85 : 1,
          // Always an array: never hand the native view `transform: undefined`.
          transform: [
            { scale: pressedActive && !reduceMotion ? motion.pressScale : 1 },
          ],
        };
        return (
          <View style={face}>
            {loading ? (
              <ActivityIndicator color={GOOGLE_TEXT} />
            ) : (
              <>
                <GoogleLogo size={20} />
                <Text
                  style={{
                    color: GOOGLE_TEXT,
                    fontSize: 16,
                    fontWeight: '500',
                    textAlign: 'center',
                  }}
                >
                  {copy.continueWithGoogle}
                </Text>
              </>
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

export default SocialSignIn;
