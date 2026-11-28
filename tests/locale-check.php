<?php

declare(strict_types=1);

/*
 * Fails when code uses a translation key that locale/en.yml doesn't have, or en.yml has a key no code
 * uses. Each JS file names its prefix once ('ernestdefoe-astrolabe.admin.' + key) and calls t('…');
 * keys built at runtime (`calendars.${id}`) match as patterns.
 *
 * Run: php tests/locale-check.php
 */

require __DIR__.'/../vendor/autoload.php';

use Symfony\Component\Yaml\Yaml;

$root = dirname(__DIR__);
$prefix = 'ernestdefoe-astrolabe';

/** @param array<string, mixed> $tree */
function flatten(array $tree, string $path = ''): array
{
    $keys = [];
    foreach ($tree as $key => $value) {
        $full = $path === '' ? (string) $key : $path.'.'.$key;
        $keys = array_merge($keys, is_array($value) ? flatten($value, $full) : [$full]);
    }

    return $keys;
}

$defined = flatten(Yaml::parseFile("$root/locale/en.yml")[$prefix] ?? []);
$used = [];

foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$root/js/src")) as $file) {
    if (! preg_match('/\.tsx?$/', (string) $file)) {
        continue;
    }
    $code = (string) file_get_contents((string) $file);
    // The file's t() prefix.
    $area = preg_match("/'$prefix\\.([a-z_.]+)' \\+/", $code, $p) ? $p[1] : null;
    if ($area !== null) {
        preg_match_all('/\bt\(\s*[\'`]([^\'`]+)[\'`]/', $code, $m);
        foreach ($m[1] as $key) {
            $used[] = $area.$key;
        }
    }
    // Keys written out in full.
    preg_match_all("/'$prefix\\.([a-z_.]+[a-z_])'/", $code, $full);
    $used = array_merge($used, $full[1]);
}
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$root/src")) as $file) {
    if (str_ends_with((string) $file, '.php')) {
        preg_match_all("/'$prefix\\.([a-z_.]+[a-z_])'/", (string) file_get_contents((string) $file), $m);
        $used = array_merge($used, $m[1]);
    }
}

// Setting keys and forum attribute names share the prefix but aren't translations.
$settings = ['calendar', 'numerals', 'second_calendar', 'member_choice', 'secondCalendar', 'memberChoice'];
$used = array_values(array_unique(array_filter($used, fn (string $key): bool => ! in_array($key, $settings, true))));
$toRegex = fn (string $key): string => '/^'.str_replace('\*', '[a-zA-Z0-9_-]+', preg_quote(preg_replace('/\$\{[^}]+\}/', '*', $key) ?? $key, '/')).'$/';

$missing = array_filter($used, fn (string $key): bool => ! array_filter($defined, fn (string $d): bool => preg_match($toRegex($key), $d) === 1));
$unused = array_filter($defined, fn (string $key): bool => ! array_filter($used, fn (string $u): bool => preg_match($toRegex($u), $key) === 1));

foreach ($missing as $key) {
    fwrite(STDERR, "Missing from en.yml: $prefix.$key\n");
}
foreach ($unused as $key) {
    fwrite(STDERR, "Not used anywhere: $prefix.$key\n");
}
echo count($used).' keys used, '.count($defined)." defined.\n";
exit($missing || $unused ? 1 : 0);
