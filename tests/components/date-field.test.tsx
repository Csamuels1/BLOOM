import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { DateField, type DateFieldProps } from '@/components/DateField';
import { minTouchTarget } from '@/design/tokens';

const SATURDAY = () => new Date(2026, 11, 12, 9, 30);

/** A controlled parent, as a form would be. */
function Harness({
  initial,
  onChange,
  ...rest
}: Omit<DateFieldProps, 'value'> & { initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <DateField
      {...rest}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

function setup(initial: string, now: () => Date = SATURDAY) {
  const onChange = jest.fn();
  render(<Harness initial={initial} onChange={onChange} now={now} />);
  return onChange;
}

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));

describe('DateField choices', () => {
  it('shows today chosen, with the date in words', () => {
    setup('2026-12-12');
    expect(screen.getByText('When was this?')).toBeOnTheScreen();
    expect(button('Today')).toBeSelected();
    expect(button('Yesterday')).not.toBeSelected();
    expect(button('Another day')).not.toBeSelected();
    expect(screen.getByText('Saturday, 12 December')).toBeOnTheScreen();
  });

  it('chooses yesterday and back to today', () => {
    const onChange = setup('2026-12-12');
    press('Yesterday');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-11');
    expect(button('Yesterday')).toBeSelected();
    expect(screen.getByText('Friday, 11 December')).toBeOnTheScreen();
    press('Today');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-12');
  });

  it.each([
    ['a month end', new Date(2026, 4, 1, 8), '2026-04-30'],
    ['a year end', new Date(2027, 0, 1, 8), '2026-12-31'],
    ['a leap day', new Date(2028, 2, 1, 8), '2028-02-29'],
    ['a common February', new Date(2026, 2, 1, 8), '2026-02-28'],
    ['the first minute of a day', new Date(2026, 11, 12, 0, 0), '2026-12-11'],
    ['the last minute of a day', new Date(2026, 11, 12, 23, 59), '2026-12-11'],
    // The hours where subtracting 24 hours would miss or repeat a day, when
    // the suite runs in a US or UK time zone.
    ['US spring forward', new Date(2026, 2, 9, 0, 30), '2026-03-08'],
    ['UK spring forward', new Date(2026, 2, 30, 0, 30), '2026-03-29'],
    ['US fall back', new Date(2026, 10, 1, 23, 30), '2026-10-31'],
    ['UK fall back', new Date(2026, 9, 25, 23, 30), '2026-10-24'],
  ])('finds yesterday across %s', (_name, now, expected) => {
    const onChange = setup('2020-01-01', () => now);
    press('Yesterday');
    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it('reads the clock again on press, after midnight passes', () => {
    let now = new Date(2026, 11, 12, 23, 59);
    const onChange = setup('2026-12-12', () => now);
    now = new Date(2026, 11, 13, 0, 1);
    press('Today');
    expect(onChange).toHaveBeenCalledWith('2026-12-13');
  });

  it('adds the year when it is not this year', () => {
    setup('2024-02-29');
    expect(screen.getByText('Thursday, 29 February 2024')).toBeOnTheScreen();
    expect(button('Another day')).toBeSelected();
  });

  it.each(['', 'soon', '2026-02-29', '2026-13-01'])(
    'chooses nothing for the unreal date "%s"',
    (value) => {
      setup(value);
      for (const name of ['Today', 'Yesterday', 'Another day']) {
        expect(button(name)).not.toBeSelected();
      }
      press('Another day');
      expect(screen.getByText('December 2026')).toBeOnTheScreen();
    },
  );

  it('shows a hint and announces an error', () => {
    render(
      <DateField
        value="2026-12-12"
        onChange={jest.fn()}
        now={SATURDAY}
        hint="A hint"
        error="Please choose a day."
      />,
    );
    expect(screen.getByText('A hint')).toBeOnTheScreen();
    expect(screen.getByText('Please choose a day.').props.role).toBe('alert');
  });

  it('cannot be changed while disabled', () => {
    const onChange = jest.fn();
    render(
      <DateField
        value="2026-12-12"
        onChange={onChange}
        now={SATURDAY}
        disabled
      />,
    );
    press('Yesterday');
    press('Another day');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText('December 2026')).toBeNull();
  });
});

describe('DateField month grid', () => {
  it('opens and closes from Another day, and says so', () => {
    setup('2026-12-12');
    expect(button('Another day')).toBeCollapsed();
    press('Another day');
    expect(button('Another day')).toBeExpanded();
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
    press('Another day');
    expect(screen.queryByText('December 2026')).toBeNull();
  });

  it('chooses a day, closes, and announces it', () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const onChange = setup('2026-12-12');
    press('Another day');
    expect(button('Saturday, 12 December')).toBeSelected();
    press('Thursday, 3 December');
    expect(onChange).toHaveBeenCalledWith('2026-12-03');
    expect(screen.queryByText('December 2026')).toBeNull();
    expect(screen.getByText('Thursday, 3 December')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Thursday, 3 December');
    announce.mockRestore();
  });

  it('disables future days and future months', () => {
    const onChange = setup('2026-12-12');
    press('Another day');
    expect(button('Saturday, 12 December')).toBeEnabled();
    expect(button('Sunday, 13 December')).toBeDisabled();
    expect(button('Next month')).toBeDisabled();
    press('Sunday, 13 December');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('moves between months and across a year', () => {
    const onChange = setup('2027-01-05', () => new Date(2027, 0, 5, 8));
    press('Another day');
    press('Previous month');
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
    expect(button('Next month')).toBeEnabled();
    press('Thursday, 31 December 2026');
    expect(onChange).toHaveBeenCalledWith('2026-12-31');
    press('Another day');
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
    press('Next month');
    expect(screen.getByText('January 2027')).toBeOnTheScreen();
  });

  it('opens on this month when an old entry holds a future date', () => {
    setup('2027-03-01');
    expect(screen.getByText('Monday, 1 March 2027')).toBeOnTheScreen();
    press('Another day');
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
  });

  // Weeks, empty cells before day 1 (Monday first), and days in the month.
  it.each([
    ['2024-02-10', 5, 3, 29],
    ['2026-02-10', 5, 6, 28],
    ['2021-02-10', 4, 0, 28],
    ['2026-03-10', 6, 6, 31],
    ['2026-10-10', 5, 3, 31],
    ['2026-11-10', 6, 6, 30],
  ])('lays out the month of %s', (value, weeks, blanks, days) => {
    setup(value);
    press('Another day');
    const rows = screen.getAllByTestId('date-field-week');
    expect(rows).toHaveLength(weeks);
    for (const row of rows) expect(row.children).toHaveLength(7);
    const firstDay = rows[0]?.children.findIndex(
      (cell) => typeof cell !== 'string' && cell.props.label,
    );
    expect(firstDay).toBe(blanks);
    expect(screen.getByText(`${days}`)).toBeOnTheScreen();
    expect(screen.queryByText(`${days + 1}`)).toBeNull();
  });

  it('gives days 48dp of height and a seventh of the width', () => {
    setup('2026-12-12');
    press('Another day');
    const cell = StyleSheet.flatten(button('Tuesday, 1 December').props.style);
    // Flexible columns, never a fixed 48dp width: 7 x 48 would not fit 360dp.
    expect(cell).toMatchObject({ flex: 1, minHeight: minTouchTarget });
    expect(cell.minWidth).toBeUndefined();
    for (const name of ['Previous month', 'Next month']) {
      expect(StyleSheet.flatten(button(name).props.style)).toMatchObject({
        minHeight: minTouchTarget,
        minWidth: minTouchTarget,
      });
    }
  });
});
