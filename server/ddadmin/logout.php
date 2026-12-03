<?php
declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';

require_post_with_csrf();

$_SESSION = [];
session_regenerate_id(true);
session_destroy();
redirect('login.php');
