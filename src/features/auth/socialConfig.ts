/**
 * Public OAuth client IDs for social sign-in (#203).
 *
 * Client IDs are public identifiers, not secrets: the Google client SECRET
 * lives only in the Supabase dashboard. Each value is read through a STATIC
 * `process.env.EXPO_PUBLIC_X` reference, because Expo inlines only static
 * references into release bundles (#201). Both are optional: when a value is
 * missing, the matching button is hidden rather than shown broken.
 */
export interface SocialAuthConfig {
  /** Web client ID: the audience of Google ID tokens that Supabase checks. */
  googleWebClientId: string;
  /** iOS client ID (iOS only; created later by the owner). */
  googleIosClientId: string;
}

export function getSocialAuthConfig(): SocialAuthConfig {
  return {
    googleWebClientId: (
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? ''
    ).trim(),
    googleIosClientId: (
      process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? ''
    ).trim(),
  };
}
