import app from 'flarum/common/app';
import { override } from 'flarum/common/extend';
import { localeTag } from './calendarSystem';
import { digitizer } from './digits';
import type { Digitize } from './digits';
import { astrolabePlugin } from './dayjsPlugin';
import { calendarDayOf } from './calendarDay';
import { installIntl, installNormalize } from './hooks';
import { activeLocales } from './intlRule';

import type { VnodeFactory } from './hooks';
import { resolveActive } from './system';
import DateField from './components/DateField';

let digits: Digitize | null = null;

/** A number in this page's numerals ("۱۲"), for code that builds its own strings from numbers. */
export const number = (n: number | string): string => (digits ? digits(String(n)) : String(n));

/**
 * Wires the forum's calendar and numerals into the page, once, after the forum and the signed-in
 * member are loaded and before anything is drawn (initializers run too early: app.forum isn't there
 * yet). On a Gregorian forum with Latin digits nothing is installed, except, when a second
 * calendar is chosen, the translator override that adds it to date tooltips.
 *
 * Why shared doors are wrapped rather than each extension patched, and how a wrapper stays safe:
 * hooks.ts. dayjs gets an ordinary plugin (dayjs.extend), the translator an `override`.
 */
export default function install() {
  app.beforeMount(() => {
    const { lang, main, second } = resolveActive(app as any);
    const calendar = main.calendar !== 'gregory' ? main.calendar : null;
    digits = digitizer(main.numerals);

    if (second) secondCalendarInTooltips(lang, second);
    if (!calendar && !digits) return;

    dayjs.extend(astrolabePlugin({ dayOf: calendar ? calendarDayOf(lang, calendar) : null, digitize: digits }) as any);

    installIntl(
      window,
      { calendar: calendar || undefined, numberingSystem: digits ? main.numerals : undefined },
      { numberingSystem: digits ? main.numerals : undefined },
      activeLocales(app.translator.getLocale(), app.data.locale)
    );

    installNormalize((m as any).vnode as VnodeFactory, digits, calendar ? takeOverDateInput : null);
  });
}

/**
 * The extension's date input, kept but hidden, followed by Astrolabe's calendar-aware field
 * (DateField). A copy is changed, never the extension's own vnode or attrs: a component may hand
 * the same attrs object back on every redraw.
 */
function takeOverDateInput(vnode: any) {
  const attrs = vnode.attrs;
  const hidden = { ...vnode, key: undefined, attrs: { ...attrs, 'data-astrolabe': 'proxied', tabindex: -1, 'aria-hidden': 'true' } };
  const field = m(DateField, {
    type: attrs.type,
    value: attrs.value,
    min: attrs.min,
    max: attrs.max,
    disabled: !!(attrs.disabled || attrs.readonly),
  });

  return (m as any).vnode('[', vnode.key, undefined, [hidden, field], undefined, undefined);
}

/** The full date in the second calendar after core's full time, which is also every relative time's tooltip. */
function secondCalendarInTooltips(lang: string, second: Parameters<typeof localeTag>[1]) {
  const format = new Intl.DateTimeFormat(localeTag(lang, second), { dateStyle: 'long' });

  override(app.translator, 'formatDateTime', function (original: (time: any, id: string) => string, time: any, id: string) {
    const text = original(time, id);
    if (id !== 'core.lib.datetime_formats.fullTime' || !time?.isValid?.()) return text;

    // Isolated, so a right-to-left date and a left-to-right one don't reorder each other.
    return `${text} (⁨${format.format(time.toDate())}⁩)`;
  });
}
