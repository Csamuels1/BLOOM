/**
 * Generate the typed meal photo module (issue #167).
 *
 * Reads assets/images/meals/credits.json (one credit per bundled photo) and
 * writes src/features/today/mealPhotos.generated.ts with a STATIC require()
 * per photo (Metro only bundles static requires) and the credits list for the
 * Photo credits screen.
 *
 * Matching: a credit whose id is a mock meal id (general-1..3, nigeria-1..3)
 * matches that meal by id. Every other credit matches a draft catalog meal by
 * exact name, normalised for case and whitespace (the draft ids look like
 * `draft-ng-…`). The generator refuses to run if any credit matches no meal or
 * more than one, if a photo file is missing, or if a licence is not on the
 * allowlist, so a bad manifest can never ship.
 *
 *   node scripts/generate-meal-photos.cjs          write the file
 *   node scripts/generate-meal-photos.cjs --check  exit 1 if it is stale
 *
 * Output is formatted with the repo's Prettier config, so it is stable under
 * `npm run format:check` and the freshness test can compare it byte-for-byte.
 * See docs/operations/MEAL_PHOTOS.md.
 */
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const { readDraftMeals } = require('./generate-draft-catalog.cjs');

const root = join(__dirname, '..');

const CREDITS = 'assets/images/meals/credits.json';
const PHOTO_DIR = 'assets/images/meals';
const MOCK_MEALS = 'src/features/today/mockMeals.ts';
const OUTPUT = 'src/features/today/mealPhotos.generated.ts';

/** CC0, Public Domain, CC BY x, or CC BY-SA x (e.g. "CC BY-SA 4.0"). */
const LICENSE_ALLOWLIST = /^(CC0|Public Domain|CC BY \d\.\d|CC BY-SA \d\.\d)$/;

const CREDIT_FIELDS = [
  'id',
  'mealName',
  'author',
  'license',
  'licenseUrl',
  'sourceUrl',
  'changes',
];

/** Case- and whitespace-insensitive meal name key. */
function normaliseMealName(name) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function readCredits() {
  return JSON.parse(readFileSync(join(root, CREDITS), 'utf8'));
}

/** The six mock meals' ids and names, read from the typed source. */
function readMockMeals() {
  const source = readFileSync(join(root, MOCK_MEALS), 'utf8');
  const meals = [
    ...source.matchAll(/id: '([^']+)',[^{}]*?name:\s*'([^']+)'/g),
  ].map((match) => ({ id: match[1], name: match[2] }));
  if (meals.length !== 6) {
    throw new Error(
      `${MOCK_MEALS}: expected 6 mock meals, found ${meals.length}`,
    );
  }
  return meals;
}

/**
 * Validate every credit and resolve how it matches a meal. Returns
 * `{ credit, by: 'id' | 'name', key }` per credit, in manifest order.
 */
function resolveMatches(credits = readCredits()) {
  const mock = readMockMeals();
  const drafts = readDraftMeals();
  const mockIds = new Set(mock.map((meal) => meal.id));
  const seenIds = new Set();
  const seenKeys = new Set();

  return credits.map((credit) => {
    for (const field of CREDIT_FIELDS) {
      if (typeof credit[field] !== 'string' || credit[field].trim() === '') {
        throw new Error(`${CREDITS}: ${credit.id ?? '?'} is missing ${field}`);
      }
    }
    if (!/^[a-z0-9-]+$/.test(credit.id)) {
      throw new Error(`${CREDITS}: unsafe id ${credit.id}`);
    }
    if (seenIds.has(credit.id)) {
      throw new Error(`${CREDITS}: duplicate id ${credit.id}`);
    }
    seenIds.add(credit.id);
    if (!LICENSE_ALLOWLIST.test(credit.license)) {
      throw new Error(
        `${CREDITS}: ${credit.id} licence ${credit.license} is not allowed`,
      );
    }
    for (const field of ['licenseUrl', 'sourceUrl']) {
      if (!credit[field].startsWith('https://')) {
        throw new Error(`${CREDITS}: ${credit.id} ${field} must be https`);
      }
    }
    if (!existsSync(join(root, PHOTO_DIR, `${credit.id}.jpg`))) {
      throw new Error(
        `${CREDITS}: ${credit.id} has no ${PHOTO_DIR}/${credit.id}.jpg`,
      );
    }

    let match;
    if (mockIds.has(credit.id)) {
      const meal = mock.find((entry) => entry.id === credit.id);
      if (normaliseMealName(meal.name) !== normaliseMealName(credit.mealName)) {
        throw new Error(
          `${CREDITS}: ${credit.id} mealName does not match the mock meal "${meal.name}"`,
        );
      }
      match = { credit, by: 'id', key: credit.id };
    } else {
      const key = normaliseMealName(credit.mealName);
      const hits = drafts.filter(
        (meal) => normaliseMealName(meal.name) === key,
      );
      if (hits.length !== 1) {
        throw new Error(
          `${CREDITS}: ${credit.id} "${credit.mealName}" matches ${hits.length} catalog meals (expected exactly 1)`,
        );
      }
      match = { credit, by: 'name', key };
    }
    const seenKey = `${match.by}:${match.key}`;
    if (seenKeys.has(seenKey)) {
      throw new Error(
        `${CREDITS}: two photos match the same meal (${seenKey})`,
      );
    }
    seenKeys.add(seenKey);
    return match;
  });
}

