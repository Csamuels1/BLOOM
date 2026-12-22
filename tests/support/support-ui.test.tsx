import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Linking } from 'react-native';

import { supportCopy } from '@/content/support';
import * as signals from '@/features/safety/safetySignals';
import {
  GentleCheckIn,
  SupportScreen,
  supportCacheKey,
  type SupportResource,
} from '@/features/support';
import * as service from '@/features/support/resourcesService';

// babel-jest hoists these above the imports. The safety barrel re-exports are
// non-configurable, so we mock the underlying module (which the barrel and
// GentleCheckIn both resolve to) and keep the real copy mapping.
jest.mock('@/features/safety/safetySignals', () => ({
  ...jest.requireActual('@/features/safety/safetySignals'),
  fetchSafetySignals: jest.fn(),
}));
jest.mock('@/features/support/resourcesService', () => ({
  ...jest.requireActual('@/features/support/resourcesService'),
  fetchResources: jest.fn(),
}));
jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: () => ({}) }));
// `mock`-prefixed so the hoisted factory may reference it lazily.
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: { navigate: (...a: unknown[]) => mockNavigate(...a) },
}));

const mockedFetch = jest.mocked(signals.fetchSafetySignals);
const mockedResources = jest.mocked(service.fetchResources);

const resource: SupportResource = {
  id: 'r1',
  region: 'global',
  category: 'crisis',
  name: 'A crisis line',
  description: 'Someone to talk to',
  contactPhone: '+1 (234) 567-890',
  contactUrl: 'https://example.org/help',
  reviewedAt: '2026-11-01',
};

const general: SupportResource = {
  ...resource,
  id: 'r2',
  category: 'general',
  name: 'A general service',
  contactPhone: null,
  contactUrl: 'http://not-secure.example.org',
};

