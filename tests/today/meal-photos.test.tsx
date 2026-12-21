import { fireEvent, render, screen } from '@testing-library/react-native';

import credits from '../../assets/images/meals/credits.json';
import { useProfileStore } from '@/features/profile';
import { TodayScreen } from '@/features/today';
import { DRAFT_CATALOG } from '@/features/today/draftCatalog.generated';
import { MealCard } from '@/features/today/MealCard';
import {
  MEAL_PHOTO_CREDITS,
  mealPhotoFor,
} from '@/features/today/mealPhotos.generated';
import { mealSlotStyle } from '@/features/today/mealSlotStyle';
import { mockMealsForRegion, type MockMeal } from '@/features/today/mockMeals';

/** A meal card's accessible name now starts with its slot (TOD-8). */
function named(dish: string): RegExp {
  return new RegExp(
    `(^|\\. )${dish.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.`,
  );
}

jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));
jest.mock('@/features/telemetry', () => ({ track: jest.fn(async () => true) }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

jest.setTimeout(20000);

const hidden = { includeHiddenElements: true } as const;

const withPhoto = mockMealsForRegion('general')[0] as MockMeal;
const withoutPhoto: MockMeal = {
  id: 'test-meal',
  name: 'Warm lentil soup',
  region: 'general',
  slot: 'lunch',
  calories: { min: 300, max: 400 },
  tags: ['Comforting'],
  ingredients: 'Red lentils, carrot, onion, stock.',
};

/**
 * Every author and licence string from credits.json, plus the source site. The
 * owner's rule (#167): none of it may appear where a meal is shown — not as
 * text, not in an accessibility label, not anywhere in the rendered tree.
 */
const creditStrings = [
  ...new Set(
    credits.flatMap((credit) => [
      credit.author,
      credit.license,
      credit.licenseUrl,
      credit.sourceUrl,
    ]),
  ),
  'Wikimedia',
  'Commons',
  'Photo:',
];

function expectNoCreditText() {
  const tree = JSON.stringify(screen.toJSON()).toLowerCase();
  for (const value of creditStrings) {
    expect(tree).not.toContain(value.toLowerCase());
  }
}

afterEach(() => {
  useProfileStore.setState({ profile: null, status: 'idle' });
});

describe('mealPhotoFor', () => {
  it('matches the six mock meals by id', () => {
    for (const meal of [
      ...mockMealsForRegion('general'),
      ...mockMealsForRegion('nigeria'),
    ]) {
      expect(mealPhotoFor(meal)).not.toBeNull();
      // By id, not name: a renamed mock meal keeps its photo.
      expect(mealPhotoFor({ id: meal.id, name: 'Renamed' })).not.toBeNull();
    }
  });

  it('matches catalog meals by exact name, ignoring case and spacing', () => {
    const draft = DRAFT_CATALOG.find(
      (meal) => meal.name === 'Jollof Rice with Grilled Chicken',
    );
    expect(draft).toBeDefined();
    expect(
      mealPhotoFor({ id: draft?.id ?? '', name: draft?.name ?? '' }),
    ).not.toBeNull();
    expect(
      mealPhotoFor({
        id: 'anything',
        name: '  jollof   RICE with grilled chicken ',
      }),
    ).not.toBeNull();
  });

  it('returns null for a meal without a photo, never a near match', () => {
    expect(mealPhotoFor(withoutPhoto)).toBeNull();
    expect(
      mealPhotoFor({ id: 'x', name: 'Jollof Rice with Grilled Chicken!' }),
    ).toBeNull();
    expect(mealPhotoFor({ id: 'constructor', name: 'toString' })).toBeNull();
  });

  it('bundles one photo per credit, each matching a meal', () => {
    expect(MEAL_PHOTO_CREDITS).toHaveLength(credits.length);
    const draftsWithPhotos = DRAFT_CATALOG.filter((meal) => mealPhotoFor(meal));
    const mockWithPhotos = [
      ...mockMealsForRegion('general'),
      ...mockMealsForRegion('nigeria'),
    ].filter((meal) => mealPhotoFor(meal));
    expect(draftsWithPhotos.length + mockWithPhotos.length).toBe(
      credits.length,
    );
  });
});

describe('MealCard photo', () => {
  it('shows the photo as the header and drops the slot motif', () => {
    render(<MealCard meal={withPhoto} onLog={jest.fn()} />);
    const motif = mealSlotStyle(withPhoto.slot).motif;
    expect(screen.getByTestId('meal-photo', hidden)).toBeTruthy();
    expect(screen.queryByTestId(`meal-motif-${motif}`, hidden)).toBeNull();
    // The slot accent stays as a thin line.
    expect(
      screen.getByTestId(`meal-slot-band-${withPhoto.slot}`, hidden),
    ).toBeTruthy();
  });

  it('shows the slot motif when there is no photo', () => {
    render(<MealCard meal={withoutPhoto} onLog={jest.fn()} />);
    expect(screen.queryByTestId('meal-photo', hidden)).toBeNull();
    expect(screen.getByTestId('meal-motif-leaf', hidden)).toBeTruthy();
  });

  it('keeps the photo decorative and hidden from assistive tech', () => {
    render(<MealCard meal={withPhoto} onLog={jest.fn()} />);
    expect(screen.queryByTestId('meal-photo')).toBeNull();
    const photo = screen.getByTestId('meal-photo', hidden);
    expect(photo.props.accessible).toBe(false);
    expect(photo.props.accessibilityIgnoresInvertColors).toBe(true);
    expect(photo.props.resizeMode).toBe('cover');
    // The button's name is still just the dish.
    expect(
      screen.getByRole('button', { name: named(withPhoto.name) }),
    ).toBeOnTheScreen();
  });

  it('never shows the photo source, author, or licence, even expanded', () => {
    render(<MealCard meal={withPhoto} onLog={jest.fn()} />);
    expectNoCreditText();
    fireEvent.press(
      screen.getByRole('button', { name: named(withPhoto.name) }),
    );
    expectNoCreditText();
  });
});

describe('TodayScreen photos', () => {
  function setLoaded(countryCode: string | null) {
    useProfileStore.setState({
      profile: {
        country_code: countryCode,
        onboarding_completed_at: '2026-11-12T00:00:00Z',
      } as never,
      status: 'loaded',
    });
  }

  it.each([
    ['production', 'NG'],
    ['production', null],
    ['staging', 'NG'],
    ['staging', 'US'],
  ] as const)(
    '%s (%s): shows meal photos with no author or licence text',
    (appEnv, country) => {
      setLoaded(country);
      render(
        <TodayScreen
          appEnv={appEnv}
          now={() => new Date(2026, 10, 27, 9, 0, 0)}
        />,
      );
      expect(
        screen.getAllByTestId('meal-photo', hidden).length,
      ).toBeGreaterThan(0);
      expectNoCreditText();
    },
  );
});
