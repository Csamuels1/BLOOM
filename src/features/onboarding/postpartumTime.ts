import { onboardingCopy as copy } from '@/content/onboarding';

/**
 * How long ago she gave birth, as broad choices (ONB-9). The profile keeps a
 * whole number of months (`postpartum_months`, 0–24), so each choice stores one
 * representative month value.
 *
 * Only the recovery-context card reads the value
 * (src/features/postpartum/context.ts): 0–2 months is the "early" stage, 3–9
 * "mid" and 10–24 "later". The plan calculator does not use it. Each value sits
 * inside its own range and gives the stage that suits the choice:
 *
 * | Choice              | Stored | Stage |
 * | ------------------- | ------ | ----- |
 * | Under 6 weeks       | 0      | early |
 * | 6 weeks to 3 months | 2      | early |
 * | 3 to 6 months       | 4      | mid   |
 * | 6 to 12 months      | 9      | mid   |
 * | Over a year         | 18     | later |
 *
 * "6 to 12 months" stores 9, the last "mid" month: the stage texts are gentle
 * in either case, and "mid" never tells a mum near the start of that range
 * that she is in a later season than she is.
 */
export const POSTPARTUM_TIMES = [
  'under_6_weeks',
  '6_weeks_to_3_months',
  '3_to_6_months',
  '6_to_12_months',
  'over_a_year',
] as const;
export type PostpartumTime = (typeof POSTPARTUM_TIMES)[number];

export const POSTPARTUM_TIME_MONTHS: Readonly<Record<PostpartumTime, number>> =
  {
    under_6_weeks: 0,
    '6_weeks_to_3_months': 2,
    '3_to_6_months': 4,
    '6_to_12_months': 9,
    over_a_year: 18,
  };

export const POSTPARTUM_TIME_LABELS: Readonly<Record<PostpartumTime, string>> =
  {
    under_6_weeks: copy.monthsUnder6Weeks,
    '6_weeks_to_3_months': copy.months6WeeksTo3Months,
    '3_to_6_months': copy.months3To6Months,
    '6_to_12_months': copy.months6To12Months,
    over_a_year: copy.monthsOverAYear,
  };

/**
 * The choice that holds a stored month value, so a resumed draft (including
 * one saved by the older month stepper) shows her earlier answer.
 */
export function postpartumTimeForMonths(
  months: number | undefined,
): PostpartumTime | undefined {
  if (months === undefined || !Number.isFinite(months) || months < 0) {
    return undefined;
  }
  if (months <= 1) return 'under_6_weeks';
  if (months <= 2) return '6_weeks_to_3_months';
  if (months <= 5) return '3_to_6_months';
  if (months <= 11) return '6_to_12_months';
  return 'over_a_year';
}
