import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { Caption } from '@/components';
import { commonCopy } from '@/content/common';
import { colors, radii, spacing } from '@/design/tokens';

import { weeksBetween, type WeeklyPoint } from './weeklyAverages';

/** The chart never shows more than this many calendar weeks. */
export const CHART_MAX_WEEKS = 12;
/**
 * The smallest vertical span, in kg, centred on the data, so a small change
 * looks small (issue #183, PRO-2). NEEDS CLINICAL REVIEW: confirm this floor
 * cannot hide a change that matters. The separate safety signal does not depend
 * on the chart.
 */
export const CHART_MIN_SPAN_KG = 4;

const PAD_X = 8;
const PAD_Y = 10;
const DOT_RADIUS = 4;
const LINE_WIDTH = 2;

interface ChartPoint {
  x: number;
  y: number;
  /** Calendar week number, counted from the first point. */
  week: number;
}

export interface ChartGeometry {
  points: ChartPoint[];
  /** Runs of consecutive weeks; a missing week breaks the line. */
  segments: ChartPoint[][];
}

/**
 * Where each weekly point sits in a `width` x `height` dp box. Points are
 * placed by week, not by count, and the vertical scale spans at least
 * CHART_MIN_SPAN_KG, centred on the data.
 */
export function chartGeometry(
  weekly: WeeklyPoint[],
  width: number,
  height: number,
): ChartGeometry {
  const first = weekly[0];
  if (!first) return { points: [], segments: [] };

  const values = weekly.map((point) => point.averageKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, CHART_MIN_SPAN_KG);
  const low = (min + max) / 2 - span / 2;
  const lastWeek = weeksBetween(
    first.weekStart,
    weekly[weekly.length - 1]!.weekStart,
  );

  const points = weekly.map((point) => {
    const week = weeksBetween(first.weekStart, point.weekStart);
    const x =
      lastWeek === 0
        ? width / 2
        : PAD_X + (week / lastWeek) * (width - 2 * PAD_X);
    const y =
      PAD_Y + (1 - (point.averageKg - low) / span) * (height - 2 * PAD_Y);
    return { x, y, week };
  });

  const segments: ChartPoint[][] = [];
  for (const point of points) {
    const current = segments[segments.length - 1];
    const previous = current?.[current.length - 1];
    if (current && previous && point.week - previous.week === 1) {
      current.push(point);
    } else {
      segments.push([point]);
    }
  }
  return { points, segments };
}

/** "3 Nov": a short week label from a YYYY-MM-DD week start. */
function weekLabel(weekStart: string): string {
  const [, month, day] = weekStart.split('-').map((part) => Number(part));
  const name = commonCopy.months[(month ?? 1) - 1] ?? '';
  return `${day ?? ''} ${name.slice(0, 3)}`;
}

interface ProgressChartProps {
  /** Weekly averages, oldest first, already limited to CHART_MAX_WEEKS. */
  points: WeeklyPoint[];
  /** Height of the drawing area in dp. */
  height?: number;
}

/**
 * The weekly-average trend line (issues #26, #183). One point per week — the
 * averages, never daily readings — placed by calendar week, with a gap where a
 * week has no entry. Drawn in real dp (measured with onLayout), so dots stay
 * round. Only the first and last weeks are labelled; the range is given in
 * words by ProgressSummary instead of a y-axis. It does not animate. It is
 * hidden from assistive tech because the summary carries the same information.
 */
export function ProgressChart({ points, height = 140 }: ProgressChartProps) {
  const [width, setWidth] = useState(0);
  const geometry = chartGeometry(points, width, height);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="progress-chart"
      style={{
        backgroundColor: colors.ivory,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: colors.mutedSage,
        padding: spacing.md,
        gap: spacing.xs,
      }}
    >
      <View
        style={{ height }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <Svg width={width} height={height}>
            {/* A soft baseline so a single point still reads as a chart. */}
            <Line
              x1={PAD_X}
              y1={height - PAD_Y / 2}
              x2={width - PAD_X}
              y2={height - PAD_Y / 2}
              stroke={colors.mutedSage}
              strokeWidth={1}
            />
            {geometry.segments
              .filter((segment) => segment.length > 1)
              .map((segment, index) => (
                <Polyline
                  key={index}
                  testID="progress-chart-segment"
                  points={segment.map(({ x, y }) => `${x},${y}`).join(' ')}
                  fill="none"
                  stroke={colors.plum}
                  strokeWidth={LINE_WIDTH}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
            {geometry.points.map(({ x, y }, index) => (
              <Circle
                key={index}
                cx={x}
                cy={y}
                r={DOT_RADIUS}
                fill={colors.plum}
              />
            ))}
          </Svg>
        ) : null}
      </View>
      {first && last ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Caption>{weekLabel(first.weekStart)}</Caption>
          {last !== first ? (
            <Caption>{weekLabel(last.weekStart)}</Caption>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default ProgressChart;
