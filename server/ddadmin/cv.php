<?php
/** Streams a stored CV to a logged-in admin. CVs are never reachable by URL otherwise. */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

$stmt = db()->prepare('SELECT cv_original_name, cv_stored_name, cv_sharepoint_url FROM applications WHERE id = ?');
$stmt->execute([(int) ($_GET['id'] ?? 0)]);
$app = $stmt->fetch();

// basename() guards against any path tricks in the stored value
$path = $app ? upload_dir() . DIRECTORY_SEPARATOR . basename($app['cv_stored_name']) : '';

// Uploaded CVs no longer have a server copy — send the admin to OneDrive instead
if ($app && !is_file($path) && $app['cv_sharepoint_url']) {
    redirect($app['cv_sharepoint_url']);
}
if (!$app || !is_file($path)) {
    http_response_code(404);
    exit('CV not found.');
}

$ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
$types = [
    'pdf'  => 'application/pdf',
    'doc'  => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// Plain-ASCII fallback name plus the UTF-8 original for modern browsers
$original = $app['cv_original_name'];
$ascii = preg_replace('/[^A-Za-z0-9._-]+/', '_', $original) ?: ('cv.' . $ext);

header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
header('Content-Length: ' . filesize($path));
header("Content-Disposition: attachment; filename=\"{$ascii}\"; filename*=UTF-8''" . rawurlencode($original));
readfile($path);
