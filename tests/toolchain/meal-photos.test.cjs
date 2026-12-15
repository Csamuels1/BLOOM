/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync, readdirSync, statSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const { readDraftMeals } = require('../../scripts/generate-draft-catalog.cjs');
const {
  CREDITS,
  LICENSE_ALLOWLIST,
  OUTPUT,
  PHOTO_DIR,
  normaliseMealName,
  readCredits,
  readMockMeals,
  renderMealPhotos,
  resolveMatches,
} = require('../../scripts/generate-meal-photos.cjs');

const root = join(__dirname, '../..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

/** App-size budget for the bundled meal photos (docs/operations/MEAL_PHOTOS.md). */
const BUDGET_BYTES = 4 * 1024 * 1024;

test('the generated meal photo module is fresh (#167)', async () => {
  assert.equal(
    read(OUTPUT),
    await renderMealPhotos(),
    `${OUTPUT} is stale. Run: node scripts/generate-meal-photos.cjs`,
  );
});

test('every credit has a photo and every photo has a credit (#167)', () => {
  const ids = readCredits().map((credit) => credit.id);
  const files = readdirSync(join(root, PHOTO_DIR))
    .filter((name) => name.endsWith('.jpg'))
    .map((name) => name.slice(0, -'.jpg'.length));
  assert.deepEqual([...files].sort(), [...ids].sort());
  assert.equal(new Set(ids).size, ids.length, 'duplicate credit ids');
  const extras = readdirSync(join(root, PHOTO_DIR)).filter(
    (name) => !name.endsWith('.jpg') && name !== 'credits.json',
  );
  assert.deepEqual(extras, [], `unexpected files in ${PHOTO_DIR}`);
});

test('every credit is complete, https, and on the licence allowlist (#167)', () => {
  for (const credit of readCredits()) {
    for (const field of [
      'id',
      'mealName',
      'author',
      'license',
      'licenseUrl',
      'sourceUrl',
    ]) {
      assert.ok(credit[field]?.trim(), `${credit.id} is missing ${field}`);
    }
    assert.match(
      credit.license,
      LICENSE_ALLOWLIST,
      `${credit.id}: ${credit.license} is not CC0 / Public Domain / CC BY / CC BY-SA`,
    );
    assert.ok(credit.licenseUrl.startsWith('https://'), credit.id);
    assert.ok(
      credit.sourceUrl.startsWith('https://commons.wikimedia.org/'),
      `${credit.id}: source must be its Wikimedia Commons page`,
    );
    assert.equal(credit.changes, 'Resized and cropped for display');
  }
  assert.ok(!LICENSE_ALLOWLIST.test('CC BY-NC 4.0'));
  assert.ok(!LICENSE_ALLOWLIST.test('CC BY-ND 4.0'));
  assert.ok(LICENSE_ALLOWLIST.test('Public Domain'));
});

test('every credit maps to exactly one real meal (#167)', () => {
  const mock = readMockMeals();
  const drafts = readDraftMeals();
  const mockIds = new Set(mock.map((meal) => meal.id));
  for (const credit of readCredits()) {
    const hits = mockIds.has(credit.id)
      ? mock.filter((meal) => meal.id === credit.id)
      : drafts.filter(
          (meal) =>
            normaliseMealName(meal.name) === normaliseMealName(credit.mealName),
        );
    assert.equal(
      hits.length,
      1,
      `${credit.id} "${credit.mealName}" matches ${hits.length} meals`,
    );
  }
  // The generator applies the same rule and also rejects two photos per meal.
  assert.equal(resolveMatches().length, readCredits().length);
});

test('the generator rejects a bad manifest (#167)', () => {
  const good = readCredits()[0];
  assert.throws(
    () => resolveMatches([{ ...good, license: 'CC BY-NC 4.0' }]),
    /not allowed/,
  );
  assert.throws(
    () =>
      resolveMatches([
        { ...good, id: 'ng-nope', mealName: 'A meal that does not exist' },
      ]),
    /expected exactly 1|has no/,
  );
  assert.throws(
    () => resolveMatches([{ ...good, licenseUrl: 'http://example.org' }]),
    /https/,
  );
  assert.throws(() => resolveMatches([good, good]), /duplicate/);
});

test('the generated module uses only static requires (#167)', () => {
  const source = read(OUTPUT);
  const requires = source.match(/require\([^)]*\)/g) ?? [];
  assert.equal(requires.length, readCredits().length);
  for (const call of requires) {
    assert.match(
      call,
      /^require\('\.\.\/\.\.\/\.\.\/assets\/images\/meals\/[a-z0-9-]+\.jpg'\)$/,
    );
  }
});

test('the bundled meal photos stay within the app-size budget (#167)', () => {
  const total = readdirSync(join(root, PHOTO_DIR))
    .filter((name) => name.endsWith('.jpg'))
    .reduce((sum, name) => sum + statSync(join(root, PHOTO_DIR, name)).size, 0);
  assert.ok(
    total <= BUDGET_BYTES,
    `${PHOTO_DIR} is ${(total / 1024 / 1024).toFixed(2)} MB; the budget is 4 MB`,
  );
});

test('meal cards never show photo credits; only the credits screen does (#167)', () => {
  const card = read('src/features/today/MealCard.tsx');
  assert.ok(!/MEAL_PHOTO_CREDITS|\.author|\.license|sourceUrl/.test(card));
  assert.ok(
    !/MEAL_PHOTO_CREDITS/.test(read('src/features/today/TodayScreen.tsx')),
  );
  assert.match(read('src/app/(app)/photo-credits.tsx'), /MEAL_PHOTO_CREDITS/);
  assert.ok(read(CREDITS).length > 0);
});
