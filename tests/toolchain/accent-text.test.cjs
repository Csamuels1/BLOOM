/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

// #173: accents fail WCAG AA as text (docs/DESIGN_SYSTEM.md "Contrast"). They
// may be borders, fills, and icons; text is plum, or ivory on a plum fill.
const ACCENT =
  '(?:terracotta|sage|gold|amber|blush|mutedSage|positive|accent|softEmphasis|caution)';
const ACCENT_TEXT = [
  // <Caption color="sage">
  new RegExp(`\\bcolor="${ACCENT}"`),
  // <Caption color={error ? 'terracotta' : 'plum'}>
  new RegExp(`\\bcolor=\\{[^}]*['"]${ACCENT}['"]`),
  // style={{ color: colors.amber }}, but not borderColor / backgroundColor
  new RegExp(`\\bcolor:[^,;}]*\\b(?:colors|semanticColors)\\.${ACCENT}\\b`),
  // A variant table such as Button's: { text: 'terracotta' }
  new RegExp(`\\btext:[^,;}]*['"]${ACCENT}['"]`),
  new RegExp(
    `\\bplaceholderTextColor=\\{[^}]*\\b(?:colors|semanticColors)\\.${ACCENT}\\b`,
  ),
];
const usesAccentText = (source) =>
  ACCENT_TEXT.some((pattern) => pattern.test(source));

test('no shared component uses an accent as a text colour (#173)', () => {
  const dir = join(__dirname, '../../src/components');
  const files = readdirSync(dir, { recursive: true }).filter((name) =>
    /\.tsx?$/.test(name),
  );
  assert.ok(files.length > 0);
  const offenders = files.filter((name) =>
    usesAccentText(readFileSync(join(dir, name), 'utf8')),
  );
  assert.deepEqual(offenders, []);
});

test('the accent-text check catches text and allows edges, fills and icons', () => {
  for (const source of [
    '<Caption color="sage">',
    "<Body color={bad ? 'terracotta' : 'plum'}>",
    'style={{ color: colors.amber }}',
    'color: semanticColors.positive,',
    "secondary: { border: colors.terracotta, text: 'terracotta' }",
    'placeholderTextColor={colors.mutedSage}',
  ]) {
    assert.ok(usesAccentText(source), source);
  }
  for (const source of [
    '<Caption color="plum">',
    'borderColor: colors.terracotta,',
    'borderLeftColor: colors.amber,',
    'backgroundColor: colors.mutedSage,',
    'stroke={colors.terracotta}',
    'placeholderTextColor={semanticColors.textMuted}',
  ]) {
    assert.ok(!usesAccentText(source), source);
  }
});
