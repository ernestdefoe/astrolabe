import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { installNormalize } from '../src/common/normalize.ts';
import { digitizer } from '../src/common/digits.ts';

const require = createRequire(import.meta.url);
const m = require('mithril/hyperscript');
const Vnode = require('mithril/render/vnode');
m.trust = require('mithril/render/trust');

const text = (vnode: any) => vnode.children ?? vnode.text;

test('numbers the code prints get the digits; text, trusted HTML and attributes never do', () => {
  const uninstall = installNormalize(Vnode, digitizer('arabext'), null)!;
  try {
    const tree = m('div', [
      m('span.count', 12),
      m('span.title', 'Version 2.0 released in 2026'),
      m('span.mixed', ['Posts: ', 3]),
      m.trust('<p>Port 8080</p><pre><code>let x = 42;</code></pre>'),
      m('input', { value: 1234, type: 'number' }),
    ]);
    const [count, title, mixed, trusted, input] = tree.children;

    assert.equal(text(count.children[0]), '۱۲');
    assert.equal(text(title.children[0]), 'Version 2.0 released in 2026', "a string is someone's text: untouched");
    assert.equal(text(mixed.children[0]), 'Posts: ');
    assert.equal(text(mixed.children[1]), '۳');
    assert.equal(trusted.tag, '<');
    assert.equal(trusted.children, '<p>Port 8080</p><pre><code>let x = 42;</code></pre>', 'post bodies and code: byte-identical');
    assert.equal(input.attrs.value, 1234, 'a form value keeps its own digits');
  } finally {
    uninstall();
  }

  assert.equal(text(m('span', 12).children[0]), '12', 'uninstalled: back to normal');
});

test('date inputs go to the picker unless they opt out', () => {
  const seen: any[] = [];
  const uninstall = installNormalize(Vnode, null, (vnode) => {
    seen.push(vnode.attrs.type);
    return Vnode('[', undefined, undefined, [], undefined, undefined);
  })!;
  try {
    m('form', [
      m('input', { type: 'date' }),
      m('input', { type: 'datetime-local' }),
      m('input', { type: 'time' }),
      m('input', { type: 'text', value: 7 }),
      m('input', { type: 'date', 'data-astrolabe': 'native' }),
    ]);
    assert.deepEqual(seen, ['date', 'datetime-local']);
    assert.equal(text(m('b', 5).children[0]), '5', 'no digits wanted: numbers unchanged');
  } finally {
    uninstall();
  }
});

test('a Mithril without normalize is left alone (nothing installed, nothing thrown)', () => {
  assert.equal(installNormalize(undefined, digitizer('arabext'), null), null);
  assert.equal(installNormalize({} as any, digitizer('arabext'), null), null);
});
