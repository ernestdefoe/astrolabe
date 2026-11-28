import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installIntl } from '../src/common/hooks.ts';
import { leftToPage, activeLocales } from '../src/common/intlRule.ts';

const day = new Date(2026, 10, 28, 12);
const active = activeLocales('fa', 'fa');

test('the rule: only formatters that left the choice to the page', () => {
  assert.equal(leftToPage(undefined, undefined, active), true);
  assert.equal(leftToPage([], {}, active), true);
  assert.equal(leftToPage('fa', { month: 'long' }, active), true);
  assert.equal(leftToPage('FA', undefined, active), true);
  assert.equal(leftToPage('en-CA', undefined, active), false, 'a hard-coded other locale builds machine strings');
  assert.equal(leftToPage('fa-u-ca-gregory', undefined, active), false, 'an explicit calendar is a choice');
  assert.equal(leftToPage(undefined, { calendar: 'gregory' }, active), false);
  assert.equal(leftToPage(undefined, { numberingSystem: 'latn' }, active), false);
  assert.equal(leftToPage(['en-US', 'fa'], undefined, active), false);
});

test('installed: page-chosen formatters get the calendar and digits, the rest stay as they were', () => {
  const before = {
    enCA: new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(day),
    gregory: new Intl.DateTimeFormat('en-u-ca-gregory', { month: 'long' }).format(day),
  };
  const uninstall = installIntl(globalThis as any, { calendar: 'persian', numberingSystem: 'arabext' }, { numberingSystem: 'arabext' }, active);

  try {
    const page = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    assert.equal(page.resolvedOptions().calendar, 'persian');
    assert.equal(page.resolvedOptions().numberingSystem, 'arabext');
    assert.ok(page instanceof Intl.DateTimeFormat, 'still an Intl.DateTimeFormat');
    assert.equal(typeof (Intl.DateTimeFormat as any).supportedLocalesOf, 'function');
    assert.equal(Intl.DateTimeFormat('fa').resolvedOptions().calendar, 'persian', 'callable without new');

    // Parts stay Gregorian and Latin: they are read by code, not people.
    const parts = Object.fromEntries(page.formatToParts(day).map((p) => [p.type, p.value]));
    assert.equal(parts.year, '2026');

    assert.equal(new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(day), before.enCA);
    assert.equal(new Intl.DateTimeFormat('en-u-ca-gregory', { month: 'long' }).format(day), before.gregory);

    assert.match(day.toLocaleDateString(undefined, { year: 'numeric' }), /۱۴۰۵/);
    assert.match(day.toLocaleDateString('fa'), /۱۴۰۵/);
    assert.equal(day.toLocaleDateString('en-CA'), '2026-11-28');

    assert.equal((1234).toLocaleString(undefined, { useGrouping: false }), '۱۲۳۴');
    assert.equal(new Intl.NumberFormat('fa', { useGrouping: false }).format(42), '۴۲');
    assert.equal(new Intl.NumberFormat('en-US').format(1234), '1,234');
    assert.equal((7).toLocaleString(undefined, { numberingSystem: 'latn' }), '7');
  } finally {
    uninstall();
  }

  assert.equal(new Intl.DateTimeFormat(undefined).resolvedOptions().calendar, 'gregory');
  assert.equal((1234).toLocaleString('en-US'), '1,234');
});

test('numerals only (Gregorian calendar) leaves the calendar alone', () => {
  const uninstall = installIntl(globalThis as any, { numberingSystem: 'arabext' }, { numberingSystem: 'arabext' }, active);
  try {
    const f = new Intl.DateTimeFormat(undefined, { year: 'numeric' });
    assert.equal(f.resolvedOptions().calendar, 'gregory');
    assert.equal(f.format(day), '۲۰۲۶');
  } finally {
    uninstall();
  }
});
