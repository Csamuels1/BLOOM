import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { onboardingCopy as copy } from '@/content/onboarding';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: () => ({}) }));

// This walks the entire flow through a dozen screens; the default 5s timeout
// is too tight on a loaded machine (it timed out, not failed, at the #54 gate).
jest.setTimeout(30000);
jest.mock('@/features/profile', () => ({
  persistOnboarding: jest.fn().mockResolvedValue({ ok: true, profile: {} }),
  useProfileStore: (selector: (s: { setProfile: () => void }) => unknown) =>
    selector({ setProfile: () => {} }),
}));

function renderFlow() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
        frame: { x: 0, y: 0, width: 400, height: 800 },
      }}
    >
      <OnboardingFlow />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  mockReplace.mockClear();
  useOnboardingStore.setState({
    draft: {},
    currentStepId: 'welcome',
    hydrated: false,
  });
});

const pressButton = (name: string) =>
  fireEvent.press(screen.getByRole('button', { name }));
const pressRadio = (name: string) =>
  fireEvent.press(screen.getByRole('radio', { name }));

describe('complete onboarding flow (no backend)', () => {
  it('walks a non-pregnant user from welcome to the plan reveal and finishes', async () => {
    renderFlow();

    // Welcome -> goal
    pressButton(copy.welcomeBegin);
    // Goal -> pregnancy
    pressRadio(copy.goalMaintainTitle);
    pressButton(copy.continue);
    // Pregnancy (No) -> region/units
    pressRadio(copy.pregnancyNo);
    pressButton(copy.continue);
    // Region/units (locale-defaulted) come before height (ONB-7)
    pressButton(copy.continue);
    // Height, in centimetres for the metric locale -> postpartum
    fireEvent.changeText(screen.getByLabelText(copy.heightLabel), '165');
    pressButton(copy.continue);
    // Postpartum (not right now) -> dietary (months/feeding skipped)
    pressRadio(copy.postpartumNo);
    pressButton(copy.continue);
    // Dietary/allergens (empty is allowed) -> cycle
    pressButton(copy.continue);
    // Cycle is optional: skip -> plan reveal
    pressButton(copy.skip);

    // Plan reveal: narrative, meals, CTA, and no calorie figure (ONB-5).
    expect(screen.getByText(copy.planNarrative)).toBeOnTheScreen();
    expect(screen.queryByText(/kcal|calorie/i)).toBeNull();
    // Region defaulted to the mocked NG locale, so meals are Nigerian.
    expect(
      screen.getByText('Jollof rice with grilled chicken and sautéed greens'),
    ).toBeOnTheScreen();

    // The whole walkthrough collected the data locally before any save.
    expect(useOnboardingStore.getState().draft).toMatchObject({
      goal: 'maintenance',
      isPregnant: false,
      postpartumStatus: 'not_postpartum',
      heightCm: 165,
    });

    // Finish persists to the profile (mocked) and returns to the app.
    pressButton(copy.planCta);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });
});
