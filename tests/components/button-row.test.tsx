import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/Button';
import { ButtonRow } from '@/components/ButtonRow';

let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({
    width: 360,
    height: 780,
    scale: 2,
    fontScale: mockFontScale,
  }),
}));

function slotStyles(fontScale: number) {
  mockFontScale = fontScale;
  render(
    <ButtonRow testID="row">
      <Button label="Save" onPress={jest.fn()} />
      {null}
      <Button label="Cancel" variant="ghost" onPress={jest.fn()} />
    </ButtonRow>,
  );
  return screen
    .getByTestId('row')
    .children.map((slot) =>
      typeof slot === 'string' ? null : StyleSheet.flatten(slot.props.style),
    );
}

describe('ButtonRow', () => {
  it('shares the width, wraps, and skips empty children', () => {
    const slots = slotStyles(1);
    expect(slots).toHaveLength(2);
    expect(slots[0]).toMatchObject({
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 140,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId('row').props.style),
    ).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  });

  it.each([
    [0.85, 140],
    [1.5, 210],
    // Text stops growing at 2x, so the buttons do too.
    [3, 280],
  ])('at text scale %s asks for %sdp a button', (fontScale, basis) => {
    expect(slotStyles(fontScale)[0]).toMatchObject({ flexBasis: basis });
  });
});
