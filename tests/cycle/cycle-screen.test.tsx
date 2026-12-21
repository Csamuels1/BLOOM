import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';

import type { AppSupabaseClient } from '@/lib/supabase';
import { commonCopy } from '@/content/common';
import { cycleCopy as copy } from '@/content/cycle';
import {
  CYCLE_PAGE_SIZE,
  CycleScreen,
  CycleStartForm,
  cycleDateError,
  localDateString,
  useCycleStore,
  type CycleStart,
} from '@/features/cycle';
import { formatEntryDate } from '@/features/weight';

jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));

// The first jest-expo render in a suite pays a one-time warm-up; give it room.
jest.setTimeout(20000);

function asClient(value: unknown) {
  return value as AppSupabaseClient;
}

function entry(partial: Partial<CycleStart>): CycleStart {
  return {
    id: 'c1',
    user_id: 'u1',
    started_on: '2026-10-27',
    created_at: '2026-10-27T08:00:00Z',
    ...partial,
  };
}

type Result = { data: unknown; error: unknown };

/**
 * A client supporting list load, insert, single-delete and bulk-delete. Insert
 * and delete take queues of results; the last one repeats.
 */
function makeClient(
  options: {
    rows?: CycleStart[];
    insert?: Result[];
    remove?: { error: unknown }[];
  } = {},
) {
  const rows = options.rows ?? [];
  const next = <T,>(queue: T[] | undefined, fallback: T) =>
    queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? fallback);
  const calls = { insert: 0, remove: 0 };
  const client = asClient({
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }),
    },
    from: () => ({
      select: () => ({ order: async () => ({ data: rows, error: null }) }),
      insert: (row: { started_on: string }) => {
        calls.insert += 1;
        return {
          select: () => ({
            single: async () =>
              next(options.insert, {
                data: entry({ id: `new-${row.started_on}`, ...row }),
                error: null,
              }),
          }),
        };
      },
      delete: () => ({
        eq: async () => {
          calls.remove += 1;
          return next(options.remove, { error: null });
        },
      }),
    }),
  });
  return { client, calls };
}

const offline = { data: null, error: { message: 'offline' } };
const today = localDateString();

const regularRows = [
  entry({ id: 'c3', started_on: '2026-10-27' }),
  entry({ id: 'c2', started_on: '2026-09-29' }),
  entry({ id: 'c1', started_on: '2026-09-01' }),
];

const rowName = (item: CycleStart) =>
  copy.rowLabel(formatEntryDate(item.started_on));

beforeEach(() => {
  useCycleStore.setState({ entries: [], status: 'idle', error: null });
});

afterEach(() => {
  useCycleStore.setState({ entries: [], status: 'idle', error: null });
});

