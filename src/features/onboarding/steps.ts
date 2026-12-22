import type { OnboardingDraft } from './schema';

/**
 * Onboarding flow definition (issue #12).
 *
 * The step list and their availability predicates ARE the flow: screens (added
 * in #13–#15) render a step by id, while order and conditional navigation live
 * here and are unit-tested without any UI. A current pregnancy terminates at the
 * care boundary — none of the weight-oriented steps are available — so BLOOM
 * never produces a pregnancy weight-target plan (docs/PRODUCT_BRIEF.md).
 */
/**
 * The four parts of setup shown by the progress bar (ONB-6). Steps are ordered
 * so the section never goes backwards along the flow.
 */
export const ONBOARDING_SECTIONS = [
  'about',
  'recovery',
  'food',
  'nearly',
] as const;
export type OnboardingSection = (typeof ONBOARDING_SECTIONS)[number];

export interface StepDef {
  id: string;
  /** Section for the progress bar; none on welcome and the care boundary. */
  section?: OnboardingSection;
  /** Optional steps can be skipped without entering data. */
  optional?: boolean;
  /** Conditional navigation: a step is reachable only when this holds. */
  available?: (draft: OnboardingDraft) => boolean;
}

const notPregnant = (d: OnboardingDraft): boolean => d.isPregnant !== true;

// Region and units come before height, so height can be asked in her own units
// (ONB-7).
export const ONBOARDING_STEPS = [
  { id: 'welcome' },
  { id: 'goal', section: 'about' },
  { id: 'pregnancy', section: 'about' },
  { id: 'pregnancy-boundary', available: (d) => d.isPregnant === true },
  { id: 'region-units', section: 'about', available: notPregnant },
  { id: 'stats', section: 'about', available: notPregnant },
  { id: 'postpartum', section: 'recovery', available: notPregnant },
  {
    id: 'postpartum-months',
    section: 'recovery',
    available: (d) => notPregnant(d) && d.postpartumStatus === 'postpartum',
  },
  {
    id: 'feeding',
    section: 'recovery',
    optional: true,
    available: (d) => notPregnant(d) && d.postpartumStatus === 'postpartum',
  },
  { id: 'dietary-allergens', section: 'food', available: notPregnant },
  { id: 'cycle', section: 'nearly', optional: true, available: notPregnant },
  { id: 'preview', section: 'nearly', available: notPregnant },
] as const satisfies readonly StepDef[];

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]['id'];

function def(id: OnboardingStepId): StepDef {
  const found = ONBOARDING_STEPS.find((step) => step.id === id);
  if (!found) throw new Error(`Unknown onboarding step: ${id}`);
  return found;
}

/** Steps reachable given the current draft, in flow order. */
export function visibleStepIds(draft: OnboardingDraft): OnboardingStepId[] {
  return ONBOARDING_STEPS.filter(
    (step) => !('available' in step) || step.available(draft),
  ).map((step) => step.id);
}

export function firstStepId(): OnboardingStepId {
  return ONBOARDING_STEPS[0].id;
}

/** The next reachable step after `current`, or null at the end of the flow. */
export function nextStepId(
  current: OnboardingStepId,
  draft: OnboardingDraft,
): OnboardingStepId | null {
  const visible = visibleStepIds(draft);
  const index = visible.indexOf(current);
  if (index === -1) return null;
  return visible[index + 1] ?? null;
}

/** The previous reachable step before `current`, or null at the start. */
export function prevStepId(
  current: OnboardingStepId,
  draft: OnboardingDraft,
): OnboardingStepId | null {
  const visible = visibleStepIds(draft);
  const index = visible.indexOf(current);
  if (index <= 0) return null;
  return visible[index - 1] ?? null;
}

export function isOptionalStep(id: OnboardingStepId): boolean {
  return def(id).optional === true;
}

/** True once there are no further reachable steps (flow terminus). */
export function isLastStep(
  current: OnboardingStepId,
  draft: OnboardingDraft,
): boolean {
  return nextStepId(current, draft) === null;
}

/** The progress-bar section a step belongs to, or null where none is shown. */
export function sectionFor(id: OnboardingStepId): OnboardingSection | null {
  return def(id).section ?? null;
}

/**
 * True when a required step has no answer yet. Used when she edits one answer
 * from the summary: a newly needed step (such as how long ago, after changing
 * to "postpartum") is asked before returning to the summary.
 */
export function needsAnswer(
  id: OnboardingStepId,
  draft: OnboardingDraft,
): boolean {
  switch (id) {
    case 'goal':
      return draft.goal === undefined;
    case 'pregnancy':
      return draft.isPregnant === undefined;
    case 'region-units':
      return draft.countryCode === undefined;
    case 'stats':
      return draft.heightCm === undefined;
    case 'postpartum':
      return draft.postpartumStatus === undefined;
    case 'postpartum-months':
      return draft.postpartumMonths === undefined;
    default:
      return false;
  }
}
