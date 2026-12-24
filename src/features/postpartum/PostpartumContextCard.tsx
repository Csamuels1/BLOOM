import { useState } from 'react';
import { LayoutAnimation, View } from 'react-native';

import { Body, Button, Caption, Card, SectionTitle } from '@/components';
import { postpartumCopy } from '@/content/postpartum';
import { motion } from '@/design/motion';
import { colors, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';
import { useProfileStore } from '@/features/profile';
import { draftMealsAllowed, resolveAppEnv } from '@/features/today/draftMeals';
import type { AppEnvironment } from '@/config/env';

import {
  buildRecoveryContext,
  type PostpartumStatus,
  type RecoveryContext,
} from './context';
import {
  getFeedingAdjustment,
  type FeedingAdjustment,
  type FeedingContext,
} from './feedingAdjustments';

/**
 * Gentle, presentational recovery-context card (issues #35, #181).
 *
 * Renders the NON-DIAGNOSTIC recovery note and the draft feeding adjustment for
 * the loaded profile, always with the honest draft disclaimer beside them. It
 * diagnoses nothing, pressures no pace, and shows no target. All copy comes
 * from src/content/postpartum.ts. The pure logic in ./context and
 * ./feedingAdjustments decides what is safe to show; this component only lays
 * it out.
 *
 * #181 (TOD-7): every line is its own readable element (the card is no longer
 * one element labelled with the narrative alone, which hid the feeding range
 * and the disclaimer from screen readers). It opens on the first sentence with
 * a "Read more" button; the feeding section appears only when an allowance
 * applies.
 *
 * PRODUCTION GATE (#199, owner decision 2026-12-22): the kcal figures are
 * unreviewed drafts, so they show only in test builds until the clinician
 * approves them (#50). Production fails closed, like the draft-meal gate.
 */

const POSTPARTUM_STATUSES: readonly PostpartumStatus[] = [
  'postpartum',
  'not_postpartum',
  'prefer_not_to_say',
];

const FEEDING_CONTEXTS: readonly FeedingContext[] = [
  'breastfeeding',
  'mixed',
  'formula',
  'not_feeding',
  'prefer_not_to_say',
];

/** Narrow the profile's free-form string to a known status, or null (missing). */
function asPostpartumStatus(value: string | null): PostpartumStatus | null {
  return POSTPARTUM_STATUSES.find((status) => status === value) ?? null;
}

/** Narrow the profile's free-form string to a known feeding context, or null. */
function asFeedingContext(value: string | null): FeedingContext | null {
  return FEEDING_CONTEXTS.find((context) => context === value) ?? null;
}

/**
 * Split a narrative into its first sentence and the rest, so the card can open
 * short. A narrative with one sentence has no rest.
 */
export function splitFirstSentence(text: string): {
  first: string;
  rest: string;
} {
  const match = /^(.+?[.!?])(?:\s+)(.+)$/s.exec(text.trim());
  if (!match) return { first: text.trim(), rest: '' };
  return { first: match[1] ?? '', rest: match[2] ?? '' };
}

export interface PostpartumContextCardProps {
  /** Optional overrides, primarily for previews and tests. */
  readonly context?: RecoveryContext;
  readonly adjustment?: FeedingAdjustment;
  /** The app environment; defaults to the build's, failing closed. */
  readonly appEnv?: AppEnvironment;
}

export function PostpartumContextCard({
  context,
  adjustment,
  appEnv = resolveAppEnv(),
}: PostpartumContextCardProps) {
  const profile = useProfileStore((state) => state.profile);
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const resolvedContext =
    context ??
    buildRecoveryContext({
      postpartumStatus: asPostpartumStatus(profile?.postpartum_status ?? null),
      postpartumMonths: profile?.postpartum_months ?? null,
    });

  const resolvedAdjustment =
    adjustment ??
    getFeedingAdjustment(asFeedingContext(profile?.feeding_context ?? null));

  const showAllowance = resolvedAdjustment.allowance.max > 0;
  // Unreviewed draft figures never reach production (#199).
  const showFigures = showAllowance && draftMealsAllowed(appEnv);
  const { first, rest } = splitFirstSentence(resolvedContext.narrative);

  const toggle = () => {
    if (!reduceMotion) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(
          motion.duration.gentle,
          LayoutAnimation.Types.easeInEaseOut,
          LayoutAnimation.Properties.opacity,
        ),
      );
    }
    setExpanded((value) => !value);
  };

  return (
    <Card testID="postpartum-context-card">
      <Caption color="plum">{postpartumCopy.cardLabel}</Caption>
      <SectionTitle>{postpartumCopy.cardHeading}</SectionTitle>
      <Body>{first}</Body>

      {expanded ? (
        <>
          {rest ? <Body>{rest}</Body> : null}

          {showAllowance ? (
            <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
              <SectionTitle>{postpartumCopy.adjustmentsHeading}</SectionTitle>
              <Body>{resolvedAdjustment.reason}</Body>
              {showFigures ? (
                <Caption color="plum">
                  {`${resolvedAdjustment.allowance.min}–${resolvedAdjustment.allowance.max} kcal`}
                </Caption>
              ) : null}
            </View>
          ) : null}

          <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
            {/* Plum at 20%: visible on muted sage, unlike a sage line. */}
            <View
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ height: 1, backgroundColor: colors.plum, opacity: 0.2 }}
            />
            <Caption color="plum">{postpartumCopy.draftDisclaimer}</Caption>
          </View>
        </>
      ) : null}

      <View style={{ alignSelf: 'flex-start' }}>
        <Button
          label={expanded ? postpartumCopy.readLess : postpartumCopy.readMore}
          variant="ghost"
          accessibilityState={{ expanded }}
          onPress={toggle}
        />
      </View>
    </Card>
  );
}

export default PostpartumContextCard;
