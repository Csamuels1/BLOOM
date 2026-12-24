import type { ExpoConfig } from 'expo/config';

import resolveConfig, {
  googleIosUrlScheme,
  withEnvironment,
} from '../app.config';
import app from '../app.json';
import eas from '../eas.json';
import manifest from '../package.json';

describe('reproducible foundation configuration', () => {
  it('pins every direct dependency to a release version', () => {
    for (const version of Object.values({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    })) {
      expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });

  it('uses Router with static Metro web output and light appearance', () => {
    expect(manifest.main).toBe('expo-router/entry');
    expect(app.expo.plugins).toContain('expo-router');
    expect(app.expo.web).toEqual({
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png',
    });
    expect(app.expo.userInterfaceStyle).toBe('light');
  });

  it('separates development, preview and store builds', () => {
    expect(eas.cli.requireCommit).toBe(true);
    expect(eas.build.development.developmentClient).toBe(true);
    expect(eas.build.development.environment).toBe('development');
    expect(eas.build.simulator.extends).toBe('development');
    expect(eas.build.simulator.ios.simulator).toBe(true);
    expect(eas.build.preview.environment).toBe('preview');
    expect(eas.build.preview.android.buildType).toBe('apk');
    expect(eas.build.production.environment).toBe('production');
    expect(eas.build.production.distribution).toBe('store');
    expect(eas.build.production.android.buildType).toBe('app-bundle');
    expect(eas.build.production).not.toHaveProperty('developmentClient');
  });
});

describe('social sign-in app config (#203)', () => {
  const base = app.expo as ExpoConfig;
  const GOOGLE_PLUGIN = '@react-native-google-signin/google-signin';
  const hasGooglePlugin = (config: ExpoConfig) =>
    (config.plugins ?? []).some((plugin) =>
      Array.isArray(plugin)
        ? plugin[0] === GOOGLE_PLUGIN
        : plugin === GOOGLE_PLUGIN,
    );

  it('enables Sign in with Apple for iOS', () => {
    expect(app.expo.ios.usesAppleSignIn).toBe(true);
    expect(app.expo.plugins).toContain('expo-apple-authentication');
  });

  it('leaves the config unchanged until an iOS Google client exists', () => {
    // The plugin throws without an iOS URL scheme, so it is not listed.
    expect(hasGooglePlugin(base)).toBe(false);
    expect(withEnvironment(base, {})).toBe(base);
    expect(
      withEnvironment(base, { EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'web-1' }),
    ).toBe(base);
  });

  it('adds the iOS URL scheme derived from the iOS client ID', () => {
    const config = withEnvironment(base, {
      EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: '123-abc.apps.googleusercontent.com',
    });
    expect(config.plugins).toContainEqual([
      GOOGLE_PLUGIN,
      { iosUrlScheme: 'com.googleusercontent.apps.123-abc' },
    ]);
    // Everything else is app.json unchanged.
    expect({ ...config, plugins: base.plugins }).toEqual(base);
  });

  it('prefers an explicit scheme and ignores a malformed client ID', () => {
    expect(
      googleIosUrlScheme({
        EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: 'com.googleusercontent.apps.x',
        EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: '123-abc.apps.googleusercontent.com',
      }),
    ).toBe('com.googleusercontent.apps.x');
    expect(
      googleIosUrlScheme({ EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: 'not-a-client' }),
    ).toBeNull();
  });

  it('resolves from the build environment through the default export', () => {
    const resolved = resolveConfig({
      config: base,
      projectRoot: '.',
      staticConfigPath: null,
      packageJsonPath: null,
    });
    expect(resolved.android).toEqual(base.android);
  });
});
