import app from 'flarum/admin/app';
import install from '../common/install';

export { default as extend } from './extend';
export { default as api } from '../common/api';

// The admin's own dates (Member Desk, Permission Desk, the dashboard) follow the forum too.
app.initializers.add('ernestdefoe-astrolabe', () => install());
