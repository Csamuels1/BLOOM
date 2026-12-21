import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { onboardingCopy as copy } from '@/content/onboarding';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { FeedingStep } from '@/features/onboarding/screens/FeedingStep';
import { PostpartumMonthsStep } from '@/features/onboarding/screens/PostpartumMonthsStep';
import { PostpartumStep } from '@/features/onboarding/screens/PostpartumStep';
import type { OnboardingDraft } from '@/features/onboarding/schema';
import type { OnboardingStepId } from '@/features/onboarding/steps';

function reset(currentStepId: OnboardingStepId, draft: OnboardingDraft = {}) {
  useOnboardingStore.setState({ draft, currentStepId, hydrated: false });
}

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

describe('PostpartumStep (conditional)', () => {
  beforeEach(() => reset('postpartum', { isPregnant: false }));

  it('reveals the months step only for a postpartum answer', () => {
    render(<PostpartumStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.postpartumYes }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.postpartumStatus).toBe(
      'postpartum',
    );
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'postpartum-months',
    );
  });

  it('skips the months step when not postpartum', () => {
    render(<PostpartumStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.postpartumNo }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
  });

  it('keeps prefer-not-to-say usable', () => {
    render(<PostpartumStep />);
    fireEvent.press(
      screen.getByRole('radio', { name: copy.postpartumPreferNot }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.postpartumStatus).toBe(
      'prefer_not_to_say',
    );
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
  });
});

describe('PostpartumMonthsStep', () => {
  beforeEach(() =>
    reset('postpartum-months', {
      isPregnant: false,
      postpartumStatus: 'postpartum',
    }),
  );

  it('offers five broad choices with nothing chosen for her (ONB-9)', () => {
    render(<PostpartumMonthsStep />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(5);
    for (const radio of radios) {
      expect(radio.props.accessibilityState.checked).toBe(false);
    }
  });

  it.each([
    [copy.monthsUnder6Weeks, 0],
    [copy.months6WeeksTo3Months, 2],
    [copy.months3To6Months, 4],
    [copy.months6To12Months, 9],
    [copy.monthsOverAYear, 18],
  ])('records "%s" as %i months and moves on', (label, months) => {
    render(<PostpartumMonthsStep />);
    fireEvent.press(screen.getByRole('radio', { name: label }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.postpartumMonths).toBe(months);
    expect(useOnboardingStore.getState().currentStepId).toBe('feeding');
  });

  it('asks gently when Continue is pressed with nothing chosen', () => {
    render(<PostpartumMonthsStep />);
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));
    expect(screen.getByText(copy.choosePrompt)).toBeOnTheScreen();
    expect(
      useOnboardingStore.getState().draft.postpartumMonths,
    ).toBeUndefined();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'postpartum-months',
    );
  });

  it('shows an earlier answer, including one from the old month stepper', () => {
    reset('postpartum-months', {
      isPregnant: false,
      postpartumStatus: 'postpartum',
      postpartumMonths: 3,
    });
    render(<PostpartumMonthsStep />);
    expect(
      screen.getByRole('radio', { name: copy.months3To6Months }).props
        .accessibilityState.checked,
    ).toBe(true);
  });
});

describe('FeedingStep (optional)', () => {
  beforeEach(() =>
    reset('feeding', { isPregnant: false, postpartumStatus: 'postpartum' }),
  );

  it('records a feeding choice, including prefer-not-to-say', () => {
    render(<FeedingStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.feedingPreferNot }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.feedingContext).toBe(
      'prefer_not_to_say',
    );
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
  });

  it('can be skipped without entering data (optional step)', () => {
    reset('feeding', { isPregnant: false, postpartumStatus: 'postpartum' });
    renderFlow();

    fireEvent.press(screen.getByRole('button', { name: copy.skip }));

    expect(useOnboardingStore.getState().draft.feedingContext).toBeUndefined();
    expect(useOnboardingStore.getState().currentStepId).toBe(
      'dietary-allergens',
    );
  });

  it('does not offer skip on a required step', () => {
    reset('postpartum', { isPregnant: false });
    renderFlow();
    expect(screen.queryByRole('button', { name: copy.skip })).toBeNull();
  });
});
