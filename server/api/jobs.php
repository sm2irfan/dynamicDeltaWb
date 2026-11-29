<?php
/**
 * GET /api/jobs.php — the active job openings for the Careers page, plus the
 * currencies the Apply form offers. Read-only; never exposes hidden jobs.
 */

declare(strict_types=1);

require __DIR__ . '/_lib.php';

try {
    send_cors_headers();

    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
        json_out(['ok' => false, 'error' => 'Method not allowed'], 405);
    }

    $rows = db()->query(
        'SELECT id, title, division, location, job_type, description
           FROM jobs
          WHERE is_active = 1
          ORDER BY sort_order, id'
    )->fetchAll();

    $jobs = array_map(static fn(array $r): array => [
        'id'          => (int) $r['id'],
        'title'       => $r['title'],
        'division'    => $r['division'],
        'location'    => $r['location'],
        'type'        => $r['job_type'],
        'description' => $r['description'],
    ], $rows);

    // Short cache: admin edits show up within a minute
    header('Cache-Control: public, max-age=60');
    json_out(['ok' => true, 'jobs' => $jobs, 'currencies' => CURRENCIES]);
} catch (Throwable $e) {
    fail_server($e);
}
