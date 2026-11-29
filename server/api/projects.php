<?php
/**
 * GET /api/projects.php — visible projects for the Projects page and the
 * Home page's "Selected Work", with their photos in three sizes.
 * Read-only; hidden projects and projects with no photo at all are left out.
 */

declare(strict_types=1);

require __DIR__ . '/_lib.php';
require __DIR__ . '/_images.php';

try {
    send_cors_headers();

    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
        json_out(['ok' => false, 'error' => 'Method not allowed'], 405);
    }

    $projects = db()->query(
        'SELECT id, title, sector, location, year, scope, description, placeholder_image_url, show_on_home
           FROM projects
          WHERE is_active = 1
          ORDER BY sort_order, id'
    )->fetchAll();

    // All photos of those projects in one query, grouped by project
    $photosByProject = [];
    if ($projects) {
        $ids = array_column($projects, 'id');
        $in = implode(',', array_fill(0, count($ids), '?'));
        $stmt = db()->prepare(
            "SELECT project_id, file_base, file_ext, width, height
               FROM project_photos
              WHERE project_id IN ({$in})
              ORDER BY sort_order, id"
        );
        $stmt->execute($ids);
        foreach ($stmt->fetchAll() as $p) {
            $pid = (int) $p['project_id'];
            $photosByProject[$pid][] = [
                'full'   => project_photo_url($pid, $p['file_base'], $p['file_ext'], 'full'),
                'card'   => project_photo_url($pid, $p['file_base'], $p['file_ext'], 'card'),
                'thumb'  => project_photo_url($pid, $p['file_base'], $p['file_ext'], 'thumb'),
                'width'  => (int) $p['width'],
                'height' => (int) $p['height'],
            ];
        }
    }

    $out = [];
    foreach ($projects as $p) {
        $id = (int) $p['id'];
        $gallery = $photosByProject[$id] ?? [];
        $image = $gallery[0]['card'] ?? $p['placeholder_image_url'];
        if (!$image) {
            continue; // nothing to show yet — appears once a photo is uploaded
        }
        $out[] = [
            'id'          => (string) $id,
            'title'       => $p['title'],
            'sector'      => $p['sector'],
            'location'    => $p['location'],
            'year'        => (string) ($p['year'] ?? ''),
            'scope'       => $p['scope'],
            'description' => $p['description'],
            'showOnHome'  => (bool) $p['show_on_home'],
            'image'       => $image,
            'gallery'     => $gallery,
        ];
    }

    header('Cache-Control: public, max-age=60');
    json_out(['ok' => true, 'projects' => $out]);
} catch (Throwable $e) {
    fail_server($e);
}
