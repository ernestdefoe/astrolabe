import { test } from 'node:test';
import assert from 'node:assert/strict';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import localizedFormat from 'dayjs/plugin/localizedFormat.js';
import { astrolabePlugin } from '../src/common/dayjsPlugin.ts';
import { calendarDayOf } from '../src/common/calendarDay.ts';
import { digitizer } from '../src/common/digits.ts';

// Core's own setup, then Astrolabe on top, as on a forum.
dayjs.extend(relativeTime);
dayjs.extend(localizedFormat);
dayjs.extend(astrolabePlugin({ dayOf: calendarDayOf('en', 'persian'), digitize: digitizer('arabext') }) as any);

const nov28 = dayjs('2026-11-28T14:05:00');

test('labels are named in the Persian calendar with Persian digits', () => {
  // 28 November 2026 = 7 Azar 1405.
  assert.equal(nov28.format('LL'), 'Azar ۷, ۱۴۰۵');
  assert.equal(nov28.format('MMM YYYY'), 'Azar ۱۴۰۵');
  assert.equal(nov28.format('D'), '۷');
  assert.equal(nov28.format('dddd, LL'), 'Saturday, Azar ۷, ۱۴۰۵');
  assert.equal(nov28.format('LT'), '۲:۰۵ PM');
});

test('machine formats and ISO are exactly what dayjs gives without Astrolabe', () => {
  assert.equal(nov28.format('YYYY-MM-DD'), '2026-11-28');
  assert.equal(nov28.format('YYYY-MM-DDTHH:mm'), '2026-11-28T14:05');
  assert.equal(nov28.format('HH:mm'), '14:05');
  assert.match(nov28.format(), /^2026-11-28T14:05:00[+-]\d\d:\d\d$/);
  assert.equal((nov28 as any).formatGregorian('LL'), 'November 28, 2026');
});

test('relative times get the digits', () => {
  assert.equal(dayjs().subtract(3, 'day').fromNow(), '۳ days ago');
  assert.equal(dayjs().subtract(25, 'minute').fromNow(), '۲۵ minutes ago');
});

test('an invalid date is left to dayjs', () => {
  assert.equal(dayjs('nope').format('LL'), 'Invalid Date');
});

test('Hebrew and Hijri month names, Japanese eras', () => {
  const day = new Date(2026, 10, 28, 12);
  const hebrew = calendarDayOf('en', 'hebrew')(day);
  assert.equal(hebrew.monthLong, 'Kislev');
  assert.equal(hebrew.year, '5787');
  const hijri = calendarDayOf('en', 'islamic-umalqura')(day);
  assert.equal(hijri.year, '1448');
  assert.equal(calendarDayOf('fa', 'persian')(day).monthLong, 'آذر');
  assert.match(calendarDayOf('en', 'japanese')(day).year, /Reiwa/);
});
