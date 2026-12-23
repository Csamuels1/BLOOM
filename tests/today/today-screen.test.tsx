import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { router } from 'expo-router';
import { AppState, Text, type AppStateStatus } from 'react-native';

import { cycleCopy } from '@/content/cycle';
import { photosCopy } from '@/content/photos';
import { progressCopy } from '@/content/progress';
import { subscriptionCopy } from '@/content/subscription';
import { supportCopy } from '@/content/support';
import { todayCopy as copy } from '@/content/today';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { useProfileStore } from '@/features/profile';
import { TodayScreen } from '@/features/today';
import { mealAccessibilityLabel } from '@/features/today/MealCard';
import { mealSlotLabel } from '@/features/today/mealSlotStyle';
import { mockMealsForRegion, type MockMeal } from '@/features/today/mockMeals';
import { useWeightStore } from '@/features/weight';

// Deterministic motion (and no async act warnings from the accessibility read).
jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));
jest.mock('@/features/telemetry', () => ({ track: jest.fn(async () => true) }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

jest.setTimeout(20000);

/** A local date-time (month is 1-based here for readability). */
function at(month: number, day: number, hour: number, minute = 0): Date {
  return new Date(2026, month - 1, day, hour, minute, 0, 0);
}

const MORNING = at(11, 26, 8, 15);
const EVENING = at(11, 26, 19, 0);

function mealsOf(region: 'general' | 'nigeria'): readonly MockMeal[] {
  return mockMealsForRegion(region);
}

function mealBySlot(region: 'general' | 'nigeria', slot: MockMeal['slot']) {
  const meal = mealsOf(region).find((m) => m.slot === slot);
  if (!meal) throw new Error(`expected a ${slot} meal`);
  return meal;
}

/** The full accessible name of a meal card (TOD-8). */
function mealName(meal: MockMeal): string {
  return mealAccessibilityLabel(meal, mealSlotLabel(meal.slot));
}

/** A loaded, onboarded profile for the given region. */
function setLoaded(countryCode: string | null, extra: object = {}) {
  useProfileStore.setState({
    profile: {
      country_code: countryCode,
      onboarding_completed_at: '2026-11-12T00:00:00Z',
      ...extra,
    } as never,
    status: 'loaded',
  });
}

function setWeights(
  status: 'idle' | 'loading' | 'loaded' | 'error',
  dates: string[] = [],
) {
  useWeightStore.setState({
    status,
    entries: dates.map((measured_at, index) => ({
      id: `w${index}`,
      measured_at,
      weight_kg: 70 - index * 0.8,
      created_at: `${measured_at}T08:00:00Z`,
    })) as never,
  });
}

beforeEach(() => {
  (router.navigate as jest.Mock).mockClear();
});

afterEach(() => {
  act(() => {
    useProfileStore.setState({ profile: null, status: 'idle' });
    useWeightStore.setState({ entries: [], status: 'idle', error: null });
    useOnboardingStore.setState({ draft: {} });
  });
});

describe('TodayScreen — order (TOD-1)', () => {
  it('leads with the greeting, then the note, the meal for now, later meals, quick log, the bigger picture, more, and Pro', () => {
    setLoaded(null);
    setWeights('loaded');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);

    const order = [
      copy.greetingMorning,
      copy.dailyNoteLabel,
      copy.mealsNowTitle,
      copy.mealsLaterTitle,
      copy.quickLogTitle,
      copy.trendTitle,
      copy.moreTitle,
      subscriptionCopy.proTitle,
    ];
    const texts = screen
      .UNSAFE_getAllByType(Text)
      .map((node) => node.props.children)
      .filter((child): child is string => typeof child === 'string');
    const positions = order.map((text) => texts.indexOf(text));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('drops the old "Today" page title (the tab already says it)', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.queryByText(copy.title)).toBeNull();
    expect(
      screen.getByRole('header', { name: copy.greetingMorning }),
    ).toBeOnTheScreen();
  });

  it('puts the right meal "For right now" by time of day, the rest as compact rows', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);

    const breakfast = mealBySlot('general', 'breakfast');
    const dinner = mealBySlot('general', 'dinner');
    // The lead card carries the full-size photo; compact rows a thumbnail.
    expect(
      screen.getAllByTestId('meal-photo', { includeHiddenElements: true }),
    ).toHaveLength(1);
    expect(
      screen.getAllByTestId('meal-thumb', { includeHiddenElements: true }),
    ).toHaveLength(2);
    expect(
      screen.getByRole('button', { name: mealName(breakfast) }).props
        .accessibilityHint,
    ).toBe(copy.mealExpandHint);
    expect(
      screen.getByRole('button', { name: mealName(dinner) }).props
        .accessibilityHint,
    ).toBe(copy.mealCompactHint);
  });

  it('leads with dinner in the evening', () => {
    setLoaded('NG');
    render(<TodayScreen appEnv="production" now={() => EVENING} />);
    const dinner = mealBySlot('nigeria', 'dinner');
    expect(
      screen.getByRole('button', { name: mealName(dinner) }).props
        .accessibilityHint,
    ).toBe(copy.mealExpandHint);
  });

  it('falls back to the next meal in the small hours (no snack in samples)', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => at(11, 26, 3)} />);
    const breakfast = mealBySlot('general', 'breakfast');
    expect(
      screen.getByRole('button', { name: mealName(breakfast) }).props
        .accessibilityHint,
    ).toBe(copy.mealExpandHint);
  });

  it('opens a compact row to the full card', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    const lunch = mealBySlot('general', 'lunch');
    expect(screen.queryByText(lunch.ingredients)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: mealName(lunch) }));
    expect(screen.getByText(lunch.ingredients)).toBeOnTheScreen();
    expect(
      screen.getAllByTestId('meal-photo', { includeHiddenElements: true }),
    ).toHaveLength(2);
  });

  it('makes the Free allowance clear and keeps the meals disclaimer', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(
      screen.getByText(
        `${subscriptionCopy.freePlanLabel} · ${subscriptionCopy.freeDailyIdeas}`,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(copy.mealsDisclaimer)).toBeOnTheScreen();
  });

  it('shows region-aware meals with calories kept secondary', () => {
    setLoaded('NG');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    for (const meal of mealsOf('nigeria')) {
      expect(
        screen.getByRole('button', { name: mealName(meal) }),
      ).toBeOnTheScreen();
      expect(
        screen.getByText(
          `${copy.mealCaloriesLabel} ${meal.calories.min}–${meal.calories.max} ${copy.mealCaloriesUnit}`,
        ),
      ).toBeOnTheScreen();
    }
  });
});

