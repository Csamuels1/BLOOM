import { useEffect, useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  Platform,
  Pressable,
  UIManager,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Body, Button, Caption, SectionTitle } from '@/components';
import { todayCopy as copy } from '@/content/today';
import { motion } from '@/design/motion';
import { colors, radii, spacing } from '@/design/tokens';
import { useReducedMotion } from '@/design/useReducedMotion';
import { track } from '@/features/telemetry';

import { mealPhotoFor } from './mealPhotos.generated';
import { mealSlotLabel, mealSlotStyle, resolveMealSlot } from './mealSlotStyle';
import { MealSlotMotif } from './MealSlotMotif';
import type { MockMeal } from './mockMeals';

// LayoutAnimation needs this opt-in on old-architecture Android; harmless
// elsewhere and on Fabric. Guarded so it never throws under tests.
if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Thumbnail size for a compact "Later today" row (#181, TOD-1). */
export const COMPACT_THUMB_SIZE = 72;

function Chevron({ expanded }: { expanded: boolean }) {
  const reduceMotion = useReducedMotion();
  // Lazily created once; a stable Animated.Value for the chevron rotation.
  const [turn] = useState(() => new Animated.Value(expanded ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      turn.setValue(expanded ? 1 : 0);
      return;
    }
    const animation = Animated.timing(turn, {
      toValue: expanded ? 1 : 0,
      duration: motion.duration.quick,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [expanded, reduceMotion, turn]);

  const rotate = turn.interpolate({
    inputRange: [0, 1],
    outputRange: ['45deg', '-135deg'], // caret points down, then up
  });

  return (
    <Animated.View
      accessible={false}
      style={{
        width: 10,
        height: 10,
        marginTop: 6,
        borderColor: colors.plum,
        borderRightWidth: 2,
        borderBottomWidth: 2,
        transform: [{ rotate }],
      }}
    />
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.mutedSage,
        borderRadius: radii.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
      }}
    >
      <Caption color="plum">{label}</Caption>
    </View>
  );
}

/**
 * A decorative meal photo that fades in over `motion.duration.gentle` on its
 * muted-sage backdrop once it has loaded (#181, TOD-9), and appears at once
 * under reduce-motion. The name beside it is the text, so it is hidden from
 * assistive tech, and it never carries the photo's source or licence (#167).
 */
function MealPhoto({
  source,
  variant,
}: {
  source: ImageSourcePropType;
  variant: 'header' | 'thumb';
}) {
  const reduceMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) opacity.setValue(1);
  }, [reduceMotion, opacity]);

  const reveal = () => {
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: motion.duration.gentle,
      useNativeDriver: true,
    }).start();
  };

  const frame =
    variant === 'header'
      ? {
          width: '100%' as const,
          aspectRatio: 16 / 10,
          borderTopLeftRadius: radii.card,
          borderTopRightRadius: radii.card,
        }
      : {
          width: COMPACT_THUMB_SIZE,
          height: COMPACT_THUMB_SIZE,
          borderRadius: radii.button,
        };

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        ...frame,
        backgroundColor: colors.mutedSage,
        overflow: 'hidden',
      }}
    >
      <Animated.Image
        testID={variant === 'header' ? 'meal-photo' : 'meal-thumb'}
        source={source}
        resizeMode="cover"
        accessible={false}
        accessibilityIgnoresInvertColors
        onLoad={reveal}
        // A photo that fails to load leaves the calm backdrop, never a gap.
        onError={reveal}
        style={{ width: '100%', height: '100%', opacity }}
      />
    </View>
  );
}

/**
 * Everything a screen reader hears for a meal (#181, TOD-8): the slot, the
 * dish, its tags, and then, last and small, the approximate calories.
 */
export function mealAccessibilityLabel(
  meal: Pick<MockMeal, 'name' | 'tags' | 'calories'>,
  slotLabel: string | null,
): string {
  const parts = [
    slotLabel,
    meal.name,
    meal.tags.length > 0 ? meal.tags.join(', ') : null,
    `${copy.mealCaloriesLabel} ${meal.calories.min} ${copy.mealCaloriesSpokenJoin} ${meal.calories.max} ${copy.mealCaloriesUnit}`,
  ];
  return `${parts.filter((part): part is string => Boolean(part)).join('. ')}.`;
}

export interface MealCardProps {
  meal: MockMeal & { readonly slot?: string | null };
  /**
   * Optional "note this meal" action. Today passes none until meal logging
   * exists (#181, TOD-5), so the card shows no dead-end button.
   */
  onLog?: () => void;
  /** Optional explicit slot; otherwise resolved from the meal. */
  slot?: string | null;
  /**
   * `full` (default) is the large photo card that leads Today. `compact` is a
   * "Later today" row with a 72dp thumbnail that opens to the full card.
   */
  variant?: 'full' | 'compact';
}

