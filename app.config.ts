import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic layer over app.json (#203). app.json stays the single source of the
 * app's configuration; Expo passes it in as `config`, and this file only adds
 * what depends on the build's environment.
 *
 * Google Sign-In on iOS needs the reversed iOS client ID registered as a URL
 * scheme, and the library's config plugin throws without it. The owner has
 * not created the iOS client yet, so the plugin is added only once its scheme
 * is known. Android needs no plugin options, so Android builds and
 * expo-doctor never depend on an iOS value. The scheme comes from
 * EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME, or is derived from
 * EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID (the same value the app uses at runtime).
 */
const GOOGLE_SIGN_IN_PLUGIN = '@react-native-google-signin/google-signin';
const GOOGLE_CLIENT_SUFFIX = '.apps.googleusercontent.com';
const GOOGLE_SCHEME_PREFIX = 'com.googleusercontent.apps.';

/** The iOS URL scheme for Google Sign-In, or null when not configured. */
export function googleIosUrlScheme(
  env: Record<string, string | undefined>,
): string | null {
  const explicit = env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim();
  if (explicit) return explicit;
  const clientId = env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  if (clientId?.endsWith(GOOGLE_CLIENT_SUFFIX)) {
    return `${GOOGLE_SCHEME_PREFIX}${clientId.slice(0, -GOOGLE_CLIENT_SUFFIX.length)}`;
  }
  return null;
}

export function withEnvironment(
  config: ExpoConfig,
  env: Record<string, string | undefined>,
): ExpoConfig {
  const scheme = googleIosUrlScheme(env);
  if (!scheme) return config;
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      [GOOGLE_SIGN_IN_PLUGIN, { iosUrlScheme: scheme }],
    ],
  };
}

export default ({ config }: ConfigContext): ExpoConfig =>
  withEnvironment(config as ExpoConfig, process.env);
