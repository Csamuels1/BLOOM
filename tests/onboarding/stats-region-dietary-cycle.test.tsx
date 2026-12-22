import { fireEvent, render, screen } from '@testing-library/react-native';

import { onboardingCopy as copy } from '@/content/onboarding';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { CycleStep } from '@/features/onboarding/screens/CycleStep';
import { DietaryAllergensStep } from '@/features/onboarding/screens/DietaryAllergensStep';
import { RegionUnitsStep } from '@/features/onboarding/screens/RegionUnitsStep';
import { StatsStep } from '@/features/onboarding/screens/StatsStep';
import type { OnboardingDraft } from '@/features/onboarding/schema';
import type { OnboardingStepId } from '@/features/onboarding/steps';

function reset(currentStepId: OnboardingStepId, draft: OnboardingDraft = {}) {
  useOnboardingStore.setState({ draft, currentStepId, hydrated: false });
}

describe('StatsStep', () => {
  beforeEach(() => reset('stats', { isPregnant: false }));

  it('records a valid height and advances', () => {
    render(<StatsStep />);
    fireEvent.changeText(screen.getByLabelText(copy.heightLabel), '165');
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.heightCm).toBe(165);
    expect(useOnboardingStore.getState().currentStepId).toBe('postpartum');
  });

  it('asks "How tall are you?" (ONB-7)', () => {
    render(<StatsStep />);
    expect(
      screen.getByRole('header', { name: copy.statsHeading }),
    ).toBeOnTheScreen();
  });

  it('rejects an out-of-range height', () => {
    render(<StatsStep />);
    fireEvent.changeText(screen.getByLabelText(copy.heightLabel), '300');
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(screen.getByText(copy.errHeightRange)).toBeOnTheScreen();
    expect(useOnboardingStore.getState().draft.heightCm).toBeUndefined();
    expect(useOnboardingStore.getState().currentStepId).toBe('stats');
  });
});

describe('StatsStep in imperial units (ONB-7)', () => {
  beforeEach(() =>
    reset('stats', { isPregnant: false, unitSystem: 'imperial' }),
  );

  it('takes feet and inches and stores whole centimetres', () => {
    render(<StatsStep />);
    expect(screen.queryByLabelText(copy.heightLabel)).toBeNull();
    fireEvent.changeText(screen.getByLabelText(copy.heightFeetLabel), '5');
    fireEvent.changeText(screen.getByLabelText(copy.heightInchesLabel), '5');
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    // 65 in x 2.54 = 165.1 cm, stored as 165.
    expect(useOnboardingStore.getState().draft.heightCm).toBe(165);
    expect(useOnboardingStore.getState().currentStepId).toBe('postpartum');
  });

  it('accepts a whole number of feet with inches left empty', () => {
    render(<StatsStep />);
    fireEvent.changeText(screen.getByLabelText(copy.heightFeetLabel), '6');
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));
    expect(useOnboardingStore.getState().draft.heightCm).toBe(183);
  });

  it.each([
    ['3', '0'],
    ['8', '0'],
    ['5', '12'],
  ])('rejects %s ft %s in without saving', (feet, inches) => {
    render(<StatsStep />);
    fireEvent.changeText(screen.getByLabelText(copy.heightFeetLabel), feet);
    fireEvent.changeText(screen.getByLabelText(copy.heightInchesLabel), inches);
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(screen.getByText(copy.errHeightRangeImperial)).toBeOnTheScreen();
    expect(useOnboardingStore.getState().draft.heightCm).toBeUndefined();
  });

  it('shows a saved height back in feet and inches', () => {
    reset('stats', {
      isPregnant: false,
      unitSystem: 'imperial',
      heightCm: 165,
    });
    render(<StatsStep />);
    expect(screen.getByLabelText(copy.heightFeetLabel).props.value).toBe('5');
    expect(screen.getByLabelText(copy.heightInchesLabel).props.value).toBe('5');
  });
});

