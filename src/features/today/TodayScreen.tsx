import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  Button,
  Caption,
  EmptyState,
  ErrorState,
  PageTitle,
  SectionTitle,
} from '@/components';
import type { AppEnvironment } from '@/config/env';
import { photosCopy } from '@/content/photos';
import { progressCopy } from '@/content/progress';
import { subscriptionCopy } from '@/content/subscription';
import { todayCopy as copy } from '@/content/today';
import { motion } from '@/design/motion';
import { colors, radii, spacing } from '@/design/tokens';
import { PostpartumContextCard } from '@/features/postpartum';
import { hasCompletedOnboarding, useProfileStore } from '@/features/profile';
import { ProAffordance } from '@/features/subscription';

import {
  criteriaForProfile,
  DRAFT_GAP_HEADINGS,
  loadDraftCatalog,
  resolveAppEnv,
  selectDraftMealsForDate,
  toCardMeal,
  type DraftDayPick,
} from './draftMeals';
import { FadeInView } from './FadeInView';
import { dailyNoteFor, greetingFor } from './greeting';
import { MealCard } from './MealCard';
import { MealCardSkeleton } from './MealCardSkeleton';
import { regionForCountry } from './mockMeals';
import { sampleMealsFor } from './sampleMeals';

/** Default clock: the device's local time. Injected via props for tests. */
const deviceNow = () => new Date();

/** Friendly local date, e.g. "Tuesday, 11 November". Locale-aware, no timezone math. */
function todayLabel(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return '';
  }
}

/**
 * The day's gentle note (#151): a soft card that settles in just after the
 * greeting. Purely supportive text — nothing to tap, nothing to complete.
 */
function DailyNote({ note }: { note: string }) {
  return (
    <FadeInView delay={motion.stagger} variant="settle">
      <View
        accessible
        accessibilityLabel={`${copy.dailyNoteLabel}. ${note}`}
        style={{
          backgroundColor: colors.ivory,
          borderRadius: radii.card,
          borderWidth: 1,
          borderColor: colors.blush,
          borderLeftWidth: 4,
          borderLeftColor: colors.gold,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          gap: spacing.xs,
        }}
      >
        <Caption color="plum">{copy.dailyNoteLabel}</Caption>
        <Body>{note}</Body>
      </View>
    </FadeInView>
  );
}

/**
 * Calm notice shown whenever Today is rotating unreviewed draft meals (#159).
 * Test builds only — production never loads drafts.
 */
function DraftMealsLabel() {
  return (
    <View
      testID="draft-meals-label"
      style={{
        backgroundColor: colors.ivory,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: colors.gold,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
      }}
    >
      <Caption color="plum">{copy.draftMealsLabel}</Caption>
    </View>
  );
}

/**
 * A slot the engine left open rather than fill it with something unsafe or
 * unsuitable (#159). Shows the engine's own honest gap message.
 */
function DraftGap({ pick }: { pick: DraftDayPick }) {
  return (
    <View
      testID={`draft-gap-${pick.slot}`}
      accessible
      style={{
        borderRadius: radii.card,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.mutedSage,
        padding: spacing.lg,
        gap: spacing.xs,
      }}
    >
      <Caption color="plum">{DRAFT_GAP_HEADINGS[pick.slot]}</Caption>
      <Body>{pick.gap}</Body>
    </View>
  );
}

/**
 * An honest empty-state for the weekly trend: a calm dashed baseline waiting for
 * data, with a single soft "today" marker. It deliberately plots no history —
 * there is none yet — so it never implies a fabricated trend.
 */
function TrendBaseline() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 44,
        justifyContent: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
      }}
    >
      {Array.from({ length: 14 }).map((_, index) => (
        <View
          key={index}
          style={{
            flex: 1,
            height: 2,
            borderRadius: 1,
            backgroundColor: colors.mutedSage,
            opacity: 0.6,
          }}
        />
      ))}
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: colors.sage,
          marginLeft: spacing.xs,
        }}
      />
    </View>
  );
}

