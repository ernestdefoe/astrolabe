import { leftToPage } from './intlRule';
import { patch, restoreAll } from './patch';
import type { Restore } from './patch';

/**
 * Gives the forum's calendar and numerals to every date and number formatter that left the choice
 * to the page (see intlRule.ts): `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Date#toLocale*String`
 * and `Number#toLocaleString`. Most extensions format dates and counts this way, so one wrapper
 * covers them all; the caller's language is kept, only the calendar and digits are added.
 *
 * A date formatter's `formatToParts()` keeps the caller's own (Gregorian, Latin) parts: code that
 * reads parts is nearly always building a key or doing date maths, not a label.
 *
 * Everything stays an ordinary Intl object (`instanceof`, `supportedLocalesOf`, `resolvedOptions`).
 */

export interface Inject {
  calendar?: string;
  numberingSystem?: string;
}

type Host = {
  Intl: typeof Intl;
  Date: DateConstructor;
  Number: NumberConstructor;
};

type ToLocale = (this: unknown, locales?: unknown, options?: unknown) => string;

const with_ = (options: unknown, add: Inject) => ({ ...(options && typeof options === 'object' ? options : {}), ...add });

/** A constructor that builds the native one, still an `instanceof` it. */
function sameShape<C extends Function>(native: C, make: (locales?: unknown, options?: unknown) => unknown): C {
  const wrapped = function (locales?: unknown, options?: unknown) {
    return make(locales, options);
  } as unknown as C;
  Object.defineProperty(wrapped, 'prototype', { value: native.prototype });
  (wrapped as any).supportedLocalesOf = (native as any).supportedLocalesOf;

  return wrapped;
}

/** A toLocale*String that adds `inject` when the page left the choice to the forum. */
const toLocale = (inject: Inject, active: readonly string[]) => (original: ToLocale) =>
  function (this: unknown, locales?: unknown, options?: unknown) {
    return original.call(this, locales, leftToPage(locales, options, active) ? with_(options, inject) : options);
  };

export function installDateIntl(host: Host, dates: Inject, active: readonly string[]): Restore {
  const intl = patch(host.Intl, 'DateTimeFormat', (Native: typeof Intl.DateTimeFormat) =>
    sameShape(Native, (locales, options) => {
      if (!leftToPage(locales, options, active)) return new Native(locales as any, options as any);

      const formatter = new Native(locales as any, with_(options, dates) as any);
      let plain: Intl.DateTimeFormat | null = null;
      Object.defineProperty(formatter, 'formatToParts', {
        value: (date?: Date | number) => (plain || (plain = new Native(locales as any, options as any))).formatToParts(date),
      });

      return formatter;
    })
  );

  const methods = ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'].map((name) =>
    patch(host.Date.prototype, name, toLocale(dates, active))
  );

  return restoreAll([intl, ...methods]);
}

export function installNumberIntl(host: Host, numbers: Inject, active: readonly string[]): Restore {
  const intl = patch(host.Intl, 'NumberFormat', (Native: typeof Intl.NumberFormat) =>
    sameShape(
      Native,
      (locales, options) => new Native(locales as any, (leftToPage(locales, options, active) ? with_(options, numbers) : options) as any)
    )
  );

  return restoreAll([intl, patch(host.Number.prototype, 'toLocaleString', toLocale(numbers, active))]);
}

/** Both, as the page needs them; nothing for a part the forum leaves Gregorian or Latin. */
export function installIntl(host: Host, dates: Inject, numbers: Inject, active: readonly string[]): Restore {
  return restoreAll([
    dates.calendar || dates.numberingSystem ? installDateIntl(host, dates, active) : null,
    numbers.numberingSystem ? installNumberIntl(host, numbers, active) : null,
  ]);
}
