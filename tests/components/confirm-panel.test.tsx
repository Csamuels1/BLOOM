import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { ConfirmPanel } from '@/components/ConfirmPanel';
import { colors } from '@/design/tokens';

const onConfirm = jest.fn();
const onCancel = jest.fn();

const panel = (busy = false) => (
  <ConfirmPanel
    title="Remove this date?"
    body="Your other dates stay as they are."
    confirmLabel="Remove"
    onConfirm={onConfirm}
    onCancel={onCancel}
    busy={busy}
    testID="panel"
  />
);

let announce: jest.SpyInstance;

beforeEach(() => {
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
});

afterEach(() => announce.mockRestore());

describe('ConfirmPanel', () => {
  it('asks calmly, announces once, and reports either answer', () => {
    render(panel());
    expect(
      screen.getByRole('header', { name: 'Remove this date?' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Your other dates stay as they are.'),
    ).toBeOnTheScreen();
    const root = screen.getByTestId('panel');
    expect(root.props.accessibilityLiveRegion).toBe('polite');
    expect(StyleSheet.flatten(root.props.style).borderColor).toBe(colors.blush);

    fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    screen.rerender(panel(true));
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(
      'Remove this date? Your other dates stay as they are.',
    );
  });

  it('pauses both buttons while busy', () => {
    render(panel(true));
    const confirm = screen.getByRole('button', { name: 'Remove' });
    expect(confirm).toBeBusy();
    fireEvent.press(confirm);
    fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