describe('TodayScreen — support in the header (TOD-2)', () => {
  it('offers "Talk to someone" straight after the greeting', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    const button = screen.getByRole('button', { name: supportCopy.title });
    expect(button.props.accessibilityHint).toBe(copy.talkToSomeoneHint);
    fireEvent.press(button);
    expect(router.navigate).toHaveBeenCalledWith('/support');
  });

  it('keeps it there during setup and when the profile fails', () => {
    useProfileStore.setState({ profile: null, status: 'error' });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(
      screen.getByRole('button', { name: supportCopy.title }),
    ).toBeOnTheScreen();
  });
});

describe('TodayScreen — setup first (TOD-3)', () => {
  it('shows setup straight after the header and hides trend, recovery and Pro', () => {
    useProfileStore.setState({
      profile: { postpartum_status: 'postpartum' } as never,
      status: 'loaded',
    });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);

    expect(screen.getByText(copy.setupTitle)).toBeOnTheScreen();
    expect(screen.getByText(copy.setupBody)).toBeOnTheScreen();
    expect(screen.queryByText(copy.trendTitle)).toBeNull();
    expect(screen.queryByText(subscriptionCopy.proTitle)).toBeNull();
    expect(screen.queryByTestId('postpartum-context-card')).toBeNull();
    // Meals still render (general fallback) — nothing is lost.
    expect(
      screen.getByRole('button', {
        name: mealName(mealBySlot('general', 'breakfast')),
      }),
    ).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: copy.setupCta }));
    expect(router.navigate).toHaveBeenCalledWith('/onboarding');
  });

  it('offers to carry on when a setup draft is saved', () => {
    useOnboardingStore.setState({ draft: { goal: 'maintain' } as never });
    useProfileStore.setState({ profile: null, status: 'loaded' });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    fireEvent.press(screen.getByRole('button', { name: copy.setupResumeCta }));
    expect(router.navigate).toHaveBeenCalledWith('/onboarding');
  });

  describe('during pregnancy (#191)', () => {
    beforeEach(() => {
      useOnboardingStore.setState({
        draft: { isPregnant: true } as never,
        currentStepId: 'pregnancy-boundary' as never,
      });
      useProfileStore.setState({ profile: null, status: 'loaded' });
    });

    it('shows a warm note and support, never food, weight or Pro', () => {
      render(<TodayScreen appEnv="production" now={() => MORNING} />);
      expect(screen.getByText(copy.pregnancyTitle)).toBeOnTheScreen();
      expect(screen.getByText(copy.pregnancyBody)).toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: supportCopy.title }),
      ).toBeOnTheScreen();
      for (const hidden of [
        copy.mealsNowTitle,
        copy.mealsLaterTitle,
        copy.quickLogTitle,
        copy.trendTitle,
        copy.setupTitle,
        subscriptionCopy.proTitle,
        cycleCopy.title,
      ]) {
        expect(screen.queryByText(hidden)).toBeNull();
      }
      expect(screen.queryByText(/kcal/i)).toBeNull();
    });

    it('reopens setup at the pregnancy question when the baby arrives', () => {
      render(<TodayScreen appEnv="production" now={() => MORNING} />);
      fireEvent.press(
        screen.getByRole('button', { name: copy.pregnancyBabyArrived }),
      );
      const state = useOnboardingStore.getState();
      expect(state.draft.isPregnant).toBe(false);
      expect(state.currentStepId).toBe('pregnancy');
      expect(router.navigate).toHaveBeenCalledWith('/onboarding');
    });
  });

  it('places a check-in between the header and the setup card', () => {
    useProfileStore.setState({ profile: null, status: 'loaded' });
    render(
      <TodayScreen
        appEnv="production"
        now={() => MORNING}
        checkIn={<Text>Check-in here</Text>}
      />,
    );
    const texts = screen
      .UNSAFE_getAllByType(Text)
      .map((node) => node.props.children)
      .filter((child): child is string => typeof child === 'string');
    const greeting = texts.indexOf(copy.greetingMorning);
    const checkIn = texts.indexOf('Check-in here');
    const setup = texts.indexOf(copy.setupTitle);
    expect(greeting).toBeLessThan(checkIn);
    expect(checkIn).toBeLessThan(setup);
  });
});

