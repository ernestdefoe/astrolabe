<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe;

use DateTimeInterface;
use Flarum\Locale\TranslatorInterface;
use Flarum\Settings\SettingsRepositoryInterface;
use Flarum\User\User;
use IntlDateFormatter;
use IntlException;
use NumberFormatter;
use ValueError;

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
        // ICU refuses some forum languages (e.g. "kmr"): PHP 8.4+ throws, 8.3 returns null from
        // create() (the constructor would leave an unusable object). Either way the date still goes
        // out, in Gregorian.
        try {
            $formatter = IntlDateFormatter::create(
                $this->locale().'@calendar='.$system['calendar'].';numbers='.$system['numerals'],
                $dateStyle,
                $timeStyle,
                $date->getTimezone(),
                $system['calendar'] === 'gregory' ? IntlDateFormatter::GREGORIAN : IntlDateFormatter::TRADITIONAL,
            );
        } catch (ValueError|IntlException) {
            $formatter = null;
        }
        if ($formatter === null) {
            return $gregorian;
        }
        $formatted = $formatter->format($date);

        return is_string($formatted) ? $formatted : $gregorian;
    }

    /** A number in the reader's numerals, grouped as the forum's language groups it. */
    public function number(int|float $number, ?User $reader = null): string
    {
        if (! class_exists(NumberFormatter::class)) {
            return (string) $number;
        }

        // As in date(): a refused language throws (PHP 8.4+) or gives null (8.3); Western digits then.
        try {
            $formatter = NumberFormatter::create($this->locale().'@numbers='.$this->systemFor($reader)['numerals'], NumberFormatter::DECIMAL);
        } catch (ValueError|IntlException) {
            $formatter = null;
        }
        if ($formatter === null) {
            return (string) $number;
        }
        $formatted = $formatter->format($number);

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
