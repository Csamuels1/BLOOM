/**
 * 18+ gate for Google and Apple accounts (#203). The (app) group must not
 * exist in the navigation tree until a new social account confirms; email
 * accounts confirmed on the register form and are never gated.
 */
import type { Session, User } from '@supabase/supabase-js';
import { router } from 'expo-router';
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from 'expo-router/testing-library';

import AppLayout from '@/app/(app)/_layout';
import FoundationScreen from '@/app/(app)/foundation';
import HomeScreen from '@/app/(app)/(tabs)/index';
import AuthLayout from '@/app/(auth)/_layout';
import SignInScreen from '@/app/(auth)/sign-in';
import ConsentLayout, {
  unstable_settings as consentSettings,
} from '@/app/(consent)/_layout';
import AgeConfirmationScreen from '@/app/(consent)/age';
import { RootNavigator } from '@/app/_layout';
import { authCopy } from '@/content/auth';
import { foundationCopy } from '@/content/foundation';
import { todayCopy } from '@/content/today';
import { needsAgeConfirmation, useAuthStore } from '@/features/auth';

const mockUpdateUser = jest.fn();
const mockSignOut = jest.fn();
jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        maybeSingle: async () => ({ data: null, error: null }),
      }),
    }),
    auth: {
      signOut: (...args: unknown[]) => mockSignOut(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
  }),
}));

jest.mock('@/features/auth/socialProviders', () => ({
  isGoogleSignInAvailable: () => false,
  isAppleSignInAvailable: async () => false,
  requestGoogleIdToken: jest.fn(),
  requestAppleIdToken: jest.fn(),
  signOutOfGoogle: jest.fn(async () => undefined),
  AppleSignInButton: () => null,
}));

function user({
  providers,
  ageConfirmed,
}: {
  providers: string[];
  ageConfirmed?: boolean;
}): User {
  return {
    id: 'u1',
    aud: 'authenticated',
    created_at: '2026-12-24T00:00:00Z',
    app_metadata: { provider: providers[0], providers },
    user_metadata:
      ageConfirmed === undefined ? {} : { age_confirmed: ageConfirmed },
    identities: [],
  } as User;
}

const googleUser = (ageConfirmed?: boolean) =>
  user({ providers: ['google'], ageConfirmed });

function signIn(sessionUser: User) {
  useAuthStore.setState({
    status: 'authenticated',
    session: { user: sessionUser } as Session,
    recovering: false,
  });
}

const routes = {
  _layout: RootNavigator,
  '(auth)/_layout': AuthLayout,
  '(auth)/sign-in': SignInScreen,
  '(consent)/_layout': {
    default: ConsentLayout,
    unstable_settings: consentSettings,
  },
  '(consent)/age': AgeConfirmationScreen,
  '(app)/_layout': AppLayout,
  '(app)/index': HomeScreen,
  '(app)/foundation': FoundationScreen,
};

beforeEach(() => {
  mockUpdateUser.mockReset();
  mockSignOut.mockReset();
  mockSignOut.mockResolvedValue({ error: null });
});

afterEach(() => {
  useAuthStore.setState({
    status: 'loading',
    session: null,
    recovering: false,
  });
});

describe('needsAgeConfirmation', () => {
  it('gates Google and Apple accounts until they confirm', () => {
    expect(needsAgeConfirmation(googleUser())).toBe(true);
    expect(needsAgeConfirmation(googleUser(false))).toBe(true);
    expect(needsAgeConfirmation(user({ providers: ['apple'] }))).toBe(true);
    expect(needsAgeConfirmation(googleUser(true))).toBe(false);
    expect(
      needsAgeConfirmation(user({ providers: ['apple'], ageConfirmed: true })),
    ).toBe(false);
  });

  it('never gates email accounts, with or without the metadata', () => {
    expect(needsAgeConfirmation(user({ providers: ['email'] }))).toBe(false);
    expect(
      needsAgeConfirmation(user({ providers: ['email'], ageConfirmed: true })),
    ).toBe(false);
    // An email user who later links Google already confirmed on the form.
    expect(needsAgeConfirmation(user({ providers: ['email', 'google'] }))).toBe(
      false,
    );
  });

  it('reads the provider from identities too, and ignores no user', () => {
    const fromIdentity = {
      ...user({ providers: [] }),
      app_metadata: {},
      identities: [{ provider: 'google' }],
    } as unknown as User;
    expect(needsAgeConfirmation(fromIdentity)).toBe(true);
    expect(needsAgeConfirmation(null)).toBe(false);
  });
});

