<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe;

/**
 * The calendar systems and numeral systems Astrolabe can show, by their Unicode (CLDR) ids: the same
 * ids Intl uses in the browser (`-u-ca-persian-nu-arabext`) and ICU uses in PHP
 * (`@calendar=persian;numbers=arabext`). Anything else is refused on save and ignored on read.
 */
final class Systems
{
    public const CALENDARS = ['gregory', 'persian', 'hebrew', 'islamic-umalqura', 'japanese', 'buddhist'];

    public const NUMERALS = ['latn', 'arabext', 'arab', 'beng', 'deva'];

    /** A known calendar id, or null (a member's "use the forum's"). */
    public static function calendar(mixed $value): ?string
    {
        return is_string($value) && in_array($value, self::CALENDARS, true) ? $value : null;
    }

    /** A known numeral system id, or null. */
    public static function numerals(mixed $value): ?string
    {
        return is_string($value) && in_array($value, self::NUMERALS, true) ? $value : null;
    }
}
