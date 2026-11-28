import Component from 'flarum/common/Component';
import type Mithril from 'mithril';
import extractText from 'flarum/common/utils/extractText';
import app from 'flarum/common/app';
import { active, mainTag } from '../system';
import PickerDialog from './PickerDialog';

export interface DateFieldAttrs {
  type: 'date' | 'datetime-local';
  /** The value the extension gave its input, used until the real input exists. */
  value?: unknown;
  min?: unknown;
  max?: unknown;
  disabled?: boolean;
}

const t = (key: string) => extractText(app.translator.trans('ernestdefoe-astrolabe.lib.picker.' + key));
const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD…" → local midnight of that day, or null. */
export function parseDay(value: unknown): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof value === 'string' ? value : '');

  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * What sits beside a date input that Astrolabe took over (hooks.ts, installNormalize): a button showing the date
 * in the forum's calendar that opens a month grid of that calendar (PickerDialog), and a time field
 * for date-and-time inputs. (The grid is not a lazy chunk: webpack's chunk loader alone is bigger than
 * it, measured 6.0 KB gzipped inline against 6.3 KB + 1.6 KB split.)
 *
 * The extension's own <input> stays in the page, hidden, with every attribute it gave it. A pick
 * writes the Gregorian ISO value into THAT input and fires real `input` and `change` events, so the
 * extension's handlers, `bidi` streams, validation and form posts work exactly as before.
 */
export default class DateField extends Component<DateFieldAttrs> {
  open = false;

  input(): HTMLInputElement | null {
    const previous = this.element?.previousElementSibling;

    return previous instanceof HTMLInputElement ? previous : null;
  }

  value(): string {
    const input = this.input();

    return input ? input.value : typeof this.attrs.value === 'string' ? this.attrs.value : '';
  }

  oncreate(vnode: Mithril.VnodeDOM<DateFieldAttrs, this>) {
    super.oncreate(vnode);
    // A <label for> pointing at the hidden input brings focus here instead.
    this.input()?.addEventListener('focus', this.forwardFocus);
  }

  onremove(vnode: Mithril.VnodeDOM<DateFieldAttrs, this>) {
    super.onremove(vnode);
    this.input()?.removeEventListener('focus', this.forwardFocus);
  }

  forwardFocus = () => (this.element.querySelector('.AstrolabeDate-button') as HTMLElement | null)?.focus();

  view() {
    const a = this.attrs;
    const value = this.value();
    const day = parseDay(value);
    // No weekday: with one, ICU's Persian pattern reads "۱۴۰۵ آذر ۷, شنبه" (year first, Latin comma).
    const label = day ? day.toLocaleDateString(mainTag(), { day: 'numeric', month: 'long', year: 'numeric' }) : t('empty');

    return (
      <div className="AstrolabeDate">
        <button
          type="button"
          className="FormControl AstrolabeDate-button"
          disabled={!!a.disabled}
          aria-haspopup="dialog"
          aria-expanded={this.open ? 'true' : 'false'}
          onclick={() => this.toggle()}
        >
          {label}
        </button>
        {a.type === 'datetime-local' ? (
          <input
            type="time"
            className="FormControl AstrolabeDate-time"
            data-astrolabe="native"
            aria-label={t('time')}
            value={value.slice(11, 16)}
            disabled={!day || !!a.disabled}
            oninput={(e: InputEvent) => {
              if (day) this.set(isoDay(day) + 'T' + ((e.target as HTMLInputElement).value || '00:00'));
            }}
          />
        ) : null}
        {this.open ? (
          <PickerDialog
            day={day}
            min={parseDay(a.min)}
            max={parseDay(a.max)}
            label={label}
            system={active()}
            onpick={(d: Date | null) => this.pick(d)}
            onclose={() => this.close()}
          />
        ) : null}
      </div>
    );
  }

  toggle() {
    if (this.open) return this.close();

    this.open = true;
  }

  close() {
    this.open = false;
    (this.element.querySelector('.AstrolabeDate-button') as HTMLElement | null)?.focus();
  }

  pick(d: Date | null) {
    this.close();
    if (!d) return this.set('');

    if (this.attrs.type === 'date') return this.set(isoDay(d));

    const time = this.value().slice(11, 16) || '00:00';
    this.set(isoDay(d) + 'T' + time);
  }

  /** Writes the extension's own input and tells it, as typing in it would. */
  set(value: string) {
    const input = this.input();
    if (!input) return;

    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
