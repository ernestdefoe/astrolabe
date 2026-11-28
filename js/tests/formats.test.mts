import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMachineFormat, expandLocalized, rewriteFormat } from '../src/common/formats.ts';
import { digitizer } from '../src/common/digits.ts';

test('machine formats (ISO and its numeric shapes) stay Gregorian: every one found in our extensions', () => {
  for (const f of [undefined, '', 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm', 'HH:mm', 'YYYY-MM-DDTHH:mm:ss', 'HH:mm:ss']) {
    assert.equal(isMachineFormat(f), true, String(f));
  }
});

test('label formats are converted: every one found in our extensions', () => {
  for (const f of [
    'LL',
    'll',
    'LLL',
    'LLLL',
    'lll',
    'LT',
    'MMM YYYY',
    'MMMM YYYY',
    'MMM',
    'MMMM',
    'YYYY',
    'D',
    'h A',
    'dddd, LL',
    'dddd',
    'ddd',
    'ddd LT',
    'D MMM',
    'D/M/YYYY',
  ]) {
    assert.equal(isMachineFormat(f), false, f);
  }
});

test('localized tokens expand like dayjs localizedFormat', () => {
  const fa = { LT: 'HH:mm', L: 'DD/MM/YYYY', LL: 'D MMMM YYYY', LLL: 'D MMMM YYYY HH:mm', LLLL: 'dddd, D MMMM YYYY HH:mm' };
  assert.equal(expandLocalized('LL', fa), 'D MMMM YYYY');
  assert.equal(expandLocalized('ll', fa), 'D MMM YYYY');
  assert.equal(expandLocalized('LL'), 'MMMM D, YYYY');
  assert.equal(expandLocalized('[LL] LT', fa), '[LL] HH:mm');
});

test('calendar tokens become literals; other tokens and bracketed text are left alone', () => {
  const day = { year: '1405', shortYear: '05', month: 9, monthLong: 'Azar', monthShort: 'Aza', day: 7 };
  assert.equal(rewriteFormat('MMMM D, YYYY', day), '[Azar] [7], [1405]');
  assert.equal(rewriteFormat('dddd DD/MM/YY h:mm A', day), 'dddd [07]/[09]/[05] h:mm A');
  assert.equal(
    rewriteFormat('[Day] Do', day, (n) => n + 'th'),
    '[Day] [7th]'
  );
});

test('digits: Persian, Arabic, Bengali, Devanagari; Latin means nothing to do', () => {
  assert.equal(digitizer('arabext')!('3 days, 2026'), '۳ days, ۲۰۲۶');
  assert.equal(digitizer('arab')!('10'), '١٠');
  assert.equal(digitizer('beng')!('42'), '৪২');
  assert.equal(digitizer('deva')!('7'), '७');
  assert.equal(digitizer('latn'), null);
  assert.equal(digitizer('nonsense'), null);
});
