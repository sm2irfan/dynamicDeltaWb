<?php
/**
 * Shared setup for every admin page: secure session, login guard, CSRF
 * protection, login throttling and the page layout.
 */

declare(strict_types=1);

require __DIR__ . '/../api/_lib.php';
require __DIR__ . '/../api/_onedrive.php';
require __DIR__ . '/../api/_images.php';

// Never show PHP's raw error (file paths, SQL) in the browser: log it and
// show a plain message instead. Check cPanel → Errors for the details.
ini_set('display_errors', '0');
set_exception_handler(static function (Throwable $e): void {
    error_log('[careers-admin] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: text/html; charset=utf-8');
    }
    echo '<!doctype html><meta charset="utf-8"><title>Error</title>'
        . '<div style="font:16px system-ui;max-width:520px;margin:80px auto;padding:0 20px">'
        . '<h1 style="color:#a62b1f">Something went wrong</h1>'
        . '<p>The admin page could not complete that request. If this keeps happening, check that '
        . '<code>careers-config.php</code> has the right database details, and look in cPanel → Errors.</p></div>';
});

/** Log out after this much inactivity. */
const ADMIN_IDLE_SECONDS = 2 * 60 * 60;
/** Lock an IP out of the login form after this many failures in the window. */
const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_SECONDS = 15 * 60;

// Admin pages are never cached or framed by other sites
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_name('dd_admin');
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/',
    'secure'   => $https,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

// Idle timeout
if (isset($_SESSION['admin_id'], $_SESSION['seen']) && time() - $_SESSION['seen'] > ADMIN_IDLE_SECONDS) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['seen'] = time();

/** HTML-escape for output. Accepts numbers too, so a stray int can never crash a page. */
function h(string|int|float|null $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirect(string $to): never
{
    header('Location: ' . $to);
    exit;
}

function is_logged_in(): bool
{
    return isset($_SESSION['admin_id']);
}

function require_login(): void
{
    if (!is_logged_in()) {
        redirect('login.php');
    }
}

function admin_exists(): bool
{
    return (int) db()->query('SELECT COUNT(*) FROM admin_users')->fetchColumn() > 0;
}

/* ------------------------------- CSRF --------------------------------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '">';
}

/** Every POST must carry the session's token, or it is rejected. */
function require_post_with_csrf(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST'
        || !hash_equals(csrf_token(), (string) ($_POST['csrf'] ?? ''))) {
        http_response_code(400);
        exit('Invalid or expired form. Go back, reload the page and try again.');
    }
}

/* -------------------------- Flash messages ----------------------------- */

function flash(string $message, string $type = 'ok'): void
{
    $_SESSION['flash'][] = [$type, $message];
}

function take_flashes(): array
{
    $f = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $f;
}

/* -------------------------- Login throttling --------------------------- */

/** Per-IP failure counter kept as a small file next to the stored CVs. */
function throttle_file(): string
{
    $dir = upload_dir() . DIRECTORY_SEPARATOR . '.login-throttle';
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    return $dir . DIRECTORY_SEPARATOR . hash('sha256', client_ip()) . '.json';
}

function login_locked(): bool
{
    $file = throttle_file();
    if (!is_file($file)) {
        return false;
    }
    $data = json_decode((string) file_get_contents($file), true) ?: [];
    if (time() - ($data['first'] ?? 0) > LOGIN_WINDOW_SECONDS) {
        @unlink($file);
        return false;
    }
    return ($data['count'] ?? 0) >= LOGIN_MAX_FAILURES;
}

function login_failed(): void
{
    $file = throttle_file();
    $data = is_file($file) ? (json_decode((string) file_get_contents($file), true) ?: []) : [];
    if (time() - ($data['first'] ?? 0) > LOGIN_WINDOW_SECONDS) {
        $data = ['first' => time(), 'count' => 0];
    }
    $data['count']++;
    file_put_contents($file, json_encode($data), LOCK_EX);
}

function login_succeeded(): void
{
    @unlink(throttle_file());
}

/* ------------------------------- Layout -------------------------------- */