describe('18+ gate routing', () => {
  it('shows the confirmation, not the app, to an unconfirmed Google user', async () => {
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });

    expect(await screen.findByText(authCopy.ageGateHeading)).toBeOnTheScreen();
    expect(screen.getByText(authCopy.ageGateBody)).toBeOnTheScreen();
    expect(screen.queryByText(todayCopy.intro)).toBeNull();
  });

  it('keeps the app group unreachable by navigation until confirmed', async () => {
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });
    await screen.findByText(authCopy.ageGateHeading);

    act(() => router.navigate('/foundation'));

    // (app) is not in the tree, so the protected screen never renders.
    expect(screen.queryByText(foundationCopy.title)).toBeNull();
    expect(screen.getByText(authCopy.ageGateHeading)).toBeOnTheScreen();
  });

  it('also gates an unconfirmed Apple user', async () => {
    signIn(user({ providers: ['apple'] }));
    renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(authCopy.ageGateHeading)).toBeOnTheScreen();
  });

  it('lets a confirmed Google user into the app', async () => {
    signIn(googleUser(true));
    renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(todayCopy.intro)).toBeOnTheScreen();
    expect(screen.queryByText(authCopy.ageGateHeading)).toBeNull();
  });

  it('never gates an existing email user without the metadata', async () => {
    signIn(user({ providers: ['email'] }));
    renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(todayCopy.intro)).toBeOnTheScreen();
    expect(screen.queryByText(authCopy.ageGateHeading)).toBeNull();
  });

  it('opens the app once the confirmation is saved', async () => {
    mockUpdateUser.mockImplementation(async () => {
      // Supabase emits USER_UPDATED with the new metadata.
      signIn(googleUser(true));
      return { data: {}, error: null };
    });
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });
    await screen.findByText(authCopy.ageGateHeading);

    fireEvent.press(
      screen.getByRole('checkbox', { name: authCopy.ageConfirmLabel }),
    );
    fireEvent.press(
      screen.getByRole('button', { name: authCopy.ageGateContinue }),
    );

    await waitFor(() =>
      expect(mockUpdateUser).toHaveBeenCalledWith({
        data: { age_confirmed: true },
      }),
    );
    expect(await screen.findByText(todayCopy.intro)).toBeOnTheScreen();
  });
});

describe('age confirmation screen', () => {
  it('requires the checkbox before saving', async () => {
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });
    await screen.findByText(authCopy.ageGateHeading);

    fireEvent.press(
      screen.getByRole('button', { name: authCopy.ageGateContinue }),
    );

    expect(await screen.findByText(authCopy.errAgeRequired)).toBeOnTheScreen();
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('shows calm copy and stays gated when saving fails', async () => {
    mockUpdateUser.mockResolvedValue({
      data: {},
      error: { status: 500, message: 'down' },
    });
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });
    await screen.findByText(authCopy.ageGateHeading);

    fireEvent.press(
      screen.getByRole('checkbox', { name: authCopy.ageConfirmLabel }),
    );
    fireEvent.press(
      screen.getByRole('button', { name: authCopy.ageGateContinue }),
    );

    expect(await screen.findByText(authCopy.errAgeGateSave)).toBeOnTheScreen();
    expect(screen.queryByText(todayCopy.intro)).toBeNull();
  });

  it('signs out from "Not now, sign out"', async () => {
    signIn(googleUser());
    renderRouter(routes, { initialUrl: '/' });
    await screen.findByText(authCopy.ageGateHeading);

    fireEvent.press(
      screen.getByRole('button', { name: authCopy.ageGateSignOut }),
    );

    await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
  });
});
