<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe\Tests\integration;

use Carbon\Carbon;
use ErnestDefoe\Astrolabe\Formatter;
use Flarum\Locale\TranslatorInterface;
use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;
use PHPUnit\Framework\Attributes\Test;

class FormatterTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->extension('ernestdefoe-astrolabe');
        $this->prepareDatabase([User::class => [$this->normalUser()]]);
        $this->setting('ernestdefoe-astrolabe.calendar', 'persian');
        $this->setting('ernestdefoe-astrolabe.numerals', 'arabext');
    }

    private function formatter(): Formatter
    {
        return $this->app()->getContainer()->make(Formatter::class);
    }

    #[Test]
    public function server_dates_follow_the_forum(): void
    {
        $date = Carbon::create(2026, 11, 28, 12, 0, 0, 'UTC');
        $formatter = $this->formatter();

        // 28 November 2026 is 7 Azar 1405.
        $this->assertStringContainsString('۱۴۰۵', $formatter->date($date));
        $this->assertStringContainsString('۷', $formatter->date($date));
        $this->assertSame('۱۲۳٬۴۵۶', $formatter->number(123456));
    }

    #[Test]
    public function a_members_own_choice_wins_when_members_may_choose(): void
    {
        $formatter = $this->formatter();
        $member = User::query()->findOrFail(2);
        $member->setPreference('astrolabeCalendar', 'gregory');
        $member->setPreference('astrolabeNumerals', 'latn');

        $this->assertSame(['calendar' => 'gregory', 'numerals' => 'latn'], $formatter->systemFor($member));
        $this->assertStringContainsString('2026', $formatter->date(Carbon::create(2026, 11, 28, 12, 0, 0, 'UTC'), $member));
    }

    #[Test]
    public function a_language_icu_refuses_still_gets_a_gregorian_date(): void
    {
        $formatter = $this->formatter();
        // ICU throws a ValueError for "kmr@calendar=…" (Kurmanji): the date must still go out.
        $this->app()->getContainer()->make(TranslatorInterface::class)->setLocale('kmr');

        $this->assertSame('28 November 2026', $formatter->date(Carbon::create(2026, 11, 28, 12, 0, 0, 'UTC')));
        // Numbers: newer PHP refuses the language too (Western digits); PHP 8.3's ICU accepts it for
        // numbers (Persian digits). Either is right; what matters is that nothing throws.
        $this->assertMatchesRegularExpression('/^(123456|۱۲۳۴۵۶|۱۲۳٬۴۵۶)$/u', $formatter->number(123456));
    }

    #[Test]
    public function the_year_is_named_in_the_forums_calendar(): void
    {
        $formatter = $this->formatter();

        // 28 November 2026 is in 1405; 15 January 2026 is still 1404 (the Persian year starts in March).
        $this->assertSame('۱۴۰۵', $formatter->year(Carbon::create(2026, 11, 28, 12, 0, 0, 'UTC')));
        $this->assertSame('۱۴۰۴', $formatter->year(Carbon::create(2026, 1, 15, 12, 0, 0, 'UTC')));
    }
}
