import type { Digitize } from './digits';
import { patch } from './patch';
import type { Restore } from './patch';

/**
 * Native digits for every number the interface prints, decided by TYPE, not by reading the page.
 *
 * Mithril turns each child into a vnode through `m.vnode.normalize`. A child that is a JavaScript
 * number (`{count}`, `{page}`) is a value the code computed, so it is written in the forum's
 * numerals. Anything a member wrote arrives as a string (titles, names) or as trusted HTML (post
 * bodies and their code blocks) and is passed on untouched, as are all attributes, so a form
 * field's value still edits in its own digits.
 *
 * The same hook hands date inputs to `dateInput` (the calendar-aware picker), unless the input opts
 * out with `data-astrolabe`.
 *
 * Cost, measured on a phone CPU profile (4× throttle): +0.03 ms per redraw of a 20-discussion index.
 */

export type VnodeFactory = ((tag: unknown, key: unknown, attrs: unknown, children: unknown, text: unknown, dom: unknown) => any) & {
  normalize: (node: unknown) => any;
};

export const DATE_TYPES: Record<string, true> = { date: true, 'datetime-local': true };

export function installNormalize(V: VnodeFactory | undefined, digitize: Digitize | null, dateInput: ((vnode: any) => any) | null): Restore | null {
  return patch(
    V,
    'normalize',
    (original: (node: unknown) => any) =>
      function (node: unknown) {
        if (digitize && typeof node === 'number') return (V as VnodeFactory)('#', undefined, undefined, digitize(String(node)), undefined, undefined);

        if (dateInput && node !== null && typeof node === 'object') {
          const vnode = node as { tag?: unknown; attrs?: Record<string, unknown> };
          if (vnode.tag === 'input' && vnode.attrs && DATE_TYPES[vnode.attrs.type as string] && vnode.attrs['data-astrolabe'] === undefined) {
            return dateInput(vnode);
          }
        }

        return original(node);
      }
  );
}
