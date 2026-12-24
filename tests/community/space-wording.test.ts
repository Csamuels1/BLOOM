import { communityCopy as copy } from '@/content/community';

// BLOOM treats losing, gaining and keeping weight as equal goals (AGENTS.md),
// so the weight space must welcome all three, not only loss (#197).
describe('weight space wording', () => {
  const text = `${copy.spaceGentleLossTitle} ${copy.spaceGentleLossBody}`;

  it.each([/\blos(e|ing)\b/i, /\bgain(ing)?\b/i, /\bkeep(ing)?\b/i])(
    'names every goal (%s)',
    (goal) => {
      expect(text).toMatch(goal);
    },
  );

  it('does not frame the space as weight loss alone', () => {
    expect(copy.spaceGentleLossTitle).not.toMatch(/loss|lose|slim|shed/i);
  });
});
