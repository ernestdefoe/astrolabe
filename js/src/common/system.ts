import { usable, baseLocale, localeTag, GREGORIAN } from './calendarSystem';
import type { CalendarSystem } from './calendarSystem';

/**
 * The calendar and numerals this page shows: the member's own choice when the forum allows it,
 * else the forum's; each part as this browser can render it (usable() falls back to Gregorian or
 * Latin quietly). Read once, before the first render (see install.ts).
 */
export interface Active {
  /** The forum's language as Intl spells it: "fa", "pt-BR". */
  lang: string;
  main: CalendarSystem;
  /** Shown beside dates in tooltips; null when not set or the same calendar as `main`. */
  second: CalendarSystem | null;
}

let ACTIVE: Active = { lang: 'en', main: GREGORIAN, second: null };

export const active = (): Active => ACTIVE;

interface AppLike {
  forum: { attribute(name: string): unknown };
  session?: { user?: { preferences(): Record<string, unknown> | undefined } | null };
  translator: { getLocale(): string };
  data: { locale?: string };
}

export function resolveActive(app: AppLike): Active {
  const attr = (key: string) => app.forum.attribute('ernestdefoe-astrolabe.' + key);
  const prefs = ((attr('memberChoice') && app.session?.user?.preferences()) || {}) as Record<string, unknown>;
  const pick = (own: unknown, forum: unknown) => (typeof own === 'string' && own ? own : forum);

  const lang = baseLocale(app.translator.getLocale() || app.data.locale);
  const main = usable(lang, {
    calendar: pick(prefs.astrolabeCalendar, attr('calendar')) as CalendarSystem['calendar'],
    numerals: pick(prefs.astrolabeNumerals, attr('numerals')) as CalendarSystem['numerals'],
  });
  const wanted = attr('secondCalendar');
  const second = wanted && wanted !== 'none' ? usable(lang, { calendar: wanted as CalendarSystem['calendar'], numerals: main.numerals }) : null;

  ACTIVE = { lang, main, second: second && second.calendar !== main.calendar ? second : null };

  return ACTIVE;
}

/** The locale tag that names dates in this page's calendar and numerals, e.g. "fa-u-ca-persian-nu-arabext". */
export const mainTag = (): string => localeTag(ACTIVE.lang, ACTIVE.main);

/** The day a week starts on in the forum's language (0 = Sunday … 6 = Saturday; Persian: Saturday). */
export function weekStart(lang: string): number {
  const locale = typeof Intl.Locale === 'function' ? (new Intl.Locale(lang) as any) : null;
  const info = locale && (typeof locale.getWeekInfo === 'function' ? locale.getWeekInfo() : locale.weekInfo);
  const first = info && Number(info.firstDay);

  return first >= 1 && first <= 7 ? first % 7 : 0;
}
