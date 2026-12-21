import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Image, Linking } from 'react-native';

import PhotoCreditsRoute from '@/app/(app)/photo-credits';
import { navigationCopy } from '@/content/navigation';
import { settingsCopy as copy } from '@/content/settings';
import { MEAL_PHOTO_CREDITS } from '@/features/today/mealPhotos.generated';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: () => mockBack() },
}));
jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));

jest.setTimeout(20000);

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  openURL.mockReset();
  openURL.mockResolvedValue(true);
});

const first = MEAL_PHOTO_CREDITS[0];
if (!first) throw new Error('expected at least one photo credit');

describe('Photo credits screen (#167)', () => {
  it('shows the title and intro', () => {
    render(<PhotoCreditsRoute />);
    expect(
      screen.getByRole('header', { name: copy.photoCreditsTitle }),
    ).toBeOnTheScreen();
    expect(screen.getByText(copy.photoCreditsIntro)).toBeOnTheScreen();
  });

  it('lists every credit with meal, author, licence, change, and links', () => {
    render(<PhotoCreditsRoute />);
    for (const credit of MEAL_PHOTO_CREDITS) {
      const row = screen.getByTestId(`photo-credit-${credit.id}`);
      expect(row).toBeOnTheScreen();
      expect(
        screen.getAllByText(credit.mealName).length,
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getByRole('link', {
          name: `${copy.photoCreditsLicenceLink}, ${credit.mealName}`,
        }),
      ).toBeOnTheScreen();
      expect(
        screen.getByRole('link', {
          name: `${copy.photoCreditsSourceLink}, ${credit.mealName}`,
        }),
      ).toBeOnTheScreen();
    }
    expect(
      screen.getAllByText(`${copy.photoCreditsAuthorPrefix} ${first.author}`)
        .length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(first.license).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Resized and cropped for display')).toHaveLength(
      MEAL_PHOTO_CREDITS.length,
    );
  });

  it('is a plain text list with no images', () => {
    render(<PhotoCreditsRoute />);
    expect(screen.UNSAFE_queryAllByType(Image)).toHaveLength(0);
  });

  it('opens the licence and source pages over https', () => {
    render(<PhotoCreditsRoute />);
    fireEvent.press(
      screen.getByRole('link', {
        name: `${copy.photoCreditsLicenceLink}, ${first.mealName}`,
      }),
    );
    expect(openURL).toHaveBeenLastCalledWith(first.licenseUrl);
    fireEvent.press(
      screen.getByRole('link', {
        name: `${copy.photoCreditsSourceLink}, ${first.mealName}`,
      }),
    );
    expect(openURL).toHaveBeenLastCalledWith(first.sourceUrl);
    for (const credit of MEAL_PHOTO_CREDITS) {
      expect(credit.licenseUrl.startsWith('https://')).toBe(true);
      expect(credit.sourceUrl.startsWith('https://')).toBe(true);
    }
  });

  it('says so calmly when a link cannot be opened', async () => {
    openURL.mockRejectedValueOnce(new Error('no browser'));
    render(<PhotoCreditsRoute />);
    fireEvent.press(
      screen.getByRole('link', {
        name: `${copy.photoCreditsSourceLink}, ${first.mealName}`,
      }),
    );
    await waitFor(() =>
      expect(screen.getByText(copy.photoCreditsLinkError)).toBeOnTheScreen(),
    );
  });

  it('goes back to the previous screen', () => {
    render(<PhotoCreditsRoute />);
    fireEvent.press(screen.getByRole('button', { name: navigationCopy.back }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