describe('RegionUnitsStep', () => {
  beforeEach(() => reset('region-units', { isPregnant: false }));

  it('defaults region and units from the device locale (no GPS)', () => {
    render(<RegionUnitsStep />);
    // jest-setup mocks a Nigeria / metric locale.
    expect(
      screen.getByRole('radio', { name: copy.countryNigeria }).props
        .accessibilityState.selected,
    ).toBe(true);
    expect(
      screen.getByRole('radio', { name: copy.unitMetric }).props
        .accessibilityState.selected,
    ).toBe(true);
  });

  it('lets the locale default be overridden, preselecting usual units', () => {
    render(<RegionUnitsStep />);
    fireEvent.press(
      screen.getByRole('radio', { name: copy.countryUnitedStates }),
    );
    // Choosing the US preselects imperial (ONB-7), still editable.
    expect(
      screen.getByRole('radio', { name: copy.unitImperial }).props
        .accessibilityState.selected,
    ).toBe(true);
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.countryCode).toBe('US');
    expect(useOnboardingStore.getState().draft.unitSystem).toBe('imperial');
    // Height comes next, in her units.
    expect(useOnboardingStore.getState().currentStepId).toBe('stats');
  });

  it('keeps units she picked herself when the region changes', () => {
    render(<RegionUnitsStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.unitImperial }));
    fireEvent.press(
      screen.getByRole('radio', { name: copy.countryUnitedStates }),
    );
    fireEvent.press(screen.getByRole('radio', { name: copy.countryNigeria }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));
    expect(useOnboardingStore.getState().draft.unitSystem).toBe('imperial');
  });
});

describe('DietaryAllergensStep', () => {
  beforeEach(() => reset('dietary-allergens', { isPregnant: false }));

  it('shows the allergen disclaimer under a calm title', () => {
    render(<DietaryAllergensStep />);
    expect(screen.getByText(copy.allergenDisclaimer)).toBeOnTheScreen();
    expect(screen.getByText(copy.allergenNoticeTitle)).toBeOnTheScreen();
  });

  it('shows "None of these" as the default in each group (ONB-8)', () => {
    render(<DietaryAllergensStep />);
    expect(
      screen.getByRole('checkbox', { name: copy.dietaryNoneLabel }).props
        .accessibilityState.checked,
    ).toBe(true);
    expect(
      screen.getByRole('checkbox', { name: copy.allergensNoneLabel }).props
        .accessibilityState.checked,
    ).toBe(true);
  });

  it('clears a group when "None of these" is chosen again', () => {
    render(<DietaryAllergensStep />);
    fireEvent.press(screen.getByRole('checkbox', { name: copy.allergenEgg }));
    expect(
      screen.getByRole('checkbox', { name: copy.allergensNoneLabel }).props
        .accessibilityState.checked,
    ).toBe(false);
    fireEvent.press(
      screen.getByRole('checkbox', { name: copy.allergensNoneLabel }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));
    expect(useOnboardingStore.getState().draft.allergens).toEqual([]);
  });

  it('records multi-selected allergens and advances (empty is allowed too)', () => {
    render(<DietaryAllergensStep />);
    fireEvent.press(
      screen.getByRole('checkbox', { name: copy.allergenPeanut }),
    );
    fireEvent.press(screen.getByRole('checkbox', { name: copy.allergenMilk }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.allergens).toEqual([
      'peanut',
      'milk',
    ]);
    expect(useOnboardingStore.getState().currentStepId).toBe('cycle');
  });
});

describe('CycleStep (optional)', () => {
  beforeEach(() => reset('cycle', { isPregnant: false }));

  it('records a cycle preference and advances to the preview', () => {
    render(<CycleStep />);
    fireEvent.press(screen.getByRole('radio', { name: copy.cycleYes }));
    fireEvent.press(screen.getByRole('button', { name: copy.continue }));

    expect(useOnboardingStore.getState().draft.trackCycle).toBe(true);
    expect(useOnboardingStore.getState().currentStepId).toBe('preview');
  });
});
