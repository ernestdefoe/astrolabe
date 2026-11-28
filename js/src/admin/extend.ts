import app from 'flarum/admin/app';
import Extend from 'flarum/common/extenders';
import extractText from 'flarum/common/utils/extractText';
import type ExtensionPage from 'flarum/admin/components/ExtensionPage';
import { calendarOptions, numeralOptions } from '../common/labels';
import Preview from './Preview';
import Notice from './Notice';

const t = (key: string) => extractText(app.translator.trans('ernestdefoe-astrolabe.admin.' + key));

export default [
  new Extend.Admin()
    .customSetting(() => m(Notice), 110)
    .setting(
      () => ({
        setting: 'ernestdefoe-astrolabe.calendar',
        type: 'select',
        label: t('calendar'),
        help: t('calendar_help'),
        options: calendarOptions(),
      }),
      100
    )
    .setting(
      () => ({
        setting: 'ernestdefoe-astrolabe.numerals',
        type: 'select',
        label: t('numerals'),
        help: t('numerals_help'),
        options: numeralOptions(),
      }),
      90
    )
    .setting(
      () => ({
        setting: 'ernestdefoe-astrolabe.second_calendar',
        type: 'select',
        label: t('second_calendar'),
        help: t('second_calendar_help'),
        options: { none: t('second_none'), ...calendarOptions() },
      }),
      80
    )
    .setting(
      () => ({ setting: 'ernestdefoe-astrolabe.member_choice', type: 'boolean', label: t('member_choice'), help: t('member_choice_help') }),
      70
    )
    // Core calls a custom setting with the settings page as `this`: its streams hold the values
    // chosen above, saved or not, so the preview follows the selects as they change.
    .customSetting(function (this: ExtensionPage) {
      return m(Preview, { value: (key: string) => this.setting('ernestdefoe-astrolabe.' + key)() });
    }, 60),
];
