#!/usr/bin/env node
// Build the bundled meal photos and their credits manifest (issue #167).
//
// Reads a photo review folder (outside the repo) holding:
//   photos.json    one entry per candidate photo: id, name, license,
//                  licenseUrl, author, pageUrl, file, …
//   approved.json  the ids the owner approved (the only photos we bundle)
//   img/<id>.jpg   the downloaded Wikimedia Commons originals
//
// and writes:
//   assets/images/meals/credits.json  one credit per approved photo
//   assets/images/meals/<id>.jpg      640px wide, progressive JPEG, q72
//
// Existing credits are kept as they are (hand edits survive a re-run); new
// approved ids are added from photos.json. Then run
// `node scripts/generate-meal-photos.cjs` to refresh the generated module.
//
// One-off setup: sharp is a one-off dev tool and is intentionally NOT a
// project dependency (like scripts/generate-brand-assets.cjs). Install it in a
// temp folder outside the repo and point SHARP_DIR at it:
//   npm i sharp@0.33.5 --prefix <tmp>
//   SHARP_DIR=<tmp> node scripts/optimize-meal-photos.cjs <review-folder>
//
// See docs/operations/MEAL_PHOTOS.md.

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'images', 'meals');
const CREDITS = path.join(OUT_DIR, 'credits.json');
const WIDTH = 640;
const QUALITY = 72;
const CHANGES = 'Resized and cropped for display';

function loadSharp() {
  const dir = process.env.SHARP_DIR;
  try {
    return dir
      ? require(require.resolve('sharp', { paths: [dir] }))
      : require('sharp');
  } catch {
    console.error(
      'Missing sharp. Run: npm i sharp@0.33.5 --prefix <tmp>, then set SHARP_DIR=<tmp> (dev only, never in package.json).',
    );
    process.exit(1);
  }
}

/** Commons sometimes serves licence links over http; we only open https. */
function httpsUrl(url) {
  return String(url).replace(/^http:\/\//, 'https://');
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function main() {
  const reviewDir = process.argv[2];
  if (!reviewDir) {
    console.error(
      'Usage: node scripts/optimize-meal-photos.cjs <review-folder>',
    );
    process.exit(1);
  }
  const sharp = loadSharp();
  const photos = readJson(path.join(reviewDir, 'photos.json'));
  const approved = readJson(path.join(reviewDir, 'approved.json'));
  const existing = fs.existsSync(CREDITS) ? readJson(CREDITS) : [];
  const byId = new Map(existing.map((credit) => [credit.id, credit]));

  for (const id of approved) {
    if (byId.has(id)) continue;
    const photo = photos.find((entry) => entry.id === id);
    if (!photo) throw new Error(`Approved id ${id} is not in photos.json`);
    byId.set(id, {
      id,
      mealName: photo.name,
      author: photo.author,
      license: photo.license,
      licenseUrl: httpsUrl(photo.licenseUrl),
      sourceUrl: httpsUrl(photo.pageUrl),
      changes: CHANGES,
    });
  }

  const credits = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let total = 0;
  for (const credit of credits) {
    const input = path.join(reviewDir, 'img', `${credit.id}.jpg`);
    const output = path.join(OUT_DIR, `${credit.id}.jpg`);
    if (!fs.existsSync(input)) {
      if (fs.existsSync(output)) {
        total += fs.statSync(output).size;
        continue; // already bundled; nothing to rebuild from
      }
      throw new Error(`Missing source image ${input}`);
    }
    await sharp(input)
      .rotate() // honour EXIF orientation before stripping metadata
      .resize({ width: WIDTH, withoutEnlargement: true })
      .jpeg({ quality: QUALITY, progressive: true, mozjpeg: true })
      .toFile(output);
    total += fs.statSync(output).size;
  }

  fs.writeFileSync(CREDITS, `${JSON.stringify(credits, null, 2)}\n`);
  console.log(
    `Wrote ${credits.length} photos (${(total / 1024 / 1024).toFixed(2)} MB) and credits.json`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
