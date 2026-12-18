import { useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { commonCopy as copy } from '@/content/common';
import { colors, minTouchTarget, radii, spacing } from '@/design/tokens';

import { Pill } from './Pill';
import { Body, Caption, SectionTitle } from './Typography';

export interface DateFieldProps {
  /** The chosen local calendar date, "YYYY-MM-DD". */
  value: string;
  /** Called with a local calendar date, "YYYY-MM-DD", never in the future. */
  onChange: (date: string) => void;
  /** Visible label above the choices. */
  label?: string;
  /** Optional helper text under the label. */
  hint?: string;
  /** Inline validation message. */
  error?: string;
  disabled?: boolean;
  /** Injectable clock for deterministic tests. */
  now?: () => Date;
  testID?: string;
}

interface CalendarDay {
  year: number;
  /** 0 to 11, as JavaScript counts months. */
  month: number;
  day: number;
}

/**
 * Day numbers and weekday names share a seventh of a 360dp phone, so they grow
 * less than other text. The chosen date in words still scales fully.
 */
const GRID_FONT_SCALE = 1.6;
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

const systemClock = () => new Date();

/**
 * Dates are only ever built from their parts, at local noon. Parsing the string
 * would read it as UTC (the day before, west of Greenwich), and local midnight
 * does not exist on some daylight-saving days.
 */
function atNoon({ year, month, day }: CalendarDay): Date {
  return new Date(year, month, day, 12);
}

function toParts(date: Date): CalendarDay {
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

function toValue({ year, month, day }: CalendarDay): string {
  const pad = (part: number, length: number) => `${part}`.padStart(length, '0');
  return `${pad(year, 4)}-${pad(month + 1, 2)}-${pad(day, 2)}`;
}

/** The parts of a "YYYY-MM-DD" string, or null when it is not a real day. */
function parseValue(value: string): CalendarDay | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]) - 1,
    day: Number(match[3]),
  };
  return toValue(toParts(atNoon(parts))) === value ? parts : null;
}

function dayBefore(date: CalendarDay): CalendarDay {
  return toParts(atNoon({ ...date, day: date.day - 1 }));
}

/** "Saturday, 12 December", with the year when it is not `currentYear`. */
function inWords(date: CalendarDay, currentYear: number): string {
  const weekday = copy.weekdays[atNoon(date).getDay()];
  const words = `${weekday}, ${date.day} ${copy.months[date.month]}`;
  return date.year === currentYear ? words : `${words} ${date.year}`;
}

/** Months counted from year 0, so they compare and step as plain numbers. */
function monthIndex({ year, month }: CalendarDay): number {
  return year * 12 + month;
}

/** The month as Monday-first weeks of seven; null pads the first and last. */
function weeksOf(year: number, month: number): (number | null)[][] {
  const leading = (atNoon({ year, month, day: 1 }).getDay() + 6) % 7;
  const length = atNoon({ year, month: month + 1, day: 0 }).getDate();
  const weekCount = Math.ceil((leading + length) / 7);
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (__, column) => {
      const day = week * 7 + column - leading + 1;
      return day >= 1 && day <= length ? day : null;
    }),
  );
}

interface MonthButtonProps {
  direction: 'previous' | 'next';
  disabled: boolean;
  onPress: () => void;
}

function MonthButton({ direction, disabled, onPress }: MonthButtonProps) {
  const previous = direction === 'previous';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        previous ? copy.datePreviousMonth : copy.dateNextMonth
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ minWidth: minTouchTarget, minHeight: minTouchTarget }}
    >
      {({ pressed }) => (
        <View
          style={{
            width: minTouchTarget,
            height: minTouchTarget,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
          }}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
            <Path
              d={previous ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
              fill="none"
              stroke={colors.plum}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      )}
    </Pressable>
  );
}

interface DayCellProps {
  day: number;
  label: string;
  selected: boolean;
  isToday: boolean;
  disabled: boolean;
  onPress: () => void;
}

function DayCell({
  day,
  label,
  selected,
  isToday,
  disabled,
  onPress,
}: DayCellProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ flex: 1, minHeight: minTouchTarget }}
    >
      {({ pressed }) => {
        const face: ViewStyle = {
          minHeight: minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.button,
          // Today keeps a quiet outline so it can be found again.
          borderWidth: 1,
          borderColor: selected || isToday ? colors.plum : 'transparent',
          backgroundColor: selected ? colors.plum : 'transparent',
          opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
        };
        return (
          <View style={face}>
            <Body
              color={selected ? 'ivory' : 'plum'}
              maxFontSizeMultiplier={GRID_FONT_SCALE}
              numberOfLines={1}
            >
              {day}
            </Body>
          </View>
        );
      }}
    </Pressable>
  );
}

