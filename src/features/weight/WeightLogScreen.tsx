import { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  ConfirmPanel,
  EmptyState,
  ErrorState,
  LoadingRegion,
  PageTitle,
  SavedConfirmation,
  SectionTitle,
  Skeleton,
} from '@/components';
import { weightCopy as copy } from '@/content/weight';
import { confirmHaptic } from '@/design/haptics';
import { radii, spacing } from '@/design/tokens';
import { useProfileStore } from '@/features/profile';
import { track } from '@/features/telemetry';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { formatEntryDate, LogRow } from './LogRow';
import { RetryNotice } from './RetryNotice';
import { WeightEntryForm, type WeightFormValues } from './WeightEntryForm';
import { formatWeight, type UnitSystem } from './units';
import { useWeightStore } from './weightStore';

export interface WeightLogScreenProps {
  /** Injectable for tests; defaults to the app's Supabase client at call time. */
  client?: AppSupabaseClient;
}

/** How many entries show before "Show earlier entries". */
export const WEIGHT_PAGE_SIZE = 10;

type ActionKind = 'add' | 'edit' | 'remove';

/** The last action that did not go through, kept so "Try again" can re-run it. */
interface FailedAction {
  kind: ActionKind;
  /** The row it belongs to; absent for an add. */
  entryId?: string;
  run: () => Promise<boolean>;
}

/** Where the neutral "Saved" confirmation shows: under the add form or a row. */
interface SavedAt {
  place: 'add' | string;
  count: number;
}

/** Narrow the profile's free-form unit_system string to our union (default metric). */
function resolveUnit(unitSystem: string | null | undefined): UnitSystem {
  return unitSystem === 'imperial' ? 'imperial' : 'metric';
}

/**
 * Weight log CRUD screen (issues #25, #183). Kilograms are canonical; the form
 * is unit-aware. Rows are compact and date-first; tapping one opens its edit
 * form in place, with Remove inside it. A failed add, edit or removal keeps
 * everything as it was and offers "Try again", which really tries again. Every
 * successful save gets the same neutral "Saved" and one soft haptic tap.
 */
