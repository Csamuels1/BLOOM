/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const dir = join(__dirname, '../../src/app/(app)');

// Layouts and tabs are not pushed; onboarding has its own step navigation.
const NOT_PUSHED = /^(onboarding\.tsx|\(tabs\)\/.*|(.*\/)?_layout\.tsx)$/;

// Every other route opens over the tabs, so it needs the visible Back control
// (#174). Routes are discovered, so a new screen cannot forget it.
test('every pushed route uses ScreenFrame (#174)', () => {
  const pushed = readdirSync(dir, { recursive: true })
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.tsx') && !NOT_PUSHED.test(name));
  assert.ok(pushed.includes('support.tsx'), 'found no pushed routes');

  for (const name of pushed) {
    const source = readFileSync(join(dir, name), 'utf8');
    assert.match(source, /<ScreenFrame\b/, `${name} must use ScreenFrame`);
    // The frame owns the safe area and scrolling; a second one would nest.
    assert.doesNotMatch(source, /<(SafeAreaView|\w*ScrollView)\b/, name);
  }
});
