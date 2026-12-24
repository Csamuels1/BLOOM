import type { User } from '@supabase/supabase-js';

/**
 * 18+ gate for social accounts (#203).
 *
 * Email registration cannot finish without the 18+ checkbox, and records it as
 * `user_metadata.age_confirmed`. A Google or Apple sign-in creates an account
 * without that form, so such a user must confirm before the app is reachable.
 * The root navigator uses this to decide which route group exists.
 *
 * Only Google and Apple identities are gated. An account that has an email
 * identity went through the register form, so existing email users (including
 * those registered before the metadata was recorded, and any who later link
 * Google with the same email) are never blocked.
 *
 * This is the user's own attestation, not an authorization decision, so
 * user-editable metadata is appropriate here (AGENTS.md reserves
 * `app_metadata` for staff roles).
 */
const GATED_PROVIDERS = new Set(['google', 'apple']);

function providersOf(user: User): Set<string> {
  const providers = new Set<string>();
  const appMetadata: Record<string, unknown> = user.app_metadata ?? {};
  if (typeof appMetadata.provider === 'string') {
    providers.add(appMetadata.provider);
  }
  if (Array.isArray(appMetadata.providers)) {
    for (const provider of appMetadata.providers) {
      if (typeof provider === 'string') providers.add(provider);
    }
  }
  for (const identity of user.identities ?? []) {
    providers.add(identity.provider);
  }
  return providers;
}

/** True when the user must confirm 18+ before reaching the app. */
export function needsAgeConfirmation(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.user_metadata?.age_confirmed === true) return false;
  const providers = providersOf(user);
  if (providers.has('email')) return false;
  return [...providers].some((provider) => GATED_PROVIDERS.has(provider));
}
