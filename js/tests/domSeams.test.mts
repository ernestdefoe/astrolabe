import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listMarkers, photoSwipeCounter, LIST_STYLES } from '../src/common/domSeams.ts';
import { digitizer } from '../src/common/digits.ts';

/** Just enough of MutationObserver to drive the watchers by hand. */
class FakeObserver {
  static all: FakeObserver[] = [];
  target: unknown = null;
  options: MutationObserverInit | null = null;
  callback: (records: any[]) => void;
  constructor(callback: (records: any[]) => void) {
    this.callback = callback;
    FakeObserver.all.push(this);
  }
  observe(target: unknown, options: MutationObserverInit) {
    this.target = target;
    this.options = options;
  }
  disconnect() {}
}

class FakeElement {
  attributes: Record<string, string> = {};
  classList: { contains: (name: string) => boolean };
  classes: string[];
  counters: { textContent: string }[];
  constructor(classes: string[] = [], counters: { textContent: string }[] = []) {
    this.classes = classes;
    this.counters = counters;
    this.classList = { contains: (name) => this.classes.includes(name) };
  }
  setAttribute(name: string, value: string) {
    this.attributes[name] = value;
  }
  querySelectorAll() {
    return this.counters;
  }
}

test('list markers: the attribute is set only for numerals that have a CSS counter style', () => {
  const root = new FakeElement();
  listMarkers(root as any, 'latn');
  assert.deepEqual(root.attributes, {});

  for (const numerals of Object.keys(LIST_STYLES)) {
    const el = new FakeElement();
    listMarkers(el as any, numerals);
    assert.equal(el.attributes['data-astrolabe-numerals'], numerals);
  }
});

test("PhotoSwipe's counter is rewritten when a lightbox opens and each time it changes", () => {
  const saved = (globalThis as any).MutationObserver;
  const savedElement = (globalThis as any).Element;
  (globalThis as any).MutationObserver = FakeObserver;
  (globalThis as any).Element = FakeElement;
  FakeObserver.all = [];

  try {
    const body = new FakeElement();
    photoSwipeCounter(body as any, digitizer('arabext')!);

    const [opened] = FakeObserver.all;
    assert.equal(opened.target, body);
    assert.deepEqual(opened.options, { childList: true }, "only <body>'s own children: the page below is never watched");

    const counter = { textContent: '3 / 12' };
    const lightbox = new FakeElement(['pswp'], [counter]);
    opened.callback([{ addedNodes: [new FakeElement(['Modal']), lightbox] }]);
    assert.equal(counter.textContent, '۳ / ۱۲');
    assert.equal(FakeObserver.all.length, 2, 'one watcher for the open lightbox, none for other nodes');

    counter.textContent = '4 / 12';
    FakeObserver.all[1].callback([]);
    assert.equal(counter.textContent, '۴ / ۱۲');
  } finally {
    (globalThis as any).MutationObserver = saved;
    (globalThis as any).Element = savedElement;
  }
});
