<?php
/**
 * Shared helpers for the careers API and admin pages.
 *
 * Secrets (database password, Microsoft app secret) live in
 * careers-config.php, which sits OUTSIDE public_html so it can never be
 * served as a web page. See server/careers-config.sample.php.
 *
 * Files starting with "_" are blocked from direct web access by
 * server/api/.htaccess and server/ddadmin/.htaccess.
 */

declare(strict_types=1);

// Errors are logged, never printed into responses (they could expose paths or SQL)
ini_set('display_errors', '0');

/** Currencies an applicant can choose; the first is the default. */
const CURRENCIES = ['AED', 'SAR', 'QAR', 'OMR', 'KWD', 'BHD', 'USD', 'EUR', 'GBP', 'INR', 'PKR', 'LKR', 'PHP', 'EGP', 'NPR', 'BDT'];

/** CV rules: extension => accepted detected MIME types. */
const CV_TYPES = [
    'pdf'  => ['application/pdf'],
    'doc'  => ['application/msword', 'application/vnd.ms-office', 'application/CDFV2'],
    // .docx is a zip container; some servers' file-type detection reports it as a plain zip
    'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip'],
];
const CV_MAX_BYTES = 5 * 1024 * 1024;

/** Longest notice period an applicant can enter, in days. */
const NOTICE_MAX_DAYS = 365;

/** Notice period in plain words: 0 → "Immediate", 30 → "1 month", 10 → "10 days". */
function notice_label(?int $days): string
{
    return match (true) {
        $days === null => '—',
        $days === 0    => 'Immediate',
        $days === 30   => '1 month',
        $days === 60   => '2 months',
        $days === 90   => '3 months',
        $days === 1    => '1 day',
        default        => "{$days} days",
    };
}

/** Max applications accepted from one IP address per hour. */
const APPLY_LIMIT_PER_HOUR = 5;

/**
 * Loads careers-config.php by walking up from this folder, so it is found
 * whether the site lives in public_html, public_html/new, or deeper.
 */
function config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }

    $dir = __DIR__;
    while (true) {
        $candidate = $dir . DIRECTORY_SEPARATOR . 'careers-config.php';
        if (is_file($candidate)) {
            $config = require $candidate;
            return $config;
        }
        $parent = dirname($dir);
        if ($parent === $dir) {
            break; // reached the filesystem root
        }
        $dir = $parent;
    }

    throw new RuntimeException('careers-config.php not found above ' . __DIR__);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config()['db'];
        $pdo = new PDO(
            "mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4",
            $c['user'],
            $c['pass'],
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]
        );
    }
    return $pdo;
}

/** Folder for stored CVs (outside public_html); created on first use. */
function upload_dir(): string
{
    $dir = rtrim(config()['upload_dir'], '/\\');
    if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
        throw new RuntimeException('Cannot create upload folder');
    }
    return $dir;
}

/** Visitor IP. REMOTE_ADDR only — forwarded headers are trivially spoofed. */
function client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45);
}

/**
 * Lets the site call the API from the other places it is hosted
 * (GitHub Pages copy, local dev). Same-origin requests need nothing.
 */
function send_cors_headers(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = config()['allowed_origins'] ?? [];
    if ($origin !== '' && in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Max-Age: 86400');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/** Sends a JSON response and stops. */
function json_out(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Logs the real error server-side and returns a generic message to the visitor. */
function fail_server(Throwable $e): never
{
    error_log('[careers] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['ok' => false, 'error' => 'Something went wrong on our side. Please try again later.'], 500);
}
