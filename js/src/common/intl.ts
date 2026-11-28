import { leftToPage } from './intlRule';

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
 * `uninstall()` puts the originals back.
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

const with_ = (options: unknown, add: Inject) => ({ ...(options && typeof options === 'object' ? options : {}), ...add });

export function installIntl(host: Host, dates: Inject, numbers: Inject, active: readonly string[]): () => void {
  const NativeDateTimeFormat = host.Intl.DateTimeFormat;
  const NativeNumberFormat = host.Intl.NumberFormat;
  const dateProto = host.Date.prototype as unknown as Record<string, (this: unknown, ...a: unknown[]) => string>;
  const numberProto = host.Number.prototype as unknown as Record<string, (this: unknown, ...a: unknown[]) => string>;
  const originals: [Record<string, unknown>, string, unknown][] = [];
  const replace = (target: Record<string, unknown>, key: string, value: unknown) => {
    originals.push([target, key, target[key]]);
    target[key] = value;
  };

  if (dates.calendar || dates.numberingSystem) {
    const DateTimeFormat = function (locales?: unknown, options?: unknown) {
      if (!leftToPage(locales, options, active)) return new NativeDateTimeFormat(locales as any, options as any);

      const formatter = new NativeDateTimeFormat(locales as any, with_(options, dates) as any);
      let plain: Intl.DateTimeFormat | null = null;
      Object.defineProperty(formatter, 'formatToParts', {
        value: (date?: Date | number) => (plain || (plain = new NativeDateTimeFormat(locales as any, options as any))).formatToParts(date),
      });

      return formatter;
    } as unknown as typeof Intl.DateTimeFormat;
    Object.defineProperty(DateTimeFormat, 'prototype', { value: NativeDateTimeFormat.prototype });
    (DateTimeFormat as any).supportedLocalesOf = NativeDateTimeFormat.supportedLocalesOf;
    replace(host.Intl as any, 'DateTimeFormat', DateTimeFormat);

    for (const name of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']) {
      const original = dateProto[name];
      replace(dateProto, name, function (this: Date, locales?: unknown, options?: unknown) {
        return leftToPage(locales, options, active) ? original.call(this, locales, with_(options, dates)) : original.call(this, locales, options);
      });
    }
  }

  if (numbers.numberingSystem) {
    const NumberFormat = function (locales?: unknown, options?: unknown) {
      return new NativeNumberFormat(locales as any, (leftToPage(locales, options, active) ? with_(options, numbers) : options) as any);
    } as unknown as typeof Intl.NumberFormat;
    Object.defineProperty(NumberFormat, 'prototype', { value: NativeNumberFormat.prototype });
    (NumberFormat as any).supportedLocalesOf = NativeNumberFormat.supportedLocalesOf;
    replace(host.Intl as any, 'NumberFormat', NumberFormat);

    const original = numberProto.toLocaleString as (this: unknown, locales?: unknown, options?: unknown) => string;
    replace(numberProto, 'toLocaleString', function (this: number, locales?: unknown, options?: unknown) {
      return leftToPage(locales, options, active) ? original.call(this, locales, with_(options, numbers)) : original.call(this, locales, options);
    });
  }

  return () => {
    for (const [target, key, value] of originals.reverse()) target[key] = value;
  };
}
