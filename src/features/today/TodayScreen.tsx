import { router } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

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
import type { AppEnvironment } from '@/config/env';
import { cycleCopy } from '@/content/cycle';
import { photosCopy } from '@/content/photos';
import { progressCopy } from '@/content/progress';
import { subscriptionCopy } from '@/content/subscription';
import { supportCopy } from '@/content/support';
import { todayCopy as copy } from '@/content/today';
import { motion } from '@/design/motion';
import { colors, minTouchTarget, radii, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { PostpartumContextCard } from '@/features/postpartum';
import { hasCompletedOnboarding, useProfileStore } from '@/features/profile';
import {
  directionSentence,
  summarizeTrend,
  toWeeklyAverages,
} from '@/features/progress';
import { ProAffordance } from '@/features/subscription';
import { useWeightStore } from '@/features/weight';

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
import { clockKeyFor, greetingFor, noteFor, timeOfDayFor } from './greeting';
import { splitLead } from './leadMeal';
import { MealCard } from './MealCard';
import { MealCardSkeleton } from './MealCardSkeleton';
import { regionForCountry, type MockMeal } from './mockMeals';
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

/** A small decorative leaf beside "Talk to someone". The words carry the meaning. */
function LeafIcon() {
  return (
    <Svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      accessible={false}
      testID="talk-leaf-icon"
    >
      <Path
        d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zm0 0l7-7"
        fill="none"
        stroke={colors.terracotta}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Support, one tap from the top of Today (#49, #181 TOD-2). An outlined 48dp
 * pill with a plum label. It comes after the greeting in reading order and
 * wraps beneath it at large text sizes. Do not move it into Settings.
 */
function TalkToSomeoneButton() {
  const reduceMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={supportCopy.title}
      accessibilityHint={copy.talkToSomeoneHint}
      hitSlop={4}
      onPress={() => router.navigate('/support')}
      style={{ minHeight: minTouchTarget, alignSelf: 'flex-start' }}
    >
      {/* Visual on a plain View, not the style function (#146). */}
      {({ pressed }) => (
        <View
          style={{
            minHeight: minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            paddingHorizontal: spacing.md,
            borderRadius: radii.pill,
            borderWidth: 1.5,
            borderColor: colors.terracotta,
            backgroundColor: colors.ivory,
            opacity: pressed ? 0.85 : 1,
            transform: [
              { scale: pressed && !reduceMotion ? motion.pressScale : 1 },
            ],
          }}
        >
          <LeafIcon />
          <Caption color="plum">{supportCopy.title}</Caption>
        </View>
      )}
    </Pressable>
  );
}

/**
 * The day's gentle note (#151): a soft card beneath the greeting. Purely
 * supportive text — nothing to tap, nothing to complete. In the small hours it
 * carries a night note instead (#181, TOD-10).
 */
function DailyNote({ note, label }: { note: string; label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}. ${note}`}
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
      <Caption color="plum">{label}</Caption>
      <Body>{note}</Body>
    </View>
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

/**
 * "The bigger picture" (#181, TOD-4): her real weekly trend in words, never a
 * weight number. Loading shows one skeleton; no entries keeps the first-time
 * text; one week is noted gently; two or more weeks give the neutral direction
 * sentence from Progress. A load error shows the neutral text only.
 */
function BiggerPicture() {
  const entries = useWeightStore((state) => state.entries);
  const status = useWeightStore((state) => state.status);
  const trend = useMemo(
    () => summarizeTrend(toWeeklyAverages(entries)),
    [entries],
  );

  let body: ReactNode;
  if (status === 'idle' || status === 'loading') {
    body = (
      <LoadingRegion label={copy.trendLoadingLabel} style={{ gap: spacing.sm }}>
        <Skeleton width="90%" height={16} />
        <Skeleton width="60%" height={16} />
      </LoadingRegion>
    );
  } else if (status === 'error') {
    body = <Body>{copy.trendBody}</Body>;
  } else if (entries.length === 0) {
    body = (
      <>
        <TrendBaseline />
        <Body>{copy.trendBody}</Body>
        <Caption color="plum">{copy.trendPending}</Caption>
      </>
    );
  } else if (trend.weeks < 2) {
    body = <Body>{copy.trendFirstWeek}</Body>;
  } else {
    body = (
      <>
        <Body>{directionSentence(trend.direction)}</Body>
        <Caption color="plum">{copy.trendWeeksNote}</Caption>
      </>
    );
  }

  return (
    <View
      testID="today-bigger-picture"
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
      {body}
      <Button
        label={progressCopy.seeProgress}
        variant="secondary"
        onPress={() => router.navigate('/progress')}
      />
    </View>
  );
}

/** One extra row for the "More for you" group, e.g. Settings. */
export interface TodayMoreRow {
  readonly label: string;
  readonly caption?: string;
  readonly onPress: () => void;
}

/** A meal or an honest gap, in the order of the day. */
type DayItem =
  | {
      readonly kind: 'meal';
      readonly key: string;
      readonly meal: MockMeal & { readonly slot?: string | null };
    }
  | { readonly kind: 'gap'; readonly key: string; readonly pick: DraftDayPick };

export interface TodayScreenProps {
  /** Re-run the profile load; shown as "try again" in the error state. */
  onRetryProfile?: () => void;
  /**
   * Clock used for the date, greeting, note, and lead meal. Defaults to the
   * device clock; injectable so tests are deterministic. Never uses location.
   */
  now?: () => Date;
  /**
   * App environment. Defaults to `EXPO_PUBLIC_APP_ENV`. Outside production,
   * Today rotates the unreviewed draft catalog daily for testers (#159);
   * production keeps the reviewed path and never loads drafts.
   */
  appEnv?: AppEnvironment;
  /**
   * The gentle check-in (#48), placed straight after the header when present.
   */
  checkIn?: ReactNode;
  /**
   * Changes each time the Today tab gains focus (#181, TOD-6). Today then
   * re-reads the clock, as it also does when the app returns to the
   * foreground.
   */
  focusKey?: number;
  /** Extra rows after Cycle notes and Private photos, e.g. Settings. */
  moreRows?: readonly TodayMoreRow[];
}

/**
 * The Today screen (issues #22, #23, #151, #181): a calm daily overview where
 * the useful things come first. Top to bottom: the greeting with "Talk to
 * someone" beside it, a gentle check-in when one is due, setup while it is
 * unfinished, the day's note, the meal "For right now" as one photo card, the
 * rest of the day as compact rows, quick log, the bigger picture, recovery
 * context (collapsed), and then other places and Pro.
 *
 * Safety is unchanged: meals are hidden when the profile could not be loaded,
 * because allergies are unknown (#171); sample meals are allergy-filtered; the
 * unreviewed drafts appear only outside production and always with their
 * label (#159). All motion is reduce-motion-aware. No backend writes here.
 */
/**
 * During pregnancy (#191, owner decision 2026-12-22): a warm note that BLOOM is
 * for after birth and that her midwife or doctor guides food and weight now.
 * "My baby has arrived" reopens setup at the pregnancy question.
 */
function PregnancyCard() {
  const onBabyArrived = () => {
    const store = useOnboardingStore.getState();
    store.patch({ isPregnant: false });
    store.goTo('pregnancy');
    router.navigate('/onboarding');
  };
  return (
    <Card style={{ gap: spacing.md }}>
      <Illustration name="sprout" size={56} />
      <SectionTitle>{copy.pregnancyTitle}</SectionTitle>
      <Body>{copy.pregnancyBody}</Body>
      <Button
        label={copy.pregnancyBabyArrived}
        accessibilityHint={copy.pregnancyBabyArrivedHint}
        onPress={onBabyArrived}
      />
    </Card>
  );
}

export function TodayScreen({
  onRetryProfile,
  now = deviceNow,
  appEnv = resolveAppEnv(),
  checkIn,
  focusKey,
  moreRows = [],
}: TodayScreenProps) {
  const profile = useProfileStore((state) => state.profile);
  const status = useProfileStore((state) => state.status);
  const onboardingDraft = useOnboardingStore((state) => state.draft);
  const region = regionForCountry(profile?.country_code);
  const meals = useMemo(
    () =>
      sampleMealsFor(region, {
        allergens: profile?.allergens,
        dietaryPreferences: profile?.dietary_preferences,
      }),
    [region, profile],
  );

  // The clock is read on mount, when the tab gains focus, and when the app
  // returns to the foreground (#181, TOD-6). State only changes when the day
  // or the part of the day changes, so nothing shifts while she reads.
  const nowRef = useRef(now);
  useEffect(() => {
    nowRef.current = now;
  });
  const [date, setDate] = useState(() => now());
  const refreshClock = useCallback(() => {
    const next = nowRef.current();
    setDate((previous) =>
      clockKeyFor(previous) === clockKeyFor(next) ? previous : next,
    );
  }, []);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshClock();
    });
    return () => subscription.remove();
  }, [refreshClock]);
  useEffect(() => {
    if (focusKey !== undefined) refreshClock();
  }, [focusKey, refreshClock]);

  const timeOfDay = timeOfDayFor(date);
  const isNight = timeOfDay === 'night';
  const dateLabel = todayLabel(date);
  const greeting = greetingFor(date);
  const note = noteFor(date);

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

  const items = useMemo<DayItem[]>(
    () =>
      draftPicks
        ? draftPicks.map((pick) =>
            pick.meal
              ? { kind: 'meal', key: pick.meal.id, meal: toCardMeal(pick.meal) }
              : { kind: 'gap', key: `gap-${pick.slot}`, pick },
          )
        : meals.map((meal) => ({ kind: 'meal', key: meal.id, meal })),
    [draftPicks, meals],
  );
  const { lead, rest } = useMemo(
    () =>
      splitLead(items, timeOfDay, (item) =>
        item.kind === 'meal' ? (item.meal.slot ?? 'unknown') : null,
      ),
    [items, timeOfDay],
  );

  const isLoading = status === 'idle' || status === 'loading';
  const isError = status === 'error';
  // Without a profile we do not know her allergies, so no meal is safe to show
  // (#171).
  const needsUnknown = isError && !profile;
  const needsSetup = status === 'loaded' && !hasCompletedOnboarding(profile);
  // Pregnant members get their own calm Today (#191): support and the daily
  // note, never food, weight or calorie guidance.
  const isPregnancyPath = onboardingDraft.isPregnant === true;
  const setupFirst = needsSetup && !isPregnancyPath;
  const hasSavedDraft = Object.keys(onboardingDraft).length > 0;
  const showMeals = !isLoading && !needsUnknown;

  // 1. Header: greeting, date, and support at the right.
  const header = (
    <FadeInView delay={0}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 200,
            gap: spacing.xs,
          }}
        >
          {isNight ? <Illustration name="moon" size={56} /> : null}
          <PageTitle>{greeting}</PageTitle>
          {dateLabel ? <Caption color="plum">{dateLabel}</Caption> : null}
          <Caption color="plum">{copy.intro}</Caption>
        </View>
        <TalkToSomeoneButton />
      </View>
    </FadeInView>
  );

  if (isPregnancyPath) {
    return (
      <View style={{ gap: spacing.xl }}>
        {header}
        <FadeInView delay={motion.stagger} style={{ gap: spacing.xl }}>
          {checkIn}
          <PregnancyCard />
          {note ? (
            <DailyNote
              note={note}
              label={isNight ? copy.dailyNoteLabelNight : copy.dailyNoteLabel}
            />
          ) : null}
        </FadeInView>
        <View style={{ gap: spacing.sm }}>
          <SectionTitle>{copy.moreTitle}</SectionTitle>
          <Card tone="plain" style={{ paddingVertical: 0, gap: 0 }}>
            {[
              {
                label: photosCopy.title,
                caption: copy.morePhotosCaption,
                onPress: () => router.navigate('/progress-photos'),
              },
              ...moreRows,
            ].map((row, index, all) => (
              <ListRow
                key={row.label}
                label={row.label}
                caption={row.caption}
                onPress={row.onPress}
                divider={index < all.length - 1}
              />
            ))}
          </Card>
        </View>
      </View>
    );
  }

  const renderItem = (item: DayItem, variant: 'full' | 'compact') =>
    item.kind === 'meal' ? (
      <MealCard
        key={item.key}
        meal={item.meal}
        slot={item.meal.slot}
        variant={variant}
      />
    ) : (
      <DraftGap key={item.key} pick={item.pick} />
    );

  return (
    <View style={{ gap: spacing.xl }}>
      {header}

      {/* 2–4. Check-in, setup while unfinished, then the day's note. */}
      {checkIn || setupFirst || note ? (
        <FadeInView delay={motion.stagger} style={{ gap: spacing.xl }}>
          {checkIn}
          {setupFirst ? (
            <EmptyState
              title={copy.setupTitle}
              body={copy.setupBody}
              illustration="sunrise"
              actionLabel={hasSavedDraft ? copy.setupResumeCta : copy.setupCta}
              onAction={() => router.navigate('/onboarding')}
            />
          ) : null}
          {note ? (
            <DailyNote
              note={note}
              label={isNight ? copy.dailyNoteLabelNight : copy.dailyNoteLabel}
            />
          ) : null}
        </FadeInView>
      ) : null}

      {/* 5. For right now: the meal for this time of day, as one photo card. */}
      <FadeInView delay={motion.stagger * 2} style={{ gap: spacing.md }}>
        <SectionTitle>{copy.mealsNowTitle}</SectionTitle>

        {isError ? (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorBody}
            retryLabel={onRetryProfile ? copy.errorRetry : undefined}
            onRetry={onRetryProfile}
          />
        ) : null}

        {isLoading ? (
          <LoadingRegion label={copy.loadingLabel}>
            <MealCardSkeleton variant="full" />
          </LoadingRegion>
        ) : null}

        {showMeals && draftPicks ? <DraftMealsLabel /> : null}
        {showMeals && !draftPicks && meals.length === 0 ? (
          <Body>{copy.noSampleMeals}</Body>
        ) : null}
        {showMeals && lead ? renderItem(lead, 'full') : null}
      </FadeInView>

      {/* 6. Later today: the rest of the day as compact rows. */}
      {isLoading ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ gap: spacing.md }}
        >
          <Skeleton width="40%" height={18} />
          <MealCardSkeleton variant="compact" />
          <MealCardSkeleton variant="compact" />
        </View>
      ) : null}
      {showMeals && rest.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionTitle>{copy.mealsLaterTitle}</SectionTitle>
          {rest.map((item) => renderItem(item, 'compact'))}
        </View>
      ) : null}
      <View style={{ gap: spacing.xs }}>
        <Caption color="plum">
          {subscriptionCopy.freePlanLabel} · {subscriptionCopy.freeDailyIdeas}
        </Caption>
        <Caption color="plum">{copy.mealsDisclaimer}</Caption>
      </View>

      {/* 7. Quick log. Meal notes are not built yet, so only weight (TOD-5). */}
      <View style={{ gap: spacing.sm }}>
        <SectionTitle>{copy.quickLogTitle}</SectionTitle>
        <Button
          label={copy.quickLogWeight}
          variant="secondary"
          onPress={() => router.navigate('/weight-log')}
        />
      </View>

      {/* 8. The bigger picture — weeks, not days. Hidden during setup. */}
      {setupFirst ? null : <BiggerPicture />}

      {/* 9. Recovery context, collapsed — postpartum profiles only, never those
          who said not_postpartum or preferred not to say. */}
      {!setupFirst && profile?.postpartum_status === 'postpartum' ? (
        <PostpartumContextCard />
      ) : null}

      {/* 10. More for you, then Pro (an open door, never a locked gate). */}
      <View style={{ gap: spacing.sm }}>
        <SectionTitle>{copy.moreTitle}</SectionTitle>
        <Card tone="plain" style={{ paddingVertical: 0, gap: 0 }}>
          {[
            {
              label: cycleCopy.title,
              caption: copy.moreCycleCaption,
              onPress: () => router.navigate('/cycle'),
            },
            {
              label: photosCopy.title,
              caption: copy.morePhotosCaption,
              onPress: () => router.navigate('/progress-photos'),
            },
            ...moreRows,
          ].map((row, index, all) => (
            <ListRow
              key={row.label}
              label={row.label}
              caption={row.caption}
              onPress={row.onPress}
              divider={index < all.length - 1}
            />
          ))}
        </Card>
      </View>

      {setupFirst ? null : <ProAffordance />}
    </View>
  );
}

export default TodayScreen;
