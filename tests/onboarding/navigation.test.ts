import type { OnboardingDraft } from '@/features/onboarding/schema';
import {
  ONBOARDING_SECTIONS,
  isLastStep,
  isOptionalStep,
  nextStepId,
  prevStepId,
  sectionFor,
  visibleStepIds,
} from '@/features/onboarding/steps';

describe('onboarding conditional navigation', () => {
  it('hides the pregnancy boundary and the conditional steps before anything is answered', () => {
    const visible = visibleStepIds({});
    expect(visible).toContain('pregnancy');
    expect(visible).not.toContain('pregnancy-boundary');
    expect(visible).not.toContain('postpartum-months');
    expect(visible).not.toContain('feeding');
  });

  it('routes a pregnant user to the care boundary and nowhere else', () => {
    const draft: OnboardingDraft = { isPregnant: true };
    const visible = visibleStepIds(draft);

    expect(visible).toEqual([
      'welcome',
      'goal',
      'pregnancy',
      'pregnancy-boundary',
    ]);
    // No weight-oriented steps are reachable (no pregnancy weight-target plan).
    expect(visible).not.toContain('stats');
    expect(visible).not.toContain('preview');
    expect(nextStepId('pregnancy', draft)).toBe('pregnancy-boundary');
    expect(isLastStep('pregnancy-boundary', draft)).toBe(true);
  });

  it('skips the boundary for a non-pregnant user', () => {
    const draft: OnboardingDraft = { isPregnant: false };
    const visible = visibleStepIds(draft);
    expect(visible).not.toContain('pregnancy-boundary');
    expect(nextStepId('pregnancy', draft)).toBe('region-units');
  });

  it('shows postpartum months and feeding only when postpartum', () => {
    const postpartum: OnboardingDraft = {
      isPregnant: false,
      postpartumStatus: 'postpartum',
    };
    expect(visibleStepIds(postpartum)).toContain('postpartum-months');
    expect(visibleStepIds(postpartum)).toContain('feeding');
    expect(nextStepId('postpartum', postpartum)).toBe('postpartum-months');

    const notPostpartum: OnboardingDraft = {
      isPregnant: false,
      postpartumStatus: 'not_postpartum',
    };
    expect(visibleStepIds(notPostpartum)).not.toContain('postpartum-months');
    expect(visibleStepIds(notPostpartum)).not.toContain('feeding');
    // Conditional navigation jumps straight to the food step.
    expect(nextStepId('postpartum', notPostpartum)).toBe('dietary-allergens');
  });

  it('supports back navigation along the visible path', () => {
    const draft: OnboardingDraft = { isPregnant: false };
    expect(prevStepId('region-units', draft)).toBe('pregnancy');
    expect(prevStepId('welcome', draft)).toBeNull();
  });

  it('marks feeding and cycle as optional (skippable) and others required', () => {
    expect(isOptionalStep('feeding')).toBe(true);
    expect(isOptionalStep('cycle')).toBe(true);
    expect(isOptionalStep('goal')).toBe(false);
    expect(isOptionalStep('stats')).toBe(false);
  });

  it('ends the flow at the preview for a complete non-pregnant path', () => {
    const draft: OnboardingDraft = { isPregnant: false };
    expect(isLastStep('preview', draft)).toBe(true);
  });

  it('asks region and units before height (ONB-7)', () => {
    const visible = visibleStepIds({ isPregnant: false });
    expect(visible.indexOf('region-units')).toBeLessThan(
      visible.indexOf('stats'),
    );
  });

  it('never moves the section bar backwards along any path (ONB-6)', () => {
    const drafts: OnboardingDraft[] = [
      { isPregnant: false },
      { isPregnant: false, postpartumStatus: 'postpartum' },
      { isPregnant: false, postpartumStatus: 'not_postpartum' },
    ];
    for (const draft of drafts) {
      const order = visibleStepIds(draft)
        .map(sectionFor)
        .filter((section) => section !== null)
        .map((section) => ONBOARDING_SECTIONS.indexOf(section));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    expect(sectionFor('welcome')).toBeNull();
    expect(sectionFor('pregnancy-boundary')).toBeNull();
  });
});