describe('TodayScreen — the bigger picture (TOD-4)', () => {
  it('shows one labelled skeleton while weights load', () => {
    setLoaded(null);
    setWeights('loading');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.getByLabelText(copy.trendLoadingLabel)).toBeOnTheScreen();
  });

  it('keeps the first-time text when there are no entries', () => {
    setLoaded(null);
    setWeights('loaded');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.getByText(copy.trendBody)).toBeOnTheScreen();
    expect(screen.getByText(copy.trendPending)).toBeOnTheScreen();
  });

  it('notes a first week gently', () => {
    setLoaded(null);
    setWeights('loaded', ['2026-11-24', '2026-11-25']);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.getByText(copy.trendFirstWeek)).toBeOnTheScreen();
    expect(screen.queryByText(copy.trendPending)).toBeNull();
  });

  it('gives the neutral direction after two weeks, with no weight number', () => {
    setLoaded(null);
    setWeights('loaded', ['2026-11-25', '2026-11-18', '2026-11-11']);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    // The earliest week is the lightest here, so the average drifted up.
    expect(screen.getByText(progressCopy.directionUp)).toBeOnTheScreen();
    expect(screen.getByText(copy.trendWeeksNote)).toBeOnTheScreen();
    const card = within(screen.getByTestId('today-bigger-picture'));
    expect(card.queryByText(/kg|lb|70|69\.2|68\.4/)).toBeNull();
  });

  it('shows only the neutral text on a load error', () => {
    setLoaded(null);
    setWeights('error');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.getByText(copy.trendBody)).toBeOnTheScreen();
    expect(screen.queryByText(copy.trendPending)).toBeNull();
  });

  it('opens the progress view', () => {
    setLoaded(null);
    setWeights('loaded');
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    fireEvent.press(
      screen.getByRole('button', { name: progressCopy.seeProgress }),
    );
    expect(router.navigate).toHaveBeenCalledWith('/progress');
  });
});

describe('TodayScreen — honest quick log (TOD-5)', () => {
  it('offers weight logging and no meal-note buttons anywhere', () => {
    setLoaded(null);
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    fireEvent.press(screen.getByRole('button', { name: copy.quickLogWeight }));
    expect(router.navigate).toHaveBeenCalledWith('/weight-log');

    const breakfast = mealBySlot('general', 'breakfast');
    fireEvent.press(screen.getByRole('button', { name: mealName(breakfast) }));
    expect(screen.getByText(breakfast.ingredients)).toBeOnTheScreen();
    expect(screen.queryByText(copy.mealLog)).toBeNull();
  });
});

