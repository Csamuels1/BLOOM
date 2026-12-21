import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ListRow } from '@/components/ListRow';

describe('ListRow', () => {
  it('is a link by default, at least 56dp tall, and opens on press', () => {
    const onPress = jest.fn();
    render(<ListRow label="Cycle notes" onPress={onPress} />);
    const row = screen.getByRole('link', { name: 'Cycle notes' });
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      minHeight: 56,
      borderBottomWidth: 0,
    });
    fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('can be a button, with a caption in its name and a divider', () => {
    render(
      <ListRow
        label="Export"
        caption="A copy of your notes"
        role="button"
        divider
        onPress={jest.fn()}
      />,
    );
    const row = screen.getByRole('button', {
      name: 'Export. A copy of your notes',
    });
    expect(screen.getByText('A copy of your notes')).toBeOnTheScreen();
    expect(StyleSheet.flatten(row.props.style).borderBottomWidth).toBe(1);
  });

  it('does nothing while disabled', () => {
    const onPress = jest.fn();
    render(<ListRow label="Export" onPress={onPress} disabled />);
    const row = screen.getByRole('link');
    fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
    expect(row).toBeDisabled();
  });
});
