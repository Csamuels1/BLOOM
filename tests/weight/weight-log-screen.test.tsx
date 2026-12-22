import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import type { AppSupabaseClient } from '@/lib/supabase';
import { commonCopy } from '@/content/common';
import { weightCopy as copy } from '@/content/weight';
import { useProfileStore } from '@/features/profile';
import {
  WEIGHT_PAGE_SIZE,
  WeightEntryForm,
  WeightLogScreen,
  formatEntryDate,
  localDateString,
  useWeightStore,
  weightDateError,
  type WeightEntry,
} from '@/features/weight';

jest.mock('@/design/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));

// The first jest-expo render in a suite pays a one-time warm-up; give it room
// so a cold start never flakes (warm renders here complete in well under a second).
jest.setTimeout(20000);

function asClient(value: unknown) {
  return value as AppSupabaseClient;
}

function entry(partial: Partial<WeightEntry>): WeightEntry {
  return {
    id: 'w1',
    user_id: 'u1',
    weight_kg: 68,
    measured_at: '2026-11-10',
    note: null,
    created_at: '2026-11-10T08:00:00Z',
    ...partial,
  };
}

type Result = { data: unknown; error: unknown };

/**
 * A client whose list load resolves to `rows`. Insert, update and delete each
 * take a queue of results; the last one repeats.
 */
function makeClient(options: {
  rows?: WeightEntry[];
  insert?: Result[];
  update?: Result[];
  remove?: { error: unknown }[];
}) {
  const rows = options.rows ?? [];
  const next = <T,>(queue: T[] | undefined, fallback: T) =>
    queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? fallback);
  const calls = { insert: 0, update: 0, remove: 0 };
  const client = asClient({
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }),
    },
    from: () => ({
      select: () => ({
        order: () => ({ order: async () => ({ data: rows, error: null }) }),
      }),
      insert: () => {
        calls.insert += 1;
        return {
          select: () => ({
            single: async () =>
              next(options.insert, { data: entry({ id: 'new' }), error: null }),
          }),
        };
      },
      update: () => {
        calls.update += 1;
        return {
          eq: () => ({
            select: () => ({
              single: async () =>
                next(options.update, { data: entry({}), error: null }),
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

beforeEach(() => {
  useProfileStore.setState({ profile: null, status: 'loaded' });
  useWeightStore.setState({ entries: [], status: 'idle', error: null });
});

afterEach(() => {
  useProfileStore.setState({ profile: null, status: 'idle' });
  useWeightStore.setState({ entries: [], status: 'idle', error: null });
});

function rowName(item: WeightEntry) {
  return copy.rowLabel(
    formatEntryDate(item.measured_at),
    `${item.weight_kg} kg`,
  );
}

describe('WeightLogScreen', () => {
  it('renders the add form and an empty state when there are no entries', async () => {
    render(<WeightLogScreen client={makeClient({ rows: [] }).client} />);

    expect(screen.getByText(copy.title)).toBeOnTheScreen();
    expect(screen.getByText(copy.formAddTitle)).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByText(copy.emptyTitle)).toBeOnTheScreen(),
    );
  });

  it('shows compact, date-first rows that name what they edit', async () => {
    const item = entry({ id: 'w1', weight_kg: 68 });
    render(<WeightLogScreen client={makeClient({ rows: [item] }).client} />);

    const row = await screen.findByRole('button', { name: rowName(item) });
    expect(row).toBeOnTheScreen();
    expect(screen.getByText('68 kg')).toBeOnTheScreen();
    // No separate Edit and Remove buttons on every row.
    expect(
      screen.queryByRole('button', { name: copy.deleteAction }),
    ).toBeNull();
  });

  it('shows ten entries, then "Show earlier entries"', async () => {
    const rows = Array.from({ length: WEIGHT_PAGE_SIZE + 2 }, (_, index) =>
      entry({
        id: `w${index}`,
        measured_at: `2025-01-${`${index + 1}`.padStart(2, '0')}`,
      }),
    );
    render(<WeightLogScreen client={makeClient({ rows }).client} />);

    await screen.findByTestId('weight-row-w0');
    expect(screen.queryByTestId(`weight-row-w${WEIGHT_PAGE_SIZE}`)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: copy.showEarlier }));
    expect(
      screen.getByTestId(`weight-row-w${WEIGHT_PAGE_SIZE + 1}`),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: copy.showEarlier })).toBeNull();
  });

  it('keeps the entered value and shows a retryable notice when a save fails', async () => {
    render(
      <WeightLogScreen
        client={makeClient({ rows: [], insert: [offline] }).client}
      />,
    );

    fireEvent.changeText(screen.getByLabelText(copy.weightLabel), '68');
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));

    await waitFor(() =>
      expect(screen.getByText(copy.saveErrorTitle)).toBeOnTheScreen(),
    );
    expect(screen.getByDisplayValue('68')).toBeOnTheScreen();
    // A failure never buzzes and never says "Saved".
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(screen.queryByTestId('weight-saved-confirmation')).toBeNull();
  });

  it('"Try again" re-runs the failed add, then confirms and clears the form', async () => {
    const { client, calls } = makeClient({
      rows: [],
      insert: [offline, { data: entry({ id: 'new' }), error: null }],
    });
    render(<WeightLogScreen client={client} />);

    fireEvent.changeText(screen.getByLabelText(copy.weightLabel), '68');
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));
    await screen.findByText(copy.saveErrorTitle);

    fireEvent.press(screen.getByRole('button', { name: copy.retry }));

    await screen.findByTestId('weight-saved-confirmation');
    expect(calls.insert).toBe(2);
    expect(screen.queryByText(copy.saveErrorTitle)).toBeNull();
    expect(screen.getByLabelText(copy.weightLabel).props.value).toBe('');
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('shows a calm, neutral "Saved" and clears the form after an add', async () => {
    render(<WeightLogScreen client={makeClient({ rows: [] }).client} />);

    fireEvent.changeText(screen.getByLabelText(copy.weightLabel), '68');
    fireEvent.changeText(screen.getByLabelText(copy.noteLabel), 'after a walk');
    fireEvent.press(
      screen.getByRole('button', { name: commonCopy.dateYesterday }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));

    const confirmation = await screen.findByTestId('weight-saved-confirmation');
    expect(confirmation.props.accessibilityLiveRegion).toBe('polite');
    expect(confirmation.props.role).toBe('status');
    expect(confirmation).toHaveTextContent(copy.savedConfirmation, {
      exact: true,
    });
    // The form is fresh: no weight, no note, and the date is today again.
    expect(screen.getByLabelText(copy.weightLabel).props.value).toBe('');
    expect(screen.getByLabelText(copy.noteLabel).props.value).toBe('');
    expect(
      screen.getByRole('button', { name: commonCopy.dateToday }),
    ).toBeSelected();
    // Exactly one soft haptic tap.
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(
      Haptics.ImpactFeedbackStyle.Light,
    );
  });

  it('uses the same message whatever the number (no direction-based praise)', async () => {
    render(
      <WeightLogScreen
        client={
          makeClient({
            rows: [entry({ weight_kg: 70 })],
            insert: [{ data: entry({ id: 'w2', weight_kg: 65 }), error: null }],
          }).client
        }
      />,
    );
    await screen.findByText(copy.listTitle);

    fireEvent.changeText(screen.getByLabelText(copy.weightLabel), '65');
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));
    const confirmation = await screen.findByTestId('weight-saved-confirmation');
    expect(confirmation).toHaveTextContent(copy.savedConfirmation, {
      exact: true,
    });
  });

  it('edits inside the tapped row, and "Saved" stays after the form closes', async () => {
    const item = entry({ id: 'w1', weight_kg: 68 });
    const { client, calls } = makeClient({
      rows: [item],
      update: [{ data: entry({ id: 'w1', weight_kg: 67.5 }), error: null }],
    });
    render(<WeightLogScreen client={client} />);

    fireEvent.press(await screen.findByRole('button', { name: rowName(item) }));
    const row = screen.getByTestId('weight-row-w1');
    expect(within(row).getByText(copy.formEditTitle)).toBeOnTheScreen();
    // The edit form does not repeat the add form's "Today" hint.
    expect(within(row).queryByText(commonCopy.dateHintToday)).toBeNull();

    fireEvent.changeText(within(row).getByLabelText(copy.weightLabel), '67.5');
    fireEvent.press(within(row).getByRole('button', { name: copy.saveEdit }));

    await waitFor(() => expect(calls.update).toBe(1));
    const saved = await within(
      screen.getByTestId('weight-row-w1'),
    ).findByTestId('weight-saved-confirmation');
    expect(saved).toHaveTextContent(copy.savedConfirmation, { exact: true });
    expect(screen.queryByText(copy.formEditTitle)).toBeNull();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('says a removal failed in its own words, and "Try again" removes it', async () => {
    const item = entry({ id: 'w1' });
    const { client, calls } = makeClient({
      rows: [item],
      remove: [{ error: { message: 'offline' } }, { error: null }],
    });
    render(<WeightLogScreen client={client} />);

    fireEvent.press(await screen.findByRole('button', { name: rowName(item) }));
    fireEvent.press(screen.getByRole('button', { name: copy.deleteAction }));
    fireEvent.press(screen.getByRole('button', { name: copy.deleteConfirm }));

    const row = screen.getByTestId('weight-row-w1');
    expect(
      await within(row).findByText(copy.removeErrorTitle),
    ).toBeOnTheScreen();
    expect(within(row).getByText(copy.removeErrorBody)).toBeOnTheScreen();
    expect(screen.queryByText(copy.saveErrorTitle)).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: copy.retry }));
    // A loaded machine can be slow to settle both requests.
    await waitFor(() => expect(calls.remove).toBe(2), { timeout: 5000 });
    await waitFor(
      () => expect(screen.queryByTestId('weight-row-w1')).toBeNull(),
      { timeout: 5000 },
    );
    expect(calls.remove).toBe(2);
  });
});

