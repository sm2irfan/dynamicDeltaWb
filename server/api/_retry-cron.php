<?php
/**
 * Automatic OneDrive retries — run by a cPanel Cron Job every 15 minutes:
 *
 *   /usr/local/bin/php -q /home4/dynamicd/public_html/new/api/_retry-cron.php
 *
 * Picks up applications whose upload is still 'pending' and due (see the
 * schedule in _onedrive.php), and tries each again. Also uploads CVs that
 * arrived while OneDrive was switched off, once it is switched on.
 *
 * Command line only: it refuses to run from a browser (and .htaccess blocks
 * every "_" file anyway). Prints nothing when all is well, so cPanel doesn't
 * email on every run.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/_lib.php';
require __DIR__ . '/_onedrive.php';

/** Most uploads handled per run, so one run never overlaps the next. */
const BATCH_SIZE = 20;

if (!onedrive_enabled()) {
    exit(0);
}

// Only one run at a time (a slow run must not overlap the next one)
$lock = fopen(upload_dir() . DIRECTORY_SEPARATOR . '.retry-cron.lock', 'c');
if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) {
    exit(0);
}

try {
    $stmt = db()->prepare(
        "SELECT id FROM applications
          WHERE upload_status = 'pending'
            AND upload_attempts < ?
            AND (next_retry_at IS NULL OR next_retry_at <= NOW())
          ORDER BY created_at
          LIMIT " . BATCH_SIZE
    );
    $stmt->execute([MAX_UPLOAD_ATTEMPTS]);

    foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $id) {
        push_application_to_onedrive((int) $id); // records success/failure itself
    }
} catch (Throwable $e) {
    // Printed output reaches the cron email, so a broken setup gets noticed
    error_log('[careers] retry cron: ' . $e->getMessage());
    fwrite(STDERR, 'Careers retry job failed: ' . $e->getMessage() . PHP_EOL);
    exit(1);
} finally {
    flock($lock, LOCK_UN);
    fclose($lock);
}
