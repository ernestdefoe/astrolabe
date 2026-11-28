<?php

declare(strict_types=1);

/*
 * Astrolabe: the whole forum in another calendar and in native numerals.
 *
 * The server only stores and validates the choice. Everything is shown in the browser (js/src/common),
 * and Formatter covers the few dates the server itself writes. Stored dates never change: they stay
 * Gregorian/UTC.
 *
 * 🚨 String literals only below, never one of our class constants read at load time: it would
 * autoload during boot and fatal every request while a deploy swaps composer's autoload map.
 */

use ErnestDefoe\Astrolabe\Listener\ValidateSettings;
use ErnestDefoe\Astrolabe\Systems;
use Flarum\Extend;
use Flarum\Settings\Event\Saving;

return [
    (new Extend\Frontend('forum'))
        ->js(__DIR__.'/js/dist/forum.js')
        ->css(__DIR__.'/less/forum.less'),

    (new Extend\Frontend('admin'))
        ->js(__DIR__.'/js/dist/admin.js')
        ->css(__DIR__.'/less/forum.less'),

    new Extend\Locales(__DIR__.'/locale'),

    (new Extend\Settings())
        ->default('ernestdefoe-astrolabe.calendar', 'gregory')
        ->default('ernestdefoe-astrolabe.numerals', 'latn')
        ->default('ernestdefoe-astrolabe.second_calendar', 'none')
        ->default('ernestdefoe-astrolabe.member_choice', true)
        ->serializeToForum('ernestdefoe-astrolabe.calendar', 'ernestdefoe-astrolabe.calendar')
        ->serializeToForum('ernestdefoe-astrolabe.numerals', 'ernestdefoe-astrolabe.numerals')
        ->serializeToForum('ernestdefoe-astrolabe.secondCalendar', 'ernestdefoe-astrolabe.second_calendar')
        ->serializeToForum('ernestdefoe-astrolabe.memberChoice', 'ernestdefoe-astrolabe.member_choice', 'boolval'),

    (new Extend\Event())
        ->listen(Saving::class, ValidateSettings::class),

    // A member's own choice; null (the default) means "the forum's".
    (new Extend\User())
        ->registerPreference('astrolabeCalendar', static fn (mixed $value): ?string => Systems::calendar($value), null)
        ->registerPreference('astrolabeNumerals', static fn (mixed $value): ?string => Systems::numerals($value), null),
];
