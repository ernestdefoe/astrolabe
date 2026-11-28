/**
 * The one place Astrolabe replaces something it doesn't own.
 *
 * Why it replaces anything at all: dates and numbers reach the page through a handful of shared
 * doors (Intl and the toLocale* methods, Flarum's one dayjs, Mithril's normalize). Wrapping those
 * doors covers core and every extension at once; the alternative was a seam in each of ~80
 * extensions. Each wrapper changes only what the page left to the forum (see intlRule.ts,
 * formats.ts, normalize.ts) and otherwise calls the original unchanged. On a Gregorian forum
 * with Western digits nothing is wrapped (install.ts).
 *
 * A target whose member is not a function (a future Intl or Mithril shaped differently) is left
 * alone: the page then simply shows Gregorian dates and Western digits, it never breaks.
 */

export type Restore = () => void;

/** Replaces `target[key]` with `wrap(original)`; returns how to put the original back, or null when it can't. */
export function patch(target: object | null | undefined, key: string, wrap: (original: any) => unknown): Restore | null {
  const host = target as Record<string, unknown> | null | undefined;
  const original = host?.[key];
  if (!host || typeof original !== 'function') return null;

  host[key] = wrap(original);

  return () => {
    host[key] = original;
  };
}

/** Undoes several patches, last first. */
export const restoreAll =
  (restores: (Restore | null)[]): Restore =>
  () =>
    [...restores].reverse().forEach((restore) => restore?.());
