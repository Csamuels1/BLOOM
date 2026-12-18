import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { LoadingRegion } from '@/components/LoadingRegion';

describe('LoadingRegion', () => {
  it('is one labelled, busy element with its skeletons hidden', () => {
    render(
      <LoadingRegion label="Loading your notes">
        <Text>skeleton</Text>
      </LoadingRegion>,
    );
    const region = screen.getByRole('progressbar', {
      name: 'Loading your notes',
    });
    expect(region.props.accessible).toBe(true);
    expect(region).toBeBusy();
    const hidden = { includeHiddenElements: true };
    expect(
      screen.queryByText('skeleton', { includeHiddenElements: false }),
    ).toBeNull();
    expect(screen.getByText('skeleton', hidden)).toBeOnTheScreen();
  });

  it('has a default label', () => {
    render(
      <LoadingRegion>
        <Text>skeleton</Text>
      </LoadingRegion>,
    );
    expect(
      screen.getByRole('progressbar', { name: 'Loading' }),
    ).toBeOnTheScreen();
  });
});
