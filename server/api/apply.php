<?php
/**
 * POST /api/apply.php — receives one application from the Careers page.
 *
 * Fields (multipart/form-data):
 *   job_id           active job's id
 *   expected_salary  whole number, monthly
 *   currency         one of CURRENCIES (defaults to AED)
 *   notice_days      notice period in days, 0 (immediately) to 365
 *   cv               PDF / DOC / DOCX, max 5 MB
 *   website          honeypot: hidden from people, bots fill it in — must be empty
 *
 * The CV is stored outside public_html, the application is recorded, and —
 * if enabled — the CV is copied to the HR OneDrive folder. A OneDrive
 * failure never loses the application: it stays on the server, marked
 * 'failed', and can be retried from the admin page.
 */

declare(strict_types=1);

require __DIR__ . '/_lib.php';
require __DIR__ . '/_onedrive.php';

/** Rejects the request with a message the applicant can act on. */
function reject(string $message, int $status = 422): never
{
    json_out(['ok' => false, 'error' => $message], $status);
}

try {
    send_cors_headers();

    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        reject('Method not allowed', 405);
    }

    // A request bigger than post_max_size arrives with $_POST and $_FILES empty
    if (empty($_POST) && empty($_FILES) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        reject('That file is too large. Please upload a CV under 5 MB.', 413);
    }

    // Honeypot: pretend success so bots don't learn to avoid it
    if (trim((string) ($_POST['website'] ?? '')) !== '') {
        json_out(['ok' => true]);
    }

    // --- Job ---------------------------------------------------------------
    $jobId = filter_var($_POST['job_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($jobId === false) {
        reject('Please choose a position.');
    }
    $stmt = db()->prepare('SELECT id, title FROM jobs WHERE id = ? AND is_active = 1');
    $stmt->execute([$jobId]);
    $job = $stmt->fetch();
    if (!$job) {
        reject('This position is no longer open.');
    }

    // --- Salary -------------------------------------------------------------
    $salaryRaw = preg_replace('/[\s,]/', '', (string) ($_POST['expected_salary'] ?? ''));
    $salary = filter_var($salaryRaw, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100000000]]);
    if ($salary === false) {
        reject('Please enter your expected monthly salary as a number.');
    }
    $currency = strtoupper(trim((string) ($_POST['currency'] ?? CURRENCIES[0])));
    if (!in_array($currency, CURRENCIES, true)) {
        reject('Please choose a currency from the list.');
    }

    // --- Notice period (days; 0 = immediately available) -----------------------
    $noticeDays = filter_var($_POST['notice_days'] ?? null, FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 0, 'max_range' => NOTICE_MAX_DAYS],
    ]);
    if ($noticeDays === false) {
        reject('Please choose your notice period (for "Other", enter 1–' . NOTICE_MAX_DAYS . ' days).');
    }

    // --- CV file --------------------------------------------------------------
    $file = $_FILES['cv'] ?? null;
    if (!is_array($file) || !isset($file['error']) || is_array($file['error'])) {
        reject('Please attach your CV.');
    }
    if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE) {
        reject('That file is too large. Please upload a CV under 5 MB.', 413);
    }
    if ($file['error'] === UPLOAD_ERR_NO_FILE) {
        reject('Please attach your CV.');
    }
    if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        reject('The upload did not complete. Please try again.');
    }
    if ($file['size'] <= 0 || $file['size'] > CV_MAX_BYTES) {
        reject('Please upload a CV under 5 MB.', 413);
    }

    $originalName = basename((string) $file['name']);
    $ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    if (!isset(CV_TYPES[$ext])) {
        reject('Please upload your CV as a PDF or Word document (.pdf, .doc, .docx).');
    }
    // Check the real content, not just the name
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']) ?: '';
    if (!in_array($mime, CV_TYPES[$ext], true)) {
        reject('That file does not look like a valid PDF or Word document.');
    }

    // --- Rate limit -----------------------------------------------------------
    $ip = client_ip();
    $stmt = db()->prepare('SELECT COUNT(*) FROM applications WHERE ip_address = ? AND created_at > NOW() - INTERVAL 1 HOUR');
    $stmt->execute([$ip]);
    if ((int) $stmt->fetchColumn() >= APPLY_LIMIT_PER_HOUR) {
        reject('Too many applications from your connection. Please try again in an hour.', 429);
    }

    // --- Store the file under a random name (never the applicant's name) ------
    $storedName = date('Ymd-His') . '-' . bin2hex(random_bytes(8)) . '.' . $ext;
    $dest = upload_dir() . DIRECTORY_SEPARATOR . $storedName;
    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        throw new RuntimeException('move_uploaded_file failed for ' . $dest);
    }
    chmod($dest, 0640);

    // --- Record the application ----------------------------------------------
    $originalName = mb_substr($originalName, 0, 255);
    db()->prepare(
        'INSERT INTO applications
           (job_id, job_title, expected_salary, salary_currency, notice_days, cv_original_name, cv_stored_name, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([$job['id'], $job['title'], $salary, $currency, $noticeDays, $originalName, $storedName, $ip]);
    $id = (int) db()->lastInsertId();

    // --- Reply to the applicant now; OneDrive happens after they're done ------
    respond_then_continue(['ok' => true]);

    // Attempt 1. If it fails, _retry-cron.php tries again later (see _onedrive.php).
    // The reply is already sent, so problems here are only logged.
    if (onedrive_enabled()) {
        try {
            push_application_to_onedrive($id);
        } catch (Throwable $e) {
            error_log("[careers] Background upload of application {$id} crashed: " . $e->getMessage());
        }
    }
} catch (Throwable $e) {
    fail_server($e);
}

/**
 * Sends the JSON reply and closes the connection, so the applicant sees
 * "Application received" immediately while the script carries on with the
 * OneDrive upload in the background.
 */
function respond_then_continue(array $data): void
{
    ignore_user_abort(true);
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    if (function_exists('litespeed_finish_request')) {
        litespeed_finish_request(); // LiteSpeed (your cPanel server)
    } elseif (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();   // PHP-FPM
    } else {
        // Fallback: the reply still arrives; the browser may just wait for the upload to finish
        @ob_flush();
        flush();
    }
}
