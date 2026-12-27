/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

// Social sign-in (#203). Guards the build-time rules that unit tests can't
// see: static env reads (#201), exact pins, and an Android-safe app.json.
const root = join(__dirname, '../..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

test('social client IDs are read through static process.env references', () => {
  const source = read('src/features/auth/socialConfig.ts');
  for (const name of [
    'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
    'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID',
  ]) {
    assert.match(source, new RegExp(`process\\.env\\.${name}\\b`), name);
  }
  assert.doesNotMatch(source, /process\.env\s*\[/);
});

test('social sign-in packages are pinned to exact versions', () => {
  const { dependencies } = JSON.parse(read('package.json'));
  for (const name of [
    '@react-native-google-signin/google-signin',
    'expo-apple-authentication',
    'expo-crypto',
  ]) {
    assert.match(dependencies[name] ?? '', /^\d+\.\d+\.\d+$/, name);
  }
});

test('app.json never lists the Google plugin without its iOS URL scheme', () => {
  // Without options the plugin falls back to Firebase mode; with options it
  // requires iosUrlScheme. app.config.ts adds it only once the scheme exists.
  const { expo } = JSON.parse(read('app.json'));
  const listed = expo.plugins.some((plugin) =>
    (Array.isArray(plugin) ? plugin[0] : plugin).startsWith(
      '@react-native-google-signin/',
    ),
  );
  assert.equal(listed, false);
  assert.match(read('app.config.ts'), /iosUrlScheme/);
});

test('the Google SDK is only loaded by the native adapter', () => {
  // The web bundle must never import it (socialProviders.tsx is the stub).
  assert.doesNotMatch(
    read('src/features/auth/socialProviders.tsx'),
    /google-signin|expo-apple-authentication/,
  );
});