function page_header(string $title): void
{
    $nav = '';
    if (is_logged_in()) {
        $current = basename($_SERVER['SCRIPT_NAME']);
        $link = static fn(string $href, string $label): string => sprintf(
            '<a href="%s"%s>%s</a>',
            $href,
            ($current === $href
                || ($href === 'index.php' && $current === 'job-edit.php')
                || ($href === 'projects.php' && $current === 'project-edit.php')) ? ' class="active"' : '',
            $label
        );
        $nav = '<nav>' . $link('index.php', 'Jobs') . $link('applications.php', 'Applications')
            . $link('projects.php', 'Projects') . $link('home.php', 'Home page') . '</nav>'
            . '<form method="post" action="logout.php" class="logout">' . csrf_field()
            . '<span>' . h($_SESSION['admin_name'] ?? '') . '</span><button type="submit">Log out</button></form>';
    }

    $flashes = '';
    foreach (take_flashes() as [$type, $msg]) {
        $flashes .= '<div class="flash ' . h($type) . '">' . h($msg) . '</div>';
    }

    echo <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{$title} · Dynamic Delta Careers Admin</title>
<style>
  :root { --red:#a62b1f; --red-lit:#c0392b; --ink:#17140f; --dim:#6c6353; --line:#e9e1cd; --paper:#faf8f3; --ok:#1f7a3a; --warn:#9a6700; }
  * { box-sizing:border-box; }
  body { margin:0; font:15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color:var(--ink); background:var(--paper); }
  header { display:flex; flex-wrap:wrap; gap:16px; align-items:center; justify-content:space-between; padding:14px 24px; background:#fff; border-bottom:1px solid var(--line); }
  header .brand { font-weight:800; color:var(--red); text-decoration:none; }
  nav { display:flex; gap:6px; }
  nav a { padding:8px 14px; border-radius:999px; color:var(--dim); text-decoration:none; font-weight:600; }
  nav a.active, nav a:hover { background:var(--red); color:#fff; }
  .logout { display:flex; gap:10px; align-items:center; margin:0; color:var(--dim); }
  main { max-width:1100px; margin:0 auto; padding:28px 20px 60px; }
  h1 { margin:0 0 20px; font-size:26px; }
  .card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:20px; }
  table { width:100%; border-collapse:collapse; background:#fff; border:1px solid var(--line); border-radius:12px; overflow:hidden; }
  th, td { padding:11px 12px; border-bottom:1px solid var(--line); text-align:left; vertical-align:middle; }
  th { font-size:12px; text-transform:uppercase; letter-spacing:.05em; color:var(--dim); background:#fdfbf6; }
  tr:last-child td { border-bottom:0; }
  .muted { color:var(--dim); font-size:13px; }
  .row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
  .between { justify-content:space-between; margin-bottom:16px; }
  label { display:block; font-weight:600; font-size:13px; margin:14px 0 6px; }
  input[type=text], input[type=password], input[type=number], select, textarea { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; }
  textarea { min-height:140px; resize:vertical; }
  input:focus, select:focus, textarea:focus { outline:2px solid var(--red-lit); outline-offset:1px; }
  button, .btn { display:inline-block; padding:9px 16px; border-radius:999px; border:1px solid var(--line); background:#fff; color:var(--ink); font:inherit; font-weight:600; cursor:pointer; text-decoration:none; }
  .btn.primary, button.primary { background:var(--red); border-color:var(--red); color:#fff; }
  button.danger { color:var(--red); border-color:#e8c4bf; }
  button.small, .btn.small { padding:5px 11px; font-size:13px; }
  form.inline { display:inline; margin:0; }
  .badge { display:inline-block; padding:2px 10px; border-radius:999px; font-size:12px; font-weight:700; background:#f1ead9; color:var(--dim); }
  .badge.on, .badge.uploaded, .badge.shortlisted { background:#dff3e5; color:var(--ok); }
  .badge.failed, .badge.rejected { background:#fbe3e0; color:var(--red); }
  .badge.pending, .badge.new { background:#fff3cd; color:var(--warn); }
  .hero-preview { position:relative; border-radius:14px; overflow:hidden; background:#f1ead9; }
  .hero-preview img { display:block; width:100%; max-height:380px; object-fit:cover; }
  .hero-preview .badge { position:absolute; top:12px; left:12px; }
  img.thumb, .thumb.empty { display:block; width:72px; height:54px; object-fit:cover; border-radius:8px; background:#f1ead9; }
  .thumb.empty { display:flex; align-items:center; justify-content:center; font-size:11px; color:var(--dim); }
  .dropzone { display:flex; flex-direction:column; align-items:center; gap:6px; margin:0; padding:34px 20px; border:2px dashed var(--line); border-radius:14px; text-align:center; cursor:pointer; background:#fdfbf6; transition:border-color .2s, background .2s; }
  .dropzone:hover, .dropzone.over { border-color:var(--red-lit); background:#fbefed; }
  .dropzone input[type=file] { position:absolute; width:1px; height:1px; opacity:0; }
  .dropzone .uploading { display:none; color:var(--red); font-weight:700; }
  .dropzone.busy .uploading { display:block; }
  .dropzone.busy { pointer-events:none; opacity:.8; }
  .photo-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:14px; margin-top:16px; }
  .photo { position:relative; background:#fff; border:1px solid var(--line); border-radius:12px; overflow:hidden; }
  .photo.cover { border-color:var(--red-lit); box-shadow:0 0 0 2px #f6d5d0; }
  .photo img { display:block; width:100%; height:150px; object-fit:contain; background:#f1ead9; }
  .photo .cover-badge { position:absolute; top:8px; left:8px; }
  .photo-actions { display:flex; flex-wrap:wrap; gap:4px; padding:8px; margin:0; }
  .photo-actions button[disabled] { opacity:.35; cursor:default; }
  .error-reason { margin:6px 0; max-width:280px; font-size:12px; line-height:1.4; color:var(--red); }
  .flash { padding:12px 16px; border-radius:10px; margin-bottom:16px; background:#dff3e5; color:var(--ok); font-weight:600; }
  .flash.error { background:#fbe3e0; color:var(--red); }
  .narrow { max-width:420px; margin:60px auto; }
  .grid2 { display:grid; gap:0 16px; grid-template-columns:1fr 1fr; }
  @media (max-width:720px) { .grid2 { grid-template-columns:1fr; } table { font-size:13px; } th, td { padding:8px; } }
</style>
</head>
<body>
<header><a class="brand" href="index.php">Dynamic Delta · Careers Admin</a>{$nav}</header>
<main>
{$flashes}
HTML;
}

function page_footer(): void
{
    echo "</main>\n</body>\n</html>\n";
}
