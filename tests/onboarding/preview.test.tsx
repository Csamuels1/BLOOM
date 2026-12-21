import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { Text } from 'react-native';

import { onboardingCopy as copy } from '@/content/onboarding';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { PreviewStep } from '@/features/onboarding/screens/PreviewStep';
import type { OnboardingDraft } from '@/features/onboarding/schema';
import { persistOnboarding } from '@/features/profile';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

/** Every text node on screen, joined, to search for figures. */
function allText(): string {
  return screen
    .UNSAFE_getAllByType(Text)
    .map((node) => {
      const children = node.props.children as unknown;
      return Array.isArray(children) ? children.join('') : String(children);
    })
    .join(' ');
}

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: () => ({}) }));
jest.mock('@/features/profile', () => ({
  persistOnboarding: jest.fn().mockResolvedValue({ ok: true, profile: {} }),
  useProfileStore: (selector: (s: { setProfile: () => void }) => unknown) =>
    selector({ setProfile: () => {} }),
}));

const mockedPersist = persistOnboarding as jest.MockedFunction<
  typeof persistOnboarding
>;

function setDraft(draft: OnboardingDraft) {
  useOnboardingStore.setState({
    draft,
    currentStepId: 'preview',
    hydrated: false,
  });
}

beforeEach(() => {
  mockReplace.mockClear();
  mockedPersist.mockClear();
  mockedPersist.mockResolvedValue({ ok: true, profile: {} as never });
  setDraft({
    isPregnant: false,
    goal: 'maintenance',
    countryCode: 'NG',
    unitSystem: 'metric',
  });
});

describe('PreviewStep plan reveal (#16)', () => {
  it('leads with narrative, not a number', () => {
    render(<PreviewStep />);
    const narrative = screen.getByText(copy.planNarrative);
    expect(narrative).toBeOnTheScreen();
    // The heading is narrative too, and the number lives further down.
    expect(screen.getByText(copy.planHeading)).toBeOnTheScreen();
  });

  it('shows no calorie figure and no amber notice (owner decision, ONB-5)', () => {
    render(<PreviewStep />);
    const text = allText();
    expect(text).not.toMatch(/kcal|calorie/i);
    // No energy-sized number such as "1,800" or "2200" anywhere on screen.
    expect(text).not.toMatch(/\d,\d{3}|\d{4}/);
    expect(screen.queryByRole('alert')).toBeNull();
    // And none in the onboarding copy either.
    for (const value of Object.values(copy)) {
      if (typeof value === 'string') expect(value).not.toMatch(/kcal/i);
    }
  });

  it('renders three mock meals and a CTA', () => {
    render(<PreviewStep />);
    expect(
      screen.getByText('Jollof rice with grilled chicken and sautéed greens'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Moi moi with a side of pap and fruit'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Yam and vegetable sauce with smoked fish'),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: copy.planCta }),
    ).toBeOnTheScreen();
  });

  it('shows general meals for non-Nigeria regions', () => {
    setDraft({ isPregnant: false, goal: 'loss', countryCode: 'US' });
    render(<PreviewStep />);
    expect(
      screen.getByText(
        'Oatmeal with berries, yoghurt, and a spoon of nut butter',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText('Jollof rice with grilled chicken and sautéed greens'),
    ).toBeNull();
  });

  it('never shows a nut idea to someone who marked a nut allergy (#171)', () => {
    setDraft({ countryCode: 'US', allergens: ['tree_nut'] });
    render(<PreviewStep />);
    expect(screen.queryByText(/nut butter/i)).toBeNull();
    expect(screen.getByText(/Grilled chicken salad/)).toBeOnTheScreen();
  });

  it('says so calmly when no sample idea fits (#171)', () => {
    setDraft({ countryCode: 'US', dietaryPreferences: ['vegan'] });
    render(<PreviewStep />);
    expect(screen.getByText(copy.planNoMeals)).toBeOnTheScreen();
  });

  it('summarizes the chosen goal, region, and units', () => {
    render(<PreviewStep />);
    expect(screen.getByText(copy.goalMaintainTitle)).toBeOnTheScreen();
    expect(screen.getByText(copy.countryNigeria)).toBeOnTheScreen();
    expect(screen.getByText(copy.unitMetric)).toBeOnTheScreen();
  });

  it('persists onboarding to the profile, then returns to the app', async () => {
    render(<PreviewStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.planCta }));

    await waitFor(() => expect(mockedPersist).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  it('shows an error and stays if the save fails', async () => {
    mockedPersist.mockResolvedValue({ ok: false, error: 'x' });
    render(<PreviewStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.planCta }));

    expect(await screen.findByText(copy.planSaveError)).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe('PreviewStep editable summary (ONB-10)', () => {
  it('lists every answer worth checking, allergens and preferences included', () => {
    setDraft({
      isPregnant: false,
      goal: 'gain',
      countryCode: 'US',
      unitSystem: 'imperial',
      heightCm: 165,
      postpartumStatus: 'postpartum',
      postpartumMonths: 2,
      dietaryPreferences: ['halal'],
      allergens: ['peanut', 'milk'],
    });
    render(<PreviewStep />);
    expect(screen.getByText(copy.goalGainTitle)).toBeOnTheScreen();
    expect(screen.getByText('5 ft 5 in')).toBeOnTheScreen();
    expect(
      screen.getByText(
        copy.previewRecoveryPostpartum(copy.months6WeeksTo3Months),
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(copy.dietaryHalal)).toBeOnTheScreen();
    expect(screen.getByText('Peanut, Milk')).toBeOnTheScreen();
  });

  it('says "None" when nothing was chosen, and shows metric height in cm', () => {
    setDraft({ countryCode: 'NG', unitSystem: 'metric', heightCm: 170 });
    render(<PreviewStep />);
    expect(screen.getAllByText(copy.previewNone)).toHaveLength(2);
    expect(screen.getByText('170 cm')).toBeOnTheScreen();
  });

  it('opens a step to edit, and Continue there returns to the summary', () => {
    render(<PreviewStep />);
    fireEvent.press(
      screen.getByRole('button', {
        name: copy.summaryEditLabel(copy.previewAllergensLabel),
      }),
    );
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
    expect(useOnboardingStore.getState().returnTo).toBe('preview');

    useOnboardingStore.getState().next();
    expect(useOnboardingStore.getState().currentStepId).toBe('preview');
    expect(useOnboardingStore.getState().returnTo).toBeNull();
  });
});
