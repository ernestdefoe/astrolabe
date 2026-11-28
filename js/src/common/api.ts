import { active, mainTag } from './system';
import { number } from './install';
import DateField from './components/DateField';

/**
 * What other extensions can use (window.flarum.reg: `ext:ernestdefoe/astrolabe/common/api`, or
 * `app.astrolabe` once the page is up). Most need nothing: dates, relative times, counts and date
 * inputs are already covered. These are for code that builds its own strings.
 */
export default {
  /** The calendar, numerals and second calendar this page shows, and the forum's language. */
  active,
  /** The Intl locale tag for this page's calendar and numerals. */
  tag: mainTag,
  /** A number (or a string of digits) in this page's numerals. */
  number,
  /** The calendar-aware date field, for a custom form: `m(DateField, { type: 'date' })` beside a hidden input. */
  DateField,
};
