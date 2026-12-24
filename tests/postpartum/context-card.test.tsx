import { fireEvent, render, screen } from '@testing-library/react-native';

import { postpartumCopy } from '@/content/postpartum';
import {
  getFeedingAdjustment,
  PostpartumContextCard,
} from '@/features/postpartum';
import { splitFirstSentence } from '@/features/postpartum/PostpartumContextCard';
import { useProfileStore } from '@/features/profile';

jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));

jest.setTimeout(20000);

function setProfile(feeding: string | null) {
  useProfileStore.setState({
    profile: {
      postpartum_status: 'postpartum',
      postpartum_months: 1,
      feeding_context: feeding,
    } as never,
    status: 'loaded',
  });
}

afterEach(() => {
  useProfileStore.setState({ profile: null, status: 'idle' });
});

describe('splitFirstSentence', () => {
  it('splits on the first sentence end', () => {
    expect(splitFirstSentence('One. Two three. Four.')).toEqual({
      first: 'One.',
      rest: 'Two three. Four.',
    });
    expect(splitFirstSentence('Only one.')).toEqual({
      first: 'Only one.',
      rest: '',
    });
  });
});

describe('PostpartumContextCard (TOD-7)', () => {
  it('is not one element hiding its contents from screen readers', () => {
    setProfile('breastfeeding');
    render(<PostpartumContextCard />);
    const card = screen.getByTestId('postpartum-context-card');
    expect(card.props.accessible).not.toBe(true);
    expect(card.props.accessibilityLabel).toBeUndefined();
  });

  it('opens on the first sentence, then reveals the rest, the feeding range and the disclaimer', () => {
    setProfile('breastfeeding');
    render(<PostpartumContextCard appEnv="staging" />);
    const { first, rest } = splitFirstSentence(postpartumCopy.narrativeEarly);

    expect(screen.getByText(first)).toBeOnTheScreen();
    expect(screen.queryByText(rest)).toBeNull();
    expect(screen.queryByText(postpartumCopy.draftDisclaimer)).toBeNull();

    const button = screen.getByRole('button', {
      name: postpartumCopy.readMore,
    });
    expect(button).toBeCollapsed();
    fireEvent.press(button);

    expect(screen.getByText(rest)).toBeOnTheScreen();
    expect(
      screen.getByText(postpartumCopy.adjustmentsHeading),
    ).toBeOnTheScreen();
    const { allowance } = getFeedingAdjustment('breastfeeding');
    expect(
      screen.getByText(`${allowance.min}–${allowance.max} kcal`),
    ).toBeOnTheScreen();
    expect(screen.getByText(postpartumCopy.draftDisclaimer)).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: postpartumCopy.readLess }),
    ).toBeExpanded();
  });

  it.each(['formula', 'not_feeding', 'prefer_not_to_say', null])(
    'hides the feeding section when no allowance applies (%p)',
    (feeding) => {
      setProfile(feeding);
      render(<PostpartumContextCard appEnv="staging" />);
      fireEvent.press(
        screen.getByRole('button', { name: postpartumCopy.readMore }),
      );
      expect(screen.queryByText(postpartumCopy.adjustmentsHeading)).toBeNull();
      expect(screen.queryByText(/kcal/)).toBeNull();
      expect(
        screen.getByText(postpartumCopy.draftDisclaimer),
      ).toBeOnTheScreen();
    },
  );

  describe('production gate (#199)', () => {
    it.each(['production', undefined] as const)(
      'never shows draft kcal figures in the store version (appEnv %p)',
      (appEnv) => {
        setProfile('breastfeeding');
        render(<PostpartumContextCard appEnv={appEnv} />);
        fireEvent.press(
          screen.getByRole('button', { name: postpartumCopy.readMore }),
        );
        expect(screen.queryByText(/kcal/)).toBeNull();
        // The gentle feeding note and the disclaimer still show.
        expect(
          screen.getByText(postpartumCopy.adjustmentsHeading),
        ).toBeOnTheScreen();
        expect(
          screen.getByText(postpartumCopy.draftDisclaimer),
        ).toBeOnTheScreen();
      },
    );
  });
});
