export {
  toWeeklyAverages,
  summarizeTrend,
  weekStartOf,
  weeksBetween,
  recentWeeks,
  weekSpan,
  type WeeklyPoint,
  type WeighReading,
  type TrendSummary,
} from './weeklyAverages';
export {
  earnedMilestones,
  distinctWeeks,
  type Milestone,
  type MilestoneId,
} from './milestones';
export {
  ProgressChart,
  chartGeometry,
  CHART_MAX_WEEKS,
  CHART_MIN_SPAN_KG,
} from './ProgressChart';
export {
  ProgressSummary,
  directionSentence,
  rangeSentence,
} from './ProgressSummary';
export {
  ProgressScreen,
  default,
  type ProgressScreenProps,
} from './ProgressScreen';