/**
 * A meal idea as a tappable, expandable card (issues #22, #152, #167, #181).
 * The slot name and dish lead; tags and an approximate calorie range follow in
 * plum captions, calories last and small. Tapping reveals what goes into it,
 * with a gentle height animation and press feedback, both skipped under
 * reduce-motion.
 *
 * Slot identity is said in words ("Breakfast") as well as by the decorative
 * band and motif, which stay hidden from screen readers. When an owner-approved
 * photo exists it leads the card; the card never shows the photo's source,
 * photographer, or licence, not even in accessibility labels: attribution lives
 * only on Settings → Photo credits.
 */
export function MealCard({
  meal,
  onLog,
  slot,
  variant = 'full',
}: MealCardProps) {
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const resolvedSlot = resolveMealSlot(meal, slot);
  const slotStyle = mealSlotStyle(resolvedSlot);
  const slotLabel = mealSlotLabel(resolvedSlot);
  const photo = mealPhotoFor(meal);
  const compact = variant === 'compact' && !expanded;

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
    // Allowlisted analytics (#53): a meal counts as viewed when it is opened,
    // not when it is closed. Name only — never which meal.
    if (!expanded) void track('meal_viewed');
    setExpanded((value) => !value);
  };

  const calories = (
    <Caption color="plum">
      {copy.mealCaloriesLabel} {meal.calories.min}–{meal.calories.max}{' '}
      {copy.mealCaloriesUnit}
    </Caption>
  );

  return (
    <View
      style={{
        backgroundColor: colors.ivory,
        borderRadius: radii.card,
        borderWidth: 1,
        borderColor: expanded ? colors.mutedSage : colors.blush,
        overflow: 'hidden',
      }}
    >
      {!compact && photo ? <MealPhoto source={photo} variant="header" /> : null}
      {/* Decorative slot accent: a soft tinted band, never behind text. A
          thinner line under a photo or along a compact row. */}
      <View
        testID={`meal-slot-band-${slotStyle.slot}`}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          height: photo || compact ? 3 : 6,
          backgroundColor: slotStyle.accent,
          opacity: 0.7,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={mealAccessibilityLabel(meal, slotLabel)}
        accessibilityHint={compact ? copy.mealCompactHint : copy.mealExpandHint}
        accessibilityState={{ expanded }}
        onPress={toggle}
      >
        {/* Visual on a plain View, not the style function, and never
            transform: undefined (#146). */}
        {({ pressed }) =>
          compact ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                opacity: pressed ? 0.85 : 1,
                transform: [
                  { scale: pressed && !reduceMotion ? motion.pressScale : 1 },
                ],
              }}
            >
              {photo ? (
                <MealPhoto source={photo} variant="thumb" />
              ) : (
                <View
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    width: COMPACT_THUMB_SIZE,
                    height: COMPACT_THUMB_SIZE,
                    borderRadius: radii.button,
                    backgroundColor: colors.mutedSage,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MealSlotMotif slotStyle={slotStyle} />
                </View>
              )}
              <View style={{ flex: 1, gap: spacing.xs }}>
                {slotLabel ? <Caption color="plum">{slotLabel}</Caption> : null}
                <Body>{meal.name}</Body>
                {calories}
              </View>
              <Chevron expanded={false} />
            </View>
          ) : (
            <View
              style={{
                padding: spacing.lg,
                gap: spacing.sm,
                opacity: pressed ? 0.85 : 1,
                transform: [
                  { scale: pressed && !reduceMotion ? motion.pressScale : 1 },
                ],
              }}
            >
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                {photo ? null : <MealSlotMotif slotStyle={slotStyle} />}
                <View style={{ flex: 1, gap: spacing.xs }}>
                  {slotLabel ? (
                    <Caption color="plum">{slotLabel}</Caption>
                  ) : null}
                  <SectionTitle>{meal.name}</SectionTitle>
                </View>
                <Chevron expanded={expanded} />
              </View>

              {meal.tags.length > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: spacing.xs,
                  }}
                >
                  {meal.tags.map((tag) => (
                    <Tag key={tag} label={tag} />
                  ))}
                </View>
              ) : null}

              {/* Calories stay small, last, and clearly approximate. */}
              {calories}
            </View>
          )
        }
      </Pressable>

      {expanded ? (
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.lg,
            gap: spacing.md,
          }}
        >
          <Body color="plum">{meal.ingredients}</Body>
          {onLog ? (
            <Button label={copy.mealLog} variant="ghost" onPress={onLog} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default MealCard;
