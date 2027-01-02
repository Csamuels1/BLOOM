/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync, readdirSync, statSync } = require('node:fs');
const { join, relative } = require('node:path');
const { test } = require('node:test');

// Expo inlines only STATIC `process.env.EXPO_PUBLIC_X` references into release
// bundles. Any other way of reading process.env is undefined in an installed
// app, though it works in Expo Go. That crashed the first Android build on
// launch with "Missing Supabase configuration" (#201).
const root = join(__dirname, '../..');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test('src reads process.env only as process.env.EXPO_PUBLIC_<NAME>', () => {
  const offenders = [];
  for (const path of walk(join(root, 'src'))) {
    if (!/\.(ts|tsx)$/.test(path)) continue;
    const source = readFileSync(path, 'utf8').replace(
      /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
      '',
    );
    const uses =
      source.match(/process\.env(\.[A-Za-z_][A-Za-z0-9_]*|\s*\[|\b)/g) ?? [];
    for (const use of uses) {
      if (!/^process\.env\.EXPO_PUBLIC_[A-Z0-9_]+$/.test(use)) {
        offenders.push(`${relative(root, path)}: ${use.trim()}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('every public variable the app validates is read statically', () => {
  const env = readFileSync(join(root, 'src/config/env.ts'), 'utf8');
  for (const name of [
    'EXPO_PUBLIC_APP_ENV',
    'EXPO_PUBLIC_SUPABASE_URL',
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'EXPO_PUBLIC_REVENUECAT_IOS_API_KEY',
    'EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY',
  ]) {
    assert.match(env, new RegExp(`process\\.env\\.${name}\\b`), name);
  }
});
