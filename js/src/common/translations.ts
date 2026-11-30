import type { Digitize } from './digits';

/**
 * A translation's parts with its NUMBER parameters in the page's digits.
 *
 * Flarum's translator hands a simple `{count}` back as the raw value, which Mithril shows through
 * normalize (already converted) but extractText turns into Western digits: "{count} min" in a
 * label, a tooltip or a title. Only parameters the code passed as numbers are converted; text
 * (names, titles, anything a member wrote) arrives as strings and is left alone.
 */
export function digitizeParts(parts: unknown, digitize: Digitize): unknown {
  return Array.isArray(parts) ? parts.map((part) => (typeof part === 'number' ? digitize(String(part)) : part)) : parts;
}
