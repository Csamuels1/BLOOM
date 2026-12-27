/**
 * "Continue with Google" and "Sign in with Apple" above the email form (#203).
 * The native adapter is mocked; Supabase's signInWithIdToken is a spy.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import RegisterScreen from '@/app/(auth)/register';
import SignInScreen from '@/app/(auth)/sign-in';
import { authCopy as copy } from '@/content/auth';
import {
  isAppleSignInAvailable,
  isGoogleSignInAvailable,
  requestAppleIdToken,
  requestGoogleIdToken,
  signOutOfGoogle,
} from '@/features/auth/socialProviders';

const mockSignInWithIdToken = jest.fn();
jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({
    auth: {
      signInWithIdToken: (...args: unknown[]) => mockSignInWithIdToken(...args),
    },
  }),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/features/auth/socialProviders', () => ({
  isGoogleSignInAvailable: jest.fn(),
  isAppleSignInAvailable: jest.fn(),
  requestGoogleIdToken: jest.fn(),
  requestAppleIdToken: jest.fn(),
  signOutOfGoogle: jest.fn(async () => undefined),
  // Stand-in for Apple's native button, which draws its own label.
  AppleSignInButton: ({ onPress }: { onPress: () => void }) => {
    const { Pressable: MockPressable, Text: MockText } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <MockPressable
        accessibilityRole="button"
        accessibilityLabel="Sign in with Apple"
        onPress={onPress}
      >
        <MockText>Sign in with Apple</MockText>
      </MockPressable>
    );
  },
}));

const googleAvailable = isGoogleSignInAvailable as jest.Mock;
const appleAvailable = isAppleSignInAvailable as jest.Mock;
const googleToken = requestGoogleIdToken as jest.Mock;
const appleToken = requestAppleIdToken as jest.Mock;

beforeEach(() => {
  googleAvailable.mockReturnValue(true);
  appleAvailable.mockResolvedValue(false);
  googleToken.mockResolvedValue({ type: 'success', token: 'google-token' });
  appleToken.mockResolvedValue({
    type: 'success',
    token: 'apple-token',
    nonce: 'raw-nonce',
  });
  mockSignInWithIdToken.mockReset();
  mockSignInWithIdToken.mockResolvedValue({ data: {}, error: null });
});

/** Position of a label in the rendered tree, to check visual order. */
function positionOf(label: string): number {
  return JSON.stringify(screen.toJSON()).indexOf(label);
}

const googleButton = () =>
  screen.getByRole('button', { name: copy.continueWithGoogle });

describe.each([
  ['sign-in', SignInScreen],
  ['register', RegisterScreen],
])('social sign-in on %s', (_name, Screen) => {
  it('shows Continue with Google and the divider above the email form', async () => {
    render(<Screen />);
    expect(googleButton()).toBeOnTheScreen();
    expect(
      screen.getByTestId('google-logo', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText(copy.socialDivider)).toBeOnTheScreen();

    const google = positionOf(copy.continueWithGoogle);
    const divider = positionOf(copy.socialDivider);
    const email = positionOf(copy.emailLabel);
    expect(google).toBeGreaterThan(-1);
    expect(google).toBeLessThan(divider);
    expect(divider).toBeLessThan(email);
    await waitFor(() => expect(appleAvailable).toHaveBeenCalled());
  });

  it('hides the whole block when no provider is configured or available', async () => {
    googleAvailable.mockReturnValue(false);
    render(<Screen />);
    await waitFor(() => expect(appleAvailable).toHaveBeenCalled());
    expect(
      screen.queryByRole('button', { name: copy.continueWithGoogle }),
    ).toBeNull();
    expect(screen.queryByText(copy.socialDivider)).toBeNull();
    // The email form is still there.
    expect(screen.getByLabelText(copy.emailLabel)).toBeOnTheScreen();
  });

  it('shows Sign in with Apple only when it is available', async () => {
    appleAvailable.mockResolvedValue(true);
    render(<Screen />);
    expect(
      await screen.findByRole('button', { name: copy.signInWithApple }),
    ).toBeOnTheScreen();
    expect(positionOf(copy.signInWithApple)).toBeLessThan(
      positionOf(copy.emailLabel),
    );
  });
});

describe('Google sign-in', () => {
  it('exchanges the Google ID token with Supabase', async () => {
    render(<SignInScreen />);
    fireEvent.press(googleButton());

    await waitFor(() =>
      expect(mockSignInWithIdToken).toHaveBeenCalledWith({
        provider: 'google',
        token: 'google-token',
      }),
    );
    // No Google session is kept once the token is exchanged.
    expect(signOutOfGoogle).toHaveBeenCalled();
    expect(screen.queryByText(copy.errGoogleSignIn)).toBeNull();
  });

  it('does nothing when the picker is cancelled', async () => {
    googleToken.mockResolvedValue({ type: 'cancelled' });
    render(<SignInScreen />);
    fireEvent.press(googleButton());

    await waitFor(() => expect(googleToken).toHaveBeenCalled());
    expect(mockSignInWithIdToken).not.toHaveBeenCalled();
    expect(screen.queryByText(copy.errGoogleSignIn)).toBeNull();
  });

  it('shows calm copy when Google fails', async () => {
    googleToken.mockResolvedValue({ type: 'error' });
    render(<SignInScreen />);
    fireEvent.press(googleButton());

    expect(await screen.findByText(copy.errGoogleSignIn)).toBeOnTheScreen();
    expect(mockSignInWithIdToken).not.toHaveBeenCalled();
  });

  it('shows calm copy when Supabase rejects the token', async () => {
    mockSignInWithIdToken.mockResolvedValue({
      data: {},
      error: { status: 400, message: 'invalid token' },
    });
    render(<RegisterScreen />);
    fireEvent.press(googleButton());

    expect(await screen.findByText(copy.errGoogleSignIn)).toBeOnTheScreen();
  });

  it('shows calm copy when the request throws', async () => {
    mockSignInWithIdToken.mockRejectedValue(new Error('offline'));
    render(<SignInScreen />);
    fireEvent.press(googleButton());

    expect(await screen.findByText(copy.errGoogleSignIn)).toBeOnTheScreen();
  });
});

describe('Apple sign-in', () => {
  beforeEach(() => {
    appleAvailable.mockResolvedValue(true);
  });

  it('exchanges the Apple ID token and raw nonce with Supabase', async () => {
    render(<SignInScreen />);
    fireEvent.press(
      await screen.findByRole('button', { name: copy.signInWithApple }),
    );

    await waitFor(() =>
      expect(mockSignInWithIdToken).toHaveBeenCalledWith({
        provider: 'apple',
        token: 'apple-token',
        nonce: 'raw-nonce',
      }),
    );
  });

  it('does nothing when cancelled and shows calm copy on failure', async () => {
    appleToken.mockResolvedValueOnce({ type: 'cancelled' });
    render(<SignInScreen />);
    const apple = await screen.findByRole('button', {
      name: copy.signInWithApple,
    });
    fireEvent.press(apple);
    await waitFor(() => expect(appleToken).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(copy.errAppleSignIn)).toBeNull();
    expect(mockSignInWithIdToken).not.toHaveBeenCalled();

    appleToken.mockResolvedValueOnce({ type: 'error' });
    fireEvent.press(apple);
    expect(await screen.findByText(copy.errAppleSignIn)).toBeOnTheScreen();
  });
});
