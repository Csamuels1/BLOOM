/* global __dirname */
const assert = require('node:assert/strict');
const { existsSync, readFileSync, readdirSync, statSync } = require('node:fs');
const { basename, dirname, join, relative } = require('node:path');
const { test } = require('node:test');

const root = join(__dirname, '../..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

// Screens that host text input, directly or through a feature component. On
// Android (edge-to-edge) the keyboard covers their actions unless they scroll
// inside KeyboardSafeScrollView (#146).
const INPUT_SCREENS = [
  'src/features/auth/AuthScaffold.tsx',
  'src/features/onboarding/OnboardingFlow.tsx',
  'src/app/(app)/(tabs)/community.tsx',
];

// Pushed input screens get KeyboardSafeScrollView from ScreenFrame, and only
// when they pass `keyboardSafe` (#174).
const FRAMED_INPUT_SCREENS = [
  'src/app/(app)/cycle.tsx',
  'src/app/(app)/weight-log.tsx',
];
// The bare prop only: `keyboardSafe={false}` or a variable must not pass.
const KEYBOARD_SAFE_FRAME =
  /<ScreenFrame\b[^>]*\skeyboardSafe(?=[\s>])(?!\s*=)/;
const TEXT_FIELD = /<(Controlled)?TextField\b|<TextInput\b/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test('every input screen scrolls inside KeyboardSafeScrollView (#146)', () => {
  for (const file of INPUT_SCREENS) {
    const source = read(file);
    assert.ok(
      source.includes('<KeyboardSafeScrollView'),
      `${file} must use KeyboardSafeScrollView`,
    );
    assert.ok(!/<ScrollView\b/.test(source), `${file} uses a bare ScrollView`);
  }
});

test('framed input screens ask ScreenFrame to be keyboard-safe (#174)', () => {
  for (const file of FRAMED_INPUT_SCREENS) {
    const source = read(file);
    assert.match(source, KEYBOARD_SAFE_FRAME, `${file} must be keyboardSafe`);
    assert.ok(!/<ScrollView\b/.test(source), `${file} uses a bare ScrollView`);
  }
  // The frame must really hand over to KeyboardSafeScrollView for that prop.
  assert.match(
    read('src/components/ScreenFrame.tsx'),
    /\{keyboardSafe \? \(\s*<KeyboardSafeScrollView\b[\s\S]*?<\/KeyboardSafeScrollView>\s*\) : \(/,
  );
});

/** True if the file, or a sibling component it renders, has a text field. */
function rendersTextField(path, seen = new Set()) {
  if (seen.has(path)) return false;
  seen.add(path);
  const source = readFileSync(path, 'utf8');
  if (TEXT_FIELD.test(source)) return true;
  return [...source.matchAll(/from '(\.{1,2}\/[^']+)'/g)].some(([, spec]) => {
    // Importing a helper from a component's file does not render it.
    if (!new RegExp(`<${basename(spec)}\\b`).test(source)) return false;
    const target = join(dirname(path), `${spec}.tsx`);
    return existsSync(target) && rendersTextField(target, seen);
  });
}

test('the framed input list covers every pushed route with a text field (#174)', () => {
  const sources = walk(join(root, 'src/features'));
  const dir = join(root, 'src/app/(app)');
  const found = readdirSync(dir)
    .filter((name) => /\.tsx$/.test(name))
    .filter((name) => {
      const source = readFileSync(join(dir, name), 'utf8');
      if (!source.includes('<ScreenFrame')) return false;
      if (TEXT_FIELD.test(source)) return true;
      // Feature components are imported from a barrel; find each one's file.
      return [...source.matchAll(/<([A-Z]\w+)/g)].some(([, component]) =>
        sources
          .filter((path) => basename(path) === `${component}.tsx`)
          .some((path) => rendersTextField(path)),
      );
    })
    .map((name) => `src/app/(app)/${name}`)
    .sort();
  assert.deepEqual(found, FRAMED_INPUT_SCREENS);
});

test('no file renders a text field inside a bare ScrollView (#146)', () => {
  const offenders = walk(join(root, 'src'))
    .filter((path) => /\.tsx$/.test(path) && !/\.web\.tsx$/.test(path))
    .filter((path) => {
      const source = readFileSync(path, 'utf8');
      return /<ScrollView\b/.test(source) && TEXT_FIELD.test(source);
    })
    .map((path) => relative(root, path));
  assert.deepEqual(offenders, []);
});

test('KeyboardSafeScrollView avoids the keyboard on every platform', () => {
  const source = read('src/components/KeyboardSafeScrollView.tsx');
  assert.match(source, /behavior="padding"/);
  assert.doesNotMatch(source, /Platform\.OS/);
  assert.match(source, /keyboardShouldPersistTaps="handled"/);
});

// #146: on Android (Expo Go, SDK 57) a Pressable style *function* was not
// applied. The primary button lost its plum fill and "Sign in" vanished,
// ivory on ivory. Visuals belong on a plain inner View (Pressable's children
// function provides `pressed`).
test('no Pressable styles itself with a style function (#146)', () => {
  const offenders = walk(join(root, 'src'))
    .filter((path) => /\.tsx$/.test(path))
    .filter((path) => /style=\{\(\{\s*pressed/.test(readFileSync(path, 'utf8')))
    .map((path) => relative(root, path));
  assert.deepEqual(offenders, []);
});

test('no style hands the native view transform: undefined (#146)', () => {
  const offenders = walk(join(root, 'src'))
    .filter((path) => /\.tsx$/.test(path))
    .filter((path) =>
      /transform:[^,}]*:\s*undefined/.test(readFileSync(path, 'utf8')),
    )
    .map((path) => relative(root, path));
  assert.deepEqual(offenders, []);
});
