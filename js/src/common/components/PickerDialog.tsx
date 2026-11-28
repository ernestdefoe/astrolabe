import Component from 'flarum/common/Component';
import type Mithril from 'mithril';
import extractText from 'flarum/common/utils/extractText';
import app from 'flarum/common/app';
import { monthMatrix, monthStart, addMonths, sameMonth, dayParts, localeTag } from '../calendarSystem';
import type { Active } from '../system';
import { weekStart } from '../system';

export interface PickerDialogAttrs {
  day: Date | null;
  min: Date | null;
  max: Date | null;
  /** The field's current text, for the dialog's accessible name. */
  label: string;
  system: Active;
  onpick: (day: Date | null) => void;
  onclose: () => void;
}

const t = (key: string) => extractText(app.translator.trans('ernestdefoe-astrolabe.lib.picker.' + key));
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * A month grid in the forum's calendar (Calendar's picker, generalised). Arrow keys move by day and
 * week, Page Up / Page Down by month of that calendar, Home / End to the week's ends, Enter picks,
 * Escape closes; every day is announced in the same calendar. Days outside the input's min/max
 * can't be picked.
 */
export default class PickerDialog extends Component<PickerDialogAttrs> {
  focused: Date = midnight(new Date());
  names: { day: Intl.DateTimeFormat; month: Intl.DateTimeFormat; number: Intl.DateTimeFormat; weekday: Intl.DateTimeFormat } | null = null;
  outside = (e: MouseEvent) => {
    if (!this.element.parentElement?.contains(e.target as Node)) {
      this.attrs.onclose();
      m.redraw();
    }
  };

  oninit(vnode: Mithril.Vnode<PickerDialogAttrs, this>) {
    super.oninit(vnode);
    this.focused = midnight(this.attrs.day || new Date());

    const tag = localeTag(this.attrs.system.lang, this.attrs.system.main);
    this.names = {
      day: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      month: new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric' }),
      number: new Intl.DateTimeFormat(tag, { day: 'numeric' }),
      weekday: new Intl.DateTimeFormat(tag, { weekday: 'narrow' }),
    };
  }

  oncreate(vnode: Mithril.VnodeDOM<PickerDialogAttrs, this>) {
    super.oncreate(vnode);
    document.addEventListener('mousedown', this.outside);
    (this.element.querySelector('[data-focused]') as HTMLElement | null)?.focus();
  }

  onremove(vnode: Mithril.VnodeDOM<PickerDialogAttrs, this>) {
    super.onremove(vnode);
    document.removeEventListener('mousedown', this.outside);
  }

  onupdate() {
    // Keyboard focus follows the focused day after each move.
    const el = this.element.querySelector('[data-focused]') as HTMLElement | null;
    if (el && this.element.contains(document.activeElement) && document.activeElement !== el) el.focus();
  }

  calendar() {
    return this.attrs.system.main.calendar;
  }

  view() {
    const start = weekStart(this.attrs.system.lang);
    const cells = monthMatrix(this.focused, this.calendar(), start);
    const month = monthStart(this.focused, this.calendar());
    const rows = Array.from({ length: 6 }, (_, r) => cells.slice(r * 7, r * 7 + 7));

    return (
      <div className="AstrolabeDate-dialog" role="dialog" aria-label={this.attrs.label} onkeydown={(e: KeyboardEvent) => this.escape(e)}>
        <div className="AstrolabeDate-head">
          <button type="button" className="Button Button--icon Button--link" aria-label={t('previous')} onclick={() => this.moveMonth(-1)}>
            <i className="fas fa-chevron-left" aria-hidden="true" />
          </button>
          <span className="AstrolabeDate-month" aria-live="polite">
            {this.names!.month.format(month)}
          </span>
          <button type="button" className="Button Button--icon Button--link" aria-label={t('next')} onclick={() => this.moveMonth(1)}>
            <i className="fas fa-chevron-right" aria-hidden="true" />
          </button>
        </div>
        <table className="AstrolabeDate-grid" role="grid" onkeydown={(e: KeyboardEvent) => this.key(e, start)}>
          <thead>
            <tr>
              {rows[0].map((d) => (
                <th scope="col">{this.names!.weekday.format(d)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr>{row.map((d) => this.cell(d, month))}</tr>
            ))}
          </tbody>
        </table>
        {this.attrs.day ? (
          <button type="button" className="Button Button--link AstrolabeDate-clear" onclick={() => this.attrs.onpick(null)}>
            {t('clear')}
          </button>
        ) : null}
      </div>
    );
  }

  allowed(d: Date): boolean {
    const { min, max } = this.attrs;

    return !(min && d < min) && !(max && d > max);
  }

  cell(d: Date, month: Date) {
    const focused = sameDay(d, this.focused);
    const selected = !!this.attrs.day && sameDay(d, this.attrs.day);
    const allowed = this.allowed(d);
    const classes = ['AstrolabeDate-day'];
    if (!sameMonth(d, month, this.calendar())) classes.push('is-out');
    if (sameDay(d, new Date())) classes.push('is-today');
    if (selected) classes.push('is-selected');
    if (!allowed) classes.push('is-disabled');

    // aria-disabled, not disabled: the keyboard may still move onto a day outside min/max (a disabled
    // button can't hold focus, which would drop it out of the picker); it just can't be picked.
    return (
      <td role="gridcell" aria-selected={selected ? 'true' : 'false'}>
        <button
          type="button"
          className={classes.join(' ')}
          tabindex={focused ? 0 : -1}
          data-focused={focused ? 'true' : undefined}
          aria-disabled={allowed ? undefined : 'true'}
          aria-label={this.names!.day.format(d)}
          onclick={() => {
            if (allowed) this.attrs.onpick(d);
          }}
        >
          {this.names!.number.format(d)}
        </button>
      </td>
    );
  }

  key(e: KeyboardEvent, start: number) {
    const rtl = getComputedStyle(this.element).direction === 'rtl';
    const offset = (this.focused.getDay() - start + 7) % 7;
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(this.focused, rtl ? 1 : -1),
      ArrowRight: () => addDays(this.focused, rtl ? -1 : 1),
      ArrowUp: () => addDays(this.focused, -7),
      ArrowDown: () => addDays(this.focused, 7),
      PageUp: () => this.sameDayIn(-1),
      PageDown: () => this.sameDayIn(1),
      Home: () => addDays(this.focused, -offset),
      End: () => addDays(this.focused, 6 - offset),
    };

    if (moves[e.key]) {
      e.preventDefault();
      this.focused = moves[e.key]();
    } else if ((e.key === 'Enter' || e.key === ' ') && this.allowed(this.focused)) {
      e.preventDefault();
      this.attrs.onpick(this.focused);
    }
  }

  /** Escape closes the picker from anywhere in it, back on its button; a modal underneath stays open. */
  escape(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;

    e.preventDefault();
    e.stopPropagation();
    this.attrs.onclose();
  }

  /** The same day number `delta` months away in this calendar, or that month's last day. */
  sameDayIn(delta: number): Date {
    const calendar = this.calendar();
    const target = addMonths(this.focused, delta, calendar);
    const candidate = addDays(target, dayParts(this.focused, calendar).day - 1);

    return sameMonth(candidate, target, calendar) ? candidate : addDays(addMonths(target, 1, calendar), -1);
  }

  moveMonth(delta: number) {
    this.focused = this.sameDayIn(delta);
  }
}
