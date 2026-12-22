import { fireEvent, render, screen } from '@testing-library/react-native';

import { onboardingCopy as copy } from '@/content/onboarding';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { PregnancyBoundaryStep } from '@/features/onboarding/screens/PregnancyBoundaryStep';
import { PregnancyStep } from '@/features/onboarding/screens/PregnancyStep';
import type { OnboardingStepId } from '@/features/onboarding/steps';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: () => mockBack(),
    replace: (...args: unknown[]) => mockReplace(...args),
    canGoBack: () => mockCanGoBack,
  },
}));

function reset(currentStepId: OnboardingStepId, draft = {}) {
  useOnboardingStore.setState({ draft, currentStepId, hydrated: false });
}

describe('PregnancyStep', () => {
  beforeEach(() => reset('pregnancy'));

  it('routes a pregnant user to the care boundary', () => {
    render(<PregnancyStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.pregnancyYes }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.isPregnant).toBe(true);
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'pregnancy-boundary',
    );
  });

  it('continues a non-pregnant user to the postpartum question', () => {
    render(<PregnancyStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.pregnancyNo }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.isPregnant).toBe(false);
    expect(useOnboardingStore.getState().currentStepId).toBe('region-units');
  });
});

describe('PregnancyBoundaryStep', () => {
  beforeEach(() => {
    mockCanGoBack = true;
    reset('pregnancy-boundary', { isPregnant: true });
  });

  it('shows a care boundary and offers no weight or calorie plan', () => {
    render(<PregnancyBoundaryStep />);
    expect(screen.getByText(copy.boundaryBody)).toBeOnTheScreen();
    expect(screen.getByText(copy.boundaryResources)).toBeOnTheScreen();
    // No path forward into a plan: no Continue and no calorie figure.
    expect(screen.queryByRole('button', { name: copy.continue })).toBeNull();
    expect(screen.queryByText(/kcal|\d,\d{3}/i)).toBeNull();
  });

  it('shows the heading once and titles the notice for support (ONB-3)', () => {
    render(<PregnancyBoundaryStep />);
    expect(screen.getAllByText(copy.boundaryHeading)).toHaveLength(1);
    expect(screen.getByText(copy.boundaryResourcesTitle)).toBeOnTheScreen();
  });

  it('returns to BLOOM instead of ending in a dead end (ONB-3)', () => {
    render(<PregnancyBoundaryStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.boundaryReturn }));
    expect(mockBack).toHaveBeenCalledTimes(1);
    // Still pregnant in the draft: setup never moves on into a plan.
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'pregnancy-boundary',
    );
  });

  it('returns to Today when nothing is behind', () => {
    mockCanGoBack = false;
    render(<PregnancyBoundaryStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.boundaryReturn }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('offers someone to talk to (ONB-3)', () => {
    render(<PregnancyBoundaryStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.boundaryTalk }));
    expect(mockPush).toHaveBeenCalledWith('/support');
  });

  it('records that the boundary was shown', () => {
    render(<PregnancyBoundaryStep />);
    expect(
      useOnboardingStore.getState().draft.pregnancyBoundaryAcknowledged,
    ).toBe(true);
  });

  it('can go back to change the answer', () => {
    render(<PregnancyBoundaryStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.boundaryChange }));
    expect(useOnboardingStore.getState().currentStepId).toBe('pregnancy');
  });
});