export interface TodayScreenProps {
  /** Re-run the profile load; shown as "try again" in the error state. */
  onRetryProfile?: () => void;
  /**
   * Clock used for the date, greeting, and daily note. Defaults to the device
   * clock; injectable so tests are deterministic. Never uses location.
   */
  now?: () => Date;
  /**
   * App environment. Defaults to `EXPO_PUBLIC_APP_ENV`. Outside production,
   * Today rotates the unreviewed draft catalog daily for testers (#159);
   * production keeps the reviewed path and never loads drafts.
   */
  appEnv?: AppEnvironment;
}

/**
 * The Today screen (issues #22, #23): a branded daily overview, resilient and
 * clear. It leads with warmth and context — the "bigger picture" card keeps
 * day-to-day weight changes out of the spotlight — offers an honest quick-log
 * entry point, and surfaces region-aware meal ideas. The meals area reflects the
 * profile load: skeletons while loading, a gentle setup nudge when onboarding is
 * unfinished, and a calm retryable error when the load fails. Meals are hidden
 * when the profile could not be loaded, because allergies are unknown (#171). Free
 * allowances and a pressure-free Pro affordance are shown explicitly. All motion
 * is reduce-motion-aware. No backend writes here.
 *
 * Issue #151: the header greets by time of day (device clock only) and a short
 * gentle note, rotating by calendar date, settles in beneath it.
 */
