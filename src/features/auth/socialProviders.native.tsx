import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { minTouchTarget, radii } from '@/design/tokens';

import { getSocialAuthConfig } from './socialConfig';
import type {
  AppleSignInButtonProps,
  NativeTokenResult,
} from './socialProviders';

/**
 * Native social sign-in adapter (#203). Metro resolves this on iOS and
 * Android; socialProviders.tsx is the web stub.
 *
 * Both SDKs are loaded lazily and defensively. Google Sign-In's native module
 * is missing in Expo Go and its import throws there, so a failed load means
 * "unavailable" and the button is hidden instead of crashing the screen. Apple
 * sign-in in Expo Go would carry Expo Go's own bundle ID, which Supabase
 * rejects, so it is hidden there too.
 *
 * Only the ID token leaves this file. The Google name and photo the SDK
 * returns are never read, stored, displayed or logged.
 */
export type { AppleSignInButtonProps, NativeTokenResult };

type GoogleModule = typeof import('@react-native-google-signin/google-signin');
type AppleModule = typeof import('expo-apple-authentication');

function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

let googleModule: GoogleModule | null | undefined;
let appleModule: AppleModule | null | undefined;

function loadGoogle(): GoogleModule | null {
  if (googleModule === undefined) {
    try {
      /* eslint-disable @typescript-eslint/no-require-imports */
      googleModule =
        require('@react-native-google-signin/google-signin') as GoogleModule;
      /* eslint-enable @typescript-eslint/no-require-imports */
    } catch {
      googleModule = null;
    }
  }
  return googleModule;
}

function loadApple(): AppleModule | null {
  if (appleModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      appleModule = require('expo-apple-authentication') as AppleModule;
    } catch {
      appleModule = null;
    }
  }
  return appleModule;
}

function hasGoogleClientIds(): boolean {
  const { googleWebClientId, googleIosClientId } = getSocialAuthConfig();
  if (!googleWebClientId) return false;
  // iOS also needs its own client ID (and the matching URL scheme in the build).
  return Platform.OS !== 'ios' || googleIosClientId.length > 0;
}

/** True when the Google button can work: client IDs set and the SDK present. */
export function isGoogleSignInAvailable(): boolean {
  if (isExpoGo() || !hasGoogleClientIds()) return false;
  return loadGoogle() !== null;
}

/** Configured before every sign-in; cheap, and always matches the config. */
function configureGoogle(google: GoogleModule): void {
  const { googleWebClientId, googleIosClientId } = getSocialAuthConfig();
  google.GoogleSignin.configure({
    // The ID token's audience: the Web client registered in Supabase.
    webClientId: googleWebClientId,
    ...(Platform.OS === 'ios' ? { iosClientId: googleIosClientId } : {}),
    // No extra scopes: only the library's default email and basic profile.
    // No server auth code: the app needs the ID token only.
    offlineAccess: false,
  });
}

export async function requestGoogleIdToken(): Promise<NativeTokenResult> {
  const google = isGoogleSignInAvailable() ? loadGoogle() : null;
  if (!google) return { type: 'error' };

  try {
    configureGoogle(google);
    if (Platform.OS === 'android') {
      await google.GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
    }
    const response = await google.GoogleSignin.signIn();
    if (response.type === 'cancelled') return { type: 'cancelled' };
    const token = response.data.idToken;
    return token ? { type: 'success', token } : { type: 'error' };
  } catch (error) {
    if (
      google.isErrorWithCode(error) &&
      (error.code === google.statusCodes.SIGN_IN_CANCELLED ||
        // A second tap while the sheet is already open: nothing to show.
        error.code === google.statusCodes.IN_PROGRESS)
    ) {
      return { type: 'cancelled' };
    }
    return { type: 'error' };
  }
}

/** Best effort: drop the native Google session once it is no longer needed. */
export async function signOutOfGoogle(): Promise<void> {
  const google = googleModule;
  if (!google) return;
  try {
    await google.GoogleSignin.signOut();
  } catch {
    // Nothing to undo; the Supabase session is what signs the user in.
  }
}

/** True on iOS builds (not Expo Go) where Sign in with Apple is offered. */
export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios' || isExpoGo()) return false;
  const apple = loadApple();
  if (!apple) return false;
  try {
    return await apple.isAvailableAsync();
  } catch {
    return false;
  }
}

/** A random raw nonce, hex encoded. Apple receives only its SHA-256 hash. */
async function createNonce(): Promise<{ raw: string; hashed: string }> {
  const bytes = Crypto.getRandomBytes(32);
  const raw = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  const hashed = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    raw,
  );
  return { raw, hashed };
}

export async function requestAppleIdToken(): Promise<NativeTokenResult> {
  const apple = Platform.OS === 'ios' ? loadApple() : null;
  if (!apple) return { type: 'error' };

  try {
    const nonce = await createNonce();
    const credential = await apple.signInAsync({
      // Email only: the full name is not requested.
      requestedScopes: [apple.AppleAuthenticationScope.EMAIL],
      nonce: nonce.hashed,
    });
    return credential.identityToken
      ? { type: 'success', token: credential.identityToken, nonce: nonce.raw }
      : { type: 'error' };
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: unknown }).code === 'ERR_REQUEST_CANCELED'
    ) {
      return { type: 'cancelled' };
    }
    return { type: 'error' };
  }
}

/**
 * Apple's official button (Human Interface Guidelines): the system draws the
 * "Sign in with Apple" label and its accessible name. 48dp tall.
 */
export function AppleSignInButton({
  onPress,
  disabled,
}: AppleSignInButtonProps) {
  const apple = loadApple();
  if (!apple) return null;
  return (
    <apple.AppleAuthenticationButton
      buttonType={apple.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={apple.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={radii.button}
      style={{
        height: minTouchTarget,
        width: '100%',
        opacity: disabled ? 0.5 : 1,
      }}
      onPress={() => {
        if (!disabled) onPress();
      }}
      testID="apple-sign-in-button"
    />
  );
}
