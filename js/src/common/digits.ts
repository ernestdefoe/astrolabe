/**
 * Western digits → another numbering system's digits, for strings WE produced from a number or a
 * date (a relative time, a count). Never applied to anything a member wrote.
 */

/** The code point of each numbering system's zero; its digits follow in order. */
const ZERO: Record<string, number> = { arabext: 0x06f0, arab: 0x0660, beng: 0x09e6, deva: 0x0966 };

export type Digitize = (text: string) => string;

/** A converter for `numerals`, or null for Latin (and anything unknown): nothing to do. */
export function digitizer(numerals: string): Digitize | null {
  const zero = ZERO[numerals];
  if (zero === undefined) return null;

  const table = Array.from({ length: 10 }, (_, i) => String.fromCharCode(zero + i));

  return (text) => text.replace(/[0-9]/g, (d) => table[d.charCodeAt(0) - 48]);
}
