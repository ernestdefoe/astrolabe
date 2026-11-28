<?php

declare(strict_types=1);

namespace ErnestDefoe\Astrolabe\Tests\integration\api;

use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;

class SettingsTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->extension('ernestdefoe-astrolabe');
    }

    /** @return array<string, mixed> */
    private function forum(): array
    {
        $response = $this->send($this->request('GET', '/api'));
        $this->assertSame(200, $response->getStatusCode());

        return json_decode((string) $response->getBody(), true)['data']['attributes'];
    }

    #[Test]
    public function a_guest_gets_the_defaults(): void
    {
        $forum = $this->forum();

        $this->assertSame('gregory', $forum['ernestdefoe-astrolabe.calendar']);
        $this->assertSame('latn', $forum['ernestdefoe-astrolabe.numerals']);
        $this->assertSame('none', $forum['ernestdefoe-astrolabe.secondCalendar']);
        $this->assertTrue($forum['ernestdefoe-astrolabe.memberChoice']);
    }

    #[Test]
    public function an_admin_can_choose_a_known_system(): void
    {
        $response = $this->send($this->request('POST', '/api/settings', [
            'authenticatedAs' => 1,
            'json' => [
                'ernestdefoe-astrolabe.calendar' => 'persian',
                'ernestdefoe-astrolabe.numerals' => 'arabext',
                'ernestdefoe-astrolabe.second_calendar' => 'gregory',
                'ernestdefoe-astrolabe.member_choice' => '0',
            ],
        ]));
        $this->assertSame(204, $response->getStatusCode(), (string) $response->getBody());

        $forum = $this->forum();
        $this->assertSame('persian', $forum['ernestdefoe-astrolabe.calendar']);
        $this->assertSame('arabext', $forum['ernestdefoe-astrolabe.numerals']);
        $this->assertSame('gregory', $forum['ernestdefoe-astrolabe.secondCalendar']);
        $this->assertFalse($forum['ernestdefoe-astrolabe.memberChoice']);
    }

    /** @return array<string, array{string, string}> */
    public static function unknown(): array
    {
        return [
            'calendar' => ['ernestdefoe-astrolabe.calendar', 'martian'],
            'numerals' => ['ernestdefoe-astrolabe.numerals', 'roman'],
            'second calendar' => ['ernestdefoe-astrolabe.second_calendar', '<script>'],
        ];
    }

    #[Test]
    #[DataProvider('unknown')]
    public function an_unknown_system_is_refused(string $key, string $value): void
    {
        $response = $this->send($this->request('POST', '/api/settings', [
            'authenticatedAs' => 1,
            'json' => [$key => $value],
        ]));

        $this->assertSame(422, $response->getStatusCode());
        $this->assertNotSame($value, $this->forum()[str_replace('second_calendar', 'secondCalendar', $key)]);
    }
}
