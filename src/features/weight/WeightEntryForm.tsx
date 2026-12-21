import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Button, ButtonRow, Caption, DateField, TextField } from '@/components';
import { commonCopy } from '@/content/common';
import { weightCopy as copy } from '@/content/weight';
import { spacing } from '@/design/tokens';

import { kgToDisplay, parseToKg, type UnitSystem } from './units';
import {
  localDateString,
  validateWeightKg,
  type WeightEntry,
} from './weightService';

/** Values the form hands back once validated: canonical kg plus date and note. */
export interface WeightFormValues {
  weightKg: number;
  measuredAt: string;
  note: string | null;
}

export interface WeightEntryFormProps {
  unitSystem: UnitSystem;
  /** When present, the form edits this entry (pre-filled); otherwise it adds. */
  entry?: WeightEntry;
  /** True while a save is in flight (disables the submit control). */
  submitting?: boolean;
  /**
   * Called with validated values. The parent persists them; if the save fails
   * it leaves the form mounted and the user's values stay exactly as typed —
   * nothing is cleared here on the parent's behalf. After a successful add the
   * parent remounts the form (a new `key`), which clears it back to today.
   * The neutral "Saved" confirmation lives on the screen, so it survives the
   * form closing.
   */
  onSubmit: (
    values: WeightFormValues,
  ) => void | boolean | Promise<void | boolean>;
  /** Optional cancel affordance (shown while editing). */
  onCancel?: () => void;
  /** Extra controls under the save row, e.g. Remove while editing. */
  children?: ReactNode;
  /** Injectable clock for deterministic tests. */
  now?: () => Date;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** A valid calendar date in YYYY-MM-DD form (rejects e.g. 2026-13-40). */
function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && localDateString(date) === value;
}

/** The date error to show, or undefined. Future days are never accepted. */
export function weightDateError(
  value: string,
  today: string,
): string | undefined {
  if (!isValidDate(value)) return copy.dateInvalid;
  // Same-length date strings sort in calendar order.
  if (value > today) return copy.dateFuture;
  return undefined;
}

const systemClock = () => new Date();

/**
 * Add / edit form for a weight entry (issues #25, #183). Unit-aware: the user
 * types in their preferred unit (kg or lb) and we convert to canonical
 * kilograms on submit. The date is picked, never typed, and is stored as the
 * same local YYYY-MM-DD string as before. Inputs are labelled, errors are
 * announced, and the form owns its own state, so a failed save upstream never
 * clears it.
 */
export function WeightEntryForm({
  unitSystem,
  entry,
  submitting = false,
  onSubmit,
  onCancel,
  children,
  now = systemClock,
}: WeightEntryFormProps) {
  const initialWeight = entry
    ? `${kgToDisplay(entry.weight_kg, unitSystem)}`
    : '';
  const [weight, setWeight] = useState(initialWeight);
  const [date, setDate] = useState(
    () => entry?.measured_at ?? localDateString(now()),
  );
  const [note, setNote] = useState(entry?.note ?? '');
  const [weightError, setWeightError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();

  const isEditing = entry !== undefined;

  function handleSubmit() {
    const weightKg = parseToKg(weight, unitSystem);
    const nextWeightError =
      weightKg === null
        ? copy.weightRequired
        : (validateWeightKg(weightKg) ?? undefined);
    const nextDateError = weightDateError(date, localDateString(now()));

    setWeightError(nextWeightError);
    setDateError(nextDateError);

    if (weightKg === null || nextWeightError || nextDateError) {
      return;
    }

    void onSubmit({
      weightKg,
      measuredAt: date,
      note: note.trim() === '' ? null : note.trim(),
    });
  }

  const weightHint =
    unitSystem === 'imperial' ? copy.weightHintImperial : copy.weightHintMetric;

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        label={copy.weightLabel}
        hint={weightHint}
        value={weight}
        onChangeText={(text) => {
          setWeight(text);
          if (weightError) setWeightError(undefined);
        }}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={weightError}
      />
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
      <TextField
        label={copy.noteLabel}
        hint={copy.noteHint}
        value={note}
        onChangeText={setNote}
        multiline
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

export default WeightEntryForm;
