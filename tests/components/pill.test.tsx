import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Pill } from '@/components/Pill';
import { colors } from '@/design/tokens';

describe('Pill', () => {
  it('reflects its selected state to assistive tech', () => {
    render(<Pill label="Gentle loss" selected onPress={() => {}} />);
    const pill = screen.getByRole('button', { name: 'Gentle loss' });
    expect(pill.props.accessibilityState).toMatchObject({ selected: true });
  });

  it('is unselected by default', () => {
    render(<Pill label="Maintain" onPress={() => {}} />);
    const pill = screen.getByRole('button', { name: 'Maintain' });
    expect(pill.props.accessibilityState).toMatchObject({ selected: false });
  });

  it.each(['radio', 'checkbox'] as const)(
    'reports checked when used as a %s',
    (role) => {
      render(<Pill label="Morning" role={role} selected onPress={() => {}} />);
      const pill = screen.getByRole(role, { name: 'Morning' });
      expect(pill.props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });
    },
  );

  it('shows selection as a plum fill with an ivory label', () => {
    render(<Pill label="Morning" selected onPress={() => {}} />);
    const label = screen.getByText('Morning');
    expect(label).toHaveStyle({ color: colors.ivory });
    let node = label.parent;
    while (node && !StyleSheet.flatten(node.props.style)?.backgroundColor) {
      node = node.parent;
    }
    expect(StyleSheet.flatten(node?.props.style)).toMatchObject({
      backgroundColor: colors.plum,
      borderColor: colors.plum,
    });
  });

  it('calls onPress when enabled and not when disabled', () => {
    const onPress = jest.fn();
    const { rerender } = render(<Pill label="Gain" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Gain' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(<Pill label="Gain" disabled onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Gain' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
