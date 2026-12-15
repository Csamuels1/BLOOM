# Meal photos

Issue [#167](https://github.com/Csamuels1/BLOOM/issues/167). Meal cards show a
real photo of the dish when one is bundled; otherwise they keep the slot motif.

## Source and approval

- Every photo comes from [Wikimedia Commons](https://commons.wikimedia.org/)
  under an open licence: CC0, Public Domain, CC BY, or CC BY-SA. Nothing else
  is allowed (no NC or ND licences); the toolchain test enforces the allowlist.
- The owner approved 60 photos on 2026-11-27 through the photo review page
  (56 first, then the last four the same day). Only approved photos are
  bundled.

## Attribution and share-alike

- **Where credits appear:** only on Settings → Photo credits
  (`src/app/(app)/photo-credits.tsx`). It lists, for each photo, the meal, the
  photographer ("Photo: …"), the licence, the change we made, and links to the
  licence and the Commons source page. This is what the CC BY and CC BY-SA
  licences require.
- **Where they never appear (owner instruction):** on meal cards, Today, or
  anywhere a meal is shown. No photographer, licence, "Wikimedia", source link,
  caption, or credit text, and nothing in accessibility labels. The photo is
  decorative (`accessible={false}`); the meal name is the text. Tests enforce
  this (`tests/today/meal-photos.test.tsx`, `tests/toolchain/meal-photos.test.cjs`).
- **Changes:** every photo is resized (640px wide, progressive JPEG) and
  cropped on screen; each credit says "Resized and cropped for display".
- **Share-alike (CC BY-SA):** our resized copies are adaptations and stay under
  the same CC BY-SA licence as the original. They must not be relicensed or
  bundled into anything that claims a more restrictive licence over the photo
  itself. The app's own code and design are unaffected.
- Keep each credit's author, licence, and source URL exactly as Commons gives
  them. If Commons updates the attribution, update `credits.json`.

## Files

| File                                         | What it is                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------------- |
| `assets/images/meals/<id>.jpg`               | The bundled photos                                                                 |
| `assets/images/meals/credits.json`           | The manifest: id, mealName, author, license, licenseUrl, sourceUrl, changes        |
| `scripts/optimize-meal-photos.cjs`           | One-off: builds the JPEGs and adds new approved ids to the manifest (uses `sharp`) |
| `scripts/generate-meal-photos.cjs`           | Writes the generated module and validates the manifest                             |
| `src/features/today/mealPhotos.generated.ts` | Static `require()` per photo, the credits list, and `mealPhotoFor(meal)`           |

## Matching a photo to a meal

`mealPhotoFor({ id, name })` matches the six mock meals (`general-1..3`,
`nigeria-1..3`) by id. Every other photo matches a draft catalog meal by exact
name, ignoring case and extra whitespace (draft ids look like `draft-ng-…`).
The generator refuses to run if a credit matches no meal, more than one meal,
or the same meal as another credit. If a catalog meal is renamed, its photo
stops matching and the toolchain test fails until `mealName` is updated.

## Adding or replacing a photo

1. Get owner approval for the photo (licence on the allowlist).
2. Put the original at `<review-folder>/img/<id>.jpg`, with its entry in
   `<review-folder>/photos.json`, and add the id to `approved.json` (one
   line). Alternatively, add the credit to `credits.json` by hand, with
   `mealName` exactly matching the meal.
   To replace a photo, delete its old JPEG and credit first.
3. Install sharp outside the repo (it is never a project dependency) and run
   both scripts:

   ```sh
   npm i sharp@0.33.5 --prefix <tmp>
   SHARP_DIR=<tmp> node scripts/optimize-meal-photos.cjs <review-folder>
   node scripts/generate-meal-photos.cjs
   ```

4. Run `npm run verify`. The toolchain test fails if the generated module is
   stale, a file and credit do not pair up, a licence is not allowed, or a
   credit does not match a meal.

## App-size budget

The bundled photos must stay under **4 MB** in total (the toolchain test
enforces it). At 640px wide and quality 72 the 60 approved photos come to about
2.6 MB, roughly 45 KB each, which leaves room for about 30 more. Source images
narrower than 640px are not enlarged. Photos for draft catalog meals are bundled
in every build, including production, where the draft catalog itself is not
shown; revisit that when the reviewed catalog replaces the drafts.
