<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe\Listener;

use ErnestDefoe\Astrolabe\Systems;
use Flarum\Foundation\ValidationException;
use Flarum\Settings\Event\Saving;
use Symfony\Contracts\Translation\TranslatorInterface;

/**
 * Refuses a calendar or numeral system Astrolabe doesn't know, so a typo sent to the settings API
 * can't reach every page's date formatting.
 */
class ValidateSettings
{
    public function __construct(private readonly TranslatorInterface $translator)
    {
    }

    public function handle(Saving $event): void
    {
        $checks = [
            'ernestdefoe-astrolabe.calendar' => static fn (mixed $v): bool => Systems::calendar($v) !== null,
            'ernestdefoe-astrolabe.numerals' => static fn (mixed $v): bool => Systems::numerals($v) !== null,
            'ernestdefoe-astrolabe.second_calendar' => static fn (mixed $v): bool => $v === 'none' || Systems::calendar($v) !== null,
        ];

        foreach ($checks as $key => $valid) {
            if (array_key_exists($key, $event->settings) && ! $valid($event->settings[$key])) {
                throw new ValidationException([
                    $key => $this->translator->trans('ernestdefoe-astrolabe.api.unknown_system'),
                ]);
            }
        }
    }
}
