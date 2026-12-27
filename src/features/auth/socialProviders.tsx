/**
 * Native social sign-in adapter — default/web stub (#203).
 *
 * Google Sign-In and Sign in with Apple are native modules. Metro resolves
 * socialProviders.native.ts on iOS and Android and this stub elsewhere, so the
 * web bundle never imports them. On web, both buttons are simply hidden and
 * the email form is the only way in.
 */
export type NativeTokenResult =
  | { type: 'success'; token: string; nonce?: string }
  | { type: 'cancelled' }
  | { type: 'error' };

export function isGoogleSignInAvailable(): boolean {
  return false;
}

export async function requestGoogleIdToken(): Promise<NativeTokenResult> {
  return { type: 'error' };
}

export async function signOutOfGoogle(): Promise<void> {
  // No-op: no native Google session on web.
}

export async function isAppleSignInAvailable(): Promise<boolean> {
  return false;
}

export async function requestAppleIdToken(): Promise<NativeTokenResult> {
  return { type: 'error' };
}

export interface AppleSignInButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

/** Never rendered on web (Apple is unavailable there). */
export function AppleSignInButton(_props: AppleSignInButtonProps) {
  return null;
}