describe('WeightEntryForm dates', () => {
  it('rejects a future date, and keeps the stored YYYY-MM-DD format', () => {
    expect(weightDateError('2026-12-22', '2026-12-21')).toBe(copy.dateFuture);
    expect(weightDateError('2026-12-21', '2026-12-21')).toBeUndefined();
    expect(weightDateError('2026-13-40', '2026-12-21')).toBe(copy.dateInvalid);
  });

  it('hands back the picked day as a local YYYY-MM-DD string', async () => {
    const onSubmit = jest.fn().mockResolvedValue(true);
    const now = () => new Date(2026, 11, 12, 9);
    render(
      <WeightEntryForm unitSystem="metric" onSubmit={onSubmit} now={now} />,
    );

    expect(screen.getByText(commonCopy.dateHintToday)).toBeOnTheScreen();
    fireEvent.changeText(screen.getByLabelText(copy.weightLabel), '68');
    fireEvent.press(
      screen.getByRole('button', { name: commonCopy.dateYesterday }),
    );
    fireEvent.press(screen.getByRole('button', { name: copy.saveAdd }));

    expect(onSubmit).toHaveBeenCalledWith({
      weightKg: 68,
      measuredAt: localDateString(new Date(2026, 11, 11, 12)),
      note: null,
    });
  });
});
