import app from 'flarum/admin/app';
import Component from 'flarum/common/Component';
import Alert from 'flarum/common/components/Alert';
import isExtensionEnabled from 'flarum/admin/utils/isExtensionEnabled';

/** A neutral note when mabioca/jalali-calendar is also enabled: both would change the same dates. */
export default class Notice extends Component {
  view() {
    if (!isExtensionEnabled('mabioca-jalali-calendar')) return null;

    return (
      <div className="Form-group">
        <Alert type="warning" dismissible={false}>
          {app.translator.trans('ernestdefoe-astrolabe.admin.jalali_calendar_notice')}
        </Alert>
      </div>
    );
  }
}
