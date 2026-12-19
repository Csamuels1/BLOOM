import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { onboardingCopy as copy } from '@/content/onboarding';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { PreviewStep } from '@/features/onboarding/screens/PreviewStep';
import type { OnboardingDraft } from '@/features/onboarding/schema';
import { persistOnboarding } from '@/features/profile';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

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

  it('shows calories as a range with a non-prescriptive note', () => {
    render(<PreviewStep />);
    expect(screen.getByText(copy.planRange)).toBeOnTheScreen();
    // A range, not a single number.
    expect(copy.planRange).toMatch(/\d[\s,0-9]*[–-][\s,0-9]*\d/);
    expect(screen.getByText(copy.planRangeNote)).toBeOnTheScreen();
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
