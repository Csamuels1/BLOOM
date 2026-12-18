import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';

import { Card } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { ChoiceCard } from '@/components/ChoiceCard';
import { TextField } from '@/components/TextField';
import { colors, radii, semanticColors } from '@/design/tokens';
import * as reducedMotion from '@/design/useReducedMotion';

const hidden = { includeHiddenElements: true };

/** The bordered box around an input. */
function fieldBox(label: string): ViewStyle {
  let node = screen.getByLabelText(label).parent;
  while (node && !StyleSheet.flatten(node.props.style)?.borderColor) {
    node = node.parent;
  }
  return StyleSheet.flatten(node?.props.style);
}

afterEach(() => jest.restoreAllMocks());

describe('TextField', () => {
  it('has a visible resting edge and a readable placeholder', () => {
    render(<TextField label="Email" placeholder="you@example.com" />);
    expect(fieldBox('Email').borderColor).toBe(semanticColors.borderStrong);
    expect(screen.getByLabelText('Email').props.placeholderTextColor).toBe(
      semanticColors.textMuted,
    );
  });

  it('turns plum on focus without changing size', () => {
    render(<TextField label="Email" />);
    const inset = (box: ViewStyle) => [
      Number(box.borderWidth) + Number(box.paddingHorizontal),
      Number(box.borderWidth) + Number(box.paddingVertical),
    ];
    const resting = fieldBox('Email');
    fireEvent(screen.getByLabelText('Email'), 'focus');
    const focused = fieldBox('Email');
    expect(focused.borderColor).toBe(colors.plum);
    expect(focused.borderWidth).toBe(2);
    expect(inset(focused)).toEqual(inset(resting));
  });

  it('shows an error as plum text beside a terracotta mark', () => {
    render(<TextField label="Email" error="Please check this." />);
    expect(fieldBox('Email').borderColor).toBe(colors.terracotta);
    const message = screen.getByText('Please check this.');
    expect(message).toHaveStyle({ color: colors.plum });
    expect(message).toHaveProp('role', 'alert');
    expect(screen.getByTestId('field-error-icon', hidden)).toBeTruthy();
  });

  it('labels the password toggle in plum', () => {
    render(<TextField label="Password" secureTextEntry />);
    expect(screen.getByText('Show')).toHaveStyle({ color: colors.plum });
  });
});

describe('Checkbox', () => {
  it('draws its tick only when checked', () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <Checkbox label="I agree" checked={false} onChange={onChange} />,
    );
    expect(screen.queryByTestId('tick-mark', hidden)).toBeNull();
    fireEvent.press(screen.getByRole('checkbox', { name: 'I agree' }));
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(<Checkbox label="I agree" checked onChange={onChange} />);
    expect(screen.getByTestId('tick-mark', hidden)).toBeTruthy();
  });

  it('shows its error as plum text beside a mark', () => {
    render(
      <Checkbox
        label="I agree"
        checked={false}
        onChange={() => {}}
        error="Please confirm."
      />,
    );
    expect(screen.getByText('Please confirm.')).toHaveStyle({
      color: colors.plum,
    });
    expect(screen.getByTestId('field-error-icon', hidden)).toBeTruthy();
  });
});

describe('ChoiceCard', () => {
  it('reads the body as part of its label', () => {
    render(
      <ChoiceCard
        title="Steady"
        body="Stay where you are."
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(
      screen.getByRole('radio', { name: 'Steady. Stay where you are.' }),
    ).toBeOnTheScreen();
  });

  it.each([
    ['radio', radii.pill],
    ['checkbox', radii.button / 2],
  ] as const)('shows a %s tick when selected', (role, borderRadius) => {
    const card = (selected: boolean) => (
      <ChoiceCard
        title="Steady"
        role={role}
        selected={selected}
        onSelect={() => {}}
      />
    );
    const { rerender } = render(card(false));
    expect(screen.getByTestId('choice-indicator', hidden)).toHaveStyle({
      borderRadius,
      borderColor: semanticColors.borderStrong,
      backgroundColor: 'transparent',
    });
    expect(screen.queryByTestId('tick-mark', hidden)).toBeNull();

    rerender(card(true));
    expect(screen.getByTestId('choice-indicator', hidden)).toHaveStyle({
      borderRadius,
      backgroundColor: colors.plum,
    });
    expect(screen.getByTestId('tick-mark', hidden)).toBeTruthy();
    expect(screen.getByRole(role).props.accessibilityState).toEqual({
      selected: true,
      checked: true,
    });
  });

  it('starts no animation under reduce-motion', () => {
    jest.spyOn(reducedMotion, 'useReducedMotion').mockReturnValue(true);
    const timing = jest.spyOn(Animated, 'timing');
    render(<ChoiceCard title="Steady" selected onSelect={() => {}} />);
    expect(screen.getByTestId('tick-mark', hidden)).toBeTruthy();
    expect(timing).not.toHaveBeenCalled();
  });
});

describe('Card', () => {
  it('gives only the plain tone a thin edge', () => {
    render(
      <>
        <Card testID="plain" tone="plain" />
        <Card testID="surface" />
      </>,
    );
    expect(screen.getByTestId('plain')).toHaveStyle({
      borderWidth: 1,
      borderColor: colors.mutedSage,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId('surface').props.style).borderWidth,
    ).toBeUndefined();
  });
});
