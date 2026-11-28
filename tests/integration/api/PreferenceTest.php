<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe\Tests\integration\api;

use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;
use PHPUnit\Framework\Attributes\Test;

class PreferenceTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->extension('ernestdefoe-astrolabe');
        $this->prepareDatabase([User::class => [$this->normalUser()]]);
    }

    /** @param array<string, mixed> $preferences */
    private function save(array $preferences): int
    {
        return $this->send($this->request('PATCH', '/api/users/2', [
            'authenticatedAs' => 2,
            'json' => ['data' => ['type' => 'users', 'id' => '2', 'attributes' => ['preferences' => $preferences]]],
        ]))->getStatusCode();
    }

    #[Test]
    public function a_member_keeps_their_own_calendar_and_digits(): void
    {
        $this->assertSame(200, $this->save(['astrolabeCalendar' => 'persian', 'astrolabeNumerals' => 'arabext']));

        $user = User::query()->findOrFail(2);
        $this->assertSame('persian', $user->getPreference('astrolabeCalendar'));
        $this->assertSame('arabext', $user->getPreference('astrolabeNumerals'));
    }

    #[Test]
    public function an_unknown_value_falls_back_to_the_forums_choice(): void
    {
        $this->save(['astrolabeCalendar' => 'persian']);
        $this->save(['astrolabeCalendar' => 'martian', 'astrolabeNumerals' => 42]);

        $user = User::query()->findOrFail(2);
        $this->assertNull($user->getPreference('astrolabeCalendar'));
        $this->assertNull($user->getPreference('astrolabeNumerals'));
    }
}
