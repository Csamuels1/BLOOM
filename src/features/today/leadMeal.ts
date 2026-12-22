import type { MealSlot } from '@/features/recommendations';

import type { TimeOfDay } from './greeting';

/**
 * Which meal leads Today as "For right now" (#181, TOD-1). The slot for the
 * time of day comes first; if there is no meal for it, the next slot in the
 * day takes its place. In the small hours a snack leads, then breakfast.
 */
export const SLOT_PREFERENCE: Readonly<Record<TimeOfDay, readonly MealSlot[]>> =
  {
    night: ['snack', 'breakfast', 'lunch', 'dinner'],
    morning: ['breakfast', 'snack', 'lunch', 'dinner'],
    afternoon: ['lunch', 'snack', 'dinner', 'breakfast'],
    evening: ['dinner', 'snack', 'breakfast', 'lunch'],
  };

/**
 * Split the day's items into the one that leads and the rest, keeping the rest
 * in their original (day) order. `slotOf` returns an item's slot only when it
 * has a meal to show; items without one (such as an honest gap) never lead.
 */
export function splitLead<T>(
  items: readonly T[],
  timeOfDay: TimeOfDay,
  slotOf: (item: T) => string | null | undefined,
): { lead: T | null; rest: T[] } {
  for (const slot of SLOT_PREFERENCE[timeOfDay]) {
    const index = items.findIndex((item) => slotOf(item) === slot);
    if (index >= 0) {
      return {
        lead: items[index] ?? null,
        rest: items.filter((_, i) => i !== index),
      };
    }
  }
  // No item with a known slot: the first item with any meal leads.
  const index = items.findIndex((item) => slotOf(item) != null);
  if (index >= 0) {
    return {
      lead: items[index] ?? null,
      rest: items.filter((_, i) => i !== index),
    };
  }
  return { lead: null, rest: [...items] };
}
