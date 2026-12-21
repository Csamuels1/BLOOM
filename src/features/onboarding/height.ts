/**
 * Height conversions for onboarding (ONB-7). Height is always stored in whole
 * centimetres; feet and inches are only how it is entered and shown.
 */
const CM_PER_INCH = 2.54;

/** Whole centimetres for a height in feet and inches. */
export function cmFromFeetInches(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * CM_PER_INCH);
}

/** The nearest whole feet and inches for a height in centimetres. */
export function feetInchesFromCm(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
}