/** Render the generated module, formatted with the repo's Prettier config. */
async function renderMealPhotos() {
  const matches = resolveMatches();
  const credits = matches.map(({ credit }) =>
    Object.fromEntries(CREDIT_FIELDS.map((field) => [field, credit[field]])),
  );
  const requireFor = (id) =>
    `require('../../../${PHOTO_DIR}/${id}.jpg') as ImageSourcePropType`;
  const byId = matches
    .filter((match) => match.by === 'id')
    .map(
      (match) =>
        `${JSON.stringify(match.key)}: ${requireFor(match.credit.id)},`,
    )
    .join('\n');
  const byName = matches
    .filter((match) => match.by === 'name')
    .map(
      (match) =>
        `${JSON.stringify(match.key)}: ${requireFor(match.credit.id)},`,
    )
    .join('\n');

  const source = `// GENERATED by scripts/generate-meal-photos.cjs — do not edit by hand.
// Source: ${CREDITS}
// Regenerate with \`node scripts/generate-meal-photos.cjs\`.
//
// Owner-approved Wikimedia Commons photos under open licences. Every photo is
// credited on the Photo credits screen (docs/operations/MEAL_PHOTOS.md).

import type { ImageSourcePropType } from 'react-native';

export interface MealPhotoCredit {
  readonly id: string;
  readonly mealName: string;
  readonly author: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly sourceUrl: string;
  readonly changes: string;
}

export const MEAL_PHOTO_CREDITS: readonly MealPhotoCredit[] = ${JSON.stringify(credits)};

/** Mock meals (general-1..3, nigeria-1..3) match by id. */
const PHOTOS_BY_MEAL_ID: Readonly<Record<string, ImageSourcePropType>> = {
${byId}
};

/** Catalog meals match by exact name, normalised for case and whitespace. */
const PHOTOS_BY_MEAL_NAME: Readonly<Record<string, ImageSourcePropType>> = {
${byName}
};

export function normaliseMealName(name: string): string {
  return name.trim().replace(/\\s+/g, ' ').toLowerCase();
}

function lookup(
  table: Readonly<Record<string, ImageSourcePropType>>,
  key: string,
): ImageSourcePropType | null {
  return Object.prototype.hasOwnProperty.call(table, key)
    ? (table[key] ?? null)
    : null;
}

/**
 * The bundled photo for a meal, or null when it has none: by id for the mock
 * meals, otherwise by normalised exact name for catalog meals.
 */
export function mealPhotoFor(meal: {
  readonly id: string;
  readonly name: string;
}): ImageSourcePropType | null {
  return (
    lookup(PHOTOS_BY_MEAL_ID, meal.id) ??
    lookup(PHOTOS_BY_MEAL_NAME, normaliseMealName(meal.name))
  );
}
`;
  const prettier = require('prettier');
  const filepath = join(root, OUTPUT);
  const options = (await prettier.resolveConfig(filepath)) ?? {};
  return prettier.format(source, { ...options, filepath });
}

async function main() {
  const rendered = await renderMealPhotos();
  const target = join(root, OUTPUT);
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(target, 'utf8');
    } catch {
      // Missing file counts as stale.
    }
    if (current !== rendered) {
      console.error(
        `${OUTPUT} is stale. Run: node scripts/generate-meal-photos.cjs`,
      );
      process.exit(1);
    }
    return;
  }
  writeFileSync(target, rendered);
  console.log(`Wrote ${OUTPUT} (${readCredits().length} photos)`);
}

module.exports = {
  CREDITS,
  LICENSE_ALLOWLIST,
  OUTPUT,
  PHOTO_DIR,
  normaliseMealName,
  readCredits,
  readMockMeals,
  renderMealPhotos,
  resolveMatches,
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exit(1);
  });
}