interface MonthGridProps {
  selected: CalendarDay | null;
  today: CalendarDay;
  disabled: boolean;
  onPick: (date: CalendarDay) => void;
}

function MonthGrid({ selected, today, disabled, onPick }: MonthGridProps) {
  const lastMonth = monthIndex(today);
  const [shown, setShown] = useState(() =>
    Math.min(monthIndex(selected ?? today), lastMonth),
  );
  const year = Math.floor(shown / 12);
  const month = shown % 12;
  const selectedValue = selected ? toValue(selected) : null;
  const todayValue = toValue(today);

  return (
    // No side padding: every dp goes to the seven columns.
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MonthButton
          direction="previous"
          disabled={disabled}
          onPress={() => setShown(shown - 1)}
        />
        <SectionTitle
          accessibilityLiveRegion="polite"
          style={{ flex: 1, textAlign: 'center' }}
        >
          {`${copy.months[month]} ${year}`}
        </SectionTitle>
        <MonthButton
          direction="next"
          disabled={disabled || shown >= lastMonth}
          onPress={() => setShown(shown + 1)}
        />
      </View>

      {/* Hidden from screen readers: each day already says its weekday. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row' }}
      >
        {MONDAY_FIRST.map((weekday) => (
          <Caption
            key={weekday}
            maxFontSizeMultiplier={GRID_FONT_SCALE}
            numberOfLines={1}
            style={{ flex: 1, textAlign: 'center' }}
          >
            {copy.weekdays[weekday]?.slice(0, 2)}
          </Caption>
        ))}
      </View>

      <View>
        {weeksOf(year, month).map((week, weekNumber) => (
          <View
            key={`${shown}-${weekNumber}`}
            style={{ flexDirection: 'row' }}
            testID="date-field-week"
          >
            {week.map((day, column) => {
              if (day === null)
                return <View key={column} style={{ flex: 1 }} />;
              const date = { year, month, day };
              const value = toValue(date);
              return (
                <DayCell
                  key={column}
                  day={day}
                  label={inWords(date, today.year)}
                  selected={value === selectedValue}
                  isToday={value === todayValue}
                  // Same-length date strings sort in calendar order.
                  disabled={disabled || value > todayValue}
                  onPress={() => onPick(date)}
                />
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Picks a past or present day without typing (issue #175): Today, Yesterday, or
 * Another day, which opens an in-house month grid. The value is the local
 * calendar date string the weight and cycle forms store. The chosen day is
 * always shown in words.
 */
export function DateField({
  value,
  onChange,
  label = copy.dateLabel,
  hint,
  error,
  disabled = false,
  now = systemClock,
  testID,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  const selected = parseValue(value);
  const today = toParts(now());
  const isToday = value === toValue(today);
  const isYesterday = value === toValue(dayBefore(today));
  const isAnotherDay = selected !== null && !isToday && !isYesterday;

  function choose(date: CalendarDay) {
    setOpen(false);
    onChange(toValue(date));
  }

  function pickFromGrid(date: CalendarDay) {
    choose(date);
    if (Platform.OS === 'ios') {
      // The grid closes under the reader's finger, and iOS has no live regions.
      AccessibilityInfo.announceForAccessibility(inWords(date, today.year));
    }
  }

  return (
    <View testID={testID} style={{ gap: spacing.sm }}>
      <View style={{ gap: spacing.xs }}>
        <Caption>{label}</Caption>
        {hint ? <Caption>{hint}</Caption> : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {/* The clock is read again on press, in case midnight has passed. */}
        <Pill
          label={copy.dateToday}
          selected={isToday}
          disabled={disabled}
          onPress={() => choose(toParts(now()))}
        />
        <Pill
          label={copy.dateYesterday}
          selected={isYesterday}
          disabled={disabled}
          onPress={() => choose(dayBefore(toParts(now())))}
        />
        <Pill
          label={copy.dateAnotherDay}
          selected={isAnotherDay}
          disabled={disabled}
          accessibilityState={{
            selected: isAnotherDay,
            disabled,
            expanded: open,
          }}
          onPress={() => setOpen(!open)}
        />
      </View>

      {selected ? (
        <Body accessibilityLiveRegion="polite">
          {inWords(selected, today.year)}
        </Body>
      ) : null}

      {open ? (
        <MonthGrid
          selected={selected}
          today={today}
          disabled={disabled}
          onPick={pickFromGrid}
        />
      ) : null}

      {error ? (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: colors.terracotta,
            paddingLeft: spacing.sm,
          }}
        >
          <Caption accessibilityLiveRegion="polite" role="alert">
            {error}
          </Caption>
        </View>
      ) : null}
    </View>
  );
}

export default DateField;
