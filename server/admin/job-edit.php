<?php
/** Add a new job (no ?id) or edit an existing one (?id=N). */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

const JOB_TYPES = ['Full Time', 'Part Time', 'Contract', 'Internship', 'Temporary'];

$id = (int) ($_GET['id'] ?? 0);
$job = [
    'title' => '', 'division' => '', 'location' => '', 'job_type' => 'Full Time',
    'description' => '', 'is_active' => 1, 'sort_order' => 0,
];

if ($id > 0) {
    $stmt = db()->prepare('SELECT * FROM jobs WHERE id = ?');
    $stmt->execute([$id]);
    $found = $stmt->fetch();
    if (!$found) {
        flash('That job no longer exists.', 'error');
        redirect('index.php');
    }
    $job = $found;
} else {
    // New jobs go to the end of the list by default
    $job['sort_order'] = (int) db()->query('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM jobs')->fetchColumn();
}

$errors = [];

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();

    $job['title']       = trim((string) ($_POST['title'] ?? ''));
    $job['division']    = trim((string) ($_POST['division'] ?? ''));
    $job['location']    = trim((string) ($_POST['location'] ?? ''));
    $job['job_type']    = (string) ($_POST['job_type'] ?? '');
    $job['description'] = trim((string) ($_POST['description'] ?? ''));
    $job['is_active']   = isset($_POST['is_active']) ? 1 : 0;
    $job['sort_order']  = (int) ($_POST['sort_order'] ?? 0);

    foreach (['title' => 150, 'division' => 100, 'location' => 150] as $field => $max) {
        if ($job[$field] === '') {
            $errors[] = ucfirst($field) . ' is required.';
        } elseif (mb_strlen($job[$field]) > $max) {
            $errors[] = ucfirst($field) . " must be at most {$max} characters.";
        }
    }
    if (!in_array($job['job_type'], JOB_TYPES, true)) {
        $errors[] = 'Choose a job type.';
    }

    if (!$errors) {
        $params = [
            $job['title'], $job['division'], $job['location'], $job['job_type'],
            $job['description'] === '' ? null : $job['description'],
            $job['is_active'], $job['sort_order'],
        ];
        if ($id > 0) {
            db()->prepare(
                'UPDATE jobs SET title = ?, division = ?, location = ?, job_type = ?, description = ?, is_active = ?, sort_order = ?
                  WHERE id = ?'
            )->execute([...$params, $id]);
            flash('Job updated.');
        } else {
            db()->prepare(
                'INSERT INTO jobs (title, division, location, job_type, description, is_active, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute($params);
            flash('Job added.');
        }
        redirect('index.php');
    }
}

page_header($id > 0 ? 'Edit job' : 'Add job');
?>
<h1><?= $id > 0 ? 'Edit job' : 'Add job' ?></h1>

<?php foreach ($errors as $e): ?><div class="flash error"><?= h($e) ?></div><?php endforeach; ?>

<form method="post" class="card">
  <?= csrf_field() ?>
  <label for="title">Job title</label>
  <input type="text" id="title" name="title" value="<?= h($job['title']) ?>" required maxlength="150">

  <div class="grid2">
    <div>
      <label for="division">Division</label>
      <input type="text" id="division" name="division" value="<?= h($job['division']) ?>" required maxlength="100" placeholder="e.g. Electromechanical">
    </div>
    <div>
      <label for="location">Location</label>
      <input type="text" id="location" name="location" value="<?= h($job['location']) ?>" required maxlength="150" placeholder="e.g. Business Bay, Dubai">
    </div>
    <div>
      <label for="job_type">Job type</label>
      <select id="job_type" name="job_type">
        <?php foreach (JOB_TYPES as $t): ?>
          <option value="<?= h($t) ?>" <?= $job['job_type'] === $t ? 'selected' : '' ?>><?= h($t) ?></option>
        <?php endforeach; ?>
      </select>
    </div>
    <div>
      <label for="sort_order">Order on the page (lower shows first)</label>
      <input type="number" id="sort_order" name="sort_order" value="<?= (int) $job['sort_order'] ?>">
    </div>
  </div>

  <label for="description">Description (optional)</label>
  <textarea id="description" name="description" placeholder="Responsibilities, requirements…"><?= h($job['description']) ?></textarea>

  <label><input type="checkbox" name="is_active" value="1" <?= $job['is_active'] ? 'checked' : '' ?>> Show on the Careers page</label>

  <p class="row">
    <button type="submit" class="primary"><?= $id > 0 ? 'Save changes' : 'Add job' ?></button>
    <a class="btn" href="index.php">Cancel</a>
  </p>
</form>
<?php
page_footer();
