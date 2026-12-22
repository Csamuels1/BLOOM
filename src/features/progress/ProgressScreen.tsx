import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  Card,
  EmptyState,
  ErrorState,
  Illustration,
  ListRow,
  LoadingRegion,
  PageTitle,
  SectionTitle,
  Skeleton,
} from '@/components';
import { milestoneLabel, progressCopy as copy } from '@/content/progress';
import { radii, spacing } from '@/design/tokens';
import { useProfileStore } from '@/features/profile';
import { useWeightStore, type UnitSystem } from '@/features/weight';
import { getSupabaseClient, type AppSupabaseClient } from '@/lib/supabase';

import { CHART_MAX_WEEKS, ProgressChart } from './ProgressChart';
import { ProgressSummary } from './ProgressSummary';
import { earnedMilestones } from './milestones';
import {
  recentWeeks,
  summarizeTrend,
  toWeeklyAverages,
} from './weeklyAverages';

export interface ProgressScreenProps {
  /** Injectable for tests; defaults to the shared client. */
  client?: AppSupabaseClient;
}

/**
 * The progress view (issue #26): a weekly-average trend chart with a matching
 * in-words summary and gentle milestones, over the caller's weight entries. It
 * emphasizes weekly averages (daily spikes are never plotted), keeps the summary
 * and chart in sync for accessibility, and celebrates showing up — never a
 * streak or a number. Loading / empty / error states are gentle and retryable.
 */
export function ProgressScreen({ client }: ProgressScreenProps) {
  const entries = useWeightStore((state) => state.entries);
  const status = useWeightStore((state) => state.status);
  const load = useWeightStore((state) => state.load);
  const unitSystem: UnitSystem = useProfileStore((state) =>
    state.profile?.unit_system === 'imperial' ? 'imperial' : 'metric',
  );

  const resolveClient = (): AppSupabaseClient => client ?? getSupabaseClient();

  useEffect(() => {
    if (status === 'idle') {
      void load(resolveClient());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // The chart and the words describe the same, most recent weeks (PRO-2).
  const points = useMemo(
    () => recentWeeks(toWeeklyAverages(entries), CHART_MAX_WEEKS),
    [entries],
  );
  const trend = useMemo(() => summarizeTrend(points), [points]);
  // Only the most recent moment, never a pile of them (PRO-4).
  const latestMilestone = useMemo(
    () => earnedMilestones(entries).at(-1) ?? null,
    [entries],
  );

  const isLoading = status === 'idle' || status === 'loading';
  const isError = status === 'error';
  const isEmpty = status === 'loaded' && entries.length === 0;

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <PageTitle>{copy.title}</PageTitle>
        <Body>{copy.intro}</Body>
      </View>

      {isLoading ? (
        <LoadingRegion label={copy.loadingLabel} style={{ gap: spacing.sm }}>
          <Skeleton width="100%" height={140} radius={radii.card} />
          <Skeleton width="60%" height={16} />
          <Skeleton width="40%" height={16} />
        </LoadingRegion>
      ) : null}

      {isError ? (
        <ErrorState
          title={copy.errorTitle}
          message={copy.errorBody}
          retryLabel={copy.retry}
          onRetry={() => void load(resolveClient())}
        />
      ) : null}

      {isEmpty ? (
        <EmptyState
          title={copy.emptyTitle}
          body={copy.emptyBody}
          illustration="sprout"
          actionLabel={copy.emptyCta}
          onAction={() => router.navigate('/weight-log')}
        />
      ) : null}

      {!isLoading && !isError && !isEmpty ? (
        <>
          {/* Ways in once she has entries (PRO-1). */}
          <View style={{ gap: spacing.sm }}>
            <Button
              label={copy.logWeightAction}
              variant="secondary"
              onPress={() => router.navigate('/weight-log')}
            />
            <ListRow
              label={copy.seeEntriesAction}
              onPress={() => router.navigate('/weight-log')}
            />
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionTitle>{copy.chartTitle}</SectionTitle>
            <ProgressChart points={points} />
            <Caption color="plum">{copy.chartNote}</Caption>
          </View>

          <ProgressSummary
            trend={trend}
            points={points}
            unitSystem={unitSystem}
          />

          {latestMilestone ? (
            <Card testID="progress-milestone">
              <SectionTitle>{copy.milestonesTitle}</SectionTitle>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                }}
              >
                <Illustration
                  name={
                    latestMilestone.weeksRequired >= 4 ? 'leaves' : 'sprout'
                  }
                  size={56}
                />
                <Body style={{ flex: 1 }}>
                  {milestoneLabel(latestMilestone.id)}
                </Body>
              </View>
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

export default ProgressScreen;
