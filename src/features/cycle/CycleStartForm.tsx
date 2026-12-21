import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Button, ButtonRow, Caption, DateField } from '@/components';
import { commonCopy } from '@/content/common';
import { cycleCopy as copy } from '@/content/cycle';
import { spacing } from '@/design/tokens';

import {
  isValidDateString,
  localDateString,
  type CycleStart,
} from './cycleService';

export interface CycleStartFormProps {
  /** When present, the form edits this date (pre-filled); otherwise it adds. */
  entry?: CycleStart;
  /**
   * Dates already in her notes (YYYY-MM-DD). Choosing one of them (other than
   * the date being edited) is answered in the form, without sending anything.
   */
  existingDates?: readonly string[];
  /** True while a save is in flight (disables the submit control). */
  submitting?: boolean;
  /**
   * Called with a validated YYYY-MM-DD start date. The parent persists it; if
   * the save fails it leaves the form mounted and the chosen day stays as it
   * was. After a successful add the parent remounts the form (a new `key`),
   * which resets it to today. The neutral "Saved" confirmation lives on the
   * screen, so it survives the form closing.
   */
  onSubmit: (startedOn: string) => void | boolean | Promise<void | boolean>;
  /** Optional cancel affordance (shown while editing). */
  onCancel?: () => void;
  /** Extra controls under the save row, e.g. Remove while editing. */
  children?: ReactNode;
  /** Injectable clock for deterministic tests. */
  now?: () => Date;
}

/** The date error to show, or undefined. Future days are never accepted. */
export function cycleDateError(
  value: string,
  today: string,
  takenDates: readonly string[] = [],
): string | undefined {
  if (!isValidDateString(value)) return copy.dateInvalid;
  // Same-length date strings sort in calendar order.
  if (value > today) return copy.dateFuture;
  if (takenDates.includes(value)) return copy.dateAlreadyNoted;
  return undefined;
}

const systemClock = () => new Date();

/**
 * Add / edit form for a single cycle start date (issues #34, #183). The day is
 * picked, never typed, and stored as the same YYYY-MM-DD string as before. The
 * form owns its own state, so a failed save upstream never clears it.
 */
export function CycleStartForm({
  entry,
  existingDates = [],
  submitting = false,
  onSubmit,
  onCancel,
  children,
  now = systemClock,
}: CycleStartFormProps) {
  const [date, setDate] = useState(
    () => entry?.started_on ?? localDateString(now()),
  );
  const [dateError, setDateError] = useState<string | undefined>();

  const isEditing = entry !== undefined;

  function handleSubmit() {
    const taken = existingDates.filter((value) => value !== entry?.started_on);
    const error = cycleDateError(date, localDateString(now()), taken);
    setDateError(error);
    if (error) return;
    void onSubmit(date);
  }

  return (
    <View style={{ gap: spacing.md }}>
      <DateField
        label={copy.dateLabel}
        // Only an add form starts on today, so only it says so.
        hint={isEditing ? undefined : commonCopy.dateHintToday}
        value={date}
        onChange={(next) => {
          setDate(next);
          if (dateError) setDateError(undefined);
        }}
        error={dateError}
        disabled={submitting}
        now={now}
      />

      <ButtonRow>
        <Button
          label={isEditing ? copy.saveEdit : copy.saveAdd}
          onPress={handleSubmit}
          loading={submitting}
        />
        {onCancel ? (
          <Button
            label={copy.cancelEdit}
            variant="ghost"
            onPress={onCancel}
            disabled={submitting}
          />
        ) : null}
      </ButtonRow>

      {submitting ? (
        <Caption color="plum" accessibilityLiveRegion="polite" role="status">
          {copy.saving}
        </Caption>
      ) : null}

      {children}
    </View>
  );
}

export default CycleStartForm;
