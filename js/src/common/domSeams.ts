import type { Digitize } from './digits';

/**
 * Numbers that never pass through Mithril, Intl or the translator, so the shared doors in hooks.ts
 * can't reach them. Each is handled where it is drawn, and only on a page with non-Western digits.
 */

/**
 * The CSS counter style that writes list markers in these numerals. Every one is a predefined
 * style; a browser that lacks it drops the declaration and keeps its decimal markers.
 */
export const LIST_STYLES: Record<string, string> = {
  arabext: 'persian',
  arab: 'arabic-indic',
  beng: 'bengali',
  deva: 'devanagari',
};

/**
 * Ordered-list markers ("1." "2." in a post, Scribe's lists): the browser draws them, so they take
 * the forum's numerals from CSS (less/forum.less, keyed on this attribute). Only lists that still
 * use the browser's own decimal markers change: the rule has no specificity, so any list a theme
 * or extension styles (or one with a `type`) keeps its look.
 */
export function listMarkers(root: HTMLElement, numerals: string) {
  if (LIST_STYLES[numerals]) root.setAttribute('data-astrolabe-numerals', numerals);
}

/** PhotoSwipe's image counter ("3 / 12"), which it writes as plain text. fof/photoswipe draws it. */
const COUNTERS = '.pswp__counter';

/**
 * Rewrites the digits of every PhotoSwipe counter while a lightbox is open. PhotoSwipe adds its
 * `.pswp` element straight to <body>, so only <body>'s own children are watched (not the page
 * below them); each open lightbox then gets its own watcher, which goes away with it.
 */
export function photoSwipeCounter(body: HTMLElement, digitize: Digitize): MutationObserver | null {
  if (typeof MutationObserver !== 'function') return null;

  const fix = (root: ParentNode) =>
    root.querySelectorAll(COUNTERS).forEach((counter) => {
      const text = counter.textContent || '';
      const native = digitize(text);
      // Writing the same text again would only wake the watcher for nothing.
      if (native !== text) counter.textContent = native;
    });

  const watch = (lightbox: Element) => {
    fix(lightbox);
    new MutationObserver(() => fix(lightbox)).observe(lightbox, { childList: true, characterData: true, subtree: true });
  };

  const opened = new MutationObserver((records) =>
    records.forEach((record) =>
      record.addedNodes.forEach((node) => {
        if (node instanceof Element && node.classList.contains('pswp')) watch(node);
      })
    )
  );
  opened.observe(body, { childList: true });

  return opened;
}