describe('CycleScreen', () => {
  it('shows a calm "Saved" after an add, and resets the form to today', async () => {
    render(<CycleScreen client={makeClient({ rows: [] }).client} />);
    await screen.findByText(copy.emptyTitle);

    fireEvent.press(
      screen.getByRole('button', { name: commonCopy.dateYesterday }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));

    const confirmation = await screen.findByTestId('cycle-saved-confirmation');
    expect(confirmation.props.accessibilityLiveRegion).toBe('polite');
    expect(confirmation.props.role).toBe('status');
    expect(confirmation).toHaveTextContent(copy.savedConfirmation, {
      exact: true,
    });
    expect(
      screen.getByRole('button', { name: commonCopy.dateToday }),
    ).toBeSelected();
  });

  it('answers a repeated date in the form without sending it', async () => {
    const { client, calls } = makeClient({
      rows: [entry({ id: 'c1', started_on: today })],
    });
    render(<CycleScreen client={client} />);
    await screen.findByRole('button', {
      name: rowName(entry({ started_on: today })),
    });

    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));

    expect(await screen.findByText(copy.dateAlreadyNoted)).toBeOnTheScreen();
    expect(calls.insert).toBe(0);
    expect(screen.queryByText(copy.saveErrorTitle)).toBeNull();
  });

  it('shows no confirmation when a save fails, and "Try again" re-runs it', async () => {
    const { client, calls } = makeClient({
      rows: [],
      insert: [
        offline,
        { data: entry({ id: 'n1', started_on: today }), error: null },
      ],
    });
    render(<CycleScreen client={client} />);
    await screen.findByText(copy.emptyTitle);

    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));
    await screen.findByText(copy.saveErrorTitle);
    expect(screen.queryByTestId('cycle-saved-confirmation')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: copy.retry }));
    await screen.findByTestId('cycle-saved-confirmation');
    expect(calls.insert).toBe(2);
    expect(screen.queryByText(copy.saveErrorTitle)).toBeNull();
  });

  it('closes an unchanged edit as saved, with no request', async () => {
    const { client, calls } = makeClient({ rows: regularRows });
    render(<CycleScreen client={client} today="2026-10-29" />);

    fireEvent.press(
      await screen.findByRole('button', { name: rowName(regularRows[0]!) }),
    );
    const row = screen.getByTestId('cycle-row-c3');
    fireEvent.press(within(row).getByRole('button', { name: copy.saveEdit }));

    const saved = await within(screen.getByTestId('cycle-row-c3')).findByTestId(
      'cycle-saved-confirmation',
    );
    expect(saved).toHaveTextContent(copy.savedConfirmation, { exact: true });
    expect(calls.insert).toBe(0);
    expect(calls.remove).toBe(0);
    expect(screen.queryByText(copy.formEditTitle)).toBeNull();
  });

  it('says a removal failed in its own words, and "Try again" removes it', async () => {
    const { client, calls } = makeClient({
      rows: regularRows,
      remove: [{ error: { message: 'offline' } }, { error: null }],
    });
    render(<CycleScreen client={client} today="2026-10-29" />);

    fireEvent.press(
      await screen.findByRole('button', { name: rowName(regularRows[1]!) }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.deleteAction }));
    fireEvent.press(screen.getByRole('button', { name: copy.deleteConfirm }));

    expect(
      await within(screen.getByTestId('cycle-row-c2')).findByText(
        copy.removeErrorTitle,
      ),
    ).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: copy.retry }));
    // A loaded machine can be slow to settle both requests.
    await waitFor(() => expect(calls.remove).toBe(2), { timeout: 5000 });
    await waitFor(
      () => expect(screen.queryByTestId('cycle-row-c2')).toBeNull(),
      { timeout: 5000 },
    );
    expect(calls.remove).toBe(2);
  });

  it('shows ten dates, then "Show earlier dates"', async () => {
    const rows = Array.from({ length: CYCLE_PAGE_SIZE + 1 }, (_, index) =>
      entry({
        id: `c${index}`,
        started_on: `2025-0${Math.floor(index / 9) + 1}-${`${(index % 9) + 1}`.padStart(2, '0')}`,
      }),
    );
    render(<CycleScreen client={makeClient({ rows }).client} />);

    await screen.findByTestId('cycle-row-c0');
    expect(screen.queryByTestId(`cycle-row-c${CYCLE_PAGE_SIZE}`)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: copy.showEarlier }));
    expect(
      screen.getByTestId(`cycle-row-c${CYCLE_PAGE_SIZE}`),
    ).toBeOnTheScreen();
  });

  it('puts the estimate first and the settings last', async () => {
    render(
      <CycleScreen
        client={makeClient({ rows: regularRows }).client}
        today="2026-10-29"
      />,
    );

    expect(screen.getByText(copy.title)).toBeOnTheScreen();
    await screen.findByText(copy.insightDisclaimer);
    const tree = JSON.stringify(screen.toJSON());
    const order = [
      copy.insightTitle,
      copy.formAddTitle,
      copy.listTitle,
      copy.trackingSectionTitle,
    ].map((text) => tree.indexOf(text));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('shows the honest insufficient-data message with fewer than two dates', async () => {
    render(
      <CycleScreen
        client={makeClient({ rows: [entry({})] }).client}
        today="2026-11-01"
      />,
    );

    await waitFor(() =>
      expect(screen.getByText(copy.insufficientTitle)).toBeOnTheScreen(),
    );
  });

  it('speaks to postpartum cycles when there are no dates', async () => {
    render(
      <CycleScreen
        client={makeClient({ rows: [] }).client}
        today="2026-11-01"
      />,
    );
    await screen.findByText(copy.emptyTitle);
    expect(
      screen.getByText(`${copy.emptyBody} ${copy.emptyPostpartumBody}`),
    ).toBeOnTheScreen();
  });

  it('shows a loading state, not tracking on or off, until it is known', () => {
    render(<CycleScreen client={makeClient().client} tracking={null} />);

    expect(screen.getByLabelText(copy.trackingLoadingLabel)).toBeOnTheScreen();
    expect(screen.queryByText(copy.trackingOnBody)).toBeNull();
    expect(screen.queryByText(copy.trackingOffBody)).toBeNull();
    expect(screen.queryByText(copy.formAddTitle)).toBeNull();
  });

  it('puts the turn-on card at the top when tracking is off', () => {
    const onTrackingChange = jest.fn();
    render(
      <CycleScreen
        client={makeClient().client}
        tracking={false}
        onTrackingChange={onTrackingChange}
      />,
    );

    expect(screen.getByText(copy.trackingOffBody)).toBeOnTheScreen();
    expect(screen.queryByText(copy.formAddTitle)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: copy.turnOnAction }));
    expect(onTrackingChange).toHaveBeenCalledWith(true);
  });

  describe('disable flow', () => {
    it('offers keep vs delete and keeps history when "keep" is chosen', async () => {
      const onTrackingChange = jest.fn();
      render(
        <CycleScreen
          client={makeClient({ rows: regularRows }).client}
          today="2026-10-29"
          onTrackingChange={onTrackingChange}
        />,
      );
      await screen.findByText(copy.insightTitle);

      fireEvent.press(screen.getByRole('button', { name: copy.turnOffAction }));
      expect(
        screen.getByRole('button', { name: copy.disableDeleteHistory }),
      ).toBeOnTheScreen();
      fireEvent.press(
        screen.getByRole('button', { name: copy.disableKeepHistory }),
      );

      await waitFor(() => expect(onTrackingChange).toHaveBeenCalledWith(false));
      expect(useCycleStore.getState().entries).toHaveLength(3);
    });

    it('deletes all history when "delete" is chosen', async () => {
      const onTrackingChange = jest.fn();
      render(
        <CycleScreen
          client={makeClient({ rows: regularRows }).client}
          today="2026-10-29"
          onTrackingChange={onTrackingChange}
        />,
      );
      await screen.findByText(copy.insightTitle);

      fireEvent.press(screen.getByRole('button', { name: copy.turnOffAction }));
      fireEvent.press(
        screen.getByRole('button', { name: copy.disableDeleteHistory }),
      );

      await waitFor(() =>
        expect(useCycleStore.getState().entries).toHaveLength(0),
      );
      expect(onTrackingChange).toHaveBeenCalledWith(false);
      expect(screen.getByText(copy.trackingOffBody)).toBeOnTheScreen();
    });

    it('"Try again" re-runs a failed delete-all', async () => {
      const onTrackingChange = jest.fn();
      const { client, calls } = makeClient({
        rows: regularRows,
        remove: [{ error: { message: 'offline' } }, { error: null }],
      });
      render(
        <CycleScreen
          client={client}
          today="2026-10-29"
          onTrackingChange={onTrackingChange}
        />,
      );
      await screen.findByText(copy.insightTitle);

      fireEvent.press(screen.getByRole('button', { name: copy.turnOffAction }));
      fireEvent.press(
        screen.getByRole('button', { name: copy.disableDeleteHistory }),
      );
      await screen.findByText(copy.clearErrorTitle);
      expect(useCycleStore.getState().entries).toHaveLength(3);

      fireEvent.press(screen.getByRole('button', { name: copy.retry }));
      await waitFor(() => expect(onTrackingChange).toHaveBeenCalledWith(false));
      expect(calls.remove).toBe(2);
    });
  });
});

describe('CycleStartForm', () => {
  it('rejects future and repeated dates, and shows the hint only when adding', () => {
    expect(cycleDateError('2026-12-22', '2026-12-21')).toBe(copy.dateFuture);
    expect(cycleDateError('2026-12-01', '2026-12-21', ['2026-12-01'])).toBe(
      copy.dateAlreadyNoted,
    );
    expect(cycleDateError('2026-12-01', '2026-12-21')).toBeUndefined();

    const { unmount } = render(<CycleStartForm onSubmit={jest.fn()} />);
    expect(screen.getByText(commonCopy.dateHintToday)).toBeOnTheScreen();
    unmount();
    render(<CycleStartForm entry={entry({})} onSubmit={jest.fn()} />);
    expect(screen.queryByText(commonCopy.dateHintToday)).toBeNull();
  });
});
