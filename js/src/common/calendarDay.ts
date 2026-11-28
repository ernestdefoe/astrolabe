import { dayParts } from './calendarSystem';
import type { CalendarId } from './calendarSystem';
import type { CalendarDay } from './formats';

/**
 * A day's year, month and day named in `calendar` and the forum's language: "1405", 9, "Azar"
 * (English) or "آذر" (Persian). Numbers stay Latin here: numerals are applied to the finished label.
 * Formatters are made once per language and calendar.
 */
export function calendarDayOf(
  lang: string,
  calendar: CalendarId,
  make = (l: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(l, o)
) {
  const tag = `${lang}-u-ca-${calendar}-nu-latn`;
  const numbers = make(tag, { year: 'numeric', month: 'numeric', day: 'numeric' });
  const long = make(tag, { month: 'long' });
  const short = make(tag, { month: 'short' });
  const era = calendar === 'japanese' ? make(tag, { era: 'short', year: 'numeric' }) : null;

  return (date: Date): CalendarDay => {
    const parts = numbers.formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const year = era ? era.format(date) : get('year') || get('relatedYear');
    const digits = (get('year') || get('relatedYear')).replace(/\D/g, '');
    // The month NUMBER comes from the same source as Calendar's month maths (dayParts), so a
    // Hebrew leap month counts the same way everywhere.
    const { month, day } = dayParts(date, calendar);

    return {
      year,
      shortYear: digits.slice(-2),
      month: parseInt(month, 10) || parseInt(get('month'), 10),
      monthLong: long.format(date),
      monthShort: short.format(date),
      day: day || parseInt(get('day'), 10),
    };
  };
}
