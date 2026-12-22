import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { progressCopy as copy } from '@/content/progress';
import {
  CHART_MIN_SPAN_KG,
  ProgressScreen,
  chartGeometry,
  recentWeeks,
  type WeeklyPoint,
} from '@/features/progress';
import { useProfileStore } from '@/features/profile';
import { useWeightStore } from '@/features/weight';

jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

const entry = (measured_at: string, weight_kg: number) =>
  ({
    id: `${measured_at}-${weight_kg}`,
    user_id: 'u1',
    weight_kg,
    measured_at,
    note: null,
    created_at: `${measured_at}T08:00:00Z`,
  }) as never;

beforeEach(() => {
  (router.navigate as jest.Mock).mockClear();
  useProfileStore.setState({
    profile: { unit_system: 'metric' } as never,
    status: 'loaded',
  });
});

afterEach(() => {
  useWeightStore.setState({ entries: [], status: 'idle', error: null });
  useProfileStore.setState({ profile: null, status: 'idle' });
});

describe('ProgressScreen', () => {
  it('shows a skeleton while loading', () => {
    useWeightStore.setState({ entries: [], status: 'loading' });
    render(<ProgressScreen />);
    expect(screen.getByLabelText(copy.loadingLabel)).toBeOnTheScreen();
  });

  it('invites logging from a gentle empty state', () => {
    useWeightStore.setState({ entries: [], status: 'loaded' });
    render(<ProgressScreen />);

    expect(screen.getByText(copy.emptyTitle)).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: copy.emptyCta }));
    expect(router.navigate).toHaveBeenCalledWith('/weight-log');
  });

  it('shows a retryable error', () => {
    const load = jest.fn();
    useWeightStore.setState({ entries: [], status: 'error', load });
    render(<ProgressScreen client={{} as never} />);

    expect(screen.getByText(copy.errorTitle)).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: copy.retry }));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('renders the chart section, in-words summary, and milestones', () => {
    useWeightStore.setState({
      entries: [
        entry('2021-01-04', 72),
        entry('2021-01-11', 71),
        entry('2021-01-18', 70),
      ],
      status: 'loaded',
    });
    render(<ProgressScreen />);

    expect(screen.getByText(copy.chartTitle)).toBeOnTheScreen();
    expect(screen.getByText(copy.summaryTitle)).toBeOnTheScreen();
    // Three distinct weeks, trending down → neutral "eased down" sentence.
    expect(screen.getByText(copy.directionDown)).toBeOnTheScreen();
    // The range in words, with no count of weeks logged.
    expect(
      screen.getByText(copy.rangeSentence(3, 70, 72, 'kg')),
    ).toBeOnTheScreen();
    // Only the latest milestone shows, in one card.
    expect(screen.getByText(copy.milestonesTitle)).toBeOnTheScreen();
    expect(screen.getByText(copy.milestoneWeeks2)).toBeOnTheScreen();
    expect(screen.queryByText(copy.milestoneFirstEntry)).toBeNull();
  });

  it('offers "Log a weight" and "See your entries" once she has entries', () => {
    useWeightStore.setState({
      entries: [entry('2021-01-04', 72)],
      status: 'loaded',
    });
    render(<ProgressScreen />);

    fireEvent.press(screen.getByRole('button', { name: copy.logWeightAction }));
    fireEvent.press(screen.getByRole('link', { name: copy.seeEntriesAction }));
    expect(router.navigate).toHaveBeenCalledTimes(2);
    expect(router.navigate).toHaveBeenCalledWith('/weight-log');
  });
});

const week = (weekStart: string, averageKg: number): WeeklyPoint => ({
  weekStart,
  averageKg,
  count: 1,
});

describe('ProgressChart geometry (PRO-2)', () => {
  it('keeps a small change small with a minimum span centred on the data', () => {
    const { points } = chartGeometry(
      [week('2021-01-04', 68.4), week('2021-01-11', 68.2)],
      200,
      140,
    );
    const drop = Math.abs(points[1]!.y - points[0]!.y);
    // 0.2 kg of a 4 kg span is a twentieth of the drawable height.
    expect(drop).toBeCloseTo((0.2 / CHART_MIN_SPAN_KG) * (140 - 20), 5);
    // Centred: the two points sit either side of the middle.
    expect((points[0]!.y + points[1]!.y) / 2).toBeCloseTo(70, 5);
  });

  it('places points by week and breaks the line at a missing week', () => {
    const { points, segments } = chartGeometry(
      [week('2021-01-04', 70), week('2021-01-11', 70), week('2021-02-01', 70)],
      200,
      140,
    );
    // Weeks 0, 1 and 4 of 4: x follows the calendar, not the count.
    expect(points.map((point) => point.week)).toEqual([0, 1, 4]);
    expect(points[2]!.x - points[1]!.x).toBeCloseTo(
      3 * (points[1]!.x - points[0]!.x),
      5,
    );
    expect(segments.map((segment) => segment.length)).toEqual([2, 1]);
  });

  it('shows at most twelve calendar weeks', () => {
    const points = Array.from({ length: 15 }, (_, index) => {
      const date = new Date(Date.UTC(2021, 0, 4 + index * 7));
      return week(date.toISOString().slice(0, 10), 70);
    });
    const recent = recentWeeks(points, 12);
    expect(recent).toHaveLength(12);
    expect(recent[0]!.weekStart).toBe(points[3]!.weekStart);
  });
});