/** A promise the test resolves by hand, to model a slow network. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  jest.restoreAllMocks();
  mockedResources.mockReset();
  await AsyncStorage.clear();
});

describe('SupportScreen', () => {
  it('always shows a way to reach out and the emergency notice', () => {
    render(<SupportScreen initialResources={[]} />);
    expect(screen.getByText(supportCopy.fallbackTitle)).toBeOnTheScreen();
    expect(screen.getByText(supportCopy.emergencyBody)).toBeOnTheScreen();
    // With no verified resources, the empty note shows (fallback still present).
    expect(screen.getByText(supportCopy.emptyTitle)).toBeOnTheScreen();
  });

  it('lists reviewed resources with the reverification note', () => {
    render(<SupportScreen initialResources={[resource]} />);
    expect(screen.getByText('A crisis line')).toBeOnTheScreen();
    expect(screen.getByText(supportCopy.reverifyNote)).toBeOnTheScreen();
    // The review date is surfaced.
    expect(screen.getByText(/Reviewed/)).toBeOnTheScreen();
  });

  it('orders the urgent notice, crisis help, other help, then the fallback', () => {
    render(<SupportScreen initialResources={[general, resource]} />);
    const texts = screen
      .getAllByText(/.+/)
      .map((node) => node.props.children as unknown)
      .filter((c): c is string => typeof c === 'string');
    const at = (text: string) => texts.indexOf(text);
    expect(at(supportCopy.emergencyTitle)).toBeLessThan(
      at(supportCopy.crisisSectionTitle),
    );
    expect(at(supportCopy.crisisSectionTitle)).toBeLessThan(
      at('A crisis line'),
    );
    expect(at('A crisis line')).toBeLessThan(at(supportCopy.otherSectionTitle));
    expect(at(supportCopy.otherSectionTitle)).toBeLessThan(
      at('A general service'),
    );
    expect(at('A general service')).toBeLessThan(at(supportCopy.fallbackTitle));
  });

  it('keeps the number visible and selectable, and calls through tel:', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(<SupportScreen initialResources={[resource]} />);

    const number = screen.getByText(/\+1 \(234\) 567-890/);
    expect(number).toHaveProp('selectable', true);

    fireEvent.press(screen.getByText('Call A crisis line'));
    await waitFor(() => expect(open).toHaveBeenCalledWith('tel:+1234567890'));
    // Nothing claims a call happened.
    expect(screen.queryByText(/called/i)).toBeNull();
    expect(screen.queryByText(supportCopy.callOpenError)).toBeNull();
  });

  it('opens https websites only', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(<SupportScreen initialResources={[resource, general]} />);
    // The http address stays as text but gets no button.
    expect(screen.getByText(/not-secure\.example\.org/)).toBeOnTheScreen();
    expect(screen.getAllByText(supportCopy.websiteButton)).toHaveLength(1);

    fireEvent.press(screen.getByText(supportCopy.websiteButton));
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith('https://example.org/help'),
    );
  });

  it('says honestly when the phone app cannot open', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no dialer'));
    render(<SupportScreen initialResources={[resource]} />);
    fireEvent.press(screen.getByText('Call A crisis line'));
    expect(
      await screen.findByText(supportCopy.callOpenError),
    ).toBeOnTheScreen();
  });

  it('shows skeletons while loading, then caches the list it loaded', async () => {
    const slow = deferred<SupportResource[] | null>();
    mockedResources.mockReturnValue(slow.promise);
    render(<SupportScreen />);
    expect(screen.getByLabelText(supportCopy.loadingLabel)).toBeOnTheScreen();

    await act(async () => slow.resolve([resource]));
    expect(screen.getByText('A crisis line')).toBeOnTheScreen();
    expect(screen.queryByLabelText(supportCopy.loadingLabel)).toBeNull();
    await waitFor(async () =>
      expect(await AsyncStorage.getItem(supportCacheKey('global'))).toContain(
        'A crisis line',
      ),
    );
  });

  it('offers a real retry when loading fails and nothing is saved', async () => {
    mockedResources.mockResolvedValueOnce(null);
    render(<SupportScreen />);
    expect(
      await screen.findByText(supportCopy.loadErrorTitle),
    ).toBeOnTheScreen();
    // The fallback is still there.
    expect(screen.getByText(supportCopy.fallbackTitle)).toBeOnTheScreen();

    mockedResources.mockResolvedValueOnce([resource]);
    fireEvent.press(screen.getByText(supportCopy.retry));
    expect(await screen.findByText('A crisis line')).toBeOnTheScreen();
    expect(mockedResources).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(supportCopy.loadErrorTitle)).toBeNull();
  });

  it('shows the last good list offline, with a note and a retry', async () => {
    await AsyncStorage.setItem(
      supportCacheKey('global'),
      JSON.stringify({
        resources: [resource],
        savedAt: '2026-12-01T10:00:00.000Z',
      }),
    );
    mockedResources.mockResolvedValue(null);
    render(<SupportScreen />);

    expect(await screen.findByText('A crisis line')).toBeOnTheScreen();
    expect(
      await screen.findByText(supportCopy.savedListTitle),
    ).toBeOnTheScreen();
    expect(screen.queryByText(supportCopy.loadErrorTitle)).toBeNull();
    expect(screen.getByText(supportCopy.retry)).toBeOnTheScreen();
  });

  it('ignores a damaged saved list', async () => {
    await AsyncStorage.setItem(
      supportCacheKey('global'),
      JSON.stringify({ resources: [{ id: 1 }], savedAt: 'x' }),
    );
    mockedResources.mockResolvedValue(null);
    render(<SupportScreen />);
    expect(
      await screen.findByText(supportCopy.loadErrorTitle),
    ).toBeOnTheScreen();
  });
});

describe('GentleCheckIn', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockNavigate.mockReset();
  });

  it('shows the reviewed non-diagnostic copy and routes to support on a signal', async () => {
    mockedFetch.mockResolvedValue({
      version: 'signals-2026.11',
      sufficientData: true,
      signals: ['rapid_sustained_loss'],
    });
    render(<GentleCheckIn />);

    const { body } = signals.describeSignal('rapid_sustained_loss');
    expect(await screen.findByText(body)).toBeOnTheScreen();

    fireEvent.press(screen.getByText(supportCopy.checkInCta));
    expect(mockNavigate).toHaveBeenCalledWith('/support');
  });

  it('can be dismissed', async () => {
    mockedFetch.mockResolvedValue({
      version: 'signals-2026.11',
      sufficientData: true,
      signals: ['rapid_sustained_loss'],
    });
    const { toJSON } = render(<GentleCheckIn />);
    fireEvent.press(await screen.findByText(supportCopy.checkInDismiss));
    expect(toJSON()).toBeNull();
  });

  it('renders nothing when there is no concerning signal', async () => {
    mockedFetch.mockResolvedValue({
      version: 'signals-2026.11',
      sufficientData: true,
      signals: [],
    });
    const { toJSON } = render(<GentleCheckIn />);
    await waitFor(() => expect(mockedFetch).toHaveBeenCalled());
    expect(toJSON()).toBeNull();
  });
});
