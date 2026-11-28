import { isMachineFormat, expandLocalized, rewriteFormat } from './formats';
import type { CalendarDay } from './formats';
import type { Digitize } from './digits';

/**
 * A dayjs plugin that names dates in another calendar and writes times in other digits, for every
 * extension at once: they all share Flarum's one dayjs.
 *
 * - `format()` of a label format (see formats.ts) gets the calendar's year, month and day, then
 *   the numerals. Machine formats (ISO, YYYY-MM-DD, HH:mm) come out exactly as before.
 * - `fromNow()` / `from()` / `toNow()` / `to()` ("3 days ago") get the numerals; the calendar
 *   doesn't change a span of time.
 * - `formatGregorian()` is the untouched original, for code that needs a Gregorian label.
 */

export interface PluginOptions {
  /** The calendar's day for a Date, or null to keep dayjs' Gregorian one. */
  dayOf: ((date: Date) => CalendarDay) | null;
  digitize: Digitize | null;
}

type DayjsLike = {
  format(format?: string): string;
  isValid(): boolean;
  toDate(): Date;
  $locale?: () => { formats?: Record<string, string>; ordinal?: (n: number) => string };
};

export function astrolabePlugin(options: PluginOptions) {
  return (_option: unknown, dayjsClass: { prototype: Record<string, any> }) => {
    const proto = dayjsClass.prototype;
    const format = proto.format as (this: DayjsLike, f?: string) => string;
    const digitize = options.digitize || ((s: string) => s);

    proto.formatGregorian = format;

    proto.format = function (this: DayjsLike, wanted?: string): string {
      if (isMachineFormat(wanted) || !this.isValid()) return format.call(this, wanted);

      let pattern = wanted as string;
      if (options.dayOf) {
        const locale = this.$locale ? this.$locale() : {};
        pattern = rewriteFormat(expandLocalized(pattern, locale.formats), options.dayOf(this.toDate()), locale.ordinal);
      }

      return digitize(format.call(this, pattern));
    };

    if (options.digitize) {
      for (const name of ['from', 'fromNow', 'to', 'toNow']) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: DayjsLike, ...args: unknown[]) {
          return digitize(original.apply(this, args));
        };
      }
    }
  };
}
