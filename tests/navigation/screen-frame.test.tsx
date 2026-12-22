import type { Session } from '@supabase/supabase-js';
import { router, Stack } from 'expo-router';
import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from 'expo-router/testing-library';
import { KeyboardAvoidingView, StyleSheet, Text } from 'react-native';

import AppLayout, {
  unstable_settings as appSettings,
} from '@/app/(app)/_layout';
import TabsLayout from '@/app/(app)/(tabs)/_layout';
import { RootNavigator } from '@/app/_layout';
import { ScreenFrame } from '@/components/ScreenFrame';
import { navigationCopy as copy } from '@/content/navigation';
import { photosCopy } from '@/content/photos';
import { subscriptionCopy } from '@/content/subscription';
import { supportCopy } from '@/content/support';
import { minTouchTarget, typography } from '@/design/tokens';
import { useAuthStore } from '@/features/auth';
import { ProgressPhotosScreen } from '@/features/photos';
import { PaywallScreen } from '@/features/subscription/PaywallScreen';
import { SupportScreen } from '@/features/support';

// The (app) layout syncs entitlements on mount; keep this test offline.
jest.mock('@/features/subscription', () => ({
  useEntitlementSync: () => undefined,
}));

const stub = (label: string) =>
  function Stub() {
    return <Text>{label}</Text>;
  };

function Framed() {
  return (
    <ScreenFrame>
      <Text>Pushed screen</Text>
    </ScreenFrame>
  );
}

const appRoutes = {
  _layout: RootNavigator,
  '(app)/_layout': { default: AppLayout, unstable_settings: appSettings },
  '(app)/(tabs)/_layout': TabsLayout,
  '(app)/(tabs)/index': stub('Today screen'),
  '(app)/(tabs)/progress': stub('Progress screen'),
  '(app)/(tabs)/community': stub('Community screen'),
  '(app)/(tabs)/settings': stub('Settings screen'),
  '(app)/support': Framed,
};

const pressBack = () =>
  fireEvent.press(screen.getByRole('button', { name: copy.back }));

describe('Back control (#174)', () => {
  beforeEach(() => {
    useAuthStore.setState({
      status: 'authenticated',
      session: { user: { id: 'u1' } } as Session,
    });
  });

  afterEach(() => {
    useAuthStore.setState({ status: 'loading', session: null });
  });

  it('returns to the screen it was opened from', async () => {
    const view = renderRouter(appRoutes, { initialUrl: '/settings' });
    await screen.findByText('Settings screen');
    act(() => router.push('/support'));
    await screen.findByText('Pushed screen');

    pressBack();

    expect(await screen.findByText('Settings screen')).toBeOnTheScreen();
    expect(view.getPathname()).toBe('/settings');
  });

  it('opens Today after a deep link into the app', async () => {
    const view = renderRouter(appRoutes, { initialUrl: '/support' });
    await screen.findByText('Pushed screen');

    pressBack();

    expect(await screen.findByText('Today screen')).toBeOnTheScreen();
    expect(view.getPathname()).toBe('/');
  });

  it('opens Today when there is no history at all', async () => {
    const view = renderRouter(
      {
        _layout: () => <Stack />,
        index: stub('Today screen'),
        support: Framed,
      },
      { initialUrl: '/support' },
    );
    await screen.findByText('Pushed screen');
    expect(router.canGoBack()).toBe(false);

    pressBack();

    expect(await screen.findByText('Today screen')).toBeOnTheScreen();
    expect(view.getPathname()).toBe('/');
  });

  it('goes to sign-in from a signed-out page with no history', async () => {
    const view = renderRouter(
      {
        _layout: () => <Stack />,
        'sign-in': stub('Sign-in screen'),
        legal: function Legal() {
          return (
            <ScreenFrame fallbackHref="/sign-in">
              <Text>Legal page</Text>
            </ScreenFrame>
          );
        },
      },
      { initialUrl: '/legal' },
    );
    await screen.findByText('Legal page');

    pressBack();

    expect(await screen.findByText('Sign-in screen')).toBeOnTheScreen();
    expect(view.getPathname()).toBe('/sign-in');
  });

  it('is a labelled 48dp button whose name is its visible text', async () => {
    renderRouter({ index: Framed });
    const back = await screen.findByRole('button', { name: copy.back });

    expect(screen.getByText(copy.back)).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(back.props.style).minHeight,
    ).toBeGreaterThanOrEqual(minTouchTarget);
  });

  it('avoids the keyboard only when asked to', async () => {
    renderRouter({
      index: () => (
        <ScreenFrame keyboardSafe>
          <Text>Form</Text>
        </ScreenFrame>
      ),
      plain: Framed,
    });
    await screen.findByText('Form');
    expect(screen.UNSAFE_queryAllByType(KeyboardAvoidingView)).toHaveLength(1);
  });
});

describe('pushed screen titles (#174)', () => {
  it.each([
    ['support', () => <SupportScreen initialResources={[]} />, supportCopy],
    ['photos', () => <ProgressPhotosScreen />, photosCopy],
    [
      'paywall',
      () => <PaywallScreen />,
      {
        title: subscriptionCopy.paywallTitle,
        intro: subscriptionCopy.paywallIntro,
      },
    ],
  ])('%s uses the page title and body sizes', async (_name, Screen, text) => {
    renderRouter({ index: Screen });

    expect(await screen.findByRole('header', { name: text.title })).toHaveStyle(
      { fontSize: typography.pageTitle.fontSize },
    );
    expect(screen.getByText(text.intro)).toHaveStyle({
      fontSize: typography.body.fontSize,
    });
  });
});