export function WeightLogScreen({ client }: WeightLogScreenProps) {
  const unitSystem = useProfileStore((state) =>
    resolveUnit(state.profile?.unit_system),
  );

  const entries = useWeightStore((state) => state.entries);
  const status = useWeightStore((state) => state.status);
  const load = useWeightStore((state) => state.load);
  const add = useWeightStore((state) => state.add);
  const update = useWeightStore((state) => state.update);
  const remove = useWeightStore((state) => state.remove);
  const clearError = useWeightStore((state) => state.clearError);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState<ActionKind | null>(null);
  const [failed, setFailed] = useState<FailedAction | null>(null);
  const [saved, setSaved] = useState<SavedAt>({ place: 'add', count: 0 });
  // A new key remounts the add form, clearing it back to today (LOG-2).
  const [addFormKey, setAddFormKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(WEIGHT_PAGE_SIZE);

  const resolveClient = (): AppSupabaseClient => client ?? getSupabaseClient();

  useEffect(() => {
    void load(resolveClient());
    // Load once on mount; retries are explicit via the error state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showSaved(place: SavedAt['place']) {
    setSaved((previous) => ({ place, count: previous.count + 1 }));
  }

  /** Run an action; on failure remember it so "Try again" can re-run it. */
  async function attempt(
    kind: ActionKind,
    run: () => Promise<boolean>,
    entryId?: string,
    retrying = false,
  ): Promise<boolean> {
    // While retrying, the notice stays up so its button can show it is busy.
    if (!retrying) setFailed(null);
    setBusy(kind);
    const ok = await run();
    setBusy(null);
    // The store's own message is replaced by the notice beside the action.
    clearError();
    setFailed(ok ? null : { kind, entryId, run });
    return ok;
  }

  function handleAdd(values: WeightFormValues): Promise<boolean> {
    return attempt('add', async () => {
      const ok = await add(resolveClient(), {
        weightKg: values.weightKg,
        measuredAt: values.measuredAt,
        note: values.note,
      });
      if (ok) {
        // One soft tap confirms the save. Failures get no buzz.
        confirmHaptic();
        // Allowlisted, fixed-schema analytics (#53): the event name only,
        // never the weight itself.
        void track('weight_logged');
        setAddFormKey((key) => key + 1);
        showSaved('add');
      }
      return ok;
    });
  }

  function handleUpdate(
    id: string,
    values: WeightFormValues,
  ): Promise<boolean> {
    return attempt(
      'edit',
      async () => {
        const ok = await update(resolveClient(), id, {
          weightKg: values.weightKg,
          measuredAt: values.measuredAt,
          note: values.note,
        });
        if (ok) {
          confirmHaptic();
          setEditingId(null);
          showSaved(id);
        }
        return ok;
      },
      id,
    );
  }

  function handleRemove(id: string): Promise<boolean> {
    return attempt(
      'remove',
      async () => {
        const ok = await remove(resolveClient(), id);
        setConfirmingDelete(false);
        if (ok) setEditingId(null);
        return ok;
      },
      id,
    );
  }

  function openRow(id: string) {
    setEditingId(id);
    setConfirmingDelete(false);
    setFailed((previous) => (previous?.kind === 'add' ? previous : null));
  }

  function closeRow() {
    setEditingId(null);
    setConfirmingDelete(false);
    setFailed((previous) => (previous?.kind === 'add' ? previous : null));
  }

  function noticeFor(action: FailedAction) {
    const removal = action.kind === 'remove';
    return (
      <RetryNotice
        title={removal ? copy.removeErrorTitle : copy.saveErrorTitle}
        message={removal ? copy.removeErrorBody : copy.saveErrorBody}
        retryLabel={copy.retry}
        onRetry={() => attempt(action.kind, action.run, action.entryId, true)}
        testID="weight-retry-notice"
      />
    );
  }

  const isLoading = status === 'loading' || status === 'idle';
  const isLoadError = status === 'error' && entries.length === 0;
  const shown = entries.slice(0, visibleCount);

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      <View style={{ gap: spacing.md }}>
        <SectionTitle>{copy.formAddTitle}</SectionTitle>
        <WeightEntryForm
          key={addFormKey}
          unitSystem={unitSystem}
          submitting={busy === 'add'}
          onSubmit={handleAdd}
        />
        {failed?.kind === 'add' ? noticeFor(failed) : null}
        {saved.place === 'add' ? (
          <SavedConfirmation
            trigger={saved.count}
            label={copy.savedConfirmation}
            testID="weight-saved-confirmation"
          />
        ) : null}
      </View>

      <View style={{ gap: spacing.md }}>
        <SectionTitle>{copy.listTitle}</SectionTitle>

        {isLoading && entries.length === 0 ? (
          <LoadingRegion label={copy.loadingLabel} style={{ gap: spacing.sm }}>
            <Skeleton height={56} radius={radii.card} />
            <Skeleton height={56} radius={radii.card} />
            <Skeleton height={56} radius={radii.card} />
          </LoadingRegion>
        ) : null}

        {isLoadError ? (
          <ErrorState
            title={copy.loadErrorTitle}
            message={copy.loadErrorBody}
            retryLabel={copy.retry}
            onRetry={() => void load(resolveClient())}
          />
        ) : null}

        {!isLoading && !isLoadError && entries.length === 0 ? (
          <EmptyState
            title={copy.emptyTitle}
            body={copy.emptyBody}
            illustration="sprout"
          />
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {shown.map((entry) => {
            const date = formatEntryDate(entry.measured_at);
            const weight = formatWeight(entry.weight_kg, unitSystem);
            const expanded = editingId === entry.id;
            const rowFailure =
              failed && failed.kind !== 'add' && failed.entryId === entry.id
                ? failed
                : null;
            return (
              <LogRow
                key={entry.id}
                testID={`weight-row-${entry.id}`}
                lead={date}
                detail={weight}
                note={entry.note}
                accessibilityLabel={copy.rowLabel(date, weight)}
                expanded={expanded}
                disabled={busy !== null}
                onPress={() => openRow(entry.id)}
                footer={
                  saved.place === entry.id && !expanded ? (
                    <SavedConfirmation
                      trigger={saved.count}
                      label={copy.savedConfirmation}
                      testID="weight-saved-confirmation"
                    />
                  ) : null
                }
              >
                <SectionTitle>{copy.formEditTitle}</SectionTitle>
                <WeightEntryForm
                  unitSystem={unitSystem}
                  entry={entry}
                  submitting={busy === 'edit'}
                  onSubmit={(values) => handleUpdate(entry.id, values)}
                  onCancel={closeRow}
                >
                  {confirmingDelete ? (
                    <ConfirmPanel
                      title={copy.deleteConfirmTitle}
                      body={copy.deleteConfirmBody}
                      confirmLabel={copy.deleteConfirm}
                      cancelLabel={copy.deleteCancel}
                      onConfirm={() => void handleRemove(entry.id)}
                      onCancel={() => setConfirmingDelete(false)}
                      busy={busy === 'remove'}
                    />
                  ) : (
                    <Button
                      label={copy.deleteAction}
                      variant="ghost"
                      disabled={busy !== null}
                      onPress={() => {
                        setFailed(null);
                        setConfirmingDelete(true);
                      }}
                    />
                  )}
                </WeightEntryForm>
                {rowFailure ? noticeFor(rowFailure) : null}
              </LogRow>
            );
          })}
        </View>

        {entries.length > visibleCount ? (
          <Button
            label={copy.showEarlier}
            variant="secondary"
            onPress={() => setVisibleCount((count) => count + WEIGHT_PAGE_SIZE)}
          />
        ) : null}
      </View>
    </View>
  );
}

export default WeightLogScreen;
