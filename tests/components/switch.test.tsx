import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, StyleSheet } from 'react-native';

import { Switch } from '@/components/Switch';
import { colors, minTouchTarget } from '@/design/tokens';

let mockReduceMotion = false;
jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => mockReduceMotion,
}));

let timingSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  mockReduceMotion = false;
  timingSpy = jest.spyOn(Animated, 'timing');
});

afterEach(() => {
  timingSpy.mockRestore();
  jest.useRealTimers();
});

const element = (checked: boolean, onChange = jest.fn()) => (
  <Switch
    label="Gentle reminders"
    caption="One a day at most"
    checked={checked}
    onChange={onChange}
    testID="switch"
  />
);

const styleOf = (id: string) =>
  StyleSheet.flatten(screen.getByTestId(id).props.style);

describe('Switch', () => {
  it('reports its role, state and name, and asks for the opposite', () => {
    const onChange = jest.fn();
    render(element(false, onChange));
    const control = screen.getByRole('switch', { name: 'Gentle reminders' });
    expect(control).not.toBeChecked();
    expect(control.props.accessibilityHint).toBe('One a day at most');
    expect(StyleSheet.flatten(control.props.style).minHeight).toBe(
      minTouchTarget,
    );
    fireEvent.press(control);
    expect(onChange).toHaveBeenCalledWith(true);

    screen.rerender(element(true, onChange));
    expect(screen.getByRole('switch')).toBeChecked();
    fireEvent.press(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('stays visible in both states', () => {
    render(element(false));
    expect(styleOf('switch-track')).toMatchObject({
      backgroundColor: colors.ivory,
      borderColor: colors.plum,
      borderWidth: 2,
    });
    expect(styleOf('switch-knob').backgroundColor).toBe(colors.plum);

    screen.rerender(element(true));
    expect(styleOf('switch-track').backgroundColor).toBe(colors.plum);
    expect(styleOf('switch-knob').backgroundColor).toBe(colors.ivory);
  });

  it('slides over 180ms on a change, not on first show', () => {
    render(element(false));
    expect(timingSpy).not.toHaveBeenCalled();
    screen.rerender(element(true));
    expect(timingSpy).toHaveBeenCalledTimes(1);
    expect(timingSpy.mock.calls[0]?.[1]).toMatchObject({
      toValue: 1,
      duration: 180,
    });
  });

  it('moves at once under reduce-motion', () => {
    mockReduceMotion = true;
    const setValue = jest.spyOn(Animated.Value.prototype, 'setValue');
    render(element(false));
    screen.rerender(element(true));
    expect(timingSpy).not.toHaveBeenCalled();
    expect(setValue).toHaveBeenLastCalledWith(1);
    setValue.mockRestore();
  });

  it('does nothing while disabled', () => {
    const onChange = jest.fn();
    render(<Switch label="Off" checked={false} onChange={onChange} disabled />);
    const control = screen.getByRole('switch');
    expect(control).toBeDisabled();
    fireEvent.press(control);
    expect(onChange).not.toHaveBeenCalled();
  });
});
