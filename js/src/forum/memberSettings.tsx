import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import FieldSet from 'flarum/common/components/FieldSet';
import Select from 'flarum/common/components/Select';
import extractText from 'flarum/common/utils/extractText';
import type ItemList from 'flarum/common/utils/ItemList';
import type Mithril from 'mithril';
import { calendarOptions, numeralOptions } from '../common/labels';

const t = (key: string) => extractText(app.translator.trans('ernestdefoe-astrolabe.forum.settings.' + key));

/**
 * "Dates and numbers" in the member's settings, when the forum lets members choose: their own
 * calendar and numerals, or the forum's (an empty value). Everything is wired before the first
 * render, so the page reloads to apply a change.
 */
export default function memberSettings() {
  extend('flarum/forum/components/SettingsPage', 'settingsItems', function (this: any, items: ItemList<Mithril.Children>) {
    if (!app.forum.attribute('ernestdefoe-astrolabe.memberChoice') || !this.user) return;

    const user = this.user;
    const prefs = user.preferences() || {};
    const save = (key: string) => (value: string) =>
      user.savePreferences({ [key]: value === 'forum' ? null : value }).then(() => window.location.reload());
    const forumDefault = { forum: t('forum_default') };

    items.add(
      'astrolabe',
      <FieldSet className="Settings-astrolabe" label={t('heading')}>
        <div className="Form-group">
          <label>{t('calendar')}</label>
          <Select
            options={{ ...forumDefault, ...calendarOptions() }}
            value={prefs.astrolabeCalendar || 'forum'}
            onchange={save('astrolabeCalendar')}
          />
        </div>
        <div className="Form-group">
          <label>{t('numerals')}</label>
          <Select
            options={{ ...forumDefault, ...numeralOptions() }}
            value={prefs.astrolabeNumerals || 'forum'}
            onchange={save('astrolabeNumerals')}
          />
        </div>
        <p className="helpText">{t('reload')}</p>
      </FieldSet>,
      -10
    );
  });
}
