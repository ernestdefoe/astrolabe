<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe;

use DateTimeInterface;
use Error;
use Flarum\Locale\TranslatorInterface;
use Flarum\Settings\SettingsRepositoryInterface;
use Flarum\User\User;
use IntlDateFormatter;
use IntlException;
use NumberFormatter;

/**
 * Dates and numbers formatted on the SERVER in the forum's calendar and numerals: for text other
 * extensions write into posts or emails, which the browser-side hooks never see. Resolve it from the
 * container (`resolve(\ErnestDefoe\Astrolabe\Formatter::class)` behind an `Extend\Conditional`).
 *
 * Without PHP's intl extension it falls back to Gregorian with Latin digits, the same quiet fallback
 * the browser uses when it lacks a calendar.
 */
class Formatter
{
    public function __construct(
        private readonly SettingsRepositoryInterface $settings,
        private readonly TranslatorInterface $translator,
    ) {
    }

    /**
     * The calendar and numerals for `$reader`: their own choice when the forum lets members choose,
     * otherwise the forum's.
     *
     * @return array{calendar: string, numerals: string}
     */
    public function systemFor(?User $reader = null): array
    {
        // The defaults are registered in extend.php; `??` only catches a stored value Systems
        // refuses (one written straight into the database), never a missing one.
        $calendar = Systems::calendar($this->settings->get('ernestdefoe-astrolabe.calendar')) ?? 'gregory';
        $numerals = Systems::numerals($this->settings->get('ernestdefoe-astrolabe.numerals')) ?? 'latn';

        if ($reader !== null && $this->membersMayChoose()) {
            $calendar = Systems::calendar($reader->getPreference('astrolabeCalendar')) ?? $calendar;
            $numerals = Systems::numerals($reader->getPreference('astrolabeNumerals')) ?? $numerals;
        }

        return ['calendar' => $calendar, 'numerals' => $numerals];
    }

    /**
     * A date (and optionally its time) in words, e.g. "۷ آذر ۱۴۰۵" or "7 Azar 1405".
     *
     * The defaults are IntlDateFormatter::LONG (1) and ::NONE (-1) written as numbers: naming the
     * constants would be a fatal error on a server without the intl extension.
     *
     * @param int $dateStyle an IntlDateFormatter style (FULL, LONG, MEDIUM, SHORT)
     * @param int $timeStyle an IntlDateFormatter style, NONE for the date alone
     */
    public function date(DateTimeInterface $date, ?User $reader = null, int $dateStyle = 1, int $timeStyle = -1): string
    {
        $gregorian = $timeStyle === -1 ? $date->format('j F Y') : $date->format('j F Y, H:i');
        if (! class_exists(IntlDateFormatter::class)) {
            return $gregorian;
        }

        $system = $this->systemFor($reader);

        // ICU refuses some forum languages (e.g. "kmr"). PHP 8.4+ throws a ValueError (an Error) when the formatter is made;
        // PHP 8.3 hands back an unconstructed formatter whose format() then throws Error. Either way
        // the date still goes out, in Gregorian.
        try {
            $formatted = IntlDateFormatter::create(
                $this->locale().'@calendar='.$system['calendar'].';numbers='.$system['numerals'],
                $dateStyle,
                $timeStyle,
                $date->getTimezone(),
                $system['calendar'] === 'gregory' ? IntlDateFormatter::GREGORIAN : IntlDateFormatter::TRADITIONAL,
            )?->format($date);
        } catch (IntlException|Error) {
            $formatted = null;
        }

        return is_string($formatted) ? $formatted : $gregorian;
    }

    /**
     * The year of `$date` in the reader's calendar and numerals ("۱۴۰۵", "5787", "R8"), e.g. for
     * "Member since {year}". Since 1.1.0.
     */
    public function year(DateTimeInterface $date, ?User $reader = null): string
    {
        $gregorian = $date->format('Y');
        if (! class_exists(IntlDateFormatter::class)) {
            return $gregorian;
        }

        $system = $this->systemFor($reader);

        // As in date(): a refused language throws (PHP 8.4+) or fails in format() (8.3). Japanese
        // years restart with each era, so the era goes with it.
        try {
            $formatted = IntlDateFormatter::create(
                $this->locale().'@calendar='.$system['calendar'].';numbers='.$system['numerals'],
                IntlDateFormatter::NONE,
                IntlDateFormatter::NONE,
                $date->getTimezone(),
                $system['calendar'] === 'gregory' ? IntlDateFormatter::GREGORIAN : IntlDateFormatter::TRADITIONAL,
                $system['calendar'] === 'japanese' ? 'Gy' : 'y',
            )?->format($date);
        } catch (IntlException|Error) {
            $formatted = null;
        }

        return is_string($formatted) && $formatted !== '' ? $formatted : $gregorian;
    }

    /** A number in the reader's numerals, grouped as the forum's language groups it. */
    public function number(int|float $number, ?User $reader = null): string
    {
        if (! class_exists(NumberFormatter::class)) {
            return (string) $number;
        }

        // As in date(): a refused language throws (PHP 8.4+) or fails in format() (8.3).
        try {
            $formatted = NumberFormatter::create($this->locale().'@numbers='.$this->systemFor($reader)['numerals'], NumberFormatter::DECIMAL)?->format($number);
        } catch (IntlException|Error) {
            $formatted = null;
        }

        return is_string($formatted) ? $formatted : (string) $number;
    }

    /** Saved as '1' / '0'; true until an admin saves it (Extend\Settings default). */
    private function membersMayChoose(): bool
    {
        return in_array($this->settings->get('ernestdefoe-astrolabe.member_choice'), [true, 1, '1'], true);
    }

    private function locale(): string
    {
        return str_replace('-', '_', $this->translator->getLocale());
    }
}
