/**
 * Which dayjs formats are for people, and how to name their year, month and day in another calendar.
 *
 * dayjs knows only the Gregorian calendar, and the same `.format()` builds both labels ("7 Azar 1405")
 * and machine values (an input's "2026-11-28", an API filter). Machine values must stay Gregorian,
 * so a format counts as one when it is empty (ISO, as `<time datetime>` uses) or is made only of
 * numeric tokens with ISO separators: YYYY-MM-DD, YYYY-MM-DDTHH:mm, HH:mm. Everything else (L, LL,
 * ll, MMM YYYY, dddd, a lone D or YYYY…) is a label. The format strings across all our extensions
 * were checked against this: the only machine ones are those three shapes.
 */

export function isMachineFormat(format: string | undefined): boolean {
  if (!format) return true;

  return /^[YMDHhmsSZ\-:T. ]+$/.test(format) && /[-:]/.test(format);
}

/** dayjs' localizedFormat expansion of L/LL/l… into the locale's own tokens (same rules as the plugin). */
const ENGLISH: Record<string, string> = {
  LTS: 'h:mm:ss A',
  LT: 'h:mm A',
  L: 'MM/DD/YYYY',
  LL: 'MMMM D, YYYY',
  LLL: 'MMMM D, YYYY h:mm A',
  LLLL: 'dddd, MMMM D, YYYY h:mm A',
};

export function expandLocalized(format: string, formats: Record<string, string | undefined> = {}): string {
  const short = (f: string) => f.replace(/(\[[^\]]+])|(MMMM|MM|DD|dddd)/g, (_, literal, token) => literal || token.slice(1));

  return format.replace(/(\[[^\]]+])|(LTS?|l{1,4}|L{1,4})/g, (_, literal: string | undefined, token: string) => {
    if (literal) return literal;

    return formats[token] || ENGLISH[token] || short(formats[token.toUpperCase()] || ENGLISH[token.toUpperCase()] || token);
  });
}

/** A day's year, month and day in some calendar, as words and Latin-digit numbers. */
export interface CalendarDay {
  year: string;
  /** Last two digits of the year, as YY wants. */
  shortYear: string;
  month: number;
  monthLong: string;
  monthShort: string;
  day: number;
}

/**
 * Replaces the calendar tokens (YYYY YY MMMM MMM MM M DD D Do) with that calendar's values as
 * bracketed literals, which dayjs then copies as they are; every other token (weekday names,
 * hours, AM/PM) is left for dayjs and the locale.
 */
export function rewriteFormat(format: string, day: CalendarDay, ordinal?: (n: number) => string): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const values: Record<string, () => string> = {
    YYYY: () => day.year,
    YY: () => day.shortYear,
    MMMM: () => day.monthLong,
    MMM: () => day.monthShort,
    MM: () => pad(day.month),
    M: () => String(day.month),
    DD: () => pad(day.day),
    D: () => String(day.day),
    Do: () => (ordinal ? ordinal(day.day) : String(day.day)),
  };

  return format.replace(/\[[^\]]*]|Do|Y{4}|Y{2}|M{1,4}|D{1,2}/g, (token) => {
    const value = values[token];

    return value ? `[${value().replace(/[[\]]/g, '')}]` : token;
  });
}
