import type { SupabaseClient } from '@supabase/supabase-js';

import {
  requestAppleIdToken,
  requestGoogleIdToken,
  signOutOfGoogle,
} from './socialProviders';

/**
 * Social sign-in (#203): get an ID token from the native Google or Apple
 * sheet, then exchange it with Supabase (`signInWithIdToken`). On success the
 * session flips and the root guard routes on: to the 18+ confirmation for a new
 * social account, otherwise into the app.
 *
 * Only the ID token is used. The Google name and photo are never read, stored,
 * displayed or logged by the app, and failures are never logged with token
 * contents.
 */
export type SocialSignInResult =
  { status: 'signed_in' } | { status: 'cancelled' } | { status: 'failed' };

export async function signInWithGoogle(
  client: SupabaseClient,
): Promise<SocialSignInResult> {
  const result = await requestGoogleIdToken();
  if (result.type === 'cancelled') return { status: 'cancelled' };
  if (result.type === 'error') return { status: 'failed' };

  try {
    const { error } = await client.auth.signInWithIdToken({
      provider: 'google',
      token: result.token,
    });
    return error ? { status: 'failed' } : { status: 'signed_in' };
  } catch {
    return { status: 'failed' };
  } finally {
    // The app needs no Google session once the token is exchanged. Signing out
    // of it also means the account picker shows again next time.
    await signOutOfGoogle();
  }
}

export async function signInWithApple(
  client: SupabaseClient,
): Promise<SocialSignInResult> {
  const result = await requestAppleIdToken();
  if (result.type === 'cancelled') return { status: 'cancelled' };
  if (result.type === 'error' || !result.nonce) return { status: 'failed' };

  try {
    const { error } = await client.auth.signInWithIdToken({
      provider: 'apple',
      token: result.token,
      // The raw nonce; Apple signed its SHA-256 hash into the token.
      nonce: result.nonce,
    });
    return error ? { status: 'failed' } : { status: 'signed_in' };
  } catch {
    return { status: 'failed' };
  }
}
