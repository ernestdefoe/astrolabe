<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe\Tests\integration;

use ErnestDefoe\Astrolabe\Formatter;
use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;
use PHPUnit\Framework\Attributes\Test;

/** Settings are read once per app boot, so "members may not choose" needs its own class. */
class FormatterChoiceOffTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->extension('ernestdefoe-astrolabe');
        $this->prepareDatabase([User::class => [$this->normalUser()]]);
        $this->setting('ernestdefoe-astrolabe.calendar', 'persian');
        $this->setting('ernestdefoe-astrolabe.numerals', 'arabext');
        $this->setting('ernestdefoe-astrolabe.member_choice', '0');
    }

    #[Test]
    public function the_forums_choice_applies_to_everyone(): void
    {
        $formatter = $this->app()->getContainer()->make(Formatter::class);
        $member = User::query()->findOrFail(2);
        $member->setPreference('astrolabeCalendar', 'gregory');

        $this->assertSame(['calendar' => 'persian', 'numerals' => 'arabext'], $formatter->systemFor($member));
    }
}
