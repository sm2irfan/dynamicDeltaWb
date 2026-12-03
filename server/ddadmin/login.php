<?php
declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';

if (is_logged_in()) {
    redirect('index.php');
}
if (!admin_exists()) {
    redirect('setup.php');
}

$error = '';
$username = '';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if (login_locked()) {
        $error = 'Too many failed attempts. Please wait 15 minutes and try again.';
    } else {
        $stmt = db()->prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password_hash'])) {
            login_succeeded();
            session_regenerate_id(true); // new session id on privilege change
            $_SESSION['admin_id'] = (int) $user['id'];
            $_SESSION['admin_name'] = $user['username'];
            $_SESSION['csrf'] = bin2hex(random_bytes(32));

            if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
                db()->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')
                    ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
            }
            db()->prepare('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?')->execute([$user['id']]);
            redirect('index.php');
        }

        login_failed();
        $error = 'Wrong username or password.';
    }
}

page_header('Log in');
?>
<div class="card narrow">
  <h1>Careers admin</h1>
  <?php if ($error): ?><div class="flash error"><?= h($error) ?></div><?php endif; ?>
  <form method="post">
    <?= csrf_field() ?>
    <label for="username">Username</label>
    <input type="text" id="username" name="username" value="<?= h($username) ?>" required autocomplete="username" autofocus>
    <label for="password">Password</label>
    <input type="password" id="password" name="password" required autocomplete="current-password">
    <p><button type="submit" class="primary">Log in</button></p>
  </form>
</div>
<?php
page_footer();
