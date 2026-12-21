import { View } from 'react-native';

import { Body, SectionTitle } from '@/components';
import { progressCopy as copy } from '@/content/progress';
import { spacing } from '@/design/tokens';
import { kgToDisplay, unitLabel, type UnitSystem } from '@/features/weight';

import {
  weekSpan,
  type TrendSummary,
  type WeeklyPoint,
} from './weeklyAverages';

/** The neutral, non-judgmental sentence for a trend direction. */
export function directionSentence(
  direction: TrendSummary['direction'],
): string {
  switch (direction) {
    case 'down':
      return copy.directionDown;
    case 'up':
      return copy.directionUp;
    case 'steady':
      return copy.directionSteady;
    case 'insufficient':
      return copy.directionInsufficient;
  }
}

/**
 * "Across 6 weeks, between 67.9 and 68.8 kg." The range the chart covers, in
 * the reader's unit, or null with no points.
 */
export function rangeSentence(
  points: WeeklyPoint[],
  unitSystem: UnitSystem,
): string | null {
  if (points.length === 0) return null;
  const values = points.map((point) => point.averageKg);
  return copy.rangeSentence(
    weekSpan(points),
    kgToDisplay(Math.min(...values), unitSystem),
    kgToDisplay(Math.max(...values), unitSystem),
    unitLabel(unitSystem),
  );
}

/**
 * The in-words summary that mirrors the chart (issues #26, #183). It is the
 * accessible equivalent of the ProgressChart and useful to everyone: the
 * direction first, then the span and range. Up, down and steady share the same
 * tone and colour; direction is descriptive, never a verdict.
 */
export function ProgressSummary({
  trend,
  points,
  unitSystem,
}: {
  trend: TrendSummary;
  /** The same weekly points the chart draws. */
  points: WeeklyPoint[];
  unitSystem: UnitSystem;
}) {
  const range = rangeSentence(points, unitSystem);
  return (
    <View style={{ gap: spacing.xs }}>
      <SectionTitle>{copy.summaryTitle}</SectionTitle>
      <Body>{directionSentence(trend.direction)}</Body>
      {range ? <Body>{range}</Body> : null}
    </View>
  );
}

export default ProgressSummary;