export function TodayScreen({
  onRetryProfile,
  now = deviceNow,
  appEnv = resolveAppEnv(),
}: TodayScreenProps) {
  const profile = useProfileStore((state) => state.profile);
  const status = useProfileStore((state) => state.status);
  const region = regionForCountry(profile?.country_code);
  const meals = useMemo(
    () =>
      sampleMealsFor(region, {
        allergens: profile?.allergens,
        dietaryPreferences: profile?.dietary_preferences,
      }),
    [region, profile],
  );
  // Read the clock once per mount so the header stays steady while reading.
  const date = useMemo(() => now(), [now]);
  const { dateLabel, greeting, dailyNote } = useMemo(
    () => ({
      dateLabel: todayLabel(date),
      greeting: greetingFor(date),
      dailyNote: dailyNoteFor(date),
    }),
    [date],
  );

  // Test builds (#159): the draft catalog, rotated by local calendar date and
  // filtered by the engine for this profile. Empty (and never loaded) in
  // production, which keeps the reviewed meals above.
  const draftCatalog = useMemo(() => loadDraftCatalog(appEnv), [appEnv]);
  const draftPicks = useMemo(
    () =>
      draftCatalog.length > 0
        ? selectDraftMealsForDate(
            draftCatalog,
            criteriaForProfile(profile),
            date,
          )
        : null,
    [draftCatalog, profile, date],
  );

  // Honest placeholder: logging opens next phase. One shared, polite message.
  const [showLogNote, setShowLogNote] = useState(false);
  const noteLogging = () => setShowLogNote(true);

  const isLoading = status === 'idle' || status === 'loading';
  const isError = status === 'error';
  // Without a profile we do not know her allergies, so no meal is safe to show
  // (#171).
  const needsUnknown = isError && !profile;
  const needsSetup = status === 'loaded' && !hasCompletedOnboarding(profile);

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.md }}>
        <FadeInView delay={0} style={{ gap: spacing.xs }}>
          <SectionTitle>{greeting}</SectionTitle>
          <PageTitle>{copy.title}</PageTitle>
          {dateLabel ? <Caption color="plum">{dateLabel}</Caption> : null}
          <Body>{copy.intro}</Body>
        </FadeInView>
        {dailyNote ? <DailyNote note={dailyNote} /> : null}
      </View>

      {/* Gentle recovery context — shown only to postpartum profiles, never to
          those who said not_postpartum or preferred not to say. */}
      {profile?.postpartum_status === 'postpartum' ? (
        <FadeInView delay={60}>
          <PostpartumContextCard />
        </FadeInView>
      ) : null}

      {/* Trend context — gentle, weeks not days. */}
      <FadeInView delay={90}>
        <View
          style={{
            backgroundColor: colors.ivory,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: colors.mutedSage,
            padding: spacing.lg,
            gap: spacing.sm,
          }}
        >
          <SectionTitle>{copy.trendTitle}</SectionTitle>
          <TrendBaseline />
          <Body>{copy.trendBody}</Body>
          <Caption color="sage">{copy.trendPending}</Caption>
          <Button
            label={progressCopy.seeProgress}
            variant="secondary"
            onPress={() => router.navigate('/progress')}
          />
        </View>
      </FadeInView>

      {/* Quick log — present and accessible, honest about availability. */}
      <FadeInView delay={170} style={{ gap: spacing.sm }}>
        <SectionTitle>{copy.quickLogTitle}</SectionTitle>
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
        >
          <View style={{ flexGrow: 1, flexBasis: 140 }}>
            <Button
              label={copy.quickLogWeight}
              variant="secondary"
              onPress={() => router.navigate('/weight-log')}
            />
          </View>
          <View style={{ flexGrow: 1, flexBasis: 140 }}>
            <Button
              label={copy.quickLogMeal}
              variant="secondary"
              onPress={noteLogging}
            />
          </View>
        </View>
        {showLogNote ? (
          <View
            style={{
              backgroundColor: colors.mutedSage,
              borderRadius: radii.card,
              padding: spacing.md,
            }}
          >
            <Caption accessibilityLiveRegion="polite" role="status">
              {copy.quickLogComingSoon}
            </Caption>
          </View>
        ) : null}
      </FadeInView>

      {/* Meal ideas — region-aware, calories secondary, never rules. The meals
          always render; the state notices sit above them so nothing is lost. */}
      <FadeInView delay={250} style={{ gap: spacing.md }}>
        <SectionTitle>{copy.mealsTitle}</SectionTitle>
        <Body>{copy.mealsIntro}</Body>
        <Caption color="plum">
          {subscriptionCopy.freePlanLabel} · {subscriptionCopy.freeDailyIdeas}
        </Caption>

        {isError ? (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorBody}
            retryLabel={onRetryProfile ? copy.errorRetry : undefined}
            onRetry={onRetryProfile}
          />
        ) : null}

        {needsSetup ? (
          <EmptyState
            title={copy.setupTitle}
            body={copy.setupBody}
            illustration="sunrise"
            actionLabel={copy.setupCta}
            onAction={() => router.navigate('/onboarding')}
          />
        ) : null}

        <View
          style={{ gap: spacing.md }}
          accessibilityLabel={isLoading ? copy.loadingLabel : undefined}
          accessibilityRole={isLoading ? 'progressbar' : undefined}
        >
          {isLoading ? (
            [0, 1, 2].map((key) => <MealCardSkeleton key={key} />)
          ) : needsUnknown ? null : draftPicks ? (
            <>
              <DraftMealsLabel />
              {draftPicks.map((pick) =>
                pick.meal ? (
                  <MealCard
                    key={pick.meal.id}
                    meal={toCardMeal(pick.meal)}
                    slot={pick.meal.slot}
                    onLog={noteLogging}
                  />
                ) : (
                  <DraftGap key={`gap-${pick.slot}`} pick={pick} />
                ),
              )}
            </>
          ) : meals.length === 0 ? (
            <Body>{copy.noSampleMeals}</Body>
          ) : (
            meals.map((meal) => (
              <MealCard
                key={meal.id}
                meal={meal}
                slot={meal.slot}
                onLog={noteLogging}
              />
            ))
          )}
        </View>

        <Caption color="plum" style={{ opacity: 0.8 }}>
          {copy.mealsDisclaimer}
        </Caption>
      </FadeInView>

      {/* Free allowances are clear; Pro is an open door, never a locked gate. */}
      <FadeInView delay={330}>
        <ProAffordance />
      </FadeInView>

      {/* Private, optional progress photos — personal keepsakes, never shared. */}
      <FadeInView delay={410}>
        <View
          style={{
            backgroundColor: colors.ivory,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: colors.mutedSage,
            padding: spacing.lg,
            gap: spacing.sm,
          }}
        >
          <SectionTitle>{photosCopy.title}</SectionTitle>
          <Body>{photosCopy.privacyNote}</Body>
          <Button
            label={photosCopy.entryCta}
            variant="secondary"
            onPress={() => router.navigate('/progress-photos')}
          />
        </View>
      </FadeInView>
    </View>
  );
}

export default TodayScreen;
