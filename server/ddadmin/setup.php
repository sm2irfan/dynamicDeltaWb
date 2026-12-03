<?php
/**
 * One-time setup: creates the first admin account. Once any admin exists
 * this page refuses to do anything, so it is safe to leave on the server.
 */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';

if (admin_exists()) {
    http_response_code(404);
    page_header('Setup');
    echo '<div class="card narrow"><h1>Setup is complete</h1><p>An admin account already exists. <a href="login.php">Go to login</a>.</p></div>';
    page_footer();
    exit;
}

$error = '';
$username = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');
    $confirm  = (string) ($_POST['confirm'] ?? '');

    if (!preg_match('/^[A-Za-z0-9._-]{3,60}$/', $username)) {
        $error = 'Username: 3–60 characters, letters, numbers, dot, dash or underscore.';
    } elseif (strlen($password) < 10) {
        $error = 'Password must be at least 10 characters.';
    } elseif ($password !== $confirm) {
        $error = 'The two passwords do not match.';
    } else {
        // Re-check inside the request to avoid two people racing the form
        if (admin_exists()) {
            redirect('login.php');
        }
        db()->prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)')
            ->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
        flash('Admin account created. Log in to continue.');
        redirect('login.php');
    }
}

page_header('Setup');
?>
<div class="card narrow">
  <h1>Create the admin account</h1>
  <p class="muted">This page works only once. After this account exists, it switches itself off.</p>
  <?php if ($error): ?><div class="flash error"><?= h($error) ?></div><?php endif; ?>
  <form method="post" autocomplete="off">
    <?= csrf_field() ?>
    <label for="username">Username</label>
    <input type="text" id="username" name="username" value="<?= h($username) ?>" required maxlength="60">
    <label for="password">Password (at least 10 characters)</label>
    <input type="password" id="password" name="password" required minlength="10" autocomplete="new-password">
    <label for="confirm">Confirm password</label>
    <input type="password" id="confirm" name="confirm" required minlength="10" autocomplete="new-password">
    <p><button type="submit" class="primary">Create account</button></p>
  </form>
</div>
<?php
page_footer();
