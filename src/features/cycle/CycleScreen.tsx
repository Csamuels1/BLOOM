import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  ConfirmPanel,
  EmptyState,
  ErrorState,
  LoadingRegion,
  PageTitle,
  SavedConfirmation,
  SectionTitle,
  Skeleton,
} from '@/components';
import { cycleCopy as copy } from '@/content/cycle';
import { colors, radii, spacing } from '@/design/tokens';
import { formatEntryDate, LogRow, RetryNotice } from '@/features/weight';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { CycleInsightCard } from './CycleInsightCard';
import { CycleStartForm } from './CycleStartForm';
import { localDateString, type CycleStart } from './cycleService';
import { useCycleStore } from './cycleStore';
import { estimateCycleInsight } from './insights';

export interface CycleScreenProps {
  /** Injectable for tests; defaults to the app's Supabase client at call time. */
  client?: AppSupabaseClient;
  /**
   * Whether cycle tracking is on. `null` means not known yet (the profile is
   * still loading), and the screen shows a loading state rather than guessing.
   * Defaults to on; injectable for tests.
   */
  tracking?: boolean | null;
  /**
   * Called after the user turns tracking on or off. The history decision
   * (keep vs delete) has already been applied when `false` is reported, so the
   * caller only needs to persist the `track_cycle` preference.
   */
  onTrackingChange?: (tracking: boolean) => void;
  /** Injectable "today" (YYYY-MM-DD) for deterministic tests. */
  today?: string;
}

/** How many dates show before "Show earlier dates". */
export const CYCLE_PAGE_SIZE = 10;

type ActionKind = 'add' | 'edit' | 'remove' | 'clear';

/** The last action that did not go through, kept so "Try again" can re-run it. */
interface FailedAction {
  kind: ActionKind;
  /** The row it belongs to, for an edit or removal. */
  entryId?: string;
  run: () => Promise<boolean>;
}

/** Where the neutral "Saved" confirmation shows: under the add form or a row. */
interface SavedAt {
  place: 'add' | string;
  count: number;
}

/**
 * Optional cycle logging screen (issues #34, #183). The order follows what she
 * came for: the estimate, adding a date, her dates, and the settings last.
 * Start dates support full CRUD in place; the estimate is always framed as a
 * rough, non-diagnostic guide with explicit uncertainty. Turning tracking off
 * never silently drops history: she is asked to keep or delete her dates. A
 * failed action keeps everything as it was, and "Try again" re-runs it.
 */
