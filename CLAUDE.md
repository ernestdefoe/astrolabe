# Astrolabe (ernestdefoe/astrolabe)

The whole forum in another calendar (Intl `-u-ca-`) and native numerals (`-u-nu-`). Requested by mabioca (ernestdefoe.online d/39, post e2303); thanks line ＠"mabioca"#e2303. Scope + benchmark: Command Center notes `astrolabe-scope-2026-11-28.md`.

## How it works (js/src/common)
- `install.ts`: everything is wired in `app.beforeMount` (initializers run before app.forum exists). Gregorian + Latin = NOTHING installed.
- `dayjsPlugin.ts` + `formats.ts`: label formats get the calendar's Y/M/D as bracketed literals, then digits; machine formats (empty, ISO-shaped numeric with `-`/`:`) untouched. `formatGregorian()` escape hatch.
- `hooks.ts` (ALL replacements of things we don't own, via one guarded `patch()`) + `intlRule.ts`: wraps Intl.DateTimeFormat/NumberFormat + Date/Number toLocale*; injects ONLY when locale is undefined/[]/the forum's exact locale and no calendar/numberingSystem was given. `formatToParts` stays plain (logic code reads parts).
- `hooks.ts` installNormalize: wraps `m.vnode.normalize`: JS numbers → native digits (strings, m.trust, attrs never); date/datetime-local inputs → DateField (hidden original + picker that writes it and dispatches input+change). Benchmarked +0.03 ms per 20-discussion index redraw at 4× CPU (CC gate was <0.5 ms).
- `domSeams.ts`: what no shared door reaches. `ol` markers via `html[data-astrolabe-numerals]` + a `:where()` rule in forum.less (zero specificity: any styled or `type`d list wins; unknown counter style = decimal); FoF PhotoSwipe's `.pswp__counter` via a MutationObserver on <body>'s own children (PhotoSwipe appends `.pswp` there), one subtree observer per open lightbox.
- `seams.ts`: core's reply count (abbreviateNumber builds a string).
- PickerDialog is inline, not a chunk: chunk runtime > the dialog (6.0 KB gz inline vs 6.3 + 1.6 split).

## Contract other extensions read (Calendar 2.10.0)
Forum attributes `ernestdefoe-astrolabe.calendar|numerals|secondCalendar|memberChoice`; preferences `astrolabeCalendar|astrolabeNumerals` (null = forum's); `ext:ernestdefoe/astrolabe/common/api` (`active()`, `tag()`, `number()`, `DateField`); PHP `ErnestDefoe\Astrolabe\Formatter`.

## Tests
- JS: `cd js && npm test` (node --test, strip-types; tests/*.test.mts; resolve.mjs adds `.ts`).
- PHP: MySQL, confirmed: `DB_DRIVER=mysql DB_HOST=127.0.0.1 DB_DATABASE=astrolabe_test DB_USERNAME=root DB_PREFIX=ast_ (empty password) composer test:setup` then `composer test` with the same env.
- Local forum: https://astrolabedev.test (~/Herd/astrolabedev, prefix as_, admin creds ~/Herd/astrolabedev-admin.txt, API key ~/Herd/astrolabedev-apikey.txt). Path repos for astrolabe, garage, dossier, giveaways, syllabus, calendar.

## Traps
- ICU's Persian pattern with a weekday reads "۱۴۰۵ آذر ۷, شنبه": the picker label has no weekday.
- Out-of-range picker days are aria-disabled, not disabled (a disabled button drops focus out of the dialog; Escape then did nothing).
- bidi() overwrites onchange AND oninput on text-like inputs.
