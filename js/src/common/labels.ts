import app from 'flarum/common/app';
import extractText from 'flarum/common/utils/extractText';
import { CALENDARS, NUMERALS } from './calendarSystem';

const t = (key: string) => extractText(app.translator.trans('ernestdefoe-astrolabe.lib.' + key));

/** Select options for the calendars and numerals, keyed by their (string) ids. */
export const calendarOptions = (): Record<string, string> => Object.fromEntries(CALENDARS.map((id) => [id, t(`calendars.${id}`)]));
export const numeralOptions = (): Record<string, string> => Object.fromEntries(NUMERALS.map((id) => [id, t(`numerals.${id}`)]));