export function CycleScreen({
  client,
  tracking = true,
  onTrackingChange,
  today,
}: CycleScreenProps) {
  const entries = useCycleStore((state) => state.entries);
  const status = useCycleStore((state) => state.status);
  const load = useCycleStore((state) => state.load);
  const add = useCycleStore((state) => state.add);
  const remove = useCycleStore((state) => state.remove);
  const clearHistory = useCycleStore((state) => state.clearHistory);
  const clearError = useCycleStore((state) => state.clearError);

  const [trackingOn, setTrackingOn] = useState(tracking);
  // Stay in step with the parent's `tracking` (server truth). If the parent
  // reverts after a failed save, the screen reverts too. This adjusts state
  // during render rather than in an effect, as React recommends.
  const [syncedTracking, setSyncedTracking] = useState(tracking);
  if (tracking !== syncedTracking) {
    setSyncedTracking(tracking);
    setTrackingOn(tracking);
  }
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingDisable, setConfirmingDisable] = useState(false);
  const [busy, setBusy] = useState<ActionKind | null>(null);
  const [failed, setFailed] = useState<FailedAction | null>(null);
  const [saved, setSaved] = useState<SavedAt>({ place: 'add', count: 0 });
  // A new key remounts the add form, resetting it to today (LOG-2).
  const [addFormKey, setAddFormKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(CYCLE_PAGE_SIZE);

  const resolveClient = (): AppSupabaseClient => client ?? getSupabaseClient();

  useEffect(() => {
    void load(resolveClient());
    // Load once on mount; retries are explicit via the error state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const insight = useMemo(
    () =>
      estimateCycleInsight(
        entries.map((entry) => entry.started_on),
        today ?? localDateString(),
      ),
    [entries, today],
  );
  const existingDates = useMemo(
    () => entries.map((entry) => entry.started_on),
    [entries],
  );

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

  function handleAdd(startedOn: string): Promise<boolean> {
    return attempt('add', async () => {
      const ok = await add(resolveClient(), startedOn);
      if (ok) {
        setAddFormKey((key) => key + 1);
        showSaved('add');
      }
      return ok;
    });
  }

  function closeRow() {
    setEditingId(null);
    setConfirmingDelete(false);
    setFailed((previous) =>
      previous?.kind === 'edit' || previous?.kind === 'remove'
        ? null
        : previous,
    );
  }

  function handleUpdate(entry: CycleStart, startedOn: string) {
    // Nothing changed: close as a successful save, with no request (LOG-3).
    if (startedOn === entry.started_on) {
      closeRow();
      showSaved(entry.id);
      return Promise.resolve(true);
    }
    // An edit is add-then-remove: the row stores only the date, and this keeps
    // the unique-per-day rule. A retry carries on from the step that failed.
    let added = false;
    return attempt(
      'edit',
      async () => {
        if (!added) {
          if (!(await add(resolveClient(), startedOn))) return false;
          added = true;
        }
        const ok = await remove(resolveClient(), entry.id);
        if (ok) {
          const next = useCycleStore
            .getState()
            .entries.find((item) => item.started_on === startedOn);
          closeRow();
          showSaved(next?.id ?? 'add');
        }
        return ok;
      },
      entry.id,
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
    setFailed((previous) =>
      previous?.kind === 'edit' || previous?.kind === 'remove'
        ? null
        : previous,
    );
  }

  function enableTracking() {
    setTrackingOn(true);
    onTrackingChange?.(true);
  }

  function disableKeepingHistory() {
    setConfirmingDisable(false);
    setTrackingOn(false);
    onTrackingChange?.(false);
  }

  function disableDeletingHistory() {
    return attempt('clear', async () => {
      const ok = await clearHistory(resolveClient());
      // On failure the prompt stays open and every date is kept.
      if (ok) {
        setConfirmingDisable(false);
        setTrackingOn(false);
        onTrackingChange?.(false);
      }
      return ok;
    });
  }

  function noticeFor(action: FailedAction) {
    const text =
      action.kind === 'remove'
        ? { title: copy.removeErrorTitle, body: copy.removeErrorBody }
        : action.kind === 'clear'
          ? { title: copy.clearErrorTitle, body: copy.clearErrorBody }
          : { title: copy.saveErrorTitle, body: copy.saveErrorBody };
    return (
      <RetryNotice
        title={text.title}
        message={text.body}
        retryLabel={copy.retry}
        onRetry={() => attempt(action.kind, action.run, action.entryId, true)}
        testID="cycle-retry-notice"
      />
    );
  }

  const isLoading = status === 'loading' || status === 'idle';
  const isLoadError = status === 'error' && entries.length === 0;
  const shown = entries.slice(0, visibleCount);

  const header = (
    <View style={{ gap: spacing.xs }}>
      <PageTitle>{copy.title}</PageTitle>
      <Body>{copy.intro}</Body>
    </View>
  );

  // Not known yet: say so, rather than showing tracking as on or off (CYC-3).
  if (trackingOn === null) {
    return (
      <View style={{ gap: spacing.xl }}>
        {header}
        <LoadingRegion label={copy.trackingLoadingLabel}>
          <Skeleton height={120} radius={radii.card} />
          <Skeleton height={56} radius={radii.card} />
        </LoadingRegion>
      </View>
    );
  }

  if (!trackingOn) {
    return (
      <View style={{ gap: spacing.xl }}>
        {header}
        <Card tone="plain">
          <Body>{copy.trackingOffBody}</Body>
          <Button label={copy.turnOnAction} onPress={enableTracking} />
          {entries.length > 0 ? (
            <Caption color="plum">{copy.disableKeepNote}</Caption>
          ) : null}
        </Card>
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.xl }}>
      {header}

      {/* Non-diagnostic, explicitly uncertain estimate. */}
      <CycleInsightCard insight={insight} />

      <View style={{ gap: spacing.md }}>
        <SectionTitle>{copy.formAddTitle}</SectionTitle>
        <CycleStartForm
          key={addFormKey}
          existingDates={existingDates}
          submitting={busy === 'add'}
          onSubmit={handleAdd}
        />
        {failed?.kind === 'add' ? noticeFor(failed) : null}
        {saved.place === 'add' ? (
          <SavedConfirmation
            trigger={saved.count}
            label={copy.savedConfirmation}
            testID="cycle-saved-confirmation"
          />
        ) : null}
      </View>

      <View style={{ gap: spacing.md }}>
        <SectionTitle>{copy.listTitle}</SectionTitle>

        {isLoading && entries.length === 0 ? (
          <LoadingRegion label={copy.loadingLabel} style={{ gap: spacing.sm }}>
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
            body={`${copy.emptyBody} ${copy.emptyPostpartumBody}`}
            illustration="moon"
          />
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {shown.map((entry) => {
            const date = formatEntryDate(entry.started_on);
            const expanded = editingId === entry.id;
            const rowFailure =
              failed &&
              (failed.kind === 'edit' || failed.kind === 'remove') &&
              failed.entryId === entry.id
                ? failed
                : null;
            return (
              <LogRow
                key={entry.id}
                testID={`cycle-row-${entry.id}`}
                lead={date}
                accessibilityLabel={copy.rowLabel(date)}
                expanded={expanded}
                disabled={busy !== null}
                onPress={() => openRow(entry.id)}
                footer={
                  saved.place === entry.id && !expanded ? (
                    <SavedConfirmation
                      trigger={saved.count}
                      label={copy.savedConfirmation}
                      testID="cycle-saved-confirmation"
                    />
                  ) : null
                }
              >
                <SectionTitle>{copy.formEditTitle}</SectionTitle>
                <CycleStartForm
                  entry={entry}
                  existingDates={existingDates}
                  submitting={busy === 'edit'}
                  onSubmit={(startedOn) => handleUpdate(entry, startedOn)}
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
                </CycleStartForm>
                {rowFailure ? noticeFor(rowFailure) : null}
              </LogRow>
            );
          })}
        </View>

        {entries.length > visibleCount ? (
          <Button
            label={copy.showEarlier}
            variant="secondary"
            onPress={() => setVisibleCount((count) => count + CYCLE_PAGE_SIZE)}
          />
        ) : null}
      </View>

      {/* Settings last, with the explicit keep-or-delete flow (CYC-1). */}
      <View style={{ gap: spacing.md }}>
        <SectionTitle>{copy.trackingSectionTitle}</SectionTitle>
        <Body>{copy.trackingOnBody}</Body>

        {confirmingDisable ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              gap: spacing.sm,
              backgroundColor: colors.ivory,
              borderRadius: radii.card,
              borderWidth: 1,
              borderColor: colors.blush,
              padding: spacing.lg,
            }}
          >
            <SectionTitle>{copy.disablePromptTitle}</SectionTitle>
            <Body>{copy.disablePromptBody}</Body>
            <Button
              label={copy.disableKeepHistory}
              variant="secondary"
              onPress={disableKeepingHistory}
              disabled={busy === 'clear'}
            />
            <Button
              label={copy.disableDeleteHistory}
              variant="secondary"
              loading={busy === 'clear' && failed === null}
              disabled={busy === 'clear'}
              onPress={() => void disableDeletingHistory()}
            />
            <Button
              label={copy.disableCancel}
              variant="ghost"
              disabled={busy === 'clear'}
              onPress={() => {
                setConfirmingDisable(false);
                setFailed((previous) =>
                  previous?.kind === 'clear' ? null : previous,
                );
              }}
            />
          </View>
        ) : (
          <Button
            label={copy.turnOffAction}
            variant="ghost"
            onPress={() => setConfirmingDisable(true)}
          />
        )}

        {/* A failed "delete all" keeps every date; "Try again" re-runs it. */}
        {failed?.kind === 'clear' && confirmingDisable
          ? noticeFor(failed)
          : null}
      </View>
    </View>
  );
}

export default CycleScreen;
