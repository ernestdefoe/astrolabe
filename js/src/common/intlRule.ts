/**
 * When a date or number formatter may be given the forum's calendar and numerals.
 *
 * Only when the caller left the choice to the page: no locale, `[]`, or exactly the forum's own
 * locale, and no calendar or numbering system of its own. A hard-coded other locale is how code
 * builds machine strings ('en-CA' → "2026-11-28", 'en-US' + timeZoneName) and an explicit
 * `-u-ca-`/`-u-nu-` is a deliberate choice (Calendar's month maths uses `en-u-ca-gregory`): both are
 * left exactly as they are.
 */

const tag = (locale: string) => locale.replace(/_/g, '-').toLowerCase();

export function leftToPage(locales: unknown, options: unknown, active: readonly string[]): boolean {
  if (options && typeof options === 'object' && ('calendar' in options || 'numberingSystem' in options)) {
    const o = options as { calendar?: unknown; numberingSystem?: unknown };
    if (o.calendar !== undefined || o.numberingSystem !== undefined) return false;
  }

  if (locales === undefined || locales === null) return true;

  const list = Array.isArray(locales) ? locales : [locales];
  if (list.length === 0) return true;

  const first = list[0];
  if (typeof first !== 'string' || first.includes('-u-')) return false;

  return active.includes(tag(first));
}

/** The forum's locale(s) as leftToPage compares them: "pt_BR" and "pt-BR" both → "pt-br". */
export function activeLocales(...locales: unknown[]): string[] {
  return locales.filter((l): l is string => typeof l === 'string' && l !== '').map(tag);
}
