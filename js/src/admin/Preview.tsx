import app from 'flarum/admin/app';
import Component from 'flarum/common/Component';
import { usable, localeTag, baseLocale } from '../common/calendarSystem';
import type { CalendarSystem } from '../common/calendarSystem';

export interface PreviewAttrs {
  /** The value chosen in a setting above, saved or not. */
  value: (key: string) => unknown;
}

/**
 * Today, a relative time and a count in the calendar and numerals chosen ABOVE (before saving), and
 * a warning when this browser can't show them and will quietly use Gregorian or Latin digits.
 */
export default class Preview extends Component<PreviewAttrs> {
  view() {
    const wanted = { calendar: this.attrs.value('calendar'), numerals: this.attrs.value('numerals') } as Partial<CalendarSystem>;
    const lang = baseLocale(app.translator.getLocale());
    const shown = usable(lang, wanted);
    const tag = localeTag(lang, shown);
    const now = new Date();
    const fallback = (wanted.calendar && wanted.calendar !== shown.calendar) || (wanted.numerals && wanted.numerals !== shown.numerals);

    return (
      <div className="Form-group AstrolabePreview">
        <label>{app.translator.trans('ernestdefoe-astrolabe.admin.preview')}</label>
        <div className="AstrolabePreview-sample">
          <div>{now.toLocaleDateString(tag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div>{new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }).format(-3, 'day')}</div>
          <div>{new Intl.NumberFormat(tag).format(1234567)}</div>
        </div>
        {fallback ? <p className="helpText">{app.translator.trans('ernestdefoe-astrolabe.admin.fallback')}</p> : null}
      </div>
    );
  }
}
