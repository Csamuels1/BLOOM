import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { onboardingCopy as copy } from '@/content/onboarding';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import type { OnboardingDraft } from '@/features/onboarding/schema';
import type { OnboardingStepId } from '@/features/onboarding/steps';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
    canGoBack: () => mockCanGoBack,
  },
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

function setStep(currentStepId: OnboardingStepId, draft: OnboardingDraft = {}) {
  useOnboardingStore.setState({
    draft,
    currentStepId,
    returnTo: null,
    hydrated: false,
  });
}

beforeEach(() => {
  mockCanGoBack = true;
  setStep('welcome');
});

describe('OnboardingFlow host', () => {
  it('renders the first step with no Back and no progress bar', () => {
    renderFlow();
    expect(screen.getByRole('header', { name: 'BLOOM' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: copy.back })).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText(/^Step \d/)).toBeNull();
  });

  it('moves forward and back through the flow', () => {
    renderFlow();
    fireEvent.press(screen.getByRole('button', { name: copy.welcomeBegin }));

    expect(screen.getByText(copy.goalHeading)).toBeOnTheScreen();
    const backButton = screen.getByRole('button', { name: copy.back });
    fireEvent.press(backButton);
    expect(screen.getByRole('header', { name: 'BLOOM' })).toBeOnTheScreen();
  });
});

describe('section progress (ONB-6)', () => {
  it('names the section, never a step count', () => {
    setStep('goal');
    renderFlow();
    expect(
      screen.getByRole('progressbar', {
        name: copy.progressLabel(1, 4, copy.sectionAboutYou),
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText(copy.sectionAboutYou)).toBeOnTheScreen();
  });

  it('does not change when an answer adds steps to the flow', () => {
    setStep('postpartum', { isPregnant: false });
    renderFlow();
    const label = copy.progressLabel(2, 4, copy.sectionRecovery);
    expect(screen.getByRole('progressbar', { name: label })).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('radio', { name: copy.postpartumYes }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));
    // Now on "how long ago", which only exists after a postpartum answer.
    expect(screen.getByText(copy.monthsHeading)).toBeOnTheScreen();
    expect(screen.getByRole('progressbar', { name: label })).toBeOnTheScreen();
  });

  it('is hidden on the care boundary', () => {
    setStep('pregnancy-boundary', { isPregnant: true });
    renderFlow();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});

describe('step changes (ONB-1)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('moves screen reader focus to the new heading', () => {
    renderFlow();
    fireEvent.press(screen.getByRole('button', { name: copy.welcomeBegin }));
    jest.mocked(AccessibilityInfo.sendAccessibilityEvent).mockClear();
    jest.advanceTimersByTime(300);
    expect(AccessibilityInfo.sendAccessibilityEvent).toHaveBeenCalledWith(
      expect.anything(),
      'focus',
    );
  });
});

describe('leaving and Android Back (ONB-2)', () => {
  it('Android Back goes one step back instead of leaving setup', () => {
    setStep('pregnancy', { goal: 'loss' });
    const spy = jest.spyOn(BackHandler, 'addEventListener');
    renderFlow();
    const handler = spy.mock.calls.at(-1)?.[1] as (() => boolean) | undefined;
    expect(handler).toBeDefined();
    expect(handler?.()).toBe(true);
    expect(useOnboardingStore.getState().currentStepId).toBe('goal');
    spy.mockRestore();
  });

  it('leaves Android Back alone on the first step', () => {
    const spy = jest.spyOn(BackHandler, 'addEventListener');
    renderFlow();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('"Finish later" returns to BLOOM and keeps her answers', () => {
    setStep('stats', { isPregnant: false, goal: 'gain' });
    renderFlow();
    fireEvent.press(screen.getByRole('button', { name: copy.finishLater }));
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(useOnboardingStore.getState().draft.goal).toBe('gain');
    expect(useOnboardingStore.getState().currentStepId).toBe('stats');
  });

  it('"Finish later" goes to Today when there is nothing behind', () => {
    mockCanGoBack = false;
    setStep('goal');
    renderFlow();
    fireEvent.press(screen.getByRole('button', { name: copy.finishLater }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});

describe('Continue stays enabled (ONB-11)', () => {
  it('asks gently instead of doing nothing', () => {
    setStep('pregnancy', { goal: 'loss' });
    renderFlow();
    const button = screen.getByRole('button', { name: copy.continue });
    expect(button.props.accessibilityState?.disabled).toBeFalsy();
    fireEvent.press(button);
    expect(screen.getByText(copy.choosePrompt)).toBeOnTheScreen();
    expect(useOnboardingStore.getState().currentStepId).toBe('pregnancy');

    fireEvent.press(screen.getByRole('radio', { name: copy.pregnancyNo }));
    expect(screen.queryByText(copy.choosePrompt)).toBeNull();
  });
});
