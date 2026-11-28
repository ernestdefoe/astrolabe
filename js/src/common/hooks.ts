import { leftToPage } from './intlRule';
import type { Digitize } from './digits';

/**
 * Every replacement of something Astrolabe doesn't own lives in this one module.
 *
 * Why anything is replaced at all: dates and numbers reach the page through a handful of shared
 * doors (Intl and the toLocale* methods, Mithril's normalize). Wrapping those doors covers core and
 * every extension at once; the alternative was a seam in each of ~80 extensions. Each wrapper
 * changes only what the page left to the forum (see intlRule.ts, formats.ts) and otherwise calls
 * the original unchanged. (dayjs is extended the way dayjs plugins are, dayjsPlugin.ts; the
 * translator through Flarum's `override`, install.ts.)
 *
 * A target whose member is not a function (a future Intl or Mithril shaped differently) is left
 * alone: the page then simply shows Gregorian dates and Western digits, it never breaks.
 * install.ts decides what is installed: nothing on a Gregorian forum with Western digits.
 */

export type Restore = () => void;

/** Replaces `target[key]` with `wrap(original)`; returns how to put the original back, or null when it can't. */
export function patch(target: object | null | undefined, key: string, wrap: (original: any) => unknown): Restore | null {
  const host = target as Record<string, unknown> | null | undefined;
  const original = host?.[key];
  if (!host || typeof original !== 'function') return null;

  host[key] = wrap(original);

  return () => {
    host[key] = original;
  };
}

/** Undoes several patches, last first. */
export const restoreAll =
  (restores: (Restore | null)[]): Restore =>
  () =>
    [...restores].reverse().forEach((restore) => restore?.());

// ---- Intl: dates and numbers formatted by the browser ----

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

// ---- Mithril: numbers the interface prints, and date inputs ----

/**
 * Native digits for every number the interface prints, decided by TYPE, not by reading the page.
 *
 * Mithril turns each child into a vnode through `m.vnode.normalize`. A child that is a JavaScript
 * number (`{count}`, `{page}`) is a value the code computed, so it is written in the forum's
 * numerals. Anything a member wrote arrives as a string (titles, names) or as trusted HTML (post
 * bodies and their code blocks) and is passed on untouched, as are all attributes, so a form
 * field's value still edits in its own digits.
 *
 * The same hook hands date inputs to `dateInput` (the calendar-aware picker), unless the input opts
 * out with `data-astrolabe`.
 *
 * Cost, measured on a phone CPU profile (4× throttle): +0.03 ms per redraw of a 20-discussion index.
 */

export type VnodeFactory = ((tag: unknown, key: unknown, attrs: unknown, children: unknown, text: unknown, dom: unknown) => any) & {
  normalize: (node: unknown) => any;
};

export const DATE_TYPES: Record<string, true> = { date: true, 'datetime-local': true };

export function installNormalize(V: VnodeFactory | undefined, digitize: Digitize | null, dateInput: ((vnode: any) => any) | null): Restore | null {
  return patch(
    V,
    'normalize',
    (original: (node: unknown) => any) =>
      function (node: unknown) {
        if (digitize && typeof node === 'number') return (V as VnodeFactory)('#', undefined, undefined, digitize(String(node)), undefined, undefined);

        if (dateInput && node !== null && typeof node === 'object') {
          const vnode = node as { tag?: unknown; attrs?: Record<string, unknown> };
          if (vnode.tag === 'input' && vnode.attrs && DATE_TYPES[vnode.attrs.type as string] && vnode.attrs['data-astrolabe'] === undefined) {
            return dateInput(vnode);
          }
        }

        return original(node);
      }
  );
}