describe('TodayScreen — staying current (TOD-6)', () => {
  it('refreshes the greeting when the tab regains focus in a new part of the day', () => {
    setLoaded(null);
    let current = MORNING;
    const now = () => current;
    const view = render(
      <TodayScreen appEnv="production" now={now} focusKey={1} />,
    );
    expect(
      screen.getByRole('header', { name: copy.greetingMorning }),
    ).toBeOnTheScreen();

    current = at(11, 26, 9, 30); // same part of the day: no change
    view.rerender(<TodayScreen appEnv="production" now={now} focusKey={2} />);
    expect(
      screen.getByRole('header', { name: copy.greetingMorning }),
    ).toBeOnTheScreen();

    current = EVENING;
    view.rerender(<TodayScreen appEnv="production" now={now} focusKey={3} />);
    expect(
      screen.getByRole('header', { name: copy.greetingEvening }),
    ).toBeOnTheScreen();
  });

  it('refreshes when the app returns to the foreground', () => {
    setLoaded(null);
    const listeners: ((state: AppStateStatus) => void)[] = [];
    const spy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        listeners.push(listener as (state: AppStateStatus) => void);
        return { remove: jest.fn() } as never;
      });
    let current = EVENING;
    render(<TodayScreen appEnv="production" now={() => current} />);
    expect(
      screen.getByRole('header', { name: copy.greetingEvening }),
    ).toBeOnTheScreen();

    current = at(11, 27, 8); // the next morning
    act(() => {
      for (const listener of listeners) listener('active');
    });
    expect(
      screen.getByRole('header', { name: copy.greetingMorning }),
    ).toBeOnTheScreen();
    // Leave a harmless stand-in: restoring the jest-expo mock drops its
    // return value for later tests.
    spy.mockImplementation(() => ({ remove: jest.fn() }) as never);
  });
});

describe('TodayScreen — more for you', () => {
  it('links to Cycle notes and private photos, then any extra rows', () => {
    setLoaded(null);
    const onSettings = jest.fn();
    render(
      <TodayScreen
        appEnv="production"
        now={() => MORNING}
        moreRows={[{ label: 'Settings', onPress: onSettings }]}
      />,
    );
    fireEvent.press(
      screen.getByRole('link', {
        name: `${cycleCopy.title}. ${copy.moreCycleCaption}`,
      }),
    );
    expect(router.navigate).toHaveBeenCalledWith('/cycle');
    fireEvent.press(
      screen.getByRole('link', {
        name: `${photosCopy.title}. ${copy.morePhotosCaption}`,
      }),
    );
    expect(router.navigate).toHaveBeenCalledWith('/progress-photos');
    fireEvent.press(screen.getByRole('link', { name: 'Settings' }));
    expect(onSettings).toHaveBeenCalledTimes(1);
  });
});

describe('TodayScreen — presentation states', () => {
  it('shows skeletons shaped like the new layout while the profile loads (TOD-9)', () => {
    useProfileStore.setState({ profile: null, status: 'loading' });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);

    expect(screen.getByLabelText(copy.loadingLabel)).toBeOnTheScreen();
    expect(
      screen.getByTestId('meal-skeleton-full', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      screen.getAllByTestId('meal-skeleton-compact', {
        includeHiddenElements: true,
      }),
    ).toHaveLength(2);
    expect(
      screen.queryByText(mealBySlot('general', 'breakfast').name),
    ).toBeNull();
  });

  it('shows a calm, retryable error and no meals, since allergies are unknown (#171)', () => {
    useProfileStore.setState({ profile: null, status: 'error' });
    const onRetryProfile = jest.fn();
    render(
      <TodayScreen
        appEnv="production"
        now={() => MORNING}
        onRetryProfile={onRetryProfile}
      />,
    );

    expect(screen.getByText(copy.errorTitle)).toBeOnTheScreen();
    for (const meal of mealsOf('general')) {
      expect(screen.queryByText(meal.name)).toBeNull();
    }
    expect(screen.queryByText(copy.mealsLaterTitle)).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: copy.errorRetry }));
    expect(onRetryProfile).toHaveBeenCalledTimes(1);
  });

  it('hides draft meals too when the profile could not be loaded (#171)', () => {
    useProfileStore.setState({ profile: null, status: 'error' });
    render(<TodayScreen appEnv="staging" now={() => MORNING} />);
    expect(screen.queryByTestId('draft-meals-label')).toBeNull();
  });

  it('never shows a nut idea to someone with a nut allergy (#171)', () => {
    setLoaded('US', { allergens: ['peanut'], dietary_preferences: [] });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.queryByText(/nut butter/i)).toBeNull();
    expect(screen.getByText(/Grilled chicken salad/)).toBeOnTheScreen();
  });

  it('says so calmly when no sample idea fits (#171)', () => {
    setLoaded('US', { dietary_preferences: ['vegan'] });
    render(<TodayScreen appEnv="production" now={() => MORNING} />);
    expect(screen.getByText(copy.noSampleMeals)).toBeOnTheScreen();
    expect(screen.queryByText(copy.mealsLaterTitle)).toBeNull();
  });
});
