import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digitizeParts } from '../src/common/translations.ts';
import { digitizer } from '../src/common/digits.ts';

const fa = digitizer('arabext')!;

test('number parameters in a translation get the digits; text parameters never do', () => {
  // What the translator returns for "{count} min by {name}" with count 45 and a member's name.
  const parts = [45, ' min by ', 'Release 2.0 team', { tag: 'b' }];
  assert.deepEqual(digitizeParts(parts, fa), ['۴۵', ' min by ', 'Release 2.0 team', { tag: 'b' }]);
});

test('a plain string result (a missing translation key) is passed through', () => {
  assert.equal(digitizeParts('ernestdefoe-x.forum.missing', fa), 'ernestdefoe-x.forum.missing');
});
