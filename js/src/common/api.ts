import { active, mainTag } from './system';
import { number, format } from './install';
import DateField from './components/DateField';

/**
 * What other extensions can use: `import api from 'ext:ernestdefoe/astrolabe/common/api'` (or
 * `flarum.reg.get('ernestdefoe-astrolabe', 'common/api')`). Most need nothing: dates, relative times, counts and date
 * inputs are already covered. These are for code that builds its own strings.
 */
export default {
  /** The calendar, numerals and second calendar this page shows, and the forum's language. */
  active,
  /** The Intl locale tag for this page's calendar and numerals. */
  tag: mainTag,
  /** A number (or a string of digits) in this page's numerals: digits only, separators untouched. */
  number,
  /**
   * A number the way the page's language writes it, in its digits (decimal and group separators
   * included), or null on a page with Western digits, where the caller keeps its own formatting:
   * `api.format(4.5, { maximumFractionDigits: 1 }) ?? (4.5).toFixed(1)`. Since 1.1.0.
   */
  format,
  /** The calendar-aware date field, for a custom form: `m(DateField, { type: 'date' })` beside a hidden input. */
  DateField,
};
