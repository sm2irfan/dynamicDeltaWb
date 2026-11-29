<?php
/**
 * GET /api/site.php — website settings chosen in the admin page.
 * Currently: the Home page background picture (null = use the built-in default).
 */

declare(strict_types=1);

require __DIR__ . '/_lib.php';
require __DIR__ . '/_images.php';

try {
    send_cors_headers();

    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
        json_out(['ok' => false, 'error' => 'Method not allowed'], 405);
    }

    $hero = home_hero();

    header('Cache-Control: public, max-age=60');
    json_out([
        'ok'       => true,
        'homeHero' => $hero ? home_hero_urls($hero) : null,
    ]);
} catch (Throwable $e) {
    fail_server($e);
}
