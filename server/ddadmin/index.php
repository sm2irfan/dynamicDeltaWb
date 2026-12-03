<?php
/** Jobs list: show/hide, edit, delete. Changes appear on the Careers page within a minute. */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();
    $id = (int) ($_POST['id'] ?? 0);
    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'toggle') {
        db()->prepare('UPDATE jobs SET is_active = 1 - is_active WHERE id = ?')->execute([$id]);
        flash('Job visibility updated.');
    } elseif ($action === 'delete') {
        // Applications keep their job title (job_id becomes NULL via the foreign key)
        db()->prepare('DELETE FROM jobs WHERE id = ?')->execute([$id]);
        flash('Job deleted. Its existing applications are kept.');
    }
    redirect('index.php');
}

$jobs = db()->query(
    'SELECT j.*, (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS app_count
       FROM jobs j
      ORDER BY j.sort_order, j.id'
)->fetchAll();

page_header('Jobs');
?>
<div class="row between">
  <h1 style="margin:0">Jobs</h1>
  <a class="btn primary" href="job-edit.php">+ Add job</a>
</div>

<?php if (!$jobs): ?>
  <div class="card">No jobs yet. Click <strong>Add job</strong> to create the first one.</div>
<?php else: ?>
<table>
  <thead>
    <tr><th>Order</th><th>Title</th><th>Division</th><th>Location</th><th>Type</th><th>Status</th><th>Applications</th><th></th></tr>
  </thead>
  <tbody>
  <?php foreach ($jobs as $job): ?>
    <tr>
      <td><?= (int) $job['sort_order'] ?></td>
      <td><strong><?= h($job['title']) ?></strong></td>
      <td><?= h($job['division']) ?></td>
      <td><?= h($job['location']) ?></td>
      <td><?= h($job['job_type']) ?></td>
      <td>
        <span class="badge <?= $job['is_active'] ? 'on' : '' ?>"><?= $job['is_active'] ? 'Visible' : 'Hidden' ?></span>
      </td>
      <td>
        <?php if ($job['app_count'] > 0): ?>
          <a href="applications.php?job=<?= (int) $job['id'] ?>"><?= (int) $job['app_count'] ?></a>
        <?php else: ?>
          <span class="muted">0</span>
        <?php endif; ?>
      </td>
      <td>
        <div class="row">
          <a class="btn small" href="job-edit.php?id=<?= (int) $job['id'] ?>">Edit</a>
          <form method="post" class="inline">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $job['id'] ?>">
            <button type="submit" name="action" value="toggle" class="small"><?= $job['is_active'] ? 'Hide' : 'Show' ?></button>
          </form>
          <form method="post" class="inline" onsubmit="return confirm('Delete this job? Existing applications are kept.');">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $job['id'] ?>">
            <button type="submit" name="action" value="delete" class="small danger">Delete</button>
          </form>
        </div>
      </td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<p class="muted">Lower order numbers appear first on the Careers page. Hidden jobs are not shown to visitors.</p>
<?php endif; ?>
<?php
page_footer();
