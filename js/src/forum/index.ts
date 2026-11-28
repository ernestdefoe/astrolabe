import app from 'flarum/forum/app';
import install from '../common/install';
import coreSeams from '../common/seams';
import memberSettings from './memberSettings';

export { default as extend } from './extend';
export { default as api } from '../common/api';

app.initializers.add('ernestdefoe-astrolabe', () => {
  install();
  coreSeams();
  memberSettings();
});
